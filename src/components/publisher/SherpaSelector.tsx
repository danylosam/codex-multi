'use client'

import { SHERPA_SPECIALISTS, type SherpaSpecialist, type SherpaSpecialistId } from '@/lib/ai/sherpas'
import { Badge } from '@/components/ui/badge'
import { Crown, Flame, Megaphone, Sparkles, TrendingUp } from 'lucide-react'

const ICONS: Record<SherpaSpecialistId, typeof Sparkles> = {
  copywriter: Megaphone,
  branding: Crown,
  growth: TrendingUp,
  oferta: Flame,
}

export function SherpaSelector({
  value,
  onSelect,
  label = 'Conselho de Sherpas (Especialista)',
}: {
  value: SherpaSpecialistId
  onSelect: (specialist: SherpaSpecialist) => void
  label?: string
}) {
  const active = SHERPA_SPECIALISTS.find((s) => s.id === value) ?? SHERPA_SPECIALISTS[0]

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {label}
        </span>
        <Badge variant="outline" className="border-primary/30 bg-primary/10 text-[11px] text-primary">
          {active.badge}
        </Badge>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {SHERPA_SPECIALISTS.map((sherpa) => {
          const Icon = ICONS[sherpa.id]
          const selected = sherpa.id === value
          return (
            <button
              key={sherpa.id}
              type="button"
              onClick={() => onSelect(sherpa)}
              className={`flex flex-col items-start rounded-xl border p-2.5 text-left transition-all ${
                selected
                  ? 'border-primary bg-primary/10 shadow-xs'
                  : 'border-border bg-muted/20 hover:border-primary/40 hover:bg-muted/40'
              }`}
            >
              <div className="flex w-full items-center justify-between gap-1">
                <span
                  className={`flex size-6 items-center justify-center rounded-lg ${
                    selected ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
                  }`}
                >
                  <Icon className="size-3.5" />
                </span>
                {selected && <Sparkles className="size-3 text-primary" />}
              </div>
              <span className="mt-2 text-xs font-semibold leading-tight">{sherpa.shortLabel}</span>
              <span className="mt-0.5 line-clamp-1 text-[10px] text-muted-foreground">
                {sherpa.badge}
              </span>
            </button>
          )
        })}
      </div>

      <p className="rounded-lg border border-border/70 bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
        <strong className="text-foreground">{active.name} ({active.role}):</strong> {active.description}
      </p>
    </div>
  )
}