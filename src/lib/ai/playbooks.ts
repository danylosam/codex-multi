import type { SherpaSpecialistId } from './sherpas'

export type PlaybookCategory = 'vendas' | 'branding' | 'growth' | 'achadinhos'

export type MarketingPlaybook = {
  id: string
  category: PlaybookCategory
  categoryLabel: string
  title: string
  hookExample: string
  description: string
  sherpaId: SherpaSpecialistId
  recommendedModelId: string
  aspectRatio: string
  briefingTemplate: string
  visualPromptTemplate: string
}

export const PLAYBOOK_CATEGORIES: Array<{ id: 'all' | PlaybookCategory; label: string }> = [
  { id: 'all', label: 'Todos os Playbooks' },
  { id: 'vendas', label: 'Vendas & Conversão' },
  { id: 'achadinhos', label: 'Achadinhos & Ofertas' },
  { id: 'growth', label: 'Growth & Salvamentos' },
  { id: 'branding', label: 'Autoridade & Branding' },
]

export const MARKETING_PLAYBOOKS: MarketingPlaybook[] = [
  {
    id: 'achadinho-irresistivel',
    category: 'achadinhos',
    categoryLabel: 'Achadinhos & Ofertas',
    title: 'Achadinho Custo-Benefício que Resolve um Problema',
    hookExample: '“Você não sabia que precisava disso até ver funcionando…”',
    description: 'Ideal para afiliados Shopee/Mercado Livre e varejo: destaca utilidade prática, economia e CTA rápido.',
    sherpaId: 'oferta',
    recommendedModelId: 'gpt-image',
    aspectRatio: '4:5',
    briefingTemplate:
      'Crie um post de achadinho irresistível destacando um produto/solução principal da marca {brandName} ({offer}). Mostre o problema cotidiano que ele resolve em segundos, 3 benefícios práticos e finalize com CTA claro para pegar o link.',
    visualPromptTemplate:
      'Modern commercial product spotlight on clean studio surface, vibrant accent lighting, crisp high-contrast presentation, mobile social media ad composition',
  },
  {
    id: 'oferta-relampago',
    category: 'vendas',
    categoryLabel: 'Vendas & Conversão',
    title: 'Oferta Relâmpago com Ancoragem de Valor',
    hookExample: '“Só hoje: condição especial liberada para quem estava esperando o momento certo.”',
    description: 'Empilha benefícios, neutraliza a objeção de preço e cria urgência real para fechar vendas hoje.',
    sherpaId: 'copywriter',
    recommendedModelId: 'gpt-image',
    aspectRatio: '4:5',
    briefingTemplate:
      'Redija uma copy de oferta especial para {brandName} focada em {offer}. Quebre a principal objeção do público ({audience}), reforce o ganho imediato e faça um CTA direto para compra ou contato no Direct.',
    visualPromptTemplate:
      'High-converting promotional visual composition, bold clean studio framing, dramatic rim lighting, space for commercial headline, dark premium aesthetic',
  },
  {
    id: 'checklist-salva-vidas',
    category: 'growth',
    categoryLabel: 'Growth & Salvamentos',
    title: 'Checklist Prático em 4 Passos (Alta Taxa de Save)',
    hookExample: '“Salve este post antes de cometer este erro de novo:”',
    description: 'Entrega uma lista acionável de 4 pontos que faz o seguidor salvar e compartilhar no Direct.',
    sherpaId: 'growth',
    recommendedModelId: 'nano-banana',
    aspectRatio: '4:5',
    briefingTemplate:
      'Crie um post educativo em formato de checklist com 4 passos práticos para ajudar {audience} a resolver {pains}, conectando naturalmente com a especialidade da {brandName}. Peça para salvar o post no final.',
    visualPromptTemplate:
      'Clean modern infographic style visual card, bold minimalist iconography, structured visual hierarchy, vibrant high-contrast background for Instagram feed',
  },
  {
    id: 'mito-vs-verdade',
    category: 'branding',
    categoryLabel: 'Autoridade & Branding',
    title: 'Tese Contrária: O que Ninguém Te Conta no Nicho',
    hookExample: '“Todo mundo repete essa dica, mas é exatamente isso que trava seu resultado.”',
    description: 'Posiciona sua marca como líder de pensamento ao desafiar o senso comum do mercado.',
    sherpaId: 'branding',
    recommendedModelId: 'flux-pro',
    aspectRatio: '4:5',
    briefingTemplate:
      'Escreva um post de posicionamento e autoridade para {brandName} desmistificando uma crença comum no nicho de {niche}. Mostre a visão profissional da marca sem apelo de venda agressivo e abra espaço para debate nos comentários.',
    visualPromptTemplate:
      'Editorial lifestyle photography, confident minimalist workspace or studio atmosphere, warm natural directional light, shallow depth of field, no text',
  },
  {
    id: 'antes-depois-transformacao',
    category: 'vendas',
    categoryLabel: 'Vendas & Conversão',
    title: 'Contraste Antes vs. Depois (Cenário Atual → Solução)',
    hookExample: '“Como era lidar com isso antes vs. depois de aplicar o método certo.”',
    description: 'Contrasta a frustração atual do cliente com a tranquilidade após usar seu produto ou serviço.',
    sherpaId: 'copywriter',
    recommendedModelId: 'gpt-image',
    aspectRatio: '4:5',
    briefingTemplate:
      'Crie uma legenda contrastando o cenário de dor ({pains}) com a transformação proporcionada por {offer} da {brandName}. Use frases curtas, ritmo ágil e CTA claro no encerramento.',
    visualPromptTemplate:
      'Split visual contrast concept showing chaos transforming into clean organized efficiency, sleek modern 3D glass studio lighting, ultra crisp details',
  },
  {
    id: 'top-3-garimpos',
    category: 'achadinhos',
    categoryLabel: 'Achadinhos & Ofertas',
    title: 'Top 3 Escolhas da Semana (Curadoria Especializada)',
    hookExample: '“Testei e filtrei: os 3 itens que realmente valem cada centavo esta semana.”',
    description: 'Formato de vitrine curada que aumenta autoridade de indicação e gera múltiplos cliques.',
    sherpaId: 'oferta',
    recommendedModelId: 'gpt-image',
    aspectRatio: '4:5',
    briefingTemplate:
      'Monte uma legenda estilo curadoria Top 3 da semana assinada por {brandName}, destacando os diferenciais de {offer} para {audience}, com linguagem próxima e chamada para conferir os links.',
    visualPromptTemplate:
      'Three sleek product pedestals arranged in harmonious commercial lighting, vibrant highlights, clean modern e-commerce showcase aesthetic',
  },
  {
    id: 'erros-silenciosos',
    category: 'growth',
    categoryLabel: 'Growth & Salvamentos',
    title: '3 Erros Silenciosos que Custam Tempo e Dinheiro',
    hookExample: '“Se você faz o item #2, está deixando resultado na mesa todos os dias.”',
    description: 'Gera curiosidade imediata com gancho numerado e retém leitura até o último tópico.',
    sherpaId: 'growth',
    recommendedModelId: 'nano-banana',
    aspectRatio: '4:5',
    briefingTemplate:
      'Redija um post apontando 3 erros comuns que {audience} comete relacionados a {pains} e como evitar cada um deles de forma simples usando a abordagem de {brandName}.',
    visualPromptTemplate:
      'Bold modern editorial illustration with warning accent highlights, clean geometric composition, scroll-stopping mobile contrast',
  },
  {
    id: 'bastidores-processo',
    category: 'branding',
    categoryLabel: 'Autoridade & Branding',
    title: 'Bastidores & Critério de Qualidade da Marca',
    hookExample: '“O que acontece nos bastidores antes de qualquer entrega chegar até você.”',
    description: 'Humaniza o perfil e prova o cuidado técnico por trás da sua oferta.',
    sherpaId: 'branding',
    recommendedModelId: 'flux-pro',
    aspectRatio: '4:5',
    briefingTemplate:
      'Escreva uma narrativa autêntica mostrando os bastidores e o padrão de qualidade de {brandName} ao entregar {offer}. Tom humano, próximo e focado em gerar confiança de longo prazo.',
    visualPromptTemplate:
      'Authentic behind-the-scenes documentary style photography, natural golden hour window light, warm tones, realistic textures, no overlaid text',
  },
]