import type { SupabaseClient } from '@supabase/supabase-js'
import { generateSherpaReply } from '@/lib/ai/sherpa-service'

export type AutopilotRule = {
  id: string
  user_id: string
  platform: 'instagram' | 'facebook'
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

async function generateBatchPosts(theme: string, visualStyle: string | null, count: number) {
  const styleHint = visualStyle?.trim() || 'Minimalist 3D futuristic dark glass aesthetic, clean editorial lighting, 4k'
  const prompt = `Crie exatamente ${count} ideias distintas e complementares de posts para Instagram sobre o tema: "${theme}".
Responda APENAS com um array JSON válido no formato:
[
  {
    "caption": "legenda persuasiva em português com gancho forte, conteúdo prático e 3 hashtags",
    "visual_prompt": "detailed visual prompt in English in the style: ${styleHint}"
  }
]`

  const apiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY)
  if (apiKey) {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.8,
          },
        }),
      }
    )

    if (res.ok) {
      const data = await res.json()
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '[]'
      const parsed = JSON.parse(text) as Array<{ caption?: string; visual_prompt?: string }>
      const valid = parsed.filter((item) => item.caption && item.visual_prompt)
      if (valid.length > 0) return valid
    }
  }

  const result = await generateSherpaReply('social-copywriter', [{ role: 'user', content: prompt }])
  if ('error' in result) throw new Error(result.error)

  const raw = result.reply.replace(/```json|```/gi, '').trim()
  const jsonStart = raw.indexOf('[')
  const jsonEnd = raw.lastIndexOf(']')
  if (jsonStart === -1 || jsonEnd === -1) {
    throw new Error('A IA não retornou uma lista JSON válida.')
  }

  const parsed = JSON.parse(raw.slice(jsonStart, jsonEnd + 1)) as Array<{ caption?: string; visual_prompt?: string }>
  return parsed.filter((item) => item.caption && item.visual_prompt)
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

  const generated = await generateBatchPosts(rule.theme, rule.visual_style, slots.length)
  if (!generated.length) {
    throw new Error('Nenhum conteúdo foi gerado para os horários selecionados.')
  }

  const rows = slots.map((scheduledFor, idx) => {
    const item = generated[idx % generated.length]
    return {
      user_id: rule.user_id,
      platform: rule.platform,
      visual_prompt: item.visual_prompt!.trim(),
      caption: item.caption!.trim(),
      model_id: rule.model_id || 'auto',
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