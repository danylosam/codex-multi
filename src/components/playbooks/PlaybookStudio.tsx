'use client'

import { useState } from 'react'
import Link from 'next/link'
import { toast } from 'sonner'
import type { MarketingPlaybook } from '@/lib/ai/playbooks'
import { generatePlaybookDraft, refinePlaybookCaption } from '@/app/(private)/workspace/playbooks/actions'
import { runStudioImageGeneration } from '@/app/(private)/workspace/studio/actions'
import { PostScheduleModal } from '@/components/publisher/PostScheduleModal'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  ArrowLeft,
  CalendarPlus,
  ChevronDown,
  ChevronUp,
  ImagePlus,
  LoaderCircle,
  RotateCcw,
  Sparkles,
  Wand2,
} from 'lucide-react'

export function PlaybookStudio({
  playbook,
  walletBalance,
  brandName,
  defaultAudience,
  defaultTone,
}: {
  playbook: MarketingPlaybook
  walletBalance: number
  brandName: string | null
  defaultAudience: string
  defaultTone: string
}) {
  const [topic, setTopic] = useState('')
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [objectiveOverride, setObjectiveOverride] = useState(playbook.commercialGoal)
  const [audienceOverride, setAudienceOverride] = useState(defaultAudience)
  const [toneOverride, setToneOverride] = useState(defaultTone)

  const [caption, setCaption] = useState('')
  const [imagePrompt, setImagePrompt] = useState('')
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [balance, setBalance] = useState(walletBalance)

  const [generatingDraft, setGeneratingDraft] = useState(false)
  const [generatingImage, setGeneratingImage] = useState(false)
  const [refining, setRefining] = useState(false)

  const [scheduleOpen, setScheduleOpen] = useState(false)
  const [schedulePrefill, setSchedulePrefill] = useState<any>(null)

  async function handleGenerateAll() {
    if (topic.trim().length < 4) {
      toast.error('Informe sobre o que é este post (produto ou tema de hoje).')
      return
    }

    setGeneratingDraft(true)
    const res = await generatePlaybookDraft({
      playbookId: playbook.id,
      topic,
      objectiveOverride,
      audienceOverride,
      toneOverride,
    })
    setGeneratingDraft(false)

    if ('error' in res && res.error) {
      toast.error('Não foi possível gerar o texto', { description: res.error })
      return
    }

    if ('caption' in res) {
      setCaption(res.caption || '')
      setImagePrompt(res.imagePrompt || '')
      toast.success('Legenda e direção visual prontas!')
    }
  }

  async function handleGenerateImage() {
    const promptToUse = imagePrompt.trim() || `${playbook.title} featuring ${topic.trim()}`
    if (promptToUse.length < 5) {
      toast.error('Gere o rascunho ou descreva a cena visual primeiro.')
      return
    }

    setGeneratingImage(true)
    const res = await runStudioImageGeneration({
      prompt: promptToUse,
      imageModelId: playbook.defaultImageModel,
      aspectRatio: playbook.aspectRatio,
      useBrandDna: true,
    })
    setGeneratingImage(false)

    if ('error' in res && res.error) {
      toast.error('Erro ao gerar imagem', { description: res.error })
      return
    }

    if ('imageUrl' in res && res.imageUrl) {
      setImageUrl(res.imageUrl)
      if (typeof res.newBalance === 'number') setBalance(res.newBalance)
      toast.success('Arte gerada!')
    }
  }

  async function handleRefine(instruction: 'mais-direto' | 'cta-forte' | 'mais-persuasivo') {
    if (!caption.trim()) return
    setRefining(true)
    const res = await refinePlaybookCaption({ caption, instruction })
    setRefining(false)
    if ('error' in res && res.error) {
      toast.error(res.error)
      return
    }
    if ('caption' in res && res.caption) {
      setCaption(res.caption)
      toast.success('Legenda refinada!')
    }
  }

  function handleSendToPublisher() {
    setSchedulePrefill({
      sherpaId: playbook.sherpaId,
      modelId: playbook.defaultImageModel,
      aspectRatio: playbook.aspectRatio,
      briefing: topic,
      promptImage: imagePrompt,
      caption,
      imageUrl: imageUrl ?? undefined,
    })
    setScheduleOpen(true)
  }

  return (
    <div className="space-y-6 pb-24">
      <div className="flex items-center justify-between border-b border-border pb-4">
        <div className="space-y-1">
          <Link
            href="/workspace/playbooks"
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            Voltar para Playbooks
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">{playbook.title}</h1>
            <Badge variant="secondary">{playbook.recommendedFormat}</Badge>
          </div>
        </div>
        <Badge variant="outline" className="hidden sm:inline-flex">
          DNA: {brandName || 'Ativo'}
        </Badge>
      </div>

      {/* Layout Enxuto de 2 Colunas */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Coluna Esquerda (Configuração rápida) */}
        <section className="space-y-4 rounded-2xl border border-border bg-card p-5 lg:col-span-5">
          <div className="space-y-1.5">
            <Label htmlFor="pb-topic" className="text-sm font-semibold">
              Sobre o que é este post hoje?
            </Label>
            <Textarea
              id="pb-topic"
              rows={4}
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Ex.: Mini seladora térmica portátil para cozinha, custa R$ 29,90 e evita alimentos murchos."
            />
          </div>

          <Button
            type="button"
            onClick={handleGenerateAll}
            disabled={generatingDraft}
            className="w-full gap-2"
          >
            {generatingDraft ? (
              <>
                <LoaderCircle className="size-4 animate-spin" />
                Escrevendo com seu DNA…
              </>
            ) : (
              <>
                <Sparkles className="size-4" />
                Gerar legenda + direção visual
              </>
            )}
          </Button>

          {/* Acordeão discreto de personalização avançada */}
          <div className="border-t border-border pt-3">
            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              className="flex w-full items-center justify-between text-xs font-medium text-muted-foreground hover:text-foreground"
            >
              <span>Personalização avançada (DNA aplicado)</span>
              {showAdvanced ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
            </button>

            {showAdvanced && (
              <div className="mt-3 space-y-3">
                <div className="space-y-1">
                  <Label className="text-xs">Objetivo da publicação</Label>
                  <Input
                    value={objectiveOverride}
                    onChange={(e) => setObjectiveOverride(e.target.value)}
                    className="h-9 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Público-alvo</Label>
                  <Input
                    value={audienceOverride}
                    onChange={(e) => setAudienceOverride(e.target.value)}
                    placeholder="Puxado automaticamente do DNA"
                    className="h-9 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Tom de voz</Label>
                  <Input
                    value={toneOverride}
                    onChange={(e) => setToneOverride(e.target.value)}
                    placeholder="Puxado automaticamente do DNA"
                    className="h-9 text-xs"
                  />
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Coluna Direita (Palco de Criação + Ações de 1 Clique) */}
        <section className="space-y-4 rounded-2xl border border-border bg-card p-5 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Prévia da Publicação</h2>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleGenerateImage}
              disabled={generatingImage || (!imagePrompt && !topic)}
              className="gap-1.5"
            >
              {generatingImage ? (
                <>
                  <LoaderCircle className="size-3.5 animate-spin" />
                  Gerando arte…
                </>
              ) : (
                <>
                  <ImagePlus className="size-3.5 text-primary" />
                  {imageUrl ? 'Gerar nova arte' : 'Gerar arte'}
                </>
              )}
            </Button>
          </div>

          {imageUrl ? (
            <div className="overflow-hidden rounded-xl border border-border bg-muted/20">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imageUrl}
                alt="Prévia gerada no Playbook Studio"
                className="max-h-80 w-full object-contain"
              />
            </div>
          ) : (
            <div className="flex h-44 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/15 text-center">
              <ImagePlus className="mb-2 size-6 text-muted-foreground/60" />
              <p className="text-xs text-muted-foreground">
                A arte será exibida aqui quando você clicar em <strong>Gerar arte</strong>.
              </p>
            </div>
          )}

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label htmlFor="pb-caption" className="text-xs font-semibold">
                Legenda (editável)
              </Label>
              <div className="flex flex-wrap gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={!caption || refining}
                  onClick={() => handleRefine('mais-direto')}
                  className="h-7 gap-1 px-2.5 text-[11px]"
                >
                  <Wand2 className="size-3 text-primary" />
                  Mais direto
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={!caption || refining}
                  onClick={() => handleRefine('cta-forte')}
                  className="h-7 gap-1 px-2.5 text-[11px]"
                >
                  CTA mais forte
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={!caption || refining}
                  onClick={() => handleRefine('mais-persuasivo')}
                  className="h-7 gap-1 px-2.5 text-[11px]"
                >
                  Mais persuasivo
                </Button>
              </div>
            </div>
            <Textarea
              id="pb-caption"
              rows={7}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Clique em 'Gerar legenda + direção visual' para criar o rascunho pronto..."
              className="resize-y text-sm"
            />
          </div>
        </section>
      </div>

      {/* Barra Fixa Inferior */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-5 py-3 lg:px-9">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleGenerateAll}
            disabled={generatingDraft || topic.trim().length < 4}
            className="gap-1.5"
          >
            <RotateCcw className="size-3.5" />
            Regenerar texto
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={!caption.trim()}
            onClick={handleSendToPublisher}
            className="gap-1.5"
          >
            <CalendarPlus className="size-4" />
            Aprovar e enviar à Esteira
          </Button>
        </div>
      </div>

      <PostScheduleModal
        open={scheduleOpen}
        onOpenChange={setScheduleOpen}
        intent="schedule"
        walletBalance={balance}
        prefill={schedulePrefill}
      />
    </div>
  )
}