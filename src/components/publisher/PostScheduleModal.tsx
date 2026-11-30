'use client'

import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { createSocialPost, generateSocialCaption } from '@/app/(private)/workspace/publisher/actions'
import { ASPECT_RATIOS, IMAGE_MODELS, STYLE_PRESETS } from '@/lib/ai/models'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { CalendarClock, Coins, LoaderCircle, Send, Sparkles, Wand2 } from 'lucide-react'

export function PostScheduleModal({
  open,
  onOpenChange,
  intent,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  intent: 'create' | 'schedule'
}) {
  const [pending, setPending] = useState(false)
  const [generatingCaption, setGeneratingCaption] = useState(false)
  const [platform, setPlatform] = useState('instagram')
  const [modelId, setModelId] = useState('auto')
  const [aspectRatio, setAspectRatio] = useState('4:5')
  const [caption, setCaption] = useState('')
  const [promptImage, setPromptImage] = useState('')
  const [briefing, setBriefing] = useState('')

  async function handleGenerateCaption() {
    setGeneratingCaption(true)
    const res = await generateSocialCaption(briefing || promptImage)
    setGeneratingCaption(false)
    if (res.error) {
      toast.error('Não foi possível gerar a legenda', { description: res.error })
      return
    }
    if (res.caption) {
      setCaption(res.caption)
      toast.success('Legenda gerada pelo Sherpa!')
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPending(true)
    const formData = new FormData(event.currentTarget)
    formData.set('caption', caption)
    formData.set('prompt_image', promptImage)
    const result = await createSocialPost(formData)
    setPending(false)

    if (result.error) {
      toast.error('Erro ao salvar publicação', { description: result.error })
      return
    }

    toast.success(intent === 'schedule' ? 'Publicação agendada!' : 'Post enviado para a fila!')
    setCaption('')
    setPromptImage('')
    setBriefing('')
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader className="pr-8">
          <div className="mb-1 flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
            {intent === 'schedule' ? <CalendarClock className="size-5" /> : <Sparkles className="size-5" />}
          </div>
          <DialogTitle className="text-xl">
            {intent === 'schedule' ? 'Agendar publicação' : 'Novo post com Sherpa'}
          </DialogTitle>
          <DialogDescription>
            Escolha o motor visual, a proporção e o conteúdo. Se não enviar imagem própria, a IA gera a arte automaticamente.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-3">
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

          <div className="space-y-2 rounded-xl border border-border bg-muted/30 p-3.5">
            <Label htmlFor="briefing" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Assistente Sherpa (opcional)
            </Label>
            <div className="flex gap-2">
              <Input
                id="briefing"
                value={briefing}
                onChange={(e) => setBriefing(e.target.value)}
                placeholder="Descreva o objetivo do post para o Sherpa redigir a legenda..."
              />
              <Button type="button" variant="secondary" onClick={handleGenerateCaption} disabled={generatingCaption}>
                {generatingCaption ? <LoaderCircle className="size-4 animate-spin" /> : <><Wand2 className="size-4" />Gerar</>}
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="caption">Legenda da publicação</Label>
            <Textarea
              id="caption"
              name="caption"
              required
              rows={4}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Escreva a legenda ou gere acima com o Sherpa..."
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="prompt_image">Prompt visual para IA (se não enviar arquivo)</Label>
            <div className="flex flex-wrap gap-1.5 pb-1">
              {STYLE_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setPromptImage((prev) => (prev ? `${prev}, ${preset.prompt}` : preset.prompt))}
                  className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/50 px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
                >
                  <Sparkles className="size-3 text-primary" />
                  {preset.label}
                </button>
              ))}
            </div>
            <Textarea
              id="prompt_image"
              name="prompt_image"
              rows={2}
              value={promptImage}
              onChange={(e) => setPromptImage(e.target.value)}
              placeholder="Descreva a cena visual (em português ou inglês)..."
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="image">Ou envie imagem própria (opcional)</Label>
              <Input id="image" name="image" type="file" accept="image/png,image/jpeg,image/webp" />
            </div>

            <div className="space-y-2">
              <Label htmlFor="scheduled_at">
                {intent === 'schedule' ? 'Data e hora do agendamento' : 'Agendar para (vazio = agora)'}
              </Label>
              <Input
                id="scheduled_at"
                name="scheduled_at"
                type="datetime-local"
                required={intent === 'schedule'}
              />
              <input type="hidden" name="schedule_required" value={intent === 'schedule' ? 'true' : 'false'} />
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button type="submit" disabled={pending}>
              {pending ? (
                <><LoaderCircle className="animate-spin" />Salvando…</>
              ) : intent === 'schedule' ? (
                <><CalendarClock />Confirmar agendamento</>
              ) : (
                <><Send />Enviar para fila</>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}