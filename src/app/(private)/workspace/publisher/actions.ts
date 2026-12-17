'use server'

import { revalidatePath } from 'next/cache'
import { GoogleGenAI } from '@google/genai'
import { createClient } from '@/lib/supabase/server'
import { pregeneratePostImage, processQueueItem } from '@/lib/social/publisher'
import { generateQueueForRule, type AutopilotRule } from '@/lib/social/autopilot'
import { formatBrandDnaContext } from '@/lib/brand/dna'
import { getSherpaSpecialist } from '@/lib/ai/sherpas'

const bucket = 'social-assets'
const maxImageSize = 10 * 1024 * 1024
const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp'])

async function getUser() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Sessão expirada. Entre novamente.')
  return { supabase, user }
}

export async function generateSocialCaption(
  briefing: string,
  sherpaId?: string,
  currentState?: { currentCaption?: string; currentVisualPrompt?: string }
) {
  const { supabase, user } = await getUser()
  const cleanBriefing = briefing.trim().slice(0, 2500)
  if (cleanBriefing.length < 6) {
    return { error: 'Digite o que você deseja criar ou ajustar (ex.: "post de oferta do fone X" ou "deixe mais curto").' }
  }

  const specialist = getSherpaSpecialist(sherpaId)

  const { data: dna } = await supabase
    .from('brand_dna')
    .select('*')
    .eq('user_id', user.id)
    .maybeSingle()

  const brandContext = formatBrandDnaContext(dna)
  const isRefinement = Boolean(currentState?.currentCaption?.trim() || currentState?.currentVisualPrompt?.trim())

  const systemPrompt = `${specialist.publisherCopyRules}${brandContext}

DIREÇÃO DE ARTE VISUAL DO ESPECIALISTA: ${specialist.defaultVisualDirection}.
REGRAS PARA O PROMPT VISUAL:
- Crie um prompt visual fotográfico/publicitário detalhado em INGLÊS que represente exatamente o produto ou cena descrita pelo usuário, sem alucinações e sem textos borrados ("strictly no garbled text, no watermarks").

FORMATO DE RESPOSTA OBRIGATÓRIO:
Responda EXCLUSIVAMENTE com um JSON válido (sem markdown) contendo 2 chaves:
{
  "caption": "legenda final em português pronta para publicar",
  "visual_prompt": "detailed anti-hallucination visual prompt in English matching the post"
}`

  const userPrompt = isRefinement
    ? `ESTADO ATUAL DO POST:
Legenda atual: """${currentState?.currentCaption ?? ''}"""
Prompt visual atual: """${currentState?.currentVisualPrompt ?? ''}"""

COMANDO DE REFINAMENTO DO USUÁRIO:
"${cleanBriefing}"

Aplique exatamente o ajuste pedido pelo usuário mantendo o que já estava bom. Devolva o JSON atualizado com "caption" e "visual_prompt".`
    : `BRIEFING DO USUÁRIO:
"${cleanBriefing}"

Crie a legenda e o prompt visual perfeito para este post. Devolva o JSON com "caption" e "visual_prompt".`

  const parsePair = (raw: string) => {
    const cleaned = raw.replace(/```json|```/gi, '').trim()
    const s = cleaned.indexOf('{')
    const e = cleaned.lastIndexOf('}')
    if (s !== -1 && e > s) {
      const obj = JSON.parse(cleaned.slice(s, e + 1)) as { caption?: string; visual_prompt?: string }
      if (obj.caption?.trim()) {
        return {
          caption: obj.caption.trim(),
          visualPrompt: obj.visual_prompt?.trim() || '',
        }
      }
    }
    return { caption: cleaned, visualPrompt: '' }
  }

  const errors: string[] = []
  const geminiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY

  if (geminiKey) {
    const ai = new GoogleGenAI({ apiKey: geminiKey })
    for (const modelName of ['gemini-2.5-flash', 'gemini-2.0-flash']) {
      try {
        const response = await ai.models.generateContent({
          model: modelName,
          contents: userPrompt,
          config: {
            systemInstruction: systemPrompt,
            responseMimeType: 'application/json',
            temperature: 0.7,
            maxOutputTokens: 1100,
          },
        })
        if (response.text?.trim()) {
          return parsePair(response.text)
        }
      } catch (err) {
        errors.push(`${modelName}: ${err instanceof Error ? err.message : String(err)}`)
      }
    }
  }

  const openRouterKey = process.env.OPENROUTER_API_KEY
  if (openRouterKey) {
    const candidateModels = Array.from(
      new Set(
        [
          process.env.OPENROUTER_TEXT_MODEL,
          'openai/gpt-4o-mini',
          'openrouter/auto',
        ].filter((m): m is string => Boolean(m))
      )
    )

    for (const orModel of candidateModels) {
      try {
        const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${openRouterKey}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': process.env.NEXT_PUBLIC_APP_URL || 'https://codex-multi-two.vercel.app',
            'X-Title': 'MultiAgentes Studio',
          },
          body: JSON.stringify({
            model: orModel,
            temperature: 0.7,
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt },
            ],
          }),
          cache: 'no-store',
        })

        const data = await res.json()
        if (!res.ok || data?.error) {
          errors.push(`${orModel}: ${data?.error?.message || `HTTP ${res.status}`}`)
          continue
        }

        const raw = data?.choices?.[0]?.message?.content?.trim()
        if (raw) return parsePair(raw)
      } catch (err) {
        errors.push(`${orModel}: ${err instanceof Error ? err.message : String(err)}`)
      }
    }
  }

  return { error: errors.join(' | ') || 'Não foi possível gerar a legenda com IA.' }
}

export async function createSocialPost(formData: FormData) {
  const { supabase, user } = await getUser()
  const caption = String(formData.get('caption') ?? '').trim()
  const platform = String(formData.get('platform') ?? 'instagram')
  const sherpaId = getSherpaSpecialist(String(formData.get('sherpa_id') ?? 'copywriter')).id
  const visualPrompt = String(formData.get('prompt_image') ?? '').trim()
  const modelId = String(formData.get('model_id') ?? 'auto').trim()
  const aspectRatio = String(formData.get('aspect_ratio') ?? '4:5').trim()
  const scheduledInput = String(formData.get('scheduled_at') ?? '').trim()
  const scheduleRequired = formData.get('schedule_required') === 'true'
  const imageMode = String(formData.get('image_mode') ?? 'reference').trim()
  const existingImageUrl = String(formData.get('existing_image_url') ?? '').trim() || null
  const file = formData.get('image')

  if (!caption) return { error: 'Escreva uma legenda antes de continuar.' }
  if (!['instagram', 'facebook'].includes(platform)) return { error: 'Canal de publicação inválido.' }
  if (scheduleRequired && !scheduledInput) return { error: 'Escolha quando a publicação deve ser agendada.' }

  const hasFile = file instanceof File && file.size > 0
  if (!hasFile && !existingImageUrl && !visualPrompt) {
    return { error: 'Informe um briefing visual para a IA gerar a imagem ou selecione um arquivo.' }
  }

  let scheduledFor = new Date().toISOString()
  const publishImmediately = !scheduledInput
  if (scheduledInput) {
    const hasOffset = /(Z|[+-]\d{2}:\d{2})$/.test(scheduledInput)
    const date = new Date(hasOffset ? scheduledInput : `${scheduledInput}:00-03:00`)
    if (!Number.isFinite(date.getTime()) || date.getTime() <= Date.now()) {
      return { error: 'Escolha uma data futura para o agendamento.' }
    }
    scheduledFor = date.toISOString()
  }

  const postId = crypto.randomUUID()
  let imageUrl: string | null = existingImageUrl
  let referenceImageUrl: string | null = null

  if (hasFile) {
    if (!allowedTypes.has(file.type) || file.size > maxImageSize) {
      return { error: 'Use JPG, PNG ou WebP com até 10 MB.' }
    }
    const extension = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg'
    const path =
      imageMode === 'reference'
        ? `references/${user.id}/${postId}.${extension}`
        : `${postId}.${extension}`

    const { error: uploadError } = await supabase.storage
      .from(bucket)
      .upload(path, file, { contentType: file.type, upsert: true })
    if (uploadError) return { error: `Falha ao armazenar a imagem: ${uploadError.message}` }

    const { data: publicUrl } = supabase.storage.from(bucket).getPublicUrl(path)
    if (imageMode === 'reference') {
      referenceImageUrl = publicUrl.publicUrl
    } else {
      imageUrl = publicUrl.publicUrl
    }
  }

  const { error: insertError } = await supabase.from('social_posts_queue').insert({
    id: postId,
    user_id: user.id,
    platform,
    sherpa_id: sherpaId,
    visual_prompt:
      visualPrompt ||
      (referenceImageUrl
        ? 'Commercial product studio showcase with clean modern lighting and natural shadows'
        : 'Editorial modern minimalist visual matching caption'),
    model_id: modelId,
    aspect_ratio: aspectRatio,
    caption,
    image_url: imageUrl,
    reference_image_url: referenceImageUrl,
    scheduled_for: scheduledFor,
    status: 'pending',
  })

  if (insertError) {
    return { error: `Falha ao salvar o post na fila: ${insertError.message}` }
  }

  if (publishImmediately) {
    const result = await processQueueItem(postId)
    revalidatePath('/workspace/publisher')
    if (result.status === 'failed') {
      return { error: `Post criado, mas falhou ao publicar: ${result.error}` }
    }
  }

  revalidatePath('/workspace/publisher')
  return { success: true }
}

export async function publishPostNow(postId: string) {
  const { supabase, user } = await getUser()

  const { error } = await supabase
    .from('social_posts_queue')
    .update({ status: 'pending', scheduled_for: new Date().toISOString(), error_message: null, user_id: user.id })
    .eq('id', postId)
    .or(`user_id.eq.${user.id},user_id.is.null`)

  if (error) return { error: error.message }

  const result = await processQueueItem(postId)
  revalidatePath('/workspace/publisher')

  if (result.status === 'failed') {
    return { error: result.error || 'Não foi possível publicar o post.' }
  }

  return { success: true }
}

export async function updatePostCaption(postId: string, caption: string) {
  const { supabase, user } = await getUser()
  const cleanCaption = caption.trim()
  if (!cleanCaption) return { error: 'A legenda não pode ficar vazia.' }
  const { error } = await supabase
    .from('social_posts_queue')
    .update({ caption: cleanCaption })
    .eq('id', postId)
    .or(`user_id.eq.${user.id},user_id.is.null`)
    .in('status', ['pending', 'failed'])
  if (error) return { error: error.message }
  revalidatePath('/workspace/publisher')
  return { success: true }
}

export async function deleteSocialPost(postId: string) {
  const { supabase, user } = await getUser()
  const { error } = await supabase
    .from('social_posts_queue')
    .delete()
    .eq('id', postId)
    .or(`user_id.eq.${user.id},user_id.is.null`)
  if (error) return { error: error.message }
  revalidatePath('/workspace/publisher')
  return { success: true }
}

export async function createAutopilotRule(formData: FormData) {
  const { supabase, user } = await getUser()
  const platform = String(formData.get('platform') ?? 'instagram')
  const sherpaId = getSherpaSpecialist(String(formData.get('sherpa_id') ?? 'growth')).id
  const theme = String(formData.get('theme') ?? '').trim()
  const visualStyle = String(formData.get('visual_style') ?? '').trim()
  const modelId = String(formData.get('model_id') ?? 'auto').trim()
  const aspectRatio = String(formData.get('aspect_ratio') ?? '4:5').trim()
  const startHour = Number(formData.get('start_hour') ?? 6)
  const endHour = Number(formData.get('end_hour') ?? 12)
  const intervalHours = Number(formData.get('interval_hours') ?? 1)

  if (theme.length < 5) return { error: 'Descreva um tema com pelo menos 5 caracteres.' }
  if (endHour < startHour) return { error: 'A hora final deve ser maior ou igual à hora inicial.' }

  const { data: rule, error } = await supabase
    .from('social_autopilot_rules')
    .insert({
      user_id: user.id,
      platform,
      sherpa_id: sherpaId,
      theme,
      visual_style: visualStyle || null,
      model_id: modelId,
      aspect_ratio: aspectRatio,
      start_hour: startHour,
      end_hour: endHour,
      interval_hours: intervalHours,
      is_active: true,
    })
    .select('*')
    .single()

  if (error || !rule) return { error: error?.message ?? 'Erro ao salvar regra do Piloto Automático.' }

  try {
    const todayRes = await generateQueueForRule(supabase, rule as AutopilotRule, {
      targetOffsetDays: 0,
      onlyFutureHoursToday: true,
    })
    if (todayRes.created === 0) {
      await generateQueueForRule(
        supabase,
        { ...(rule as AutopilotRule), last_generated_date: todayRes.dateStr },
        { targetOffsetDays: 1, onlyFutureHoursToday: false }
      )
    }
  } catch (err) {
    revalidatePath('/workspace/publisher')
    return {
      error: `Regra salva, mas houve falha ao gerar o primeiro lote com IA: ${err instanceof Error ? err.message : 'Erro'}`,
    }
  }

  revalidatePath('/workspace/publisher')
  return { success: true }
}

export async function toggleAutopilotRule(ruleId: string, isActive: boolean) {
  const { supabase, user } = await getUser()
  const { error } = await supabase
    .from('social_autopilot_rules')
    .update({ is_active: isActive })
    .eq('id', ruleId)
    .eq('user_id', user.id)
  if (error) return { error: error.message }
  revalidatePath('/workspace/publisher')
  return { success: true }
}

export async function deleteAutopilotRule(ruleId: string) {
  const { supabase, user } = await getUser()
  const { error } = await supabase
    .from('social_autopilot_rules')
    .delete()
    .eq('id', ruleId)
    .eq('user_id', user.id)
  if (error) return { error: error.message }
  revalidatePath('/workspace/publisher')
  return { success: true }
}

export async function generatePostPreview(
  postId: string,
  forceRegenerate = false,
  editInstruction?: string
) {
  const { supabase, user } = await getUser()
  const { data: post } = await supabase
    .from('social_posts_queue')
    .select('id')
    .eq('id', postId)
    .eq('user_id', user.id)
    .maybeSingle()

  if (!post) {
    return { error: 'Publicação não encontrada.' }
  }

  const result = await pregeneratePostImage(postId, forceRegenerate, editInstruction)
  revalidatePath('/workspace/publisher')

  if ('error' in result && result.error) {
    return { error: result.error }
  }

  return { success: true }
}