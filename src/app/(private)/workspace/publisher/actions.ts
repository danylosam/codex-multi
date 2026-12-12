'use server'

import { pregeneratePostImage, processQueueItem } from '@/lib/social/publisher'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { generateSherpaReply } from '@/lib/ai/sherpa-service'
import { generateQueueForRule, type AutopilotRule } from '@/lib/social/autopilot'
import { formatBrandDnaContext } from '@/lib/brand/dna'

const bucket = 'social-assets'
const maxImageSize = 10 * 1024 * 1024
const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp'])

async function getUser() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Sessão expirada. Entre novamente.')
  return { supabase, user }
}

export async function generateSocialCaption(briefing: string) {
  const { supabase, user } = await getUser()
  const cleanBriefing = briefing.trim().slice(0, 2500)
  if (cleanBriefing.length < 12) {
    return { error: 'Descreva o produto, o público e o objetivo da publicação.' }
  }

  // 1. Busca o DNA da Marca salvo pelo usuário no Supabase
  const { data: dna } = await supabase
    .from('brand_dna')
    .select('*')
    .eq('user_id', user.id)
    .maybeSingle()

  // 2. Transforma os dados da marca em texto estruturado e anexa ao pedido
  const brandContext = formatBrandDnaContext(dna)
  const enrichedPrompt = brandContext
    ? `${cleanBriefing}${brandContext}`
    : cleanBriefing

  // 3. Envia para o Sherpa gerar a legenda já respeitando o tom e público da marca
  const result = await generateSherpaReply('social-copywriter', [
    { role: 'user', content: enrichedPrompt },
  ])

  if ('error' in result) return { error: result.error }
  return { caption: result.reply }
}

export async function createSocialPost(formData: FormData) {
  const { supabase, user } = await getUser()
  const caption = String(formData.get('caption') ?? '').trim()
  const platform = String(formData.get('platform') ?? 'instagram')
  const visualPrompt = String(formData.get('prompt_image') ?? '').trim()
  const modelId = String(formData.get('model_id') ?? 'auto').trim()
  const aspectRatio = String(formData.get('aspect_ratio') ?? '4:5').trim()
  const scheduledInput = String(formData.get('scheduled_at') ?? '').trim()
  const scheduleRequired = formData.get('schedule_required') === 'true'
  const file = formData.get('image')

  if (!caption) return { error: 'Escreva uma legenda antes de continuar.' }
  if (!['instagram', 'facebook'].includes(platform)) return { error: 'Canal de publicação inválido.' }
  if (scheduleRequired && !scheduledInput) return { error: 'Escolha quando a publicação deve ser agendada.' }

  const hasFile = file instanceof File && file.size > 0
  if (!hasFile && !visualPrompt) {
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
  let imageUrl: string | null = null

  if (hasFile) {
    if (!allowedTypes.has(file.type) || file.size > maxImageSize) {
      return { error: 'Use JPG, PNG ou WebP com até 10 MB.' }
    }
    const extension = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg'
    const path = `${postId}.${extension}`
    const { error: uploadError } = await supabase.storage.from(bucket).upload(path, file, { contentType: file.type, upsert: true })
    if (uploadError) return { error: `Falha ao armazenar a imagem: ${uploadError.message}` }
    const { data: publicUrl } = supabase.storage.from(bucket).getPublicUrl(path)
    imageUrl = publicUrl.publicUrl
  }

  const { error: insertError } = await supabase.from('social_posts_queue').insert({
    id: postId,
    user_id: user.id,
    platform,
    visual_prompt: visualPrompt || 'Editorial modern minimalist visual matching caption',
    model_id: modelId,
    aspect_ratio: aspectRatio,
    caption,
    image_url: imageUrl,
    scheduled_for: scheduledFor,
    status: 'pending',
  })

  if (insertError) {
    if (imageUrl) await supabase.storage.from(bucket).remove([`${postId}.png`, `${postId}.jpg`, `${postId}.webp`])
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

export async function generatePostPreview(postId: string, forceRegenerate = false) {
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

  const result = await pregeneratePostImage(postId, forceRegenerate)
  revalidatePath('/workspace/publisher')

  if ('error' in result && result.error) {
    return { error: result.error }
  }

  return { success: true }
}