'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import type { BrandDna } from '@/lib/brand/dna'

async function getUser() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Sessão expirada. Faça login novamente.')
  return { supabase, user }
}

export async function saveBrandDna(formData: FormData) {
  try {
    const { supabase, user } = await getUser()

    const payload: BrandDna = {
      user_id: user.id,
      brand_name: String(formData.get('brand_name') ?? '').trim().slice(0, 140),
      niche: String(formData.get('niche') ?? '').trim().slice(0, 200),
      offer_summary: String(formData.get('offer_summary') ?? '').trim().slice(0, 1200),
      target_audience: String(formData.get('target_audience') ?? '').trim().slice(0, 800),
      pain_points: String(formData.get('pain_points') ?? '').trim().slice(0, 800),
      tone_of_voice: String(formData.get('tone_of_voice') ?? '').trim().slice(0, 600),
      visual_direction: String(formData.get('visual_direction') ?? '').trim().slice(0, 800),
      forbidden_words: String(formData.get('forbidden_words') ?? '').trim().slice(0, 500),
      updated_at: new Date().toISOString(),
    }

    if (!payload.brand_name || !payload.offer_summary) {
      return { error: 'Preencha pelo menos o Nome da Marca e a Oferta Principal.' }
    }

    const { error } = await supabase
      .from('brand_dna')
      .upsert(payload, { onConflict: 'user_id' })

    if (error) {
      return { error: `Erro ao salvar DNA da Marca: ${error.message}` }
    }

    revalidatePath('/workspace/marca')
    revalidatePath('/workspace/publisher')
    return { ok: true }
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Erro interno ao salvar DNA da Marca.' }
  }
}

export async function extractBrandDnaWithSherpa(rawSource: string) {
  try {
    await getUser()
    const cleanSource = rawSource.trim().slice(0, 4000)
    if (cleanSource.length < 20) {
      return {
        error:
          'Cole a bio do Instagram, descrição do site ou um resumo do seu negócio (mínimo 20 caracteres).',
      }
    }

    const openRouterKey = process.env.OPENROUTER_API_KEY
    if (!openRouterKey) {
      return { error: 'OPENROUTER_API_KEY não configurada no servidor.' }
    }

    const candidateModels = Array.from(
      new Set(
        [
          process.env.OPENROUTER_TEXT_MODEL,
          process.env.OPENROUTER_MODEL,
          'openai/gpt-4o-mini',
          'openrouter/auto',
        ].filter(Boolean) as string[]
      )
    )

    let data: any = null
    let lastError = ''

    for (const candidateModel of candidateModels) {
      const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${openRouterKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': process.env.NEXT_PUBLIC_APP_URL || 'https://codex-multi-two.vercel.app',
          'X-Title': 'MultiAgentes Studio',
        },
        body: JSON.stringify({
          model: candidateModel,
          temperature: 0.4,
          messages: [
            {
              role: 'system',
              content:
                'Você é um estrategista sênior de branding e marketing digital. Responda EXCLUSIVAMENTE com um objeto JSON válido contendo as 8 chaves solicitadas, sem markdown e sem texto adicional.',
            },
            {
              role: 'user',
              content: `Analise a descrição abaixo de um negócio/perfil e extraia o DNA da Marca em JSON válido com exatamente estas 8 chaves:
{
  "brand_name": "Nome da marca ou @perfil",
  "niche": "Nicho e subnicho de atuação",
  "offer_summary": "O que vende, principais produtos/serviços e diferenciais competitivos",
  "target_audience": "Quem é o cliente ideal (perfil demográfico e comportamental)",
  "pain_points": "Principais dores, objeções e desejos desse público",
  "tone_of_voice": "Tom de voz recomendado para legendas e comunicação",
  "visual_direction": "Direção estética, paleta de cores e estilo visual recomendados para imagens",
  "forbidden_words": "Clichês ou termos que essa marca deve evitar"
}

Texto base do cliente:
"""
${cleanSource}
"""`,
            },
          ],
        }),
        cache: 'no-store',
      })

      const json = await res.json()
      if (res.ok && !json?.error) {
        data = json
        break
      }
      lastError = json?.error?.message || `Falha na API de IA (${res.status})`
    }

    if (!data) {
      return { error: lastError || 'Nenhum modelo de IA respondeu na OpenRouter.' }
    }

    const content: string = data?.choices?.[0]?.message?.content ?? ''
    const firstBrace = content.indexOf('{')
    const lastBrace = content.lastIndexOf('}')

    if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
      return { error: 'A IA não retornou uma estrutura válida. Tente novamente.' }
    }

    const parsed = JSON.parse(content.slice(firstBrace, lastBrace + 1)) as Partial<BrandDna>
    return { dna: parsed }
  } catch (err) {
    return {
      error:
        err instanceof Error
          ? `Não foi possível extrair o DNA: ${err.message}`
          : 'Falha ao extrair DNA da Marca.',
    }
  }
}