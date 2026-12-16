export type ChatBrainOption = {
  id: string
  openRouterId: string
  provider: string
  name: string
  badge: string
  credits: number
  description: string
}

export const CHAT_BRAINS: ChatBrainOption[] = [
  {
    id: 'gemini-flash',
    openRouterId: 'google/gemini-2.5-flash',
    provider: 'Google',
    name: 'Gemini 2.5 Flash',
    badge: 'Rápido',
    credits: 5,
    description: 'Respostas instantâneas, brainstorming ágil e estruturação diária',
  },
  {
    id: 'gemini-pro',
    openRouterId: 'google/gemini-2.5-pro',
    provider: 'Google',
    name: 'Gemini 2.5 Pro',
    badge: 'Analítico',
    credits: 15,
    description: 'Planejamento profundo, análise de documentos e apresentações completas',
  },
  {
    id: 'gpt-41',
    openRouterId: 'openai/gpt-4.1',
    provider: 'OpenAI',
    name: 'GPT-4.1',
    badge: 'Versátil',
    credits: 15,
    description: 'Equilíbrio de raciocínio lógico, tabelas comerciais e roteiros estruturados',
  },
  {
    id: 'claude-sonnet',
    openRouterId: 'anthropic/claude-sonnet-4',
    provider: 'Anthropic',
    name: 'Claude Sonnet 4',
    badge: 'Copy & Escrita',
    credits: 20,
    description: 'Escrita humana, persuasiva e natural para folhetos, e-mails e storytelling',
  },
  {
    id: 'grok-3',
    openRouterId: 'x-ai/grok-3',
    provider: 'xAI',
    name: 'Grok 3',
    badge: 'Ousado',
    credits: 15,
    description: 'Ângulos criativos fora do óbvio, ganchos virais e ideias disruptivas',
  },
  {
    id: 'deepseek-r1',
    openRouterId: 'deepseek/deepseek-r1',
    provider: 'DeepSeek',
    name: 'DeepSeek R1',
    badge: 'Estratégia',
    credits: 10,
    description: 'Raciocínio passo a passo para funis, ofertas e diagnóstico de negócios',
  },
]

export function resolveChatBrain(id?: string | null): ChatBrainOption {
  return CHAT_BRAINS.find((b) => b.id === id) ?? CHAT_BRAINS[0]
}

export const STUDIO_QUICK_STARTS = [
  {
    label: 'Folheto / Panfleto',
    brainId: 'claude-sonnet',
    prompt:
      'Crie a estrutura completa de um folheto/panfleto comercial de alta conversão para o meu negócio. Inclua: 1) Título principal magnético, 2) Subtítulo de benefício, 3) 4 tópicos curtos de valor, 4) Bloco de oferta/condição especial e 5) Chamada para ação com sugestão de hierarquia visual.',
  },
  {
    label: 'Roteiro Vídeo / Avatar',
    brainId: 'claude-sonnet',
    prompt:
      'Escreva um roteiro cronometrado de 35 segundos para vídeo vertical (Reels/TikTok ou Avatar Falante) dividido em: Gancho (0-3s), Problema & Virada (3-15s), Demonstração/Solução (15-28s) e CTA Final (28-35s), incluindo indicações de cena.',
  },
  {
    label: 'Apresentação (Slides)',
    brainId: 'gemini-pro',
    prompt:
      'Estruture uma apresentação comercial persuasiva de 8 slides (pronta para montar no Gamma ou Canva). Para cada slide, entregue: Título do Slide, 3 bullets objetivos e sugestão do elemento visual.',
  },
  {
    label: 'Infográfico Salvável',
    brainId: 'gpt-41',
    prompt:
      'Crie o conteúdo de um infográfico educativo altamente salvável no formato passo a passo ou comparativo (Antes vs. Depois), com títulos curtos, dados claros e resumo final.',
  },
  {
    label: 'Copy WhatsApp / E-mail',
    brainId: 'claude-sonnet',
    prompt:
      'Escreva uma sequência de 2 mensagens curtas e naturais para abordagem comercial no WhatsApp (sem parecer robô) focada em despertar interesse e agendar conversa ou fechar pedido.',
  },
  {
    label: 'Plano de Ação 30 Dias',
    brainId: 'deepseek-r1',
    prompt:
      'Monte um plano prático de 4 semanas para aumentar vendas e autoridade digital da minha marca, separando ações semanais de atração, relacionamento e conversão.',
  },
] as const