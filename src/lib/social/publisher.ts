import 'server-only'

import { createClient as createAdminSupabase } from '@supabase/supabase-js'
import { resolveAspectHint, resolveImageModel, type ImageModelOption } from '@/lib/ai/models'
import { buildAntiHallucinationVisualPrompt } from '@/lib/ai/art-director'
import type { BrandDna } from '@/lib/brand/dna'

const apiVersion = process.env.META_GRAPH_API_VERSION || 'v25.0'
const graphBase = `https://graph.facebook.com/${apiVersion}`
const assetsBucket = 'social-assets'
const PREVIEW_LEAD_MINUTES = 30

type QueuePost = {
  id: string
  user_id: string
  platform: 'instagram' | 'facebook'
  sherpa_id?: string | null
  visual_prompt: string
  caption: string
  image_url: string | null
  reference_image_url?: string | null
  model_id: string | null
  aspect_ratio: string | null
  scheduled_for: string
  status: string
}

type SocialIntegration = {
  facebook_page_id: string | null
  instagram_account_id: string
  access_token: string
  token_expires_at: string | null
}

type MetaResponse = {
  id?: string
  post_id?: string
  permalink?: string
  permalink_url?: string
  status_code?: string
  error?: { message?: string }
}

function getAdminClient() {
  return createAdminSupabase(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}

async function graphRequest(path: string, token: string, init?: RequestInit): Promise<MetaResponse> {
  const response = await fetch(`${graphBase}/${path}`, {
    ...init,
    headers: { ...(init?.headers ?? {}), Authorization: `Bearer ${token}` },
    cache: 'no-store',
  })
  const payload = (await response.json()) as MetaResponse
  if (!response.ok || payload.error) {
    throw new Error(payload.error?.message || `Meta Graph API retornou HTTP ${response.status}`)
  }
  return payload
}

async function callOpenRouterImagesEndpoint(params: {
  openRouterKey: string
  modelId: string
  prompt: string
  aspectRatio?: string | null
  referenceImageUrl?: string | null
}): Promise<string> {
  const body: Record<string, unknown> = {
    model: params.modelId,
    prompt: params.prompt,
    n: 1,
    response_format: 'b64_json',
  }

  if (params.aspectRatio && ['1:1', '4:5', '9:16', '16:9', '3:4'].includes(params.aspectRatio)) {
    body.aspect_ratio = params.aspectRatio
  }

  if (params.referenceImageUrl) {
    body.input_references = [params.referenceImageUrl]
  }

  const res = await fetch('https://openrouter.ai/api/v1/images', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${params.openRouterKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': process.env.NEXT_PUBLIC_APP_URL || 'https://codex-multi-two.vercel.app',
      'X-Title': 'MultiAgentes Studio',
    },
    body: JSON.stringify(body),
    cache: 'no-store',
  })

  const json = await res.json()
  if (!res.ok || json?.error) {
    throw new Error(json?.error?.message || `Endpoint /images retornou HTTP ${res.status}`)
  }

  const first = json?.data?.[0]
  if (first?.b64_json) {
    return `data:image/png;base64,${first.b64_json}`
  }
  if (first?.url && typeof first.url === 'string') {
    return first.url
  }

  throw new Error('O endpoint /api/v1/images não retornou imagem válida.')
}

async function callOpenRouterChatImageEndpoint(params: {
  openRouterKey: string
  modelId: string
  prompt: string
  referenceImageUrl?: string | null
}): Promise<string> {
  const userContent = params.referenceImageUrl
    ? [
        { type: 'text', text: params.prompt },
        { type: 'image_url', image_url: { url: params.referenceImageUrl } },
      ]
    : params.prompt

  const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${params.openRouterKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': process.env.NEXT_PUBLIC_APP_URL || 'https://codex-multi-two.vercel.app',
      'X-Title': 'MultiAgentes Studio',
    },
    body: JSON.stringify({
      model: params.modelId,
      messages: [{ role: 'user', content: userContent }],
      modalities: ['image', 'text'],
    }),
    cache: 'no-store',
  })

  const json = await res.json()
  if (!res.ok || json?.error) {
    throw new Error(json?.error?.message || `Endpoint /chat/completions retornou HTTP ${res.status}`)
  }

  const message = json?.choices?.[0]?.message
  const imageDataUrl: string | undefined =
    message?.images?.[0]?.image_url?.url ||
    (Array.isArray(message?.content)
      ? message.content.find((c: { type?: string }) => c.type === 'image_url')?.image_url?.url
      : undefined)

  if (!imageDataUrl) {
    throw new Error('O modelo multimodal não retornou nenhuma imagem válida.')
  }

  return imageDataUrl
}

async function generateAndStoreImage(
  post: QueuePost,
  options?: { editInstruction?: string; referenceImageUrl?: string | null }
): Promise<string> {
  const openRouterKey = process.env.OPENROUTER_API_KEY
  if (!openRouterKey) {
    throw new Error('OPENROUTER_API_KEY não configurada para geração automática de arte.')
  }

  const admin = getAdminClient()
  const isIterativeEdit = Boolean(options?.editInstruction?.trim() && options?.referenceImageUrl)
  const productReferenceUrl = !isIterativeEdit ? post.reference_image_url?.trim() || null : null
  const activeReferenceUrl = isIterativeEdit ? options!.referenceImageUrl! : productReferenceUrl
  const usesMultimodalReference = Boolean(activeReferenceUrl)

  const model = resolveImageModel(post.model_id, post.visual_prompt, usesMultimodalReference)
  const aspectHint = resolveAspectHint(post.aspect_ratio)

  const { data: brandDna } = await admin
    .from('brand_dna')
    .select('*')
    .eq('user_id', post.user_id)
    .maybeSingle()

  let prompt = ''
  if (isIterativeEdit) {
    prompt = `Edit the provided reference image following this exact user instruction: "${options!.editInstruction!.trim()}". Keep the main subject, composition quality, and lighting coherent unless explicitly asked to change them. ${aspectHint}. Photorealistic, clean commercial quality, no garbled text.`
  } else if (productReferenceUrl) {
    const engineeredScene = await buildAntiHallucinationVisualPrompt({
      rawPrompt: post.visual_prompt,
      caption: post.caption,
      sherpaId: post.sherpa_id,
      modelId: model.id,
      brandDna: brandDna as Partial<BrandDna> | null,
    })
    prompt = `Using the exact physical product shown in the reference image, preserve its shape, proportions, colors, packaging details, and branding faithfully without distorting or inventing labels. Place this exact product naturally into the following commercial scene: ${engineeredScene} (${aspectHint}). Studio product photography, realistic contact shadows, clean composition, no garbled text.`
  } else {
    const engineeredPrompt = await buildAntiHallucinationVisualPrompt({
      rawPrompt: post.visual_prompt,
      caption: post.caption,
      sherpaId: post.sherpa_id,
      modelId: model.id,
      brandDna: brandDna as Partial<BrandDna> | null,
    })
    prompt = `${engineeredPrompt} (${aspectHint}).`
  }

  const { data: chargeResult, error: chargeError } = await admin.rpc('consume_user_credits', {
    p_user_id: post.user_id,
    p_amount: model.credits,
    p_action_type: isIterativeEdit
      ? 'image_edit'
      : productReferenceUrl
        ? 'product_scene_generation'
        : 'image_generation',
    p_model_id: model.id,
    p_reference_id: post.id,
    p_description: isIterativeEdit
      ? `Refinamento visual por comando (${model.name})`
      : productReferenceUrl
        ? `Ambientação de produto real (${model.name})`
        : `Geração de arte (${model.name}) para publicação`,
  })

  if (chargeError) {
    throw new Error(`Erro ao processar carteira de créditos: ${chargeError.message}`)
  }

  if (!chargeResult?.ok) {
    const balance = chargeResult?.balance ?? 0
    throw new Error(
      `Saldo insuficiente (${balance} créditos disponíveis; ${model.credits} necessários para ${model.name}).`
    )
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
      {
        openRouterId: 'google/gemini-2.5-flash-image',
        apiMode: 'chat',
        supportsReferences: true,
      },
    ]

    let imageDataUrl: string | null = null
    const errors: string[] = []

    for (const attempt of attempts) {
      try {
        const refToSend = attempt.supportsReferences ? activeReferenceUrl : null
        if (attempt.apiMode === 'images') {
          imageDataUrl = await callOpenRouterImagesEndpoint({
            openRouterKey,
            modelId: attempt.openRouterId,
            prompt,
            aspectRatio: post.aspect_ratio,
            referenceImageUrl: refToSend,
          })
        } else {
          imageDataUrl = await callOpenRouterChatImageEndpoint({
            openRouterKey,
            modelId: attempt.openRouterId,
            prompt,
            referenceImageUrl: refToSend,
          })
        }
        if (imageDataUrl) break
      } catch (err) {
        errors.push(`${attempt.openRouterId}: ${err instanceof Error ? err.message : String(err)}`)
      }
    }

    if (!imageDataUrl) {
      throw new Error(errors.join(' | ') || 'Nenhum provedor de imagem respondeu.')
    }

    if (imageDataUrl.startsWith('http')) {
      return imageDataUrl
    }

    const match = imageDataUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/)
    if (!match) {
      throw new Error('Formato base64 inválido retornado pelo gerador de imagem.')
    }

    const mimeType = match[1]
    const buffer = Buffer.from(match[2], 'base64')
    const ext = mimeType.includes('png') ? 'png' : mimeType.includes('webp') ? 'webp' : 'jpg'
    const filePath = `${post.user_id}/${post.id}-${Date.now()}.${ext}`

    const { error: uploadError } = await admin.storage
      .from(assetsBucket)
      .upload(filePath, buffer, { contentType: mimeType, upsert: true })

    if (uploadError) {
      throw new Error(`Falha ao salvar arte no Storage: ${uploadError.message}`)
    }

    const { data: publicUrlData } = admin.storage.from(assetsBucket).getPublicUrl(filePath)
    return publicUrlData.publicUrl
  } catch (err) {
    await admin.rpc('refund_user_credits', {
      p_user_id: post.user_id,
      p_amount: model.credits,
      p_model_id: model.id,
      p_reference_id: post.id,
      p_description: `Estorno automático: falha ao gerar arte (${model.name})`,
    })
    throw err
  }
}

export async function pregeneratePostImage(
  postId: string,
  forceRegenerate = false,
  editInstruction?: string
) {
  const admin = getAdminClient()

  const { data: post, error } = await admin
    .from('social_posts_queue')
    .select('*')
    .eq('id', postId)
    .in('status', ['pending', 'failed'])
    .maybeSingle()

  if (error || !post) {
    return { id: postId, skipped: true }
  }

  const queuePost = post as QueuePost
  const cleanEdit = editInstruction?.trim()

  if (queuePost.image_url && !forceRegenerate && !cleanEdit) {
    return { id: postId, imageUrl: queuePost.image_url, alreadyGenerated: true }
  }

  try {
    const imageUrl = await generateAndStoreImage(queuePost, {
      editInstruction: cleanEdit,
      referenceImageUrl: cleanEdit ? queuePost.image_url : null,
    })

    const nextVisualPrompt = cleanEdit
      ? `${queuePost.visual_prompt} | Ajuste: ${cleanEdit}`.slice(0, 1000)
      : queuePost.visual_prompt

    await admin
      .from('social_posts_queue')
      .update({
        image_url: imageUrl,
        visual_prompt: nextVisualPrompt,
        status: 'pending',
        error_message: null,
      })
      .eq('id', queuePost.id)

    return { id: queuePost.id, status: 'preview_ready', imageUrl }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erro ao gerar prévia da imagem.'
    await admin
      .from('social_posts_queue')
      .update({ error_message: message })
      .eq('id', queuePost.id)

    return { id: queuePost.id, status: 'preview_failed', error: message }
  }
}

async function publishInstagram(post: QueuePost, imageUrl: string, integration: SocialIntegration) {
  const igUserId = integration.instagram_account_id
  const token = integration.access_token

  const form = new URLSearchParams({ image_url: imageUrl, caption: post.caption })
  const container = await graphRequest(`${igUserId}/media`, token, { method: 'POST', body: form })
  if (!container.id) throw new Error('A Meta não retornou o ID do container Instagram.')

  let ready = false
  for (let attempt = 0; attempt < 12; attempt++) {
    const state = await graphRequest(`${container.id}?fields=status_code`, token)
    if (state.status_code === 'FINISHED') {
      ready = true
      break
    }
    if (state.status_code === 'ERROR' || state.status_code === 'EXPIRED') {
      throw new Error(`Container Instagram falhou com status ${state.status_code}`)
    }
    await new Promise((resolve) => setTimeout(resolve, 4000))
  }

  if (!ready) {
    throw new Error('Tempo limite aguardando o processamento da imagem pelo Instagram.')
  }

  const published = await graphRequest(`${igUserId}/media_publish`, token, {
    method: 'POST',
    body: new URLSearchParams({ creation_id: container.id }),
  })

  return { externalId: published.id ?? container.id }
}

async function publishFacebook(post: QueuePost, imageUrl: string, integration: SocialIntegration) {
  if (!integration.facebook_page_id) {
    throw new Error('Nenhuma Página do Facebook vinculada nesta integração.')
  }

  const form = new URLSearchParams({ url: imageUrl, caption: post.caption })
  const result = await graphRequest(`${integration.facebook_page_id}/photos`, integration.access_token, {
    method: 'POST',
    body: form,
  })

  return { externalId: result.post_id ?? result.id ?? '' }
}

export async function processQueueItem(postId: string) {
  const admin = getAdminClient()

  const { data: post, error: claimError } = await admin
    .from('social_posts_queue')
    .update({ status: 'processing', error_message: null })
    .eq('id', postId)
    .in('status', ['pending', 'failed'])
    .select('*')
    .maybeSingle()

  if (claimError || !post) {
    return { id: postId, skipped: true }
  }

  const queuePost = post as QueuePost

  try {
    const { data: integration, error: intError } = await admin
      .from('social_integrations')
      .select('facebook_page_id, instagram_account_id, access_token, token_expires_at')
      .eq('user_id', queuePost.user_id)
      .eq('provider', 'meta')
      .maybeSingle()

    if (intError || !integration?.access_token) {
      throw new Error('Conta Instagram/Meta não conectada. Acesse Workspace > Integrações para conectar.')
    }

    const socialIntegration = integration as SocialIntegration
    if (socialIntegration.token_expires_at && new Date(socialIntegration.token_expires_at) <= new Date()) {
      throw new Error('Token da Meta expirado. Reconecte sua conta em Workspace > Integrações.')
    }

    let imageUrl = queuePost.image_url
    if (!imageUrl) {
      imageUrl = await generateAndStoreImage(queuePost)
      await admin.from('social_posts_queue').update({ image_url: imageUrl }).eq('id', queuePost.id)
    }

    if (queuePost.platform === 'facebook') {
      await publishFacebook(queuePost, imageUrl, socialIntegration)
    } else {
      await publishInstagram(queuePost, imageUrl, socialIntegration)
    }

    await admin
      .from('social_posts_queue')
      .update({
        status: 'published',
        image_url: imageUrl,
        published_at: new Date().toISOString(),
        error_message: null,
      })
      .eq('id', queuePost.id)

    return { id: queuePost.id, status: 'published' }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erro desconhecido ao publicar post.'
    await admin
      .from('social_posts_queue')
      .update({
        status: 'failed',
        error_message: message,
      })
      .eq('id', queuePost.id)

    return { id: queuePost.id, status: 'failed', error: message }
  }
}

export async function processDueSocialQueue(limit = 5) {
  const admin = getAdminClient()
  const now = new Date()
  const nowIso = now.toISOString()
  const previewHorizonIso = new Date(now.getTime() + PREVIEW_LEAD_MINUTES * 60_000).toISOString()

  // 1. Publica os posts cujo horário já chegou
  const { data: duePosts, error } = await admin
    .from('social_posts_queue')
    .select('id')
    .eq('status', 'pending')
    .lte('scheduled_for', nowIso)
    .order('scheduled_for', { ascending: true })
    .limit(limit)

  if (error) {
    throw new Error(`Erro ao consultar fila: ${error.message}`)
  }

  const results = []
  for (const row of duePosts ?? []) {
    results.push(await processQueueItem(row.id))
  }

  // 2. Pré-gera a imagem dos posts agendados nos próximos 30 minutos para pré-visualização
  const { data: upcomingPosts } = await admin
    .from('social_posts_queue')
    .select('id')
    .eq('status', 'pending')
    .is('image_url', null)
    .gt('scheduled_for', nowIso)
    .lte('scheduled_for', previewHorizonIso)
    .order('scheduled_for', { ascending: true })
    .limit(3)

  for (const row of upcomingPosts ?? []) {
    results.push(await pregeneratePostImage(row.id, false))
  }

  return results
}