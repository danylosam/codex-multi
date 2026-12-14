'use server'

import { revalidatePath } from 'next/cache'
import { GoogleGenAI } from '@google/genai'
import { createClient } from '@/lib/supabase/server'
import { formatBrandDnaContext, type BrandDna } from '@/lib/brand/dna'
import { getSherpaSpecialist } from '@/lib/ai/sherpas'

type SprintPost = {
  day: number
  angle: string
  caption: string
  visual_prompt: string
}

function parseSprintJson(rawText: string): SprintPost[] {
  const cleaned = rawText.replace(/```json|```/gi, '').trim()
  const start = cleaned.indexOf('[')
  const end = cleaned.lastIndexOf(']')
  if (start === -1 || end <= start) {
    throw new Error('A IA não retornou uma sequência válida de campanha.')
  }
  const parsed = JSON.parse(cleaned.slice(start, end + 1)) as unknown[]
  return parsed
    .filter(
      (item): item is SprintPost =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as SprintPost).caption === 'string' &&
        typeof (item as SprintPost).visual_prompt === 'string'
    )
    .map((item, idx) => ({
      day: Number(item.day) || idx + 1,
      angle: String(item.angle || `Dia ${idx + 1}`),
      caption: item.caption.trim(),
      visual_prompt: item.visual_prompt.trim(),
    }))
}

export async function generateCampaignSprint(formData: FormData) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Sessão expirada. Faça login novamente.' }

  const goal = String(formData.get('goal') ?? '').trim()
  const sherpaId = getSherpaSpecialist(String(formData.get('sherpa_id') ?? 'copywriter')).id
  const modelId = String(formData.get('model_id') ?? 'gpt-image').trim()
  const aspectRatio = String(formData.get('aspect_ratio') ?? '4:5').trim()
  const platform = String(formData.get('platform') ?? 'instagram').trim()
  const daysCount = Math.max(3, Math.min(7, Number(formData.get('days_count') ?? 5)))
  const startDate = String(formData.get('start_date') ?? '').trim()
  const postHour = String(formData.get('post_hour') ?? '10:00').trim()

  if (goal.length < 8) {
    return { error: 'Descreva o tema ou objetivo da campanha com pelo menos 8 caracteres.' }
  }
  if (!startDate) {
    return { error: 'Escolha a data de início da campanha.' }
  }

  const specialist = getSherpaSpecialist(sherpaId)
  const { data: dna } = await supabase
    .from('brand_dna')
    .select('*')
    .eq('user_id', user.id)
    .maybeSingle()

  const brandDna = dna as Partial<BrandDna> | null
  const brandContext = formatBrandDnaContext(brandDna)
  const visualStyle = brandDna?.visual_direction?.trim() || specialist.defaultVisualDirection

  const prompt = `${specialist.publisherCopyRules}

MISSÃO DE CAMPANHA MULTI-DIAS:
Crie uma sequência narrativa encadeada de exatamente ${daysCount} posts consecutivos (1 por dia) para ${platform} sobre o objetivo: "${goal}".${brandContext}

Cada dia deve evoluir a consciência do seguidor de forma estratégica (ex.: Dia 1: Gancho & Problema -> Dias intermediários: Mecanismo, Prova, Quebra de Objeção -> Último dia: Chamada Principal).

Responda APENAS com um array JSON válido (sem markdown, sem texto antes ou depois) neste formato exato:
[
  {
    "day": 1,
    "angle": "Título curto da etapa estratégica do dia",
    "caption": "legenda completa em português pronta para publicar seguindo o ${specialist.name} e o DNA da Marca",
    "visual_prompt": "detailed visual prompt in English matching this specific post and the visual style: ${visualStyle}"
  }
]`

  let items: SprintPost[] = []
  const errors: string[] = []
  const geminiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY

  if (geminiKey) {
    const ai = new GoogleGenAI({ apiKey: geminiKey })
    for (const modelName of ['gemini-2.5-flash', 'gemini-2.0-flash']) {
      try {
        const res = await ai.models.generateContent({
          model: modelName,
          contents: prompt,
          config: { responseMimeType: 'application/json', temperature: 0.8 },
        })
        if (res.text) {
          items = parseSprintJson(res.text)
          if (items.length > 0) break
        }
      } catch (err) {
        errors.push(`${modelName}: ${err instanceof Error ? err.message : String(err)}`)
      }
    }
  }

  if (items.length === 0 && process.env.OPENROUTER_API_KEY) {
    const models = Array.from(
      new Set([process.env.OPENROUTER_TEXT_MODEL, 'openai/gpt-4o-mini', 'openrouter/auto'].filter(Boolean) as string[])
    )
    for (const m of models) {
      try {
        const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': process.env.NEXT_PUBLIC_APP_URL || 'https://codex-multi-two.vercel.app',
            'X-Title': 'MultiAgentes Studio',
          },
          body: JSON.stringify({
            model: m,
            messages: [{ role: 'user', content: prompt }],
            temperature: 0.75,
          }),
          cache: 'no-store',
        })
        const json = await res.json()
        const content = json?.choices?.[0]?.message?.content ?? ''
        if (res.ok && content) {
          items = parseSprintJson(content)
          if (items.length > 0) break
        }
      } catch (err) {
        errors.push(`${m}: ${err instanceof Error ? err.message : String(err)}`)
      }
    }
  }

  if (items.length === 0) {
    return { error: errors.join(' | ') || 'Não foi possível gerar a campanha.' }
  }

  const baseDate = new Date(`${startDate}T${postHour}:00-03:00`)
  if (!Number.isFinite(baseDate.getTime())) {
    return { error: 'Data ou horário inicial inválido.' }
  }

  const rows = Array.from({ length: daysCount }, (_, idx) => {
    const item = items[idx % items.length]
    const scheduledDate = new Date(baseDate.getTime() + idx * 86_400_000)
    if (scheduledDate.getTime() <= Date.now()) {
      scheduledDate.setTime(Date.now() + (idx + 1) * 600_000)
    }
    return {
      user_id: user.id,
      platform: platform === 'facebook' ? 'facebook' : 'instagram',
      sherpa_id: specialist.id,
      visual_prompt: item.visual_prompt,
      caption: item.caption,
      model_id: modelId,
      aspect_ratio: aspectRatio,
      scheduled_for: scheduledDate.toISOString(),
      status: 'pending',
    }
  })

  const { error: insertError } = await supabase.from('social_posts_queue').insert(rows)
  if (insertError) {
    return { error: `Erro ao agendar campanha na esteira: ${insertError.message}` }
  }
  
  revalidatePath('/workspace/publisher')
  revalidatePath('/workspace/campanhas')
  return { ok: true, created: rows.length }
}
