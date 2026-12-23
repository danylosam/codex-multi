'use server'

import { createClient } from '@/lib/supabase/server'
import { createClient as createSupabaseAdmin } from '@supabase/supabase-js'
import { formatBrandDnaContext, type BrandDna } from '@/lib/brand/dna'
import { getPlaybookById } from '@/lib/ai/playbooks'

function getAdminClient() {
  return createSupabaseAdmin(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}

export async function generatePlaybookDraft(params: {
  playbookId: string
  topic: string
  objectiveOverride?: string
  audienceOverride?: string
  toneOverride?: string
}) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Sessão expirada. Faça login novamente.' }

  const playbook = getPlaybookById(params.playbookId)
  if (!playbook) return { error: 'Playbook não encontrado.' }

  const openRouterKey = process.env.OPENROUTER_API_KEY
  if (!openRouterKey) return { error: 'OPENROUTER_API_KEY não configurada.' }

  const admin = getAdminClient()
  const { data: dna } = await admin
    .from('brand_dna')
    .select('*')
    .eq('user_id', user.id)
    .maybeSingle()

  const brandBlock = formatBrandDnaContext(dna as Partial<BrandDna> | null)

  const systemPrompt = `Você é um Diretor Criativo Sênior especializado em social media de alta conversão.
Aplique a fórmula do playbook "${playbook.title}" (Categoria: ${playbook.category}).
Gancho base: ${playbook.hook}
Objetivo comercial: ${params.objectiveOverride?.trim() || playbook.commercialGoal}
${params.audienceOverride?.trim() ? `Público-alvo específico: ${params.audienceOverride.trim()}` : ''}
${params.toneOverride?.trim() ? `Tom de voz específico: ${params.toneOverride.trim()}` : ''}
${brandBlock}

Responda EXCLUSIVAMENTE em JSON válido no formato:
{
  "caption": "Legenda pronta para Instagram com quebra de linha, gancho forte, desenvolvimento curto e CTA claro.",
  "imagePrompt": "Prompt visual detalhado em inglês para fotografia comercial realista, sem texto inventado, pronto para gerar a arte."
}`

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
        model: 'openai/gpt-4.1',
        temperature: 0.7,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `Produto ou tema do post de hoje: "${params.topic.trim()}"` },
        ],
      }),
      cache: 'no-store',
    })

    const json = await res.json()
    const raw = json?.choices?.[0]?.message?.content?.trim()
    if (!res.ok || !raw) throw new Error(json?.error?.message || `HTTP ${res.status}`)

    const cleaned = raw.replace(/```json|```/gi, '').trim()
    const start = cleaned.indexOf('{')
    const end = cleaned.lastIndexOf('}')
    if (start === -1 || end <= start) throw new Error('Resposta inválida da IA.')

    const parsed = JSON.parse(cleaned.slice(start, end + 1)) as {
      caption?: string
      imagePrompt?: string
    }

    return {
      caption: parsed.caption?.trim() || '',
      imagePrompt: parsed.imagePrompt?.trim() || '',
    }
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Falha ao gerar rascunho.' }
  }
}

export async function refinePlaybookCaption(params: {
  caption: string
  instruction: 'mais-direto' | 'cta-forte' | 'mais-persuasivo'
}) {
  const openRouterKey = process.env.OPENROUTER_API_KEY
  if (!openRouterKey) return { error: 'OPENROUTER_API_KEY não configurada.' }

  const ruleMap = {
    'mais-direto': 'Deixe o texto mais curto, direto e fácil de ler no celular, mantendo o sentido e o CTA.',
    'cta-forte': 'Reescreva apenas fortalecendo a chamada para ação (CTA) final para gerar mais cliques ou comentários.',
    'mais-persuasivo': 'Aumente o poder de persuasão e quebra de objeção mantendo naturalidade e sem exageros artificiais.',
  }

  try {
    const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${openRouterKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'openai/gpt-4o-mini',
        temperature: 0.6,
        messages: [
          {
            role: 'system',
            content: 'Você é um copywriter sênior. Retorne APENAS a legenda final revisada, sem comentários extras.',
          },
          {
            role: 'user',
            content: `Instrução: ${ruleMap[params.instruction]}\n\nLegenda atual:\n${params.caption}`,
          },
        ],
      }),
      cache: 'no-store',
    })
    const json = await res.json()
    const content = json?.choices?.[0]?.message?.content?.trim()
    if (!res.ok || !content) throw new Error(json?.error?.message || `HTTP ${res.status}`)
    return { caption: content }
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Erro ao refinar legenda.' }
  }
}