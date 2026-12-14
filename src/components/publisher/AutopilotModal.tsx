'use client'

import { useMemo, useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { createAutopilotRule } from '@/app/(private)/workspace/publisher/actions'
import { ASPECT_RATIOS, STYLE_PRESETS } from '@/lib/ai/models'
import type { SherpaSpecialist, SherpaSpecialistId } from '@/lib/ai/sherpas'
import { ImageModelSelector } from '@/components/ai/ImageModelSelector'
import { SherpaSelector } from './SherpaSelector'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Bot, LoaderCircle, Sparkles } from 'lucide-react'

const hours = Array.from({ length: 24 }, (_, i) => ({
  value: String(i),
  label: `${String(i).padStart(2, '0')}:00`,
}))

export function AutopilotModal({
  open,
  onOpenChange,
  walletBalance,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  walletBalance?: number
}) {
  const [pending, setPending] = useState(false)
  const [sherpaId, setSherpaId] = useState<SherpaSpecialistId>('growth')
  const [platform, setPlatform] = useState('instagram')
  const [modelId, setModelId] = useState('nano-banana')
  const [aspectRatio, setAspectRatio] = useState('4:5')
  const [visualStyle, setVisualStyle] = useState('')
  const [startHour, setStartHour] = useState('8')
  const [endHour, setEndHour] = useState('18')
  const [intervalHours, setIntervalHours] = useState('4')

  const dailyPostsCount = useMemo(() => {
    const start = Number(startHour)
    const end = Math.max(start, Number(endHour))
    const step = Math.max(1, Number(intervalHours))
    let count = 0
    for (let h = start; h <= end; h += step) count++
    return Math.max(1, count)
  }, [startHour, endHour, intervalHours])

  function handleSherpaSelect(specialist: SherpaSpecialist) {
    setSherpaId(specialist.id)
    setModelId(specialist.recommendedModelId)
    setVisualStyle(specialist.defaultVisualDirection)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPending(true)
    const formData = new FormData(event.currentTarget)
    formData.set('sherpa_id', sherpaId)
    const result = await createAutopilotRule(formData)
    setPending(false)
    if (result.error) {
      toast.error('Atenção no Piloto Automático', { description: result.error })
      return
    }
    toast.success('Piloto Automático ativado!', {
      description: 'Os próximos horários já foram gerados pelo Sherpa escolhido e entraram na fila.',
    })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader className="pr-8">
          <div className="mb-1 flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Bot className="size-5" />
          </div>
          <DialogTitle className="text-xl">Configurar Piloto Automático</DialogTitle>
          <DialogDescription>
            Escolha o Sherpa especialista, o motor visual e o tema. A IA abastece sua fila todos os dias automaticamente.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5">
          <SherpaSelector
            value={sherpaId}
            onSelect={handleSherpaSelect}
            label="Sherpa Responsável pela Esteira"
          />
          <input type="hidden" name="sherpa_id" value={sherpaId} />

          <ImageModelSelector
            value={modelId}
            onChange={setModelId}
            walletBalance={walletBalance}
            multiplier={dailyPostsCount}
            label={`Modelo de Imagem (${dailyPostsCount} ${dailyPostsCount === 1 ? 'post/dia' : 'posts/dia'})`}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Proporção</Label>
              <Select value={aspectRatio} onValueChange={(v) => v && setAspectRatio(v)}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {ASPECT_RATIOS.map((a) => (
                    <SelectItem key={a.id} value={a.id}>{a.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <input type="hidden" name="aspect_ratio" value={aspectRatio} />
            </div>

            <div className="space-y-2">
              <Label>Canal</Label>
              <Select value={platform} onValueChange={(v) => v && setPlatform(v)}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="instagram">Instagram</SelectItem>
                  <SelectItem value="facebook">Facebook Page</SelectItem>
                </SelectContent>
              </Select>
              <input type="hidden" name="platform" value={platform} />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label>Frequência</Label>
              <Select value={intervalHours} onValueChange={(v) => v && setIntervalHours(v)}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {[1, 2, 3, 4, 6, 8, 12, 24].map((h) => (
                    <SelectItem key={h} value={String(h)}>A cada {h}h</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <input type="hidden" name="interval_hours" value={intervalHours} />
            </div>

            <div className="space-y-2">
              <Label>Início diário (Brasília)</Label>
              <Select value={startHour} onValueChange={(v) => v && setStartHour(v)}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {hours.map((h) => (
                    <SelectItem key={h.value} value={h.value}>{h.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <input type="hidden" name="start_hour" value={startHour} />
            </div>

            <div className="space-y-2">
              <Label>Término diário (Brasília)</Label>
              <Select value={endHour} onValueChange={(v) => v && setEndHour(v)}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {hours.map((h) => (
                    <SelectItem key={h.value} value={h.value}>{h.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <input type="hidden" name="end_hour" value={endHour} />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="theme">Tema central das publicações</Label>
            <Textarea
              id="theme"
              name="theme"
              required
              rows={3}
              placeholder="Ex.: Achadinhos de tecnologia e casa inteligente com melhor custo-benefício"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="visual_style">Direção visual das artes</Label>
            <div className="flex flex-wrap gap-1.5 pb-1">
              {STYLE_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setVisualStyle(preset.prompt)}
                  className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/50 px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
                >
                  <Sparkles className="size-3 text-primary" />
                  {preset.label}
                </button>
              ))}
            </div>
            <Textarea
              id="visual_style"
              name="visual_style"
              rows={2}
              value={visualStyle}
              onChange={(e) => setVisualStyle(e.target.value)}
              placeholder="Escolha um estilo acima ou descreva a estética visual..."
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button type="submit" disabled={pending}>
              {pending ? <><LoaderCircle className="animate-spin" />Ativando…</> : <><Bot />Ativar Piloto Automático</>}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}