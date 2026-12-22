'use server'

import { revalidatePath } from 'next/cache'
import type { CalibrationAnswers, CustomStudioShortcut } from '@/lib/ai/studio-architect'
import { createClient as createAdminSupabase } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { resolveChatBrain } from '@/lib/ai/chat-models'
import { resolveAspectHint, resolveImageModel, type ImageModelOption } from '@/lib/ai/models'
import { buildAntiHallucinationVisualPrompt } from '@/lib/ai/art-director'
import { formatBrandDnaContext, type BrandDna } from '@/lib/brand/dna'

export type StudioTurn = {
  role: 'user' | 'assistant'
  content: string
  imageUrl?: string
}

function getAdminClient() {
  return createAdminSupabase(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}

export async function runStudioChatTurn(params: {
  brainId: string
  messages: StudioTurn[]
  useBrandDna: boolean
}) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Sessão expirada. Faça login novamente.' }

  const openRouterKey = process.env.OPENROUTER_API_KEY
  if (!openRouterKey) {
    return { error: 'OPENROUTER_API_KEY não configurada no servidor.' }
  }

  const brain = resolveChatBrain(params.brainId)
  const cleanHistory = params.messages
    .filter((m) => m.content.trim().length > 0)
    .slice(-14)
    .map((m) => ({
      role: m.role,
      content: m.content.slice(0, 6000),
    }))

  if (cleanHistory.length === 0) {
    return { error: 'Digite uma mensagem para iniciar.' }
  }

  const admin = getAdminClient()

  let brandBlock = ''
  if (params.useBrandDna) {
    const { data: dna } = await admin
      .from('brand_dna')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle()
    brandBlock = formatBrandDnaContext(dna as Partial<BrandDna> | null)

    if (dna?.master_prompt) {
      brandBlock += `\n\nDIRETRIZ MESTRA DO NEGÓCIO (SEGUIR RIGOROSAMENTE):\n${dna.master_prompt}`
    }    
  }

  

  const { data: chargeResult, error: chargeError } = await admin.rpc('consume_user_credits', {
    p_user_id: user.id,
    p_amount: brain.credits,
    p_action_type: 'studio_chat',
    p_model_id: brain.id,
    p_description: `Estúdio Multi-IA (${brain.name})`,
  })

  if (chargeError) {
    return { error: `Erro ao processar créditos: ${chargeError.message}` }
  }

  if (!chargeResult?.ok) {
    const balance = chargeResult?.balance ?? 0
    return {
      error: `Saldo insuficiente (${balance} créditos disponíveis; ${brain.credits} necessários para ${brain.name}).`,
    }
  }

  const systemPrompt = `Você é um Consultor Sênior de Marketing, Estratégia, Copywriting e Criação Multimídia dentro do MultiAgentes Studio.
Responda em Português do Brasil de forma clara, estruturada, prática e pronta para uso imediato.${brandBlock}
Quando o usuário pedir folhetos, roteiros de vídeo/avatar, apresentações, infográficos ou copies, entregue o material completo e bem formatado.`

  try {
    const candidateModels = Array.from(
      new Set([brain.openRouterId, 'openai/gpt-4.1', 'openai/gpt-4o-mini'])
    )

    let replyText = ''
    let lastErr = ''

    for (const modelSlug of candidateModels) {
      const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${openRouterKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': process.env.NEXT_PUBLIC_APP_URL || 'https://codex-multi-two.vercel.app',
          'X-Title': 'MultiAgentes Studio',
        },
        body: JSON.stringify({
          model: modelSlug,
          temperature: 0.7,
          messages: [{ role: 'system', content: systemPrompt }, ...cleanHistory],
        }),
        cache: 'no-store',
      })

      const json = await res.json()
      const content = json?.choices?.[0]?.message?.content?.trim()
      if (res.ok && content) {
        replyText = content
        break
      }
      lastErr = json?.error?.message || `HTTP ${res.status}`
    }

    if (!replyText) {
      throw new Error(lastErr || 'Nenhum modelo respondeu no momento.')
    }

    return {
      reply: replyText,
      brainName: brain.name,
      newBalance: typeof chargeResult.balance === 'number' ? chargeResult.balance : undefined,
    }
  } catch (err) {
    await admin.rpc('refund_user_credits', {
      p_user_id: user.id,
      p_amount: brain.credits,
      p_model_id: brain.id,
      p_description: `Estorno automático: falha no Estúdio Multi-IA (${brain.name})`,
    })
    return { error: err instanceof Error ? err.message : 'Falha ao consultar o modelo.' }
  }
}

export async function runStudioImageGeneration(params: {
  prompt: string
  imageModelId: string
  aspectRatio: string
  useBrandDna: boolean
  referenceImageUrl?: string | null
}) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Sessão expirada. Faça login novamente.' }

  const openRouterKey = process.env.OPENROUTER_API_KEY
  if (!openRouterKey) {
    return { error: 'OPENROUTER_API_KEY não configurada no servidor.' }
  }

  const rawPrompt = params.prompt.trim()
  if (rawPrompt.length < 5) {
    return { error: 'Descreva a imagem ou a edição desejada com pelo menos 5 caracteres.' }
  }

  const cleanReference = params.referenceImageUrl?.trim() || null
  const hasReference = Boolean(cleanReference)

  const admin = getAdminClient()
  const model = resolveImageModel(params.imageModelId, rawPrompt, hasReference)
  const aspectHint = resolveAspectHint(params.aspectRatio)

  let brandDna: Partial<BrandDna> | null = null
  if (params.useBrandDna) {
    const { data } = await admin.from('brand_dna').select('*').eq('user_id', user.id).maybeSingle()
    brandDna = (data as Partial<BrandDna> | null) ?? null
  }

  let finalPrompt = ''
  let engineeredPrompt = rawPrompt

  if (hasReference) {
    finalPrompt = `Edit and enhance the provided reference image following this exact instruction: "${rawPrompt}". Preserve the main subject/product identity, shape, proportions, colors, and labels faithfully without inventing or distorting text. Apply professional commercial photography lighting, sharpness, and clean composition (${aspectHint}).`
  } else {
    engineeredPrompt = await buildAntiHallucinationVisualPrompt({
      rawPrompt,
      modelId: model.id,
      brandDna,
    })
    finalPrompt = `${engineeredPrompt} (${aspectHint}).`
  }

  const { data: chargeResult, error: chargeError } = await admin.rpc('consume_user_credits', {
    p_user_id: user.id,
    p_amount: model.credits,
    p_action_type: hasReference ? 'studio_image_edit' : 'studio_image',
    p_model_id: model.id,
    p_description: hasReference
      ? `Edição de imagem no Estúdio Livre (${model.name})`
      : `Arte no Estúdio Livre (${model.name})`,
  })

  if (chargeError) {
    return { error: `Erro ao processar créditos: ${chargeError.message}` }
  }

  if (!chargeResult?.ok) {
    const balance = chargeResult?.balance ?? 0
    return {
      error: `Saldo insuficiente (${balance} créditos disponíveis; ${model.credits} necessários para ${model.name}).`,
    }
  }

  try {
    const attempts: Array<Pick<ImageModelOption, 'openRouterId' | 'apiMode' | 'supportsReferences'>> = [
      {
        openRouterId: model.openRouterId,
        apiMode: model.apiMode,
        supportsReferences: model.supportsReferences,
      },
      {
        openRouterId: 'google/gemini-3.1-flash-image',
        apiMode: 'chat',
        supportsReferences: true,
      },
    ]

    let imageDataUrl: string | null = null
    let lastError = ''

    for (const attempt of attempts) {
      try {
        const refToSend = attempt.supportsReferences ? cleanReference : null

        if (attempt.apiMode === 'images') {
          const body: Record<string, unknown> = {
            model: attempt.openRouterId,
            prompt: finalPrompt,
            n: 1,
            response_format: 'b64_json',
          }
          if (['1:1', '4:5', '9:16'].includes(params.aspectRatio)) {
            body.aspect_ratio = params.aspectRatio
          }
          if (refToSend) {
            body.input_references = [refToSend]
          }
          const res = await fetch('https://openrouter.ai/api/v1/images', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${openRouterKey}`,
              'Content-Type': 'application/json',
              'HTTP-Referer': process.env.NEXT_PUBLIC_APP_URL || 'https://codex-multi-two.vercel.app',
              'X-Title': 'MultiAgentes Studio',
            },
            body: JSON.stringify(body),
            cache: 'no-store',
          })
          const json = await res.json()
          if (res.ok && !json?.error) {
            const first = json?.data?.[0]
            if (first?.b64_json) imageDataUrl = `data:image/png;base64,${first.b64_json}`
            else if (first?.url) imageDataUrl = first.url
          } else {
            lastError = json?.error?.message || `HTTP ${res.status}`
          }
        } else {
          const userContent = refToSend
            ? [
                { type: 'text', text: finalPrompt },
                { type: 'image_url', image_url: { url: refToSend } },
              ]
            : finalPrompt

          const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${openRouterKey}`,
              'Content-Type': 'application/json',
              'HTTP-Referer': process.env.NEXT_PUBLIC_APP_URL || 'https://codex-multi-two.vercel.app',
              'X-Title': 'MultiAgentes Studio',
            },
            body: JSON.stringify({
              model: attempt.openRouterId,
              messages: [{ role: 'user', content: userContent }],
              modalities: ['image', 'text'],
            }),
            cache: 'no-store',
          })
          const json = await res.json()
          if (res.ok && !json?.error) {
            const msg = json?.choices?.[0]?.message
            imageDataUrl =
              msg?.images?.[0]?.image_url?.url ||
              (Array.isArray(msg?.content)
                ? msg.content.find((c: { type?: string }) => c.type === 'image_url')?.image_url?.url
                : undefined) ||
              null
          } else {
            lastError = json?.error?.message || `HTTP ${res.status}`
          }
        }
        if (imageDataUrl) break
      } catch (err) {
        lastError = err instanceof Error ? err.message : String(err)
      }
    }

    if (!imageDataUrl) {
      throw new Error(lastError || 'Não foi possível gerar a imagem.')
    }

    let finalUrl = imageDataUrl
    if (!imageDataUrl.startsWith('http')) {
      const match = imageDataUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/)
      if (!match) throw new Error('Formato de imagem inválido.')
      const mimeType = match[1]
      const buffer = Buffer.from(match[2], 'base64')
      const ext = mimeType.includes('png') ? 'png' : mimeType.includes('webp') ? 'webp' : 'jpg'
      const filePath = `studio/${user.id}/${Date.now()}.${ext}`

      const { error: upErr } = await admin.storage
        .from('social-assets')
        .upload(filePath, buffer, { contentType: mimeType, upsert: true })
      if (upErr) throw new Error(`Erro ao salvar imagem: ${upErr.message}`)

      const { data: pub } = admin.storage.from('social-assets').getPublicUrl(filePath)
      finalUrl = pub.publicUrl
    }

    return {
      imageUrl: finalUrl,
      engineeredPrompt,
      modelName: model.name,
      newBalance: typeof chargeResult.balance === 'number' ? chargeResult.balance : undefined,
    }
  } catch (err) {
    await admin.rpc('refund_user_credits', {
      p_user_id: user.id,
      p_amount: model.credits,
      p_model_id: model.id,
      p_description: `Estorno automático: falha na arte do Estúdio (${model.name})`,
    })
    return { error: err instanceof Error ? err.message : 'Erro ao gerar imagem.' }
  }
}

export async function calibrateBusinessStudio(answers: CalibrationAnswers) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Sessão expirada. Faça login novamente.' }

  const openRouterKey = process.env.OPENROUTER_API_KEY
  if (!openRouterKey) {
    return { error: 'OPENROUTER_API_KEY não configurada no servidor.' }
  }

  const admin = getAdminClient()
  const { data: existingDna } = await admin
    .from('brand_dna')
    .select('*')
    .eq('user_id', user.id)
    .maybeSingle()

  const brandContext = formatBrandDnaContext(existingDna as Partial<BrandDna> | null)
  const goalLabel =
    answers.monthlyGoal === 'vendas'
      ? 'Venda direta, conversão e ofertas'
      : answers.monthlyGoal === 'autoridade'
        ? 'Autoridade, posicionamento premium e confiança'
        : 'Atração de novos seguidores, alcance e salvamentos'

  const systemPrompt = `Você é um Diretor de Estratégia e Arquiteto de IA para SaaS de Marketing.
Com base nas respostas do cliente e no DNA da Marca, você deve compilar:
1. "master_prompt": Um bloco conciso em português (máximo 180 palavras) com regras de tom de voz, objeções a quebrar, estilo visual e travas anti-alucinação exclusivas deste negócio.
2. "shortcuts": EXATAMENTE 6 botões personalizados para o Estúdio Livre deste negócio (4 no modo "chat" e 2 no modo "image").

MODELOS PERMITIDOS:
- brainId: "claude-sonnet", "gpt-41", "gemini-pro", "gemini-flash", "grok-3", "deepseek-r1"
- imageModelId: "seedream-5-5", "flux-3-1", "nano-banana-3", "nano-banana-2", "recraft-v4-flash", "gpt-image-2-6"
- aspectRatio: "4:5", "1:1", "9:16"

REGRAS DOS BOTÕES:
- Os nomes ("label") devem ser ultra-específicos para o nicho do cliente (ex.: "Achadinho com Escassez", "Mito vs. Verdade do Nicho", "Vitrine de Produto Real").
- O "starterPrompt" deve ser um comando pronto e estruturado que termine pedindo o detalhe do dia entre colchetes, ex.: "[DIGITE AQUI O PRODUTO OU TEMA DE HOJE]".

Responda EXCLUSIVAMENTE com um JSON válido no formato:
{
  "master_prompt": "string",
  "shortcuts": [
    {
      "id": "slug-unico",
      "label": "Nome curto do botão (máx 28 caracteres)",
      "description": "Explicação em 1 frase curta",
      "mode": "chat",
      "brainId": "claude-sonnet",
      "imageModelId": "seedream-5-5",
      "aspectRatio": "4:5",
      "starterPrompt": "Comando estruturado pronto..."
    }
  ]
}`

  const userPrompt = `RESPOSTAS DA CALIBRAÇÃO:
- Produto/Serviço principal e maior objeção: "${answers.mainOfferAndObjection.trim()}"
- Clima visual desejado: "${answers.visualVibe.trim()}"
- Foco principal do mês: "${goalLabel}"
${brandContext}`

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
        model: 'openai/gpt-4.1',
        temperature: 0.6,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }),
      cache: 'no-store',
    })

    const json = await res.json()
    const raw = json?.choices?.[0]?.message?.content?.trim()
    if (!res.ok || !raw) {
      throw new Error(json?.error?.message || `HTTP ${res.status}`)
    }

    const cleaned = raw.replace(/```json|```/gi, '').trim()
    const start = cleaned.indexOf('{')
    const end = cleaned.lastIndexOf('}')
    if (start === -1 || end <= start) {
      throw new Error('A IA não retornou um JSON válido para os botões.')
    }

    const parsed = JSON.parse(cleaned.slice(start, end + 1)) as {
      master_prompt?: string
      shortcuts?: CustomStudioShortcut[]
    }

    const shortcuts = Array.isArray(parsed.shortcuts) ? parsed.shortcuts.slice(0, 6) : []
    const masterPrompt = parsed.master_prompt?.trim() || ''

    if (!masterPrompt || shortcuts.length === 0) {
      throw new Error('Não foi possível gerar os botões personalizados.')
    }

    const { error: upsertError } = await admin.from('brand_dna').upsert(
      {
        user_id: user.id,
        master_prompt: masterPrompt,
        custom_shortcuts: shortcuts,
      },
      { onConflict: 'user_id' }
    )

    if (upsertError) {
      throw new Error(`Erro ao salvar calibração: ${upsertError.message}`)
    }

    revalidatePath('/workspace/studio')
    return { masterPrompt, shortcuts }
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : 'Falha ao calibrar o negócio.',
    }
  }
}