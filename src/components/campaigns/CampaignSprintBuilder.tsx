'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { generateCampaignSprint } from '@/app/(private)/workspace/campanhas/actions'
import { ASPECT_RATIOS } from '@/lib/ai/models'
import type { SherpaSpecialist, SherpaSpecialistId } from '@/lib/ai/sherpas'
import { ImageModelSelector } from '@/components/ai/ImageModelSelector'
import { SherpaSelector } from '@/components/publisher/SherpaSelector'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { CalendarRange, LoaderCircle, Rocket, Sparkles } from 'lucide-react'

const SPRINT_PRESETS = [
  'Aquecimento de 5 dias para oferta principal da marca com quebra de objeções e chamada final',
  'Sequência de autoridade e bastidores para atrair clientes qualificados sem parecer vendedor',
  'Semana de achadinhos campeões de custo-benefício com urgência e prova prática',
]

export function CampaignSprintBuilder({ walletBalance }: { walletBalance: number }) {
  const router = useRouter()
  const [pending, setPending] = useState(false)
  const [sherpaId, setSherpaId] = useState<SherpaSpecialistId>('copywriter')
  const [modelId, setModelId] = useState('gpt-image')
  const [aspectRatio, setAspectRatio] = useState('4:5')
  const [platform, setPlatform] = useState('instagram')
  const [daysCount, setDaysCount] = useState('5')
  const [goal, setGoal] = useState('')
  const [startDate, setStartDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [postHour, setPostHour] = useState('10:00')

  function handleSherpaSelect(specialist: SherpaSpecialist) {
    setSherpaId(specialist.id)
    setModelId(specialist.recommendedModelId)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPending(true)
    const formData = new FormData(event.currentTarget)
    formData.set('sherpa_id', sherpaId)
    formData.set('model_id', modelId)
    formData.set('aspect_ratio', aspectRatio)
    formData.set('platform', platform)
    formData.set('days_count', daysCount)

    const res = await generateCampaignSprint(formData)
    setPending(false)

    if (res.error) {
      toast.error('Não foi possível criar a campanha', { description: res.error })
      return
    }

    toast.success(`Campanha de ${res.created} dias enviada para a Esteira!`, {
      description: 'Redirecionando para você revisar as legendas e gerar prévias visuais.',
    })
    router.push('/workspace/publisher')
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card className="space-y-5 rounded-2xl border border-border p-5 sm:p-6">
        <SherpaSelector
          value={sherpaId}
          onSelect={handleSherpaSelect}
          label="1. Escolha o Sherpa Líder da Campanha"
        />

        <div className="space-y-2">
          <Label htmlFor="goal">2. Objetivo & Tema Central da Campanha *</Label>
          <div className="flex flex-wrap gap-1.5 pb-1">
            {SPRINT_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setGoal(preset)}
                className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/50 px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
              >
                <Sparkles className="size-3 text-primary" />
                {preset.slice(0, 48)}…
              </button>
            ))}
          </div>
          <Textarea
            id="goal"
            name="goal"
            required
            rows={3}
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            placeholder="Descreva o que você quer alcançar nesta sequência de dias (ex.: lançar um produto, aquecer audiência, divulgar promoção)..."
          />
        </div>
      </Card>

      <Card className="space-y-5 rounded-2xl border border-border p-5 sm:p-6">
        <div className="flex items-center gap-2 border-b border-border pb-3">
          <CalendarRange className="size-4 text-primary" />
          <h3 className="font-semibold">3. Duração, Cronograma & Motor Visual</h3>
        </div>

        <div className="grid gap-4 sm:grid-cols-4">
          <div className="space-y-2">
            <Label>Duração da Sprint</Label>
            <Select value={daysCount} onValueChange={(v) => v && setDaysCount(v)}>
              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="3">3 dias (3 posts)</SelectItem>
                <SelectItem value="5">5 dias (5 posts)</SelectItem>
                <SelectItem value="7">7 dias (Semana cheia)</SelectItem>
              </SelectContent>
            </Select>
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
          </div>

          <div className="space-y-2">
            <Label htmlFor="start_date">Data de Início</Label>
            <Input
              id="start_date"
              name="start_date"
              type="date"
              required
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="post_hour">Horário Diário (Brasília)</Label>
            <Input
              id="post_hour"
              name="post_hour"
              type="time"
              required
              value={postHour}
              onChange={(e) => setPostHour(e.target.value)}
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Proporção das Artes</Label>
            <Select value={aspectRatio} onValueChange={(v) => v && setAspectRatio(v)}>
              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                {ASPECT_RATIOS.map((a) => (
                  <SelectItem key={a.id} value={a.id}>{a.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <ImageModelSelector
          value={modelId}
          onChange={setModelId}
          walletBalance={walletBalance}
          multiplier={Number(daysCount)}
          label={`Motor Visual da Campanha (${daysCount} artes)`}
        />
      </Card>

      <div className="flex justify-end">
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? (
            <>
              <LoaderCircle className="mr-2 size-4 animate-spin" />
              Gerando sequência de {daysCount} dias…
            </>
          ) : (
            <>
              <Rocket className="mr-2 size-4" />
              Gerar Campanha de {daysCount} Dias na Esteira
            </>
          )}
        </Button>
      </div>
    </form>
  )
}