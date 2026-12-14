'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import {
  MARKETING_PLAYBOOKS,
  PLAYBOOK_CATEGORIES,
  type MarketingPlaybook,
  type PlaybookCategory,
} from '@/lib/ai/playbooks'
import { getSherpaSpecialist } from '@/lib/ai/sherpas'
import type { BrandDna } from '@/lib/brand/dna'
import { PostScheduleModal, type PostModalPrefill } from '@/components/publisher/PostScheduleModal'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { ArrowUpRight, Dna, Sparkles } from 'lucide-react'

function hydrateTemplate(template: string, dna?: Partial<BrandDna> | null): string {
  const brandName = dna?.brand_name?.trim() || 'nossa marca'
  const niche = dna?.niche?.trim() || 'nosso mercado'
  const offer = dna?.offer_summary?.trim() || 'nossa solução principal'
  const audience = dna?.target_audience?.trim() || 'nosso público ideal'
  const pains = dna?.pain_points?.trim() || 'os principais desafios do dia a dia'

  return template
    .replaceAll('{brandName}', brandName)
    .replaceAll('{niche}', niche)
    .replaceAll('{offer}', offer)
    .replaceAll('{audience}', audience)
    .replaceAll('{pains}', pains)
}

export function PlaybooksGallery({
  brandDna,
  walletBalance,
}: {
  brandDna?: Partial<BrandDna> | null
  walletBalance: number
}) {
  const router = useRouter()
  const [category, setCategory] = useState<'all' | PlaybookCategory>('all')
  const [modalOpen, setModalOpen] = useState(false)
  const [prefill, setPrefill] = useState<PostModalPrefill | null>(null)

  const filtered =
    category === 'all'
      ? MARKETING_PLAYBOOKS
      : MARKETING_PLAYBOOKS.filter((p) => p.category === category)

  function handleApplyPlaybook(pb: MarketingPlaybook) {
    const hydratedBriefing = hydrateTemplate(pb.briefingTemplate, brandDna)
    const visualSuffix = brandDna?.visual_direction?.trim()
      ? `, ${brandDna.visual_direction.trim()}`
      : ''

    setPrefill({
      sherpaId: pb.sherpaId,
      modelId: pb.recommendedModelId,
      aspectRatio: pb.aspectRatio,
      briefing: hydratedBriefing,
      promptImage: `${pb.visualPromptTemplate}${visualSuffix}`,
      caption: '',
    })
    setModalOpen(true)
    toast.info(`Playbook "${pb.title}" carregado! Clique em Gerar para redigir com seu DNA.`)
  }

  return (
    <div className="space-y-6">
      {!brandDna?.brand_name && (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5 text-sm text-amber-800 dark:text-amber-200">
            <Dna className="size-4 shrink-0" />
            <span>
              Dica: preencha seu <strong>Cofre de DNA da Marca</strong> para que todos os Playbooks já venham adaptados ao seu negócio.
            </span>
          </div>
          <Button size="sm" variant="outline" onClick={() => router.push('/workspace/marca')}>
            Configurar DNA agora
          </Button>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {PLAYBOOK_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setCategory(cat.id)}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
              category === cat.id
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {filtered.map((pb) => {
          const specialist = getSherpaSpecialist(pb.sherpaId)
          return (
            <Card
              key={pb.id}
              className="flex flex-col justify-between rounded-2xl border border-border p-5 transition-colors hover:border-primary/40"
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge variant="outline" className="text-[11px]">
                    {pb.categoryLabel}
                  </Badge>
                  <Badge variant="outline" className="border-primary/30 bg-primary/10 text-[11px] text-primary">
                    {specialist.shortLabel} · {pb.recommendedModelId}
                  </Badge>
                </div>

                <h2 className="text-lg font-semibold leading-snug">{pb.title}</h2>
                <p className="rounded-xl border border-border/70 bg-muted/40 px-3 py-2 text-xs italic text-foreground/80">
                  {pb.hookExample}
                </p>
                <p className="text-sm text-muted-foreground">{pb.description}</p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
                <span className="text-xs text-muted-foreground">Proporção {pb.aspectRatio}</span>
                <Button size="sm" onClick={() => handleApplyPlaybook(pb)}>
                  <Sparkles className="mr-1.5 size-3.5" />
                  Aplicar com meu DNA
                  <ArrowUpRight className="ml-1 size-3.5" />
                </Button>
              </div>
            </Card>
          )
        })}
      </div>

      <PostScheduleModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        intent="schedule"
        walletBalance={walletBalance}
        prefill={prefill}
      />
    </div>
  )
}