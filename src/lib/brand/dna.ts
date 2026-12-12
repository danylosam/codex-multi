export type BrandDna = {
  user_id?: string
  brand_name: string
  niche: string
  offer_summary: string
  target_audience: string
  pain_points: string
  tone_of_voice: string
  visual_direction: string
  forbidden_words: string
  updated_at?: string
}

export const EMPTY_BRAND_DNA: BrandDna = {
  brand_name: "",
  niche: "",
  offer_summary: "",
  target_audience: "",
  pain_points: "",
  tone_of_voice: "",
  visual_direction: "",
  forbidden_words: "",
}

export function formatBrandDnaContext(dna?: Partial<BrandDna> | null): string {
  if (!dna) return ""

  const lines = [
    dna.brand_name ? `- Marca / Perfil: ${dna.brand_name}` : "",
    dna.niche ? `- Nicho / Segmento: ${dna.niche}` : "",
    dna.offer_summary ? `- Oferta Principal & Diferenciais: ${dna.offer_summary}` : "",
    dna.target_audience ? `- Público-Alvo Ideal: ${dna.target_audience}` : "",
    dna.pain_points ? `- Dores & Desejos do Público: ${dna.pain_points}` : "",
    dna.tone_of_voice ? `- Tom de Voz & Personalidade: ${dna.tone_of_voice}` : "",
    dna.visual_direction ? `- Direção Visual & Paleta: ${dna.visual_direction}` : "",
    dna.forbidden_words ? `- Termos / Abordagens Proibidas: ${dna.forbidden_words}` : "",
  ].filter(Boolean)

  if (lines.length === 0) return ""

  return `\n\n[DNA DA MARCA DO CLIENTE — SIGA RIGOROSAMENTE]\n${lines.join("\n")}`
}
