import type { SupabaseClient } from '@supabase/supabase-js'
import { GoogleGenAI } from '@google/genai'
import { formatBrandDnaContext, type BrandDna } from '@/lib/brand/dna'
import { getSherpaSpecialist, type SherpaSpecialist } from '@/lib/ai/sherpas'

export type AutopilotRule = {
  id: string
  user_id: string
  platform: 'instagram' | 'facebook'
  sherpa_id?: string | null
  theme: string
  visual_style: string | null
  model_id: string
  aspect_ratio: string
  start_hour: number
  end_hour: number
  interval_hours: number
  is_active: boolean
  last_generated_date: string | null
  created_at: string
}

type GeneratedPostItem = {
  caption: string
  visual_prompt: string
}

function getBrazilDateParts(offsetDays = 0) {
  const target = new Date(Date.now() + offsetDays * 86_400_000)
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hour12: false,
  })
  const parts = formatter.formatToParts(target)
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '00'
  const dateStr = `${get('year')}-${get('month')}-${get('day')}`
  const currentHour = Number(get('hour'))
  return { dateStr, currentHour }
}

function buildScheduledSlots(rule: AutopilotRule, dateStr: string, minHourExclusive: number | null): string[] {
  const slots: string[] = []
  const step = Math.max(1, rule.interval_hours || 1)
  const start = Math.max(0, Math.min(23, rule.start_hour))
  const end = Math.max(start, Math.min(23, rule.end_hour))

  for (let hour = start; hour <= end; hour += step) {
    if (minHourExclusive !== null && hour <= minHourExclusive) continue
    const hh = String(hour).padStart(2, '0')
    slots.push(`${dateStr}T${hh}:00:00-03:00`)
  }
  return slots
}

function extractPostsFromRawText(rawText: string): GeneratedPostItem[] {
  const cleaned = rawText.replace(/```json|```/gi, '').trim()

  let parsed: unknown
  const arrStart = cleaned.indexOf('[')
  const arrEnd = cleaned.lastIndexOf(']')
  const objStart = cleaned.indexOf('{')
  const objEnd = cleaned.lastIndexOf('}')

  if (arrStart !== -1 && arrEnd > arrStart && (objStart === -1 || arrStart < objStart)) {
    parsed = JSON.parse(cleaned.slice(arrStart, arrEnd + 1))
  } else if (objStart !== -1 && objEnd > objStart) {
    parsed = JSON.parse(cleaned.slice(objStart, objEnd + 1))
  } else {
    throw new Error('A IA não retornou uma estrutura JSON reconhecível.')
  }

  const list = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === 'object' && 'posts' in parsed && Array.isArray((parsed as { posts: unknown }).posts)
      ? (parsed as { posts: unknown[] }).posts
      : []

  return list
    .filter(
      (item): item is { caption: string; visual_prompt: string } =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as { caption?: unknown }).caption === 'string' &&
        typeof (item as { visual_prompt?: unknown }).visual_prompt === 'string'
    )
    .map((item) => ({
      caption: item.caption.trim(),
      visual_prompt: item.visual_prompt.trim(),
    }))
    .filter((item) => item.caption.length > 0 && item.visual_prompt.length > 0)
}

async function generateBatchPosts(
  theme: string,
  visualStyle: string | null,
  count: number,
  specialist: SherpaSpecialist,
  brandDna?: Partial<BrandDna> | null
): Promise<GeneratedPostItem[]> {
  const styleHint =
    visualStyle?.trim() ||
    brandDna?.visual_direction?.trim() ||
    specialist.defaultVisualDirection

  const brandContext = formatBrandDnaContext(brandDna)

  const prompt = `${specialist.publisherCopyRules}

Crie exatamente ${count} ideias distintas e complementares de posts para Instagram/Facebook sobre o tema: "${theme}".${brandContext}

Responda APENAS com um array JSON válido (sem markdown, sem texto antes ou depois) neste formato exato:
[
  {
    "caption": "legenda persuasiva em português seguindo rigorosamente as regras do ${specialist.name} e o DNA da Marca (se informado)",
    "visual_prompt": "detailed visual prompt in English in the style: ${styleHint}"
  }
]`

  const errors: string[] = []
  const geminiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY

  if (geminiKey) {
    const ai = new GoogleGenAI({ apiKey: geminiKey })
    for (const modelName of ['gemini-2.5-flash', 'gemini-2.0-flash']) {
      try {
        const response = await ai.models.generateContent({
          model: modelName,
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
            temperature: 0.8,
          },
        })

        if (response.text) {
          const items = extractPostsFromRawText(response.text)
          if (items.length > 0) return items
        }
      } catch (err) {
        errors.push(`${modelName}: ${err instanceof Error ? err.message : String(err)}`)
      }
    }
  }

  const openRouterKey = process.env.OPENROUTER_API_KEY
  if (openRouterKey) {
    const paidModels = Array.from(
      new Set(
        [
          process.env.OPENROUTER_TEXT_MODEL,
          'openai/gpt-4o-mini',
          'openrouter/auto',
        ].filter((m): m is string => Boolean(m))
      )
    )

    for (const orModel of paidModels) {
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
            messages: [{ role: 'user', content: prompt }],
            temperature: 0.7,
          }),
          cache: 'no-store',
        })

        const data = await res.json()
        if (!res.ok || data?.error) {
          const detail = data?.error?.metadata?.raw || data?.error?.message || `HTTP ${res.status}`
          errors.push(`${orModel}: ${detail}`)
          continue
        }

        const content = data?.choices?.[0]?.message?.content ?? ''
        const items = extractPostsFromRawText(content)
        if (items.length > 0) return items
      } catch (err) {
        errors.push(`${orModel}: ${err instanceof Error ? err.message : String(err)}`)
      }
    }
  }

  throw new Error(errors.join(' | ') || 'Nenhuma chave de IA configurada.')
}

export async function generateQueueForRule(
  supabase: SupabaseClient,
  rule: AutopilotRule,
  options: { targetOffsetDays?: number; onlyFutureHoursToday?: boolean } = {}
) {
  const offset = options.targetOffsetDays ?? 0
  const { dateStr, currentHour } = getBrazilDateParts(offset)

  if (rule.last_generated_date === dateStr) {
    return { created: 0, dateStr }
  }

  const minHour = offset === 0 && options.onlyFutureHoursToday !== false ? currentHour : null
  const slots = buildScheduledSlots(rule, dateStr, minHour)

  if (!slots.length) {
    await supabase.from('social_autopilot_rules').update({ last_generated_date: dateStr }).eq('id', rule.id)
    return { created: 0, dateStr }
  }

  const specialist = getSherpaSpecialist(rule.sherpa_id)

  // Carrega o DNA da Marca do usuário para orientar legendas e direção visual do Piloto Automático
  const { data: brandDna } = await supabase
    .from('brand_dna')
    .select('*')
    .eq('user_id', rule.user_id)
    .maybeSingle()

  const generated = await generateBatchPosts(
    rule.theme,
    rule.visual_style,
    slots.length,
    specialist,
    brandDna as Partial<BrandDna> | null
  )
  if (!generated.length) {
    throw new Error('Nenhum conteúdo foi gerado para os horários selecionados.')
  }

  const rows = slots.map((scheduledFor, idx) => {
    const item = generated[idx % generated.length]
    return {
      user_id: rule.user_id,
      platform: rule.platform,
      sherpa_id: specialist.id,
      visual_prompt: item.visual_prompt,
      caption: item.caption,
      model_id: rule.model_id || specialist.recommendedModelId,
      aspect_ratio: rule.aspect_ratio || '4:5',
      scheduled_for: new Date(scheduledFor).toISOString(),
      status: 'pending',
    }
  })

  const { error: insertError } = await supabase.from('social_posts_queue').insert(rows)
  if (insertError) throw new Error(insertError.message)

  await supabase.from('social_autopilot_rules').update({ last_generated_date: dateStr }).eq('id', rule.id)

  return { created: rows.length, dateStr }
}