'use client'

import { IMAGE_MODELS, type ImageModelOption } from '@/lib/ai/models'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { AlertTriangle, Coins } from 'lucide-react'

type ImageModelSelectorProps = {
  value: string
  onChange: (value: string) => void
  walletBalance?: number | null
  multiplier?: number
  label?: string
  showDetails?: boolean
}

export function ImageModelSelector({
  value,
  onChange,
  walletBalance,
  multiplier = 1,
  label = 'Modelo de Imagem',
  showDetails = true,
}: ImageModelSelectorProps) {
  const selected: ImageModelOption = IMAGE_MODELS.find((m) => m.id === value) ?? IMAGE_MODELS[0]
  const totalCost = selected.credits * Math.max(1, multiplier)
  const hasInsufficientBalance = typeof walletBalance === 'number' && walletBalance < totalCost

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <Label>{label}</Label>
        {typeof walletBalance === 'number' && (
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${
              hasInsufficientBalance
                ? 'border-destructive/30 bg-destructive/10 text-destructive'
                : 'border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-300'
            }`}
          >
            <Coins className="size-3" />
            Saldo: {walletBalance.toLocaleString('pt-BR')}
          </span>
        )}
      </div>

      <Select value={value} onValueChange={(v) => v && onChange(v)}>
        <SelectTrigger className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {IMAGE_MODELS.map((m) => (
            <SelectItem key={m.id} value={m.id}>
              <div className="flex w-full items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="font-medium">{m.name}</span>
                  <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                    {m.badge}
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 font-semibold text-amber-500">
                  <Coins className="size-3.5" />
                  {m.credits}
                </span>
              </div>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <input type="hidden" name="model_id" value={value} />

      {showDetails && (
        <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
          <span className="line-clamp-1">{selected.description}</span>
          <span className="shrink-0 font-medium text-amber-600 dark:text-amber-400">
            {multiplier > 1 ? `${multiplier}× ${selected.credits} = ${totalCost} créditos` : `${totalCost} créditos/arte`}
          </span>
        </div>
      )}

      {hasInsufficientBalance && (
        <p className="flex items-center gap-1.5 text-xs font-medium text-destructive">
          <AlertTriangle className="size-3.5 shrink-0" />
          Saldo insuficiente para gerar {multiplier > 1 ? `este lote (${totalCost} créditos)` : `esta arte (${totalCost} créditos)`}.
        </p>
      )}
    </div>
  )
}