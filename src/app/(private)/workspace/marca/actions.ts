'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { createClient as createSupabaseAdmin } from '@supabase/supabase-js'

function getAdminClient() {
  return createSupabaseAdmin(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}

export async function saveBrandIntelligence(payload: Record<string, string>) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Sessão expirada. Faça login novamente.' }

  const admin = getAdminClient()

  const { error } = await admin.from('brand_dna').upsert(
    {
      user_id: user.id,
      ...payload,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' }
  )

  if (error) return { error: error.message }
  revalidatePath('/workspace/marca')
  return { ok: true }
}

export type SherpaExtractedField = {
  value: string
  status: 'declared' | 'inferred'
}

export type SherpaExtractionResult = {
  brand_name?: SherpaExtractedField
  segment?: SherpaExtractedField
  tagline?: SherpaExtractedField
  target_audience?: SherpaExtractedField
  pain_points?: SherpaExtractedField
  tone_of_voice?: SherpaExtractedField
  positioning?: SherpaExtractedField
  differentiators?: SherpaExtractedField
  permanent_arguments?: SherpaExtractedField
}

export async function extractBrandDnaWithSherpa(sourceText: string) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Sessão expirada. Faça login novamente.' }

  const openRouterKey = process.env.OPENROUTER_API_KEY
  if (!openRouterKey) return { error: 'OPENROUTER_API_KEY não configurada.' }

  const clean = sourceText.trim()
  if (clean.length < 15) {
    return {
      error:
        'Cole um texto, bio do Instagram ou descrição da empresa com pelo menos 15 caracteres.',
    }
  }

  const systemPrompt = `Você é o Sherpa, consultor sênior de estratégia de marca.
Analise o texto fornecido pelo cliente e extraia as informações nas dimensões do DNA da Marca.

REGRA CRÍTICA:
Para cada campo identificado, indique o "status":
- "declared": quando a informação foi EXPLICITAMENTE dita pelo cliente no texto.
- "inferred": quando você deduziu/sugeriu com base no contexto (ex.: público provável, dores típicas do nicho, tom recomendado).

NÃO invente fatos específicos (como preços ou endereços) que não estejam no texto. Se não houver base para um campo, omita-o.

Responda EXCLUSIVAMENTE em JSON válido neste formato:
{
  "brand_name": { "value": "...", "status": "declared" },
  "segment": { "value": "...", "status": "declared" },
  "tagline": { "value": "...", "status": "inferred" },
  "target_audience": { "value": "...", "status": "inferred" },
  "pain_points": { "value": "...", "status": "inferred" },
  "tone_of_voice": { "value": "...", "status": "inferred" },
  "positioning": { "value": "...", "status": "inferred" },
  "differentiators": { "value": "...", "status": "declared" },
  "permanent_arguments": { "value": "...", "status": "declared" }
}`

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
        temperature: 0.4,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `Informações da empresa:\n${clean}` },
        ],
      }),
      cache: 'no-store',
    })

    const json = await res.json()
    const raw = json?.choices?.[0]?.message?.content?.trim()
    if (!res.ok || !raw) throw new Error(json?.error?.message || `HTTP ${res.status}`)

    const cleaned = raw.replace(/```json|```/gi, '').trim()
    const start = cleaned.indexOf('{')
    const end = cleaned.lastIndexOf('}')
    if (start === -1 || end <= start) throw new Error('A IA não retornou um JSON válido.')

    const extracted = JSON.parse(cleaned.slice(start, end + 1)) as SherpaExtractionResult
    return { extracted }
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : 'Falha ao analisar informações com o Sherpa.',
    }
  }
}