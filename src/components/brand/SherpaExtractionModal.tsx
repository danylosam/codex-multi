'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import {
  extractBrandDnaWithSherpa,
  type SherpaExtractionResult,
} from '@/app/(private)/workspace/marca/actions'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { CheckCircle2, LoaderCircle, Sparkles, Wand2, AlertCircle } from 'lucide-react'

const FIELD_LABELS: Record<keyof SherpaExtractionResult, string> = {
  brand_name: 'Nome da Marca',
  segment: 'Segmento / Nicho',
  tagline: 'Proposta de Valor',
  target_audience: 'Público-Alvo',
  pain_points: 'Dores e Objeções',
  tone_of_voice: 'Tom de Voz',
  positioning: 'Posicionamento',
  differentiators: 'Diferenciais',
  permanent_arguments: 'Argumentos Permanentes',
}

export function SherpaExtractionModal({
  open,
  onOpenChange,
  onApply,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onApply: (data: Partial<Record<keyof SherpaExtractionResult, string>>) => void
}) {
  const [step, setStep] = useState<'feed' | 'review'>('feed')
  const [sourceText, setSourceText] = useState('')
  const [loading, setLoading] = useState(false)
  const [extracted, setExtracted] = useState<SherpaExtractionResult | null>(null)
  const [draftValues, setDraftValues] = useState<Partial<Record<keyof SherpaExtractionResult, string>>>({})

  async function handleAnalyze() {
    setLoading(true)
    const res = await extractBrandDnaWithSherpa(sourceText)
    setLoading(false)

    if ('error' in res && res.error) {
      toast.error('Erro na extração', { description: res.error })
      return
    }

    if ('extracted' in res && res.extracted) {
      setExtracted(res.extracted)
      const initial: Partial<Record<keyof SherpaExtractionResult, string>> = {}
      for (const [k, v] of Object.entries(res.extracted)) {
        if (v?.value) {
          initial[k as keyof SherpaExtractionResult] = v.value
        }
      }
      setDraftValues(initial)
      setStep('review')
    }
  }

  function handleConfirm() {
    onApply(draftValues)
    toast.success('DNA preenchido! Revise as abas e clique em Salvar DNA.')
    setStep('feed')
    setSourceText('')
    setExtracted(null)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <div className="mb-1 flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Wand2 className="size-5" />
          </div>
          <DialogTitle className="text-xl">
            {step === 'feed'
              ? 'Sherpa — Alimentar Inteligência do DNA'
              : 'Revisar informações extraídas'}
          </DialogTitle>
          <DialogDescription>
            {step === 'feed'
              ? 'Cole um texto sobre sua empresa, bio do Instagram ou descrição da sua oferta. O Sherpa vai organizar tudo separando fatos declarados de sugestões.'
              : 'Confira abaixo o que foi encontrado no seu texto e o que foi inferido pela IA. Você pode editar qualquer campo antes de aplicar.'}
          </DialogDescription>
        </DialogHeader>

        {step === 'feed' ? (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="sherpa-source">
                Texto livre, bio do Instagram ou descrição da empresa
              </Label>
              <Textarea
                id="sherpa-source"
                rows={7}
                value={sourceText}
                onChange={(e) => setSourceText(e.target.value)}
                placeholder="Ex.: Somos uma loja de produtos para casa, trabalhamos com ofertas da Shopee e Mercado Livre, buscamos produtos diferentes e preços acessíveis..."
              />
            </div>

            <div className="flex justify-end gap-2 border-t border-border pt-4">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancelar
              </Button>
              <Button
                type="button"
                disabled={loading || sourceText.trim().length < 15}
                onClick={handleAnalyze}
                className="gap-1.5"
              >
                {loading ? (
                  <>
                    <LoaderCircle className="size-4 animate-spin" />
                    Analisando…
                  </>
                ) : (
                  <>
                    <Sparkles className="size-4" />
                    Extrair DNA com Sherpa
                  </>
                )}
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="space-y-3">
              {extracted &&
                (Object.keys(FIELD_LABELS) as Array<keyof SherpaExtractionResult>)
                  .filter((k) => extracted[k]?.value)
                  .map((key) => {
                    const item = extracted[key]!
                    const isDeclared = item.status === 'declared'
                    return (
                      <div key={String(key)} className="space-y-1.5 rounded-xl border border-border bg-muted/20 p-3">
                        <div className="flex items-center justify-between gap-2">
                          <Label className="text-xs font-semibold">{FIELD_LABELS[key]}</Label>
                          <Badge
                            variant="outline"
                            className={
                              isDeclared
                                ? 'border-emerald-500/40 text-[10px] text-emerald-500'
                                : 'border-amber-500/40 text-[10px] text-amber-500'
                            }
                          >
                            {isDeclared ? (
                              <span className="inline-flex items-center gap-1">
                                <CheckCircle2 className="size-3" />
                                Declarado
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1">
                                <AlertCircle className="size-3" />
                                Sugestão — Revisar
                              </span>
                            )}
                          </Badge>
                        </div>
                        <Textarea
                          rows={2}
                          value={draftValues[key] ?? ''}
                          onChange={(e) =>
                            setDraftValues((prev) => ({ ...prev, [key]: e.target.value }))
                          }
                          className="text-xs"
                        />
                      </div>
                    )
                  })}
            </div>

            <div className="flex justify-between gap-2 border-t border-border pt-4">
              <Button type="button" variant="outline" onClick={() => setStep('feed')}>
                Voltar
              </Button>
              <Button type="button" onClick={handleConfirm} className="gap-1.5">
                <CheckCircle2 className="size-4" />
                Confirmar e aplicar ao DNA
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}