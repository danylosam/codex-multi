import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { resolveAspectHint, resolveImageModel } from '@/lib/ai/models'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

export async function POST(request: Request) {
  const authHeader = request.headers.get('x-automation-secret')
  if (!process.env.AUTOMATION_SECRET_KEY || authHeader !== process.env.AUTOMATION_SECRET_KEY) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
  }

  const openRouterKey = process.env.OPENROUTER_API_KEY
  if (!openRouterKey) {
    return NextResponse.json({ error: 'OPENROUTER_API_KEY não configurada' }, { status: 500 })
  }

  const body = await request.json().catch(() => null)
  const postId = String(body?.post_id ?? '').trim()
  const visualPrompt = String(body?.visual_prompt ?? '').trim()
  const modelId = String(body?.model_id ?? 'auto').trim()
  const aspectRatio = String(body?.aspect_ratio ?? '4:5').trim()

  if (!postId || !visualPrompt) {
    return NextResponse.json({ error: 'post_id e visual_prompt são obrigatórios' }, { status: 400 })
  }

  const selectedModel = resolveImageModel(modelId, visualPrompt)
  const aspectHint = resolveAspectHint(aspectRatio)

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  const orResponse = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${openRouterKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': process.env.NEXT_PUBLIC_APP_URL || 'https://codex-multi-two.vercel.app',
      'X-Title': 'Workspace IA Publisher',
    },
    body: JSON.stringify({
      model: selectedModel.openRouterId,
      messages: [
        {
          role: 'user',
          content: `${visualPrompt}. High precision commercial editorial visual, no watermarks, clean composition, ${aspectHint}.`,
        },
      ],
      modalities: ['image', 'text'],
    }),
  })

  if (!orResponse.ok) {
    const errText = await orResponse.text()
    return NextResponse.json({ error: `OpenRouter (${selectedModel.name}) falhou: ${errText}` }, { status: 502 })
  }

  const orData = await orResponse.json()
  const message = orData?.choices?.[0]?.message
  const imageDataUrl: string | undefined =
    message?.images?.[0]?.image_url?.url ||
    message?.images?.[0]?.url

  if (!imageDataUrl || !imageDataUrl.startsWith('data:image/')) {
    return NextResponse.json(
      { error: 'O modelo não retornou uma imagem válida.', raw: message },
      { status: 502 }
    )
  }

  const match = imageDataUrl.match(/^data:(image\/\w+);base64,(.+)$/)
  if (!match) {
    return NextResponse.json({ error: 'Formato base64 inválido' }, { status: 500 })
  }

  const mimeType = match[1]
  const base64Data = match[2]
  const extension = mimeType === 'image/jpeg' ? 'jpg' : mimeType === 'image/webp' ? 'webp' : 'png'
  const buffer = Buffer.from(base64Data, 'base64')
  const filePath = `${postId}.${extension}`

  const { error: uploadError } = await supabase.storage
    .from('social-assets')
    .upload(filePath, buffer, { contentType: mimeType, upsert: true })

  if (uploadError) {
    return NextResponse.json({ error: `Erro no Storage: ${uploadError.message}` }, { status: 500 })
  }

  const { data: publicUrlData } = supabase.storage.from('social-assets').getPublicUrl(filePath)
  const imageUrl = publicUrlData.publicUrl

  await supabase
    .from('social_posts_queue')
    .update({ image_url: imageUrl })
    .eq('id', postId)

  return NextResponse.json({
    ok: true,
    post_id: postId,
    image_url: imageUrl,
    model_used: selectedModel.id,
    openrouter_model: selectedModel.openRouterId,
    credits_cost: selectedModel.credits,
  })
}