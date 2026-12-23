'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  DISCOVERY_GOALS,
  MARKETING_PLAYBOOKS,
  type DiscoveryGoalId,
} from '@/lib/ai/playbooks'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ArrowUpRight, Compass, Eye, Sparkles, Target } from 'lucide-react'

export function PlaybooksHub() {
  const [selectedGoal, setSelectedGoal] = useState<DiscoveryGoalId>('todos')

  const filtered =
    selectedGoal === 'todos'
      ? MARKETING_PLAYBOOKS
      : MARKETING_PLAYBOOKS.filter((p) => p.goals.includes(selectedGoal))

  return (
    <div className="space-y-8">
      {/* Área de Descoberta Inteligente */}
      <section className="rounded-2xl border border-primary/25 bg-primary/[0.04] p-5 sm:p-6">
        <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
          <Compass className="size-4" />
          Descoberta Inteligente
        </div>
        <h2 className="text-xl font-semibold tracking-tight text-foreground">
          Qual resultado você deseja alcançar hoje?
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Escolha seu objetivo e o sistema filtra automaticamente as estratégias mais eficientes para o momento.
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          {DISCOVERY_GOALS.map((goal) => {
            const active = selectedGoal === goal.id
            return (
              <button
                key={goal.id}
                type="button"
                onClick={() => setSelectedGoal(goal.id)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-background/80 text-muted-foreground hover:border-primary/40 hover:text-foreground'
                }`}
              >
                {goal.label}
              </button>
            )
          })}
        </div>
      </section>

      {/* Grade de Cartões com Prévia */}
      <div className="grid gap-5 md:grid-cols-2">
        {filtered.map((pb) => (
          <article
            key={pb.id}
            className="flex flex-col justify-between rounded-2xl border border-border bg-card p-5 transition-colors hover:border-primary/40"
          >
            <div className="space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Badge variant="secondary" className="text-[11px]">
                  {pb.category}
                </Badge>
                <Badge variant="outline" className="text-[11px] text-muted-foreground">
                  {pb.recommendedFormat}
                </Badge>
              </div>

              <div>
                <h3 className="text-lg font-semibold leading-snug text-foreground">
                  {pb.title}
                </h3>
                <p className="mt-1.5 rounded-lg border border-border/70 bg-muted/30 px-3 py-2 text-xs italic text-muted-foreground">
                  {pb.hook}
                </p>
              </div>

              <div className="space-y-2 text-xs">
                <p className="text-foreground/90">
                  <span className="inline-flex items-center gap-1 font-semibold text-primary">
                    <Target className="size-3.5" />
                    Objetivo:
                  </span>{' '}
                  {pb.commercialGoal}
                </p>
                <p className="text-muted-foreground">
                  <strong className="text-foreground/80">Quando usar:</strong> {pb.whenToUse}
                </p>
              </div>

              <div className="rounded-xl border border-dashed border-border bg-muted/20 p-3">
                <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  <Eye className="size-3 text-primary" />
                  O que você vai receber
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {pb.samplePreview}
                </p>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
              <span className="text-xs text-muted-foreground">
                Proporção {pb.aspectRatio}
              </span>
              <Link
                href={`/workspace/playbooks/${pb.id}`}
                className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90"
              >
                <Sparkles className="size-3.5" />
                Abrir no Playbook Studio
                <ArrowUpRight className="size-3.5" />
              </Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}