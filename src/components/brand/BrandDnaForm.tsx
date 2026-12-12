"use client"

import { useState, type FormEvent } from "react"
import { toast } from "sonner"
import { extractBrandDnaWithSherpa, saveBrandDna } from "@/app/(private)/workspace/marca/actions"
import type { BrandDna } from "@/lib/brand/dna"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { CheckCircle2, Dna, LoaderCircle, Palette, Save, Sparkles, Target, Volume2, Wand2 } from "lucide-react"

const VISUAL_PRESETS = [
  "Minimalista Dark Glass 3D, iluminação editorial de estúdio, alto contraste",
  "Fotografia lifestyle natural, luz dourada, cores quentes e autênticas",
  "Layout comercial moderno, cores vibrantes, foco em produto e conversão",
  "Estética corporativa clean, fundo claro, tipografia elegante e sóbria",
]

const TONE_PRESETS = [
  "Direto, prático e orientado a resultados",
  "Didático, próximo e inspirador",
  "Autoridade técnica e sofisticado",
  "Persuasivo, energético e focado em oferta",
]

export function BrandDnaForm({
  initialDna,
  defaultBrandName = "",
}: {
  initialDna: BrandDna
  defaultBrandName?: string
}) {
  const [dna, setDna] = useState<BrandDna>({
    ...initialDna,
    brand_name: initialDna.brand_name || defaultBrandName,
  })
  const [rawImport, setRawImport] = useState("")
  const [extracting, setExtracting] = useState(false)
  const [saving, setSaving] = useState(false)

  function updateField<K extends keyof BrandDna>(key: K, value: BrandDna[K]) {
    setDna((prev) => ({ ...prev, [key]: value }))
  }

  async function handleExtract() {
    setExtracting(true)
    const res = await extractBrandDnaWithSherpa(rawImport)
    setExtracting(false)

    if (res.error) {
      toast.error("Falha na extração", { description: res.error })
      return
    }

    if (res.dna) {
      setDna((prev) => ({
        ...prev,
        brand_name: res.dna?.brand_name || prev.brand_name,
        niche: res.dna?.niche || prev.niche,
        offer_summary: res.dna?.offer_summary || prev.offer_summary,
        target_audience: res.dna?.target_audience || prev.target_audience,
        pain_points: res.dna?.pain_points || prev.pain_points,
        tone_of_voice: res.dna?.tone_of_voice || prev.tone_of_voice,
        visual_direction: res.dna?.visual_direction || prev.visual_direction,
        forbidden_words: res.dna?.forbidden_words || prev.forbidden_words,
      }))
      toast.success("DNA da Marca estruturado pelo Sherpa! Revise os campos abaixo e salve.")
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    const formData = new FormData(event.currentTarget)
    const res = await saveBrandDna(formData)
    setSaving(false)

    if (res.error) {
      toast.error("Erro ao salvar", { description: res.error })
      return
    }

    toast.success("Cofre de DNA da Marca atualizado!", {
      description: "Todos os Sherpas e o Piloto Automático já usarão este perfil automaticamente.",
    })
  }

  return (
    <div className="space-y-8">
      <Card className="rounded-2xl border-primary/20 bg-primary/[0.03] p-5 sm:p-6">
        <div className="flex flex-col gap-4">
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Wand2 className="size-5" />
            </span>
            <div>
              <h2 className="text-base font-semibold">Extrair DNA automaticamente com Sherpa</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Cole abaixo a bio do seu Instagram, o texto da sua página de vendas ou um resumo livre do seu negócio. O Sherpa preenche todo o cofre para você.
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <Textarea
              rows={3}
              value={rawImport}
              onChange={(e) => setRawImport(e.target.value)}
              placeholder="Ex.: Somos a Fábrica de Prompts (@fabricadeprompts1), ajudamos empreendedores e criadores a automatizar seu marketing e criar conteúdos profissionais usando Inteligência Artificial..."
              className="bg-background"
            />
            <Button
              type="button"
              disabled={extracting}
              onClick={handleExtract}
              className="shrink-0 sm:h-auto sm:px-5"
            >
              {extracting ? (
                <>
                  <LoaderCircle className="mr-2 size-4 animate-spin" />
                  Analisando…
                </>
              ) : (
                <>
                  <Sparkles className="mr-2 size-4" />
                  Preencher com IA
                </>
              )}
            </Button>
          </div>
        </div>
      </Card>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card className="space-y-5 rounded-2xl border border-border p-5 sm:p-6">
          <div className="flex items-center gap-2 border-b border-border pb-3">
            <Dna className="size-4 text-primary" />
            <h3 className="font-semibold">1. Identidade & Oferta Principal</h3>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="brand_name">Nome da Marca ou @Perfil *</Label>
              <Input
                id="brand_name"
                name="brand_name"
                required
                value={dna.brand_name}
                onChange={(e) => updateField("brand_name", e.target.value)}
                placeholder="Ex.: MultiAgentes Studio / @dannymalagueta"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="niche">Nicho & Segmento</Label>
              <Input
                id="niche"
                name="niche"
                value={dna.niche}
                onChange={(e) => updateField("niche", e.target.value)}
                placeholder="Ex.: SaaS de IA, Marketing Digital e Automação"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="offer_summary">O que vendemos & Diferenciais *</Label>
            <Textarea
              id="offer_summary"
              name="offer_summary"
              required
              rows={3}
              value={dna.offer_summary}
              onChange={(e) => updateField("offer_summary", e.target.value)}
              placeholder="Descreva seus produtos/serviços, faixa de preço e por que o cliente deve escolher você..."
            />
          </div>
        </Card>

        <Card className="space-y-5 rounded-2xl border border-border p-5 sm:p-6">
          <div className="flex items-center gap-2 border-b border-border pb-3">
            <Target className="size-4 text-primary" />
            <h3 className="font-semibold">2. Público-Alvo & Dores Reais</h3>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="target_audience">Quem é o cliente ideal?</Label>
              <Textarea
                id="target_audience"
                name="target_audience"
                rows={3}
                value={dna.target_audience}
                onChange={(e) => updateField("target_audience", e.target.value)}
                placeholder="Ex.: Donos de pequenos negócios, infoprodutores e social medias que não têm tempo para postar todo dia..."
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="pain_points">Dores, Objeções & Desejos</Label>
              <Textarea
                id="pain_points"
                name="pain_points"
                rows={3}
                value={dna.pain_points}
                onChange={(e) => updateField("pain_points", e.target.value)}
                placeholder="Ex.: Falta de constância no Instagram, bloqueio criativo, custo alto de agência, desejo de vender no automático..."
              />
            </div>
          </div>
        </Card>

        <Card className="space-y-5 rounded-2xl border border-border p-5 sm:p-6">
          <div className="flex items-center gap-2 border-b border-border pb-3">
            <Volume2 className="size-4 text-primary" />
            <h3 className="font-semibold">3. Tom de Voz & Direção Visual</h3>
          </div>

          <div className="space-y-2">
            <Label htmlFor="tone_of_voice">Tom de Voz nas Legendas</Label>
            <div className="flex flex-wrap gap-1.5 pb-1">
              {TONE_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => updateField("tone_of_voice", preset)}
                  className="rounded-full border border-border bg-muted/50 px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
                >
                  {preset}
                </button>
              ))}
            </div>
            <Input
              id="tone_of_voice"
              name="tone_of_voice"
              value={dna.tone_of_voice}
              onChange={(e) => updateField("tone_of_voice", e.target.value)}
              placeholder="Como os Sherpas devem falar com sua audiência?"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="visual_direction" className="flex items-center gap-1.5">
              <Palette className="size-3.5 text-primary" />
              Direção Visual Padrão (Paleta & Estética das Imagens)
            </Label>
            <div className="flex flex-wrap gap-1.5 pb-1">
              {VISUAL_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => updateField("visual_direction", preset)}
                  className="rounded-full border border-border bg-muted/50 px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
                >
                  {preset}
                </button>
              ))}
            </div>
            <Textarea
              id="visual_direction"
              name="visual_direction"
              rows={2}
              value={dna.visual_direction}
              onChange={(e) => updateField("visual_direction", e.target.value)}
              placeholder="Cores predominantes, iluminação, estilo fotográfico ou 3D..."
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="forbidden_words">Palavras ou Clichês Proibidos (opcional)</Label>
            <Input
              id="forbidden_words"
              name="forbidden_words"
              value={dna.forbidden_words}
              onChange={(e) => updateField("forbidden_words", e.target.value)}
              placeholder="Ex.: arrasta pra cima, compre já, fórmula mágica, barato"
            />
          </div>
        </Card>

        <div className="flex items-center justify-between gap-4">
          {dna.updated_at ? (
            <span className="inline-flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="size-4" />
              Última sincronização:{" "}
              {new Date(dna.updated_at).toLocaleString("pt-BR", {
                timeZone: "America/Sao_Paulo",
                dateStyle: "short",
                timeStyle: "short",
              })}
            </span>
          ) : (
            <span className="text-xs text-muted-foreground">
              Preencha e salve para ativar a memória de marca em todos os Sherpas.
            </span>
          )}

          <Button type="submit" size="lg" disabled={saving}>
            {saving ? (
              <>
                <LoaderCircle className="mr-2 size-4 animate-spin" />
                Salvando DNA…
              </>
            ) : (
              <>
                <Save className="mr-2 size-4" />
                Salvar DNA da Marca
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  )
}
