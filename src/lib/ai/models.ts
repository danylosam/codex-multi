export type ImageModelOption = {
  id: string
  openRouterId: string
  name: string
  badge: string
  credits: number
  description: string
}

export const IMAGE_MODELS: ImageModelOption[] = [
  {
    id: 'auto',
    openRouterId: 'google/gemini-2.5-flash-image',
    name: 'Automático (Sherpa)',
    badge: 'Recomendado',
    credits: 50,
    description: 'Escolhe o melhor motor conforme o objetivo e proporção do post',
  },
  {
    id: 'nano-banana',
    openRouterId: 'google/gemini-2.5-flash-image',
    name: 'Nano Banana',
    badge: 'Rápido',
    credits: 50,
    description: 'Alta velocidade e ótimo custo-benefício para volume diário no feed',
  },
  {
    id: 'gpt-image',
    openRouterId: 'google/gemini-3-pro-image-preview',
    name: 'Nano Banana Pro',
    badge: 'Texto Nítido',
    credits: 140,
    description: 'Ideal para flyers, ofertas e peças com tipografia integrada',
  },
  {
    id: 'flux-pro',
    openRouterId: 'black-forest-labs/flux.2-pro',
    name: 'Flux Pro',
    badge: 'Editorial',
    credits: 170,
    description: 'Fidelidade fotográfica, iluminação de estúdio e estética realista',
  },
]

export const ASPECT_RATIOS = [
  { id: '4:5', label: 'Feed Vertical (4:5)', promptHint: '4:5 vertical Instagram feed aspect ratio' },
  { id: '1:1', label: 'Quadrado (1:1)', promptHint: '1:1 square aspect ratio' },
  { id: '9:16', label: 'Stories / Reels (9:16)', promptHint: '9:16 full vertical mobile screen aspect ratio' },
] as const

export const STYLE_PRESETS = [
  {
    label: 'Imagem para Redes Sociais',
    prompt: 'Minimalist 3D futuristic dark glass aesthetic, glowing accents, clean SaaS editorial lighting, 4k',
  },
  {
    label: 'Flyer de Vendas',
    prompt: 'High-converting commercial promotional layout, bold modern typography contrast, studio product lighting, clean background',
  },
  {
    label: 'Post Cativante',
    prompt: 'Warm human-centric editorial photography, natural golden hour lighting, shallow depth of field, authentic emotion',
  },
] as const

export function resolveImageModel(modelId?: string | null, prompt?: string): ImageModelOption {
  if (!modelId || modelId === 'auto') {
    const wantsText = prompt && /(flyer|texto|desconto|oferta|promo|typography|tipogr|headline|banner)/i.test(prompt)
    return IMAGE_MODELS.find((m) => m.id === (wantsText ? 'gpt-image' : 'nano-banana'))!
  }
  return IMAGE_MODELS.find((m) => m.id === modelId) ?? IMAGE_MODELS[1]
}

export function resolveAspectHint(aspectRatio?: string | null): string {
  return ASPECT_RATIOS.find((a) => a.id === aspectRatio)?.promptHint ?? ASPECT_RATIOS[0].promptHint
}