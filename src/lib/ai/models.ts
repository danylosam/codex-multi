export type ImageApiMode = 'chat' | 'images'

export type ImageModelOption = {
  id: string
  openRouterId: string
  apiMode: ImageApiMode
  supportsReferences: boolean
  name: string
  badge: string
  credits: number
  description: string
}

export const IMAGE_MODELS: ImageModelOption[] = [
  {
    id: 'auto',
    openRouterId: 'google/gemini-3.1-flash-image',
    apiMode: 'chat',
    supportsReferences: true,
    name: 'Automático (Sherpa)',
    badge: 'Recomendado',
    credits: 65,
    description: 'Escolhe o motor ideal conforme o objetivo, tipografia ou foto real do produto',
  },
  {
    id: 'recraft-v4-flash',
    openRouterId: 'recraft/recraft-v4.1-flash-v2',
    apiMode: 'images',
    supportsReferences: false,
    name: 'Recraft V4.1 Flash V2',
    badge: 'Design Limpo',
    credits: 30,
    description: 'Excelente custo-benefício para peças gráficas, ícones e composições limpas',
  },
  {
    id: 'flux-3-1',
    openRouterId: 'black-forest-labs/flux-3-1-image',
    apiMode: 'images',
    supportsReferences: true,
    name: 'FLUX 3.1 Image',
    badge: 'Fotorrealismo',
    credits: 45,
    description: 'Iluminação de estúdio, texturas reais e fotografia editorial sem ruídos',
  },
  {
    id: 'seedream-5-5',
    openRouterId: 'bytedance-seed/seedream-5-5',
    apiMode: 'images',
    supportsReferences: true,
    name: 'Seedream 5.5',
    badge: 'Publicidade',
    credits: 55,
    description: 'Estética comercial vibrante para vitrines, lifestyle e produtos',
  },
  {
    id: 'nano-banana-2',
    openRouterId: 'google/gemini-3.1-flash-image',
    apiMode: 'chat',
    supportsReferences: true,
    name: 'Nano Banana 2',
    badge: 'Versátil',
    credits: 65,
    description: 'Alta velocidade, excelente leitura de briefing e edição por comando',
  },
  {
    id: 'grok-imagine-2',
    openRouterId: 'x-ai/grok-imagine-image-2.0',
    apiMode: 'images',
    supportsReferences: true,
    name: 'Grok Imagine 2.0',
    badge: 'Criativo',
    credits: 80,
    description: 'Cenas conceituais marcantes para interromper o scroll no feed',
  },
  {
    id: 'nano-banana-3',
    openRouterId: 'google/gemini-nano-banana-3',
    apiMode: 'chat',
    supportsReferences: true,
    name: 'Nano Banana 3',
    badge: 'Texto Nítido',
    credits: 120,
    description: 'Ideal para flyers, selos de oferta e peças com tipografia integrada',
  },
  {
    id: 'gpt-image-2-6',
    openRouterId: 'openai/gpt-image-2.6-flare',
    apiMode: 'images',
    supportsReferences: true,
    name: 'GPT Image 2.6 Flare',
    badge: 'Flagship',
    credits: 160,
    description: 'Máxima fidelidade para produtos reais, embalagens e iluminação premium',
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

export function resolveImageModel(
  modelId?: string | null,
  prompt?: string,
  hasReferenceImage = false
): ImageModelOption {
  if (!modelId || modelId === 'auto') {
    if (hasReferenceImage) {
      return IMAGE_MODELS.find((m) => m.id === 'gpt-image-2-6')!
    }
    const wantsText =
      prompt && /(flyer|texto|desconto|oferta|promo|typography|tipogr|headline|banner|cupom)/i.test(prompt)
    return IMAGE_MODELS.find((m) => m.id === (wantsText ? 'nano-banana-3' : 'seedream-5-5'))!
  }

  // Retrocompatibilidade com IDs anteriores já salvos no banco
  if (modelId === 'gpt-image' || modelId === 'nano-banana-pro') {
    return IMAGE_MODELS.find((m) => m.id === 'nano-banana-3')!
  }
  if (modelId === 'flux-pro') {
    return IMAGE_MODELS.find((m) => m.id === 'flux-3-1')!
  }
  if (modelId === 'nano-banana') {
    return IMAGE_MODELS.find((m) => m.id === 'nano-banana-2')!
  }

  const resolved = IMAGE_MODELS.find((m) => m.id === modelId) ?? IMAGE_MODELS[3]
  if (hasReferenceImage && !resolved.supportsReferences) {
    return IMAGE_MODELS.find((m) => m.id === 'seedream-5-5')!
  }
  return resolved
}

export function resolveAspectHint(aspectRatio?: string | null): string {
  return ASPECT_RATIOS.find((a) => a.id === aspectRatio)?.promptHint ?? ASPECT_RATIOS[0].promptHint
}