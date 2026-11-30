'use client'

import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { createAutopilotRule } from '@/app/(private)/workspace/publisher/actions'
import { ASPECT_RATIOS, IMAGE_MODELS, STYLE_PRESETS } from '@/lib/ai/models'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Bot, Coins, LoaderCircle, Sparkles } from 'lucide-react'

const hours = Array.from({ length: 24 }, (_, i) => ({
  value: String(i),
  label: `${String(i).padStart(2, '0')}:00`,
}))

export function AutopilotModal({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [pending, setPending] = useState(false)
  const [platform, setPlatform] = useState('instagram')
  const [modelId, setModelId] = useState('auto')
  const [aspectRatio, setAspectRatio] = useState('4:5')
  const [visualStyle, setVisualStyle] = useState('')
  const [startHour, setStartHour] = useState('6')
  const [endHour, setEndHour] = useState('12')
  const [intervalHours, setIntervalHours] = useState('1')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPending(true)
    const result = await createAutopilotRule(new FormData(event.currentTarget))
    setPending(false)
    if (result.error) {
      toast.error('Atenção no Piloto Automático', { description: result.error })
      return
    }
    toast.success('Piloto Automático ativado!', {
      description: 'Os próximos horários já foram gerados com IA e entraram na fila.',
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
            Escolha o motor visual, a proporção e o tema. A IA cria e abastece sua fila todos os dias automaticamente.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Modelo de Imagem</Label>
              <Select value={modelId} onValueChange={(v) => v && setModelId(v)}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {IMAGE_MODELS.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      <span className="flex items-center gap-2">
                        <span>{m.name}</span>
                        <span className="inline-flex items-center gap-0.5 text-xs text-amber-500">
                          <Coins className="size-3" /> {m.credits}
                        </span>
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <input type="hidden" name="model_id" value={modelId} />
            </div>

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
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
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

            <div className="space-y-2">
              <Label>Frequência</Label>
              <Select value={intervalHours} onValueChange={(v) => v && setIntervalHours(v)}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">De hora em hora (1h)</SelectItem>
                  <SelectItem value="2">A cada 2 horas</SelectItem>
                  <SelectItem value="3">A cada 3 horas</SelectItem>
                  <SelectItem value="4">A cada 4 horas</SelectItem>
                  <SelectItem value="6">A cada 6 horas</SelectItem>
                  <SelectItem value="24">1x por dia (no horário inicial)</SelectItem>
                </SelectContent>
              </Select>
              <input type="hidden" name="interval_hours" value={intervalHours} />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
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
              placeholder="Ex.: Dicas práticas de inteligência artificial, produtividade e automação para empreendedores"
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
            <Input
              id="visual_style"
              name="visual_style"
              value={visualStyle}
              onChange={(e) => setVisualStyle(e.target.value)}
              placeholder="Escolha um atalho acima ou descreva o estilo visual..."
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button type="submit" disabled={pending}>
              {pending ? <><LoaderCircle className="animate-spin" />Gerando esteira com IA…</> : <><Bot />Ativar Piloto Automático</>}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}