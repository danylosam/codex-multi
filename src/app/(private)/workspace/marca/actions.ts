'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { generateSherpaReply } from '@/lib/ai/sherpa-service'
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
      return { error: 'Cole a bio do Instagram, descrição do site ou um resumo do seu negócio (mínimo 20 caracteres).' }
    }

    const prompt = `Analise a descrição abaixo de um negócio/perfil e extraia o DNA da Marca em JSON válido (sem markdown, sem blocos \`\`\`, apenas o objeto JSON puro) com exatamente estas chaves em português:
{
  "brand_name": "Nome da marca ou @perfil",
  "niche": "Nicho e subnicho de atuação",
  "offer_summary": "O que vende, principais produtos/serviços, ticket/posicionamento e diferenciais",
  "target_audience": "Quem é o cliente ideal (perfil demográfico e comportamental)",
  "pain_points": "Principais dores, objeções e desejos desse público",
  "tone_of_voice": "Tom de voz recomendado (ex: direto, didático, provocativo, acolhedor, técnico)",
  "visual_direction": "Direção estética, cores e estilo de imagem recomendados em inglês/português para geração visual",
  "forbidden_words": "Clichês ou termos que essa marca deve evitar"
}

Texto base do cliente:
"""
${cleanSource}
"""`

    const result = await generateSherpaReply('social-copywriter', [{ role: 'user', content: prompt }])
    if ('error' in result) {
      return { error: result.error }
    }

    const rawJson = result.reply
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim()

    const parsed = JSON.parse(rawJson) as Partial<BrandDna>
    return { dna: parsed }
  } catch (err) {
    return {
      error:
        err instanceof Error
          ? `Não foi possível interpretar o resumo: ${err.message}`
          : 'Falha ao extrair DNA da Marca com o Sherpa.',
    }
  }
}