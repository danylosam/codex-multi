'use client'

import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { calibrateBusinessStudio } from '@/app/(private)/workspace/studio/actions'
import type { CalibrationAnswers, CustomStudioShortcut } from '@/lib/ai/studio-architect'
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
import { LoaderCircle, Sparkles, Target, Wand2 } from 'lucide-react'

const GOALS: Array<{ id: CalibrationAnswers['monthlyGoal']; title: string; desc: string }> = [
  { id: 'vendas', title: 'Venda Direta', desc: 'Ofertas, cliques e conversão rápida' },
  { id: 'autoridade', title: 'Autoridade', desc: 'Confiança, bastidores e posicionamento' },
  { id: 'alcance', title: 'Alcance & Viral', desc: 'Salvamentos, listas e novos seguidores' },
]

export function BusinessCalibrationModal({
  open,
  onOpenChange,
  onCalibrated,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCalibrated: (shortcuts: CustomStudioShortcut[]) => void
}) {
  const [mainOfferAndObjection, setMainOfferAndObjection] = useState('')
  const [visualVibe, setVisualVibe] = useState('')
  const [monthlyGoal, setMonthlyGoal] = useState<CalibrationAnswers['monthlyGoal']>('vendas')
  const [pending, setPending] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (mainOfferAndObjection.trim().length < 8) {
      toast.error('Conte um pouco mais sobre o que você vende e a principal objeção.')
      return
    }

    setPending(true)
    const res = await calibrateBusinessStudio({
      mainOfferAndObjection,
      visualVibe: visualVibe.trim() || 'Clean, moderno, iluminação de estúdio e cores fiéis à marca',
      monthlyGoal,
    })
    setPending(false)

    if ('error' in res && res.error) {
      toast.error('Não foi possível calibrar', { description: res.error })
      return
    }

    if ('shortcuts' in res && res.shortcuts) {
      onCalibrated(res.shortcuts)
      toast.success('Negócio calibrado! Seus 6 botões inteligentes estão prontos.')
      onOpenChange(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <div className="mb-1 flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Wand2 className="size-5" />
          </div>
          <DialogTitle className="text-xl">Calibrar Cérebro do Negócio</DialogTitle>
          <DialogDescription>
            Responda 3 perguntas rápidas. O Agente Arquiteto vai compilar o padrão da sua marca e criar 6 botões sob medida para o seu Estúdio.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="cal-offer">
              1. O que você mais quer vender agora e qual a maior desculpa do cliente?
            </Label>
            <Textarea
              id="cal-offer"
              required
              rows={3}
              value={mainOfferAndObjection}
              onChange={(e) => setMainOfferAndObjection(e.target.value)}
              placeholder="Ex.: Achadinhos de casa e tecnologia da Shopee. A maior objeção é medo de comprar produto ruim ou pagar caro no frete."
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cal-visual">
              2. Qual o clima visual da sua marca?
            </Label>
            <Textarea
              id="cal-visual"
              rows={2}
              value={visualVibe}
              onChange={(e) => setVisualVibe(e.target.value)}
              placeholder="Ex.: Fotos reais bem iluminadas, fundo limpo, contraste forte em laranja/escuro, sem cara de arte amadora."
            />
          </div>

          <div className="space-y-2">
            <Label className="flex items-center gap-1.5">
              <Target className="size-3.5 text-primary" />
              3. Qual o foco principal deste mês?
            </Label>
            <div className="grid gap-2 sm:grid-cols-3">
              {GOALS.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setMonthlyGoal(g.id)}
                  className={`rounded-xl border p-2.5 text-left transition-colors ${
                    monthlyGoal === g.id
                      ? 'border-primary bg-primary/10 text-foreground'
                      : 'border-border bg-muted/20 text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <span className="block text-xs font-semibold">{g.title}</span>
                  <span className="mt-0.5 block text-[11px] opacity-80">{g.desc}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? (
                <>
                  <LoaderCircle className="mr-1.5 size-4 animate-spin" />
                  Criando botões…
                </>
              ) : (
                <>
                  <Sparkles className="mr-1.5 size-4" />
                  Gerar meus 6 botões
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}