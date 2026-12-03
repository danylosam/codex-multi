import type { SupabaseClient } from '@supabase/supabase-js'
import { GoogleGenAI, Type } from '@google/genai'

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

  // Tenta extrair array [...] ou objeto {"posts": [...]}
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

async function generateBatchPosts(theme: string, visualStyle: string | null, count: number): Promise<GeneratedPostItem[]> {
  const styleHint = visualStyle?.trim() || 'Minimalist 3D futuristic dark glass aesthetic, clean editorial lighting, 4k'
  const prompt = `Crie exatamente ${count} ideias distintas e complementares de posts para Instagram/Facebook sobre o tema: "${theme}".
Cada item deve ter:
- "caption": legenda persuasiva em português com gancho forte, conteúdo prático e 3 hashtags relevantes.
- "visual_prompt": prompt visual detalhado em inglês descrevendo a imagem no estilo: ${styleHint}.`

  const geminiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY
  if (geminiKey) {
    try {
      const ai = new GoogleGenAI({ apiKey: geminiKey })
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
          systemInstruction: 'Você é um gerador estruturado de conteúdo. Retorne exclusivamente JSON válido conforme o schema.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                caption: { type: Type.STRING },
                visual_prompt: { type: Type.STRING },
              },
              required: ['caption', 'visual_prompt'],
            },
          },
          temperature: 0.8,
        },
      })

      if (response.text) {
        const items = extractPostsFromRawText(response.text)
        if (items.length > 0) return items
      }
    } catch {
      // Continua para o fallback OpenRouter
    }
  }

  const openRouterKey = process.env.OPENROUTER_API_KEY
  if (!openRouterKey) {
    throw new Error('Nenhuma chave de IA disponível (GEMINI_API_KEY ou OPENROUTER_API_KEY) para gerar o lote.')
  }

  const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${openRouterKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': process.env.NEXT_PUBLIC_APP_URL || 'https://codex-multi-two.vercel.app',
      'X-Title': 'MultiAgentes Studio',
    },
    body: JSON.stringify({
      model: 'google/gemma-4-31b-it:free',
      messages: [
        {
          role: 'system',
          content: 'Responda APENAS com um objeto JSON válido no formato {"posts":[{"caption":"...","visual_prompt":"..."}]}. Não escreva nenhuma explicação fora do JSON.',
        },
        { role: 'user', content: prompt },
      ],
      temperature: 0.7,
    }),
    cache: 'no-store',
  })

  const data = await res.json()
  if (!res.ok) {
    throw new Error(data?.error?.message || `OpenRouter retornou HTTP ${res.status}`)
  }

  const content = data?.choices?.[0]?.message?.content ?? ''
  const items = extractPostsFromRawText(content)
  if (!items.length) {
    throw new Error('A IA não retornou uma lista JSON válida.')
  }

  return items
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
      visual_prompt: item.visual_prompt,
      caption: item.caption,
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