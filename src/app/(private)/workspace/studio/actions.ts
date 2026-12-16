'use server'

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
      new Set([brain.openRouterId, 'google/gemini-2.5-flash', 'openai/gpt-4o-mini'])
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
    return { error: 'Descreva a imagem que deseja criar com pelo menos 5 caracteres.' }
  }

  const admin = getAdminClient()
  const model = resolveImageModel(params.imageModelId, rawPrompt, false)
  const aspectHint = resolveAspectHint(params.aspectRatio)

  let brandDna: Partial<BrandDna> | null = null
  if (params.useBrandDna) {
    const { data } = await admin.from('brand_dna').select('*').eq('user_id', user.id).maybeSingle()
    brandDna = (data as Partial<BrandDna> | null) ?? null
  }

  const engineeredPrompt = await buildAntiHallucinationVisualPrompt({
    rawPrompt,
    modelId: model.id,
    brandDna,
  })
  const finalPrompt = `${engineeredPrompt} (${aspectHint}).`

  const { data: chargeResult, error: chargeError } = await admin.rpc('consume_user_credits', {
    p_user_id: user.id,
    p_amount: model.credits,
    p_action_type: 'studio_image',
    p_model_id: model.id,
    p_description: `Arte no Estúdio Livre (${model.name})`,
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
    const attempts: Array<Pick<ImageModelOption, 'openRouterId' | 'apiMode'>> = [
      { openRouterId: model.openRouterId, apiMode: model.apiMode },
      { openRouterId: 'google/gemini-3.1-flash-image', apiMode: 'chat' },
    ]

    let imageDataUrl: string | null = null
    let lastError = ''

    for (const attempt of attempts) {
      try {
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
              messages: [{ role: 'user', content: finalPrompt }],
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