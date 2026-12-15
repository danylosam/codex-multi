import 'server-only'

import { GoogleGenAI } from '@google/genai'
import { getSherpaSpecialist } from './sherpas'
import { formatBrandDnaContext, type BrandDna } from '@/lib/brand/dna'

/**
 * Converte um briefing/prompt em português ou texto simples em uma direção de arte
 * fotográfica/publicitária precisa em inglês, eliminando alucinações e textos borrados.
 */
export async function buildAntiHallucinationVisualPrompt(params: {
  rawPrompt: string
  caption?: string
  sherpaId?: string | null
  modelId?: string | null
  brandDna?: Partial<BrandDna> | null
}): Promise<string> {
  const cleanRaw = params.rawPrompt.trim()
  if (!cleanRaw) {
    return 'Clean minimalist editorial studio photography, soft natural directional lighting, high-end commercial aesthetic, sharp focus, 8k resolution, no text, no watermarks'
  }

  const specialist = getSherpaSpecialist(params.sherpaId)
  const brandContext = formatBrandDnaContext(params.brandDna)
  const allowsShortHeadline =
    params.modelId === 'gpt-image' &&
    /(flyer|banner|headline|título|titulo|oferta|desconto|promo|cupom|off)/i.test(
      `${cleanRaw} ${params.caption ?? ''}`
    )

  const textRule = allowsShortHeadline
    ? 'If text is explicitly requested, include AT MOST 2 to 4 ultra-clean Portuguese words in bold modern sans-serif typography with high contrast. Never generate paragraphs or small unreadable text.'
    : 'CRITICAL NEGATIVE RULE: Strictly NO text, NO letters, NO numbers, NO labels, NO logos, NO watermarks, NO UI screenshots inside the image. Pure visual photography/illustration only.'

  const systemInstruction = `You are an elite Commercial Art Director and AI Prompt Engineer.
Transform the user's post idea into a crystal-clear, photorealistic, anti-hallucination image generation prompt in ENGLISH (max 95 words).

RULES:
1. Describe concrete physical subjects, materials, lighting (e.g., soft studio rim light, golden hour window light), camera framing (e.g., 50mm lens, shallow depth of field, clean rule-of-thirds composition), and color palette.
2. Eliminate abstract buzzwords ("amazing", "success", "marketing", "viral") and replace them with tangible visual scenes.
3. Align with the specialist direction: ${specialist.defaultVisualDirection}.
4. ${textRule}
5. Output ONLY the final English visual prompt, with zero explanations or quotes.`

  const userMessage = `Visual idea: "${cleanRaw}"
${params.caption ? `Post caption context: "${params.caption.slice(0, 400)}"` : ''}
${brandContext}`

  const geminiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY
  if (geminiKey) {
    try {
      const ai = new GoogleGenAI({ apiKey: geminiKey })
      const res = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: userMessage,
        config: {
          systemInstruction,
          temperature: 0.4,
          maxOutputTokens: 220,
        },
      })
      const engineered = res.text?.trim()
      if (engineered && engineered.length > 20) return engineered
    } catch {
      // Fallback para OpenRouter abaixo
    }
  }

  const openRouterKey = process.env.OPENROUTER_API_KEY
  if (openRouterKey) {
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
          model: process.env.OPENROUTER_TEXT_MODEL || 'openai/gpt-4o-mini',
          temperature: 0.4,
          max_tokens: 220,
          messages: [
            { role: 'system', content: systemInstruction },
            { role: 'user', content: userMessage },
          ],
        }),
        cache: 'no-store',
      })
      const json = await res.json()
      const engineered = json?.choices?.[0]?.message?.content?.trim()
      if (res.ok && engineered && engineered.length > 20) return engineered
    } catch {
      // Fallback seguro local
    }
  }

  return `${cleanRaw}. ${specialist.defaultVisualDirection}. Commercial studio lighting, sharp focus, clean composition, ${
    allowsShortHeadline ? 'minimal clean headline only' : 'strictly no text, no letters, no watermarks'
  }`
}