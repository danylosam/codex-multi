'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { createSocialPost, generateSocialCaption } from '@/app/(private)/workspace/publisher/actions'
import { ASPECT_RATIOS, STYLE_PRESETS } from '@/lib/ai/models'
import type { SherpaSpecialist, SherpaSpecialistId } from '@/lib/ai/sherpas'
import { ImageModelSelector } from '@/components/ai/ImageModelSelector'
import { SherpaSelector } from './SherpaSelector'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { CalendarClock, LoaderCircle, MessageSquare, Send, Sparkles, Wand2 } from 'lucide-react'

export type PostModalPrefill = {
  sherpaId?: SherpaSpecialistId
  modelId?: string
  aspectRatio?: string
  briefing?: string
  promptImage?: string
  caption?: string
}

export function PostScheduleModal({
  open,
  onOpenChange,
  intent,
  walletBalance,
  prefill,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  intent: 'create' | 'schedule'
  walletBalance?: number
  prefill?: PostModalPrefill | null
}) {
  const [pending, setPending] = useState(false)
  const [generatingCaption, setGeneratingCaption] = useState(false)
  const [sherpaId, setSherpaId] = useState<SherpaSpecialistId>('copywriter')
  const [platform, setPlatform] = useState('instagram')
  const [modelId, setModelId] = useState('gpt-image')
  const [aspectRatio, setAspectRatio] = useState('4:5')
  const [caption, setCaption] = useState('')
  const [promptImage, setPromptImage] = useState('')
  const [briefing, setBriefing] = useState('')
  const [hasCustomFile, setHasCustomFile] = useState(false)

  useEffect(() => {
    if (!open || !prefill) return
    if (prefill.sherpaId) setSherpaId(prefill.sherpaId)
    if (prefill.modelId) setModelId(prefill.modelId)
    if (prefill.aspectRatio) setAspectRatio(prefill.aspectRatio)
    if (prefill.briefing !== undefined) setBriefing(prefill.briefing)
    if (prefill.promptImage !== undefined) setPromptImage(prefill.promptImage)
    if (prefill.caption !== undefined) setCaption(prefill.caption)
  }, [open, prefill])

  function handleSherpaSelect(specialist: SherpaSpecialist) {
    setSherpaId(specialist.id)
    setModelId(specialist.recommendedModelId)
    if (!promptImage.trim()) {
      setPromptImage(specialist.defaultVisualDirection)
    }
  }

  const hasDraft = Boolean(caption.trim())

  async function handleGenerateOrRefine() {
    setGeneratingCaption(true)
    const res = await generateSocialCaption(briefing || promptImage, sherpaId, {
      currentCaption: caption,
      currentVisualPrompt: promptImage,
    })
    setGeneratingCaption(false)

    if ('error' in res) {
      toast.error('Não foi possível processar o comando', { description: res.error })
      return
    }
    if ('caption' in res && res.caption) {
      setCaption(res.caption)
      if (res.visualPrompt) {
        setPromptImage(res.visualPrompt)
      }
      setBriefing('')
      toast.success(
        hasDraft
          ? 'Post refinado conforme seu comando!'
          : 'Legenda e direção visual criadas pelo Sherpa!'
      )
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPending(true)
    const formData = new FormData(event.currentTarget)
    formData.set('caption', caption)
    formData.set('prompt_image', promptImage)
    formData.set('sherpa_id', sherpaId)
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
    setHasCustomFile(false)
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
            {intent === 'schedule' ? 'Agendar publicação' : 'Novo post com Conselho de Sherpas'}
          </DialogTitle>
          <DialogDescription>
            Converse com o Sherpa para criar ou refinar a legenda e a direção de arte anti-alucinação antes de publicar.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5">
          <SherpaSelector value={sherpaId} onSelect={handleSherpaSelect} />
          <input type="hidden" name="sherpa_id" value={sherpaId} />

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

          <ImageModelSelector
            value={modelId}
            onChange={setModelId}
            walletBalance={walletBalance}
            multiplier={hasCustomFile ? 0 : 1}
          />

          <div className="space-y-2 rounded-xl border border-primary/25 bg-primary/[0.04] p-3.5">
            <Label htmlFor="briefing" className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-primary">
              <MessageSquare className="size-3.5" />
              {hasDraft
                ? 'Refinar com o Sherpa (ex.: "deixe mais curto e mude o fundo para escritório")'
                : 'Descreva o produto ou ideia do post para o Sherpa'}
            </Label>
            <div className="flex gap-2">
              <Input
                id="briefing"
                value={briefing}
                onChange={(e) => setBriefing(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    handleGenerateOrRefine()
                  }
                }}
                placeholder={
                  hasDraft
                    ? 'Digite um comando de ajuste na legenda ou na cena visual...'
                    : 'Ex.: Garrafa térmica digital que mostra a temperatura da água, foco em economia...'
                }
              />
              <Button type="button" variant="secondary" onClick={handleGenerateOrRefine} disabled={generatingCaption}>
                {generatingCaption ? (
                  <LoaderCircle className="size-4 animate-spin" />
                ) : (
                  <>
                    <Wand2 className="size-4" />
                    {hasDraft ? 'Refinar' : 'Criar'}
                  </>
                )}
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
              placeholder="Escreva a legenda ou peça ao Sherpa acima..."
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="prompt_image">Direção de arte visual (engenharia anti-alucinação)</Label>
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
              placeholder="Descreva a cena visual ou deixe o Sherpa estruturar automaticamente..."
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="image">Ou envie imagem própria (grátis)</Label>
              <Input
                id="image"
                name="image"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => setHasCustomFile(Boolean(e.target.files?.length))}
              />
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