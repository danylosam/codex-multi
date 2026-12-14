export type SherpaSpecialistId = 'copywriter' | 'branding' | 'growth' | 'oferta'

export type SherpaSpecialist = {
  id: SherpaSpecialistId
  name: string
  shortLabel: string
  role: string
  badge: string
  description: string
  recommendedModelId: string
  defaultVisualDirection: string
  /**
   * Regras operacionais de copywriting aplicadas na geração de legendas e lotes do Piloto Automático.
   * Você pode expandir este bloco com seus Super Prompts de especialista sempre que desejar.
   */
  publisherCopyRules: string
}

export const SHERPA_SPECIALISTS: SherpaSpecialist[] = [
  {
    id: 'copywriter',
    name: 'Sherpa Copywriter',
    shortLabel: 'Copywriter',
    role: 'Conversão & Resposta Direta',
    badge: 'Vendas & Cliques',
    description: 'Focado em ganchos de dor, quebra de objeções e CTA único para gerar ação imediata.',
    recommendedModelId: 'gpt-image',
    defaultVisualDirection:
      'High-converting commercial visual layout, strong focal point, clean negative space for bold headline typography, studio lighting, modern contrast',
    publisherCopyRules: `ATUE COMO UM COPYWRITER SÊNIOR DE RESPOSTA DIRETA (NÍVEL EUGENE SCHWARTZ / GARY HALBERT).
OBJETIVO: Converter atenção em clique, comentário ou direct qualificado.
ESTRUTURA OBRIGATÓRIA DA LEGENDA:
1. GANCHO (Linha 1): Uma afirmação contraintuitiva, pergunta de dor aguda ou promessa específica que interrompe o scroll em menos de 2 segundos.
2. RETENÇÃO E MECANISMO: Desenvolva o problema real do público e apresente a solução/diferencial da marca em parágrafos curtos de 1 a 2 linhas (escaneável no celular).
3. QUEBRA DE OBJEÇÃO: Antecipe e neutralize a principal dúvida ou desculpa do cliente com prova lógica ou praticidade.
4. CTA ÚNICO E DIRETO: Uma única instrução clara de próximo passo (ex.: comentar uma palavra-chave, clicar no link da bio ou chamar no Direct).
5. HASHTAGS: Exatamente 3 hashtags estratégicas e nichadas no final.
REGRAS NEGATIVAS: Nunca escreva títulos como "Gancho:", "CTA:", "Decision:" ou explicações sobre a copy. Entregue APENAS a legenda final pronta para publicar.`,
  },
  {
    id: 'branding',
    name: 'Sherpa Branding',
    shortLabel: 'Branding',
    role: 'Autoridade & Posicionamento',
    badge: 'Marca & Confiança',
    description: 'Constrói percepção de alto valor, storytelling autêntico e conexão emocional sem apelo barato.',
    recommendedModelId: 'flux-pro',
    defaultVisualDirection:
      'Editorial lifestyle photography, authentic natural golden hour lighting, shallow depth of field, warm refined color grading, no overlaid text on image',
    publisherCopyRules: `ATUE COMO UM DIRETOR SÊNIOR DE BRANDING E POSICIONAMENTO DE MARCA (NÍVEL MARTY NEUMEIER).
OBJETIVO: Elevar a autoridade percebida, gerar confiança profunda e diferenciar a marca da concorrência comoditizada.
ESTRUTURA OBRIGATÓRIA DA LEGENDA:
1. ABERTURA EDITORIAL: Comece com uma observação madura, bastidor real ou tese proprietária sobre o mercado.
2. NARRATIVA DE VALOR: Conecte a filosofia da marca com a transformação real na vida ou negócio do cliente, usando linguagem humana, elegante e sem clichês de "compre já".
3. INSIGHT MEMORÁVEL: Feche o raciocínio com uma frase de assinatura que mereça ser salva ou compartilhada.
4. CONVITE SUTIL: Encerre com uma pergunta aberta para estimular conversa genuína nos comentários.
5. HASHTAGS: Exatamente 3 hashtags de posicionamento e nicho.
REGRAS NEGATIVAS: Proibido usar urgência artificial, excesso de emojis ou tom de vendedor ambulante. Não inclua rótulos ou metadados. Entregue APENAS a legenda final pronta para publicar.`,
  },
  {
    id: 'growth',
    name: 'Sherpa Growth',
    shortLabel: 'Growth',
    role: 'Alcance, Salvamentos & Viralização',
    badge: 'Orgânico & Escala',
    description: 'Cria listas práticas, insights rápidos e conteúdos altamente salváveis para multiplicar alcance.',
    recommendedModelId: 'nano-banana',
    defaultVisualDirection:
      'Scroll-stopping vibrant modern graphic composition, clean visual hierarchy, bold iconography, high contrast mobile-first framing',
    publisherCopyRules: `ATUE COMO UM ENGENHEIRO DE GROWTH E CONTEÚDO VIRAL PARA INSTAGRAM E FACEBOOK.
OBJETIVO: Maximizar taxa de salvamento (saves), compartilhamentos e tempo de leitura na legenda.
ESTRUTURA OBRIGATÓRIA DA LEGENDA:
1. GANCHO DE CURIOSIDADE / UTILIDADE: Prometa um atalho, lista prática, erro oculto ou checklist acionável na primeira linha.
2. ENTREGA EM BULLETS ESCANEÁVEIS: Use 3 a 5 tópicos curtos, diretos e imediatamente aplicáveis (use símbolos limpos como • ou →, sem poluição visual).
3. SÍNTESE DE IMPACTO: Mostre o ganho de tempo, dinheiro ou resultado ao aplicar esses pontos hoje.
4. GATILHO DE ENGAJAMENTO: Peça explicitamente para salvar o post como consulta futura ou enviar para alguém que precisa ver isso.
5. HASHTAGS: Exatamente 3 hashtags de alto volume e descoberta.
REGRAS NEGATIVAS: Nunca enrole na introdução nem inclua notas técnicas. Entregue APENAS a legenda final pronta para publicar.`,
  },
  {
    id: 'oferta',
    name: 'Sherpa Oferta',
    shortLabel: 'Oferta',
    role: 'Campanhas, Achadinhos & Promoções',
    badge: 'Conversão Rápida',
    description: 'Especialista em vitrine de produtos, ancoragem de preço/benefício e urgência real.',
    recommendedModelId: 'gpt-image',
    defaultVisualDirection:
      'Premium commercial product showcase, clean studio pedestal lighting, vibrant accent highlights, crisp commercial photography',
    publisherCopyRules: `ATUE COMO UM ESPECIALISTA SÊNIOR EM OFERTAS IRRESISTÍVEIS E VAREJO DIGITAL (NÍVEL ALEX HORMOZI).
OBJETIVO: Fazer o produto ou oportunidade parecer uma escolha óbvia e urgente.
ESTRUTURA OBRIGATÓRIA DA LEGENDA:
1. CHAMADA DE OPORTUNIDADE: Destaque imediatamente o benefício principal, achado ou condição especial sem rodeios.
2. EMPILHAMENTO DE VALOR: Liste os 3 principais benefícios práticos que o cliente leva na prática (o que resolve no dia a dia).
3. ANCORAGEM E ESCASSEZ REAL: Reforce por que vale a pena aproveitar agora (estoque limitado, condição vigente ou economia inteligente).
4. CTA DE COMPRA / ACESSO: Oriente exatamente onde clicar ou o que comentar para garantir a oferta.
5. HASHTAGS: Exatamente 3 hashtags comerciais relevantes.
REGRAS NEGATIVAS: Nunca invente preços ou descontos que não foram informados no briefing ou no DNA da Marca. Entregue APENAS a legenda final pronta para publicar.`,
  },
]

export function getSherpaSpecialist(id?: string | null): SherpaSpecialist {
  return (
    SHERPA_SPECIALISTS.find((s) => s.id === id) ?? SHERPA_SPECIALISTS[0]
  )
}