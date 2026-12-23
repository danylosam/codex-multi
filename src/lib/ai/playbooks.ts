export type DiscoveryGoalId =
  | 'todos'
  | 'vender'
  | 'atrair'
  | 'engajamento'
  | 'autoridade'
  | 'produto'
  | 'sem-ideias'

export const DISCOVERY_GOALS: Array<{ id: DiscoveryGoalId; label: string }> = [
  { id: 'todos', label: 'Ver todos' },
  { id: 'vender', label: 'Quero vender mais' },
  { id: 'atrair', label: 'Quero atrair novos clientes' },
  { id: 'engajamento', label: 'Quero aumentar meu engajamento' },
  { id: 'autoridade', label: 'Quero fortalecer minha autoridade' },
  { id: 'produto', label: 'Quero divulgar um produto' },
  { id: 'sem-ideias', label: 'Estou sem ideias para publicar' },
]

export type MarketingPlaybook = {
  id: string
  category: string
  title: string
  hook: string
  commercialGoal: string
  whenToUse: string
  recommendedFormat: string
  samplePreview: string
  aspectRatio: '4:5' | '1:1' | '9:16'
  sherpaId: string
  defaultImageModel: string
  goals: DiscoveryGoalId[]
}

export const MARKETING_PLAYBOOKS: MarketingPlaybook[] = [
  {
    id: 'achadinho-custo-beneficio',
    category: 'Achadinhos & Ofertas',
    title: 'Achadinho Custo-Benefício que Resolve um Problema',
    hook: '“Você não sabia que precisava disso até ver funcionando…”',
    commercialGoal: 'Gerar cliques rápidos e vendas por impulso mostrando utilidade imediata.',
    whenToUse: 'Quando tiver um produto visual, barato ou que resolve uma dor do dia a dia.',
    recommendedFormat: 'Post 4:5 ou Reels curto',
    samplePreview:
      'Cena limpa do produto em uso real + legenda curta: dor do cotidiano → solução em 1 frase → preço/economia → CTA direto ("Comente QUERO").',
    aspectRatio: '4:5',
    sherpaId: 'oferta',
    defaultImageModel: 'seedream-5-5',
    goals: ['vender', 'produto', 'sem-ideias'],
  },
  {
    id: 'oferta-relampago-ancoragem',
    category: 'Vendas & Conversão',
    title: 'Oferta Relâmpago com Ancoragem de Valor',
    hook: '“Só hoje: condição especial liberada para quem estava esperando o momento certo.”',
    commercialGoal: 'Converter seguidores indecisos quebrando a objeção de preço com urgência real.',
    whenToUse: 'Em promoções por tempo limitado, cupons, queima de estoque ou fechamento de mês.',
    recommendedFormat: 'Arte de Oferta 4:5',
    samplePreview:
      'Visual de alto contraste destacando o produto + empilhamento de 3 benefícios + comparação de valor + CTA de escassez.',
    aspectRatio: '4:5',
    sherpaId: 'copywriter',
    defaultImageModel: 'nano-banana-3',
    goals: ['vender', 'produto'],
  },
  {
    id: 'checklist-4-passos',
    category: 'Growth & Salvamentos',
    title: 'Checklist Prático em 4 Passos (Alta Taxa de Save)',
    hook: '“Salve este post antes de cometer este erro de novo:”',
    commercialGoal: 'Aumentar alcance orgânico e salvamentos para atrair público novo qualificado.',
    whenToUse: 'No meio da semana para educar o seguidor e aquecer a audiência antes de vender.',
    recommendedFormat: 'Carrossel ou Card 4:5',
    samplePreview:
      'Lista direta com 4 passos numerados e aplicáveis na hora + fechamento convidando a salvar e enviar no Direct.',
    aspectRatio: '4:5',
    sherpaId: 'growth',
    defaultImageModel: 'nano-banana-3',
    goals: ['atrair', 'engajamento', 'sem-ideias'],
  },
  {
    id: 'tese-contraria-nicho',
    category: 'Autoridade & Branding',
    title: 'Tese Contrária: O que Ninguém Te Conta no Nicho',
    hook: '“Todo mundo repete essa dica, mas é exatamente isso que trava seu resultado.”',
    commercialGoal: 'Posicionar sua marca como referência e gerar comentários de debate saudável.',
    whenToUse: 'Quando quiser se diferenciar da concorrência e atrair clientes que valorizam qualidade.',
    recommendedFormat: 'Post Editorial 4:5',
    samplePreview:
      'Quebra de mito comum do mercado + explicação clara do método certo + pergunta aberta no final para gerar comentários.',
    aspectRatio: '4:5',
    sherpaId: 'branding',
    defaultImageModel: 'flux-3-1',
    goals: ['autoridade', 'engajamento'],
  },
  {
    id: 'contraste-antes-depois',
    category: 'Vendas & Conversão',
    title: 'Contraste Antes vs. Depois (Cenário Atual → Solução)',
    hook: '“A diferença entre improvisar e usar a solução certa está nos detalhes.”',
    commercialGoal: 'Provar valor visualmente em 2 segundos sem precisar convencer com textos longos.',
    whenToUse: 'Ideal para produtos de casa, organização, estética, tecnologia ou serviços transformadores.',
    recommendedFormat: 'Imagem Dividida 4:5',
    samplePreview:
      'Arte dividida (problema comum vs. resultado com o produto) + legenda focada na transformação prática + CTA para compra.',
    aspectRatio: '4:5',
    sherpaId: 'copywriter',
    defaultImageModel: 'seedream-5-5',
    goals: ['vender', 'produto', 'atrair'],
  },
  {
    id: 'top-3-curadoria-semana',
    category: 'Achadinhos & Ofertas',
    title: 'Top 3 Escolhas da Semana (Curadoria Especializada)',
    hook: '“Testei e separei os 3 melhores da semana para você não jogar dinheiro fora.”',
    commercialGoal: 'Gerar confiança pela curadoria e multiplicar cliques em mais de um produto.',
    whenToUse: 'Sextas ou domingos, ou quando estiver sem ideia e quiser um formato que sempre performa.',
    recommendedFormat: 'Vitrine / Carrossel 4:5',
    samplePreview:
      'Seleção ranqueada com 3 itens (1 benefício matador por item) + gancho de economia + CTA para pedir os links.',
    aspectRatio: '4:5',
    sherpaId: 'oferta',
    defaultImageModel: 'seedream-5-5',
    goals: ['vender', 'engajamento', 'sem-ideias', 'autoridade'],
  },
]

export function getPlaybookById(id: string): MarketingPlaybook | undefined {
  return MARKETING_PLAYBOOKS.find((p) => p.id === id)
}