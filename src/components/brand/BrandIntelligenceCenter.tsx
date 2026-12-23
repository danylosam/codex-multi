'use client'

import { SherpaExtractionModal } from './SherpaExtractionModal'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { saveBrandIntelligence } from '@/app/(private)/workspace/marca/actions'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  AlertCircle,
  CheckCircle2,
  CircleDashed,
  LoaderCircle,
  Palette,
  Save,
  Sparkles,
  Store,
  Target,
  Type,
  Users,
  MessageSquareText,
} from 'lucide-react'

export type BrandDnaRecord = {
  brand_name?: string | null
  segment?: string | null
  tagline?: string | null
  logo_url?: string | null
  target_audience?: string | null
  pain_points?: string | null
  tone_of_voice?: string | null
  communication_examples?: string | null
  primary_color?: string | null
  secondary_color?: string | null
  font_style?: string | null
  positioning?: string | null
  differentiators?: string | null
  permanent_arguments?: string | null
  volatile_offers?: string | null
  volatile_updated_at?: string | null
  updated_at?: string | null
}

type TabId = 'identidade' | 'publico' | 'verbal' | 'visual' | 'posicionamento' | 'comercial'

type TabStatus = 'completo' | 'incompleto' | 'vazio'

const FONT_STYLES = [
  'Moderna & Limpa',
  'Editorial & Sofisticada',
  'Impactante & Direta',
  'Amigável & Acolhedora',
]

export function BrandIntelligenceCenter({
  initialData,
  onOpenSherpa,
}: {
  initialData: BrandDnaRecord | null
  onOpenSherpa?: () => void
}) {
  const [activeTab, setActiveTab] = useState<TabId>('identidade')
  const [saving, setSaving] = useState(false)
  const [sherpaOpen, setSherpaOpen] = useState(false)

  // Estados das 6 dimensões
  const [brandName, setBrandName] = useState(initialData?.brand_name ?? '')
  const [segment, setSegment] = useState(initialData?.segment ?? '')
  const [tagline, setTagline] = useState(initialData?.tagline ?? '')
  const [logoUrl, setLogoUrl] = useState(initialData?.logo_url ?? '')

  const [targetAudience, setTargetAudience] = useState(initialData?.target_audience ?? '')
  const [painPoints, setPainPoints] = useState(initialData?.pain_points ?? '')

  const [toneOfVoice, setToneOfVoice] = useState(initialData?.tone_of_voice ?? '')
  const [communicationExamples, setCommunicationExamples] = useState(
    initialData?.communication_examples ?? ''
  )

  const [primaryColor, setPrimaryColor] = useState(initialData?.primary_color || '#f97316')
  const [secondaryColor, setSecondaryColor] = useState(initialData?.secondary_color || '#0f172a')
  const [fontStyle, setFontStyle] = useState(initialData?.font_style || 'Moderna & Limpa')

  const [positioning, setPositioning] = useState(initialData?.positioning ?? '')
  const [differentiators, setDifferentiators] = useState(initialData?.differentiators ?? '')

  const [permanentArguments, setPermanentArguments] = useState(
    initialData?.permanent_arguments ?? ''
  )
  const [volatileOffers, setVolatileOffers] = useState(initialData?.volatile_offers ?? '')

  // Cálculo de status de cada aba e completude geral
  const tabStatus = useMemo<Record<TabId, TabStatus>>(() => {
    const check = (vals: string[]): TabStatus => {
      const filled = vals.filter((v) => v.trim().length > 0).length
      if (filled === 0) return 'vazio'
      if (filled === vals.length) return 'completo'
      return 'incompleto'
    }

    return {
      identidade: check([brandName, segment, tagline]),
      publico: check([targetAudience, painPoints]),
      verbal: check([toneOfVoice, communicationExamples]),
      visual: check([primaryColor, secondaryColor, fontStyle]),
      posicionamento: check([positioning, differentiators]),
      comercial: check([permanentArguments, volatileOffers]),
    }
  }, [
    brandName,
    segment,
    tagline,
    targetAudience,
    painPoints,
    toneOfVoice,
    communicationExamples,
    primaryColor,
    secondaryColor,
    fontStyle,
    positioning,
    differentiators,
    permanentArguments,
    volatileOffers,
  ])

  const completeness = useMemo(() => {
    const weights: number[] = Object.values(tabStatus).map((s) =>
      s === 'completo' ? 100 : s === 'incompleto' ? 50 : 0
    )
    return Math.round(weights.reduce((a, b) => a + b, 0) / weights.length)
    
  }, [tabStatus])

  async function handleSave() {
    setSaving(true)
    const res = await saveBrandIntelligence({
      brand_name: brandName,
      segment,
      tagline,
      logo_url: logoUrl,
      target_audience: targetAudience,
      pain_points: painPoints,
      tone_of_voice: toneOfVoice,
      communication_examples: communicationExamples,
      primary_color: primaryColor,
      secondary_color: secondaryColor,
      font_style: fontStyle,
      positioning,
      differentiators,
      permanent_arguments: permanentArguments,
      volatile_offers: volatileOffers,
    })
    setSaving(false)

    if ('error' in res && res.error) {
      toast.error('Erro ao salvar DNA', { description: res.error })
      return
    }
    toast.success('Cofre de DNA atualizado com sucesso!')
  }

  const tabs: Array<{ id: TabId; label: string; icon: React.ReactNode }> = [
    { id: 'identidade', label: 'Identidade', icon: <Store className="size-3.5" /> },
    { id: 'publico', label: 'Público', icon: <Users className="size-3.5" /> },
    { id: 'verbal', label: 'Verbal', icon: <MessageSquareText className="size-3.5" /> },
    { id: 'visual', label: 'Visual', icon: <Palette className="size-3.5" /> },
    { id: 'posicionamento', label: 'Posicionamento', icon: <Target className="size-3.5" /> },
    { id: 'comercial', label: 'Comercial', icon: <Type className="size-3.5" /> },
  ]

  function renderStatusDot(status: TabStatus) {
    if (status === 'completo') return <CheckCircle2 className="size-3.5 text-emerald-500" />
    if (status === 'incompleto') return <AlertCircle className="size-3.5 text-amber-500" />
    return <CircleDashed className="size-3.5 text-muted-foreground/60" />
  }

  return (
    <div className="space-y-6">
      {/* Região Superior — Resumo Vivo do DNA */}
      <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <div
              className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-border text-lg font-bold text-white"
              style={{ backgroundColor: primaryColor }}
            >
              {logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={logoUrl} alt={brandName || 'Logo'} className="size-full object-cover" />
              ) : (
                (brandName || 'DN').slice(0, 2).toUpperCase()
              )}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-semibold tracking-tight">
                  {brandName || 'Sua Marca'}
                </h2>
                <Badge variant="outline" className="text-[11px]">
                  {segment || 'Segmento não definido'}
                </Badge>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Memória estratégica central conectada aos Playbooks, Estúdio Multi-IA e Esteira Social.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setSherpaOpen(true)}
              className="gap-1.5"
            >
              <Sparkles className="size-3.5 text-primary" />
              Alimentar com Sherpa
            </Button>
            <Button type="button" size="sm" onClick={handleSave} disabled={saving} className="gap-1.5">
              
              Salvar DNA
            </Button>
          </div>
        </div>

        {/* Barra de completude */}
        <div className="mt-5 space-y-1.5 border-t border-border pt-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-muted-foreground">Completude do DNA</span>
            <span className="font-semibold text-foreground">{completeness}% configurado</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary transition-all duration-300"
              style={{ width: `${completeness}%` }}
            />
          </div>
        </div>
      </section>

      {/* Região Central — Navegação pelas 6 Dimensões */}
      <nav className="flex gap-2 overflow-x-auto pb-1">
        {tabs.map((tab) => {
          const active = activeTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors ${
                active
                  ? 'border-primary bg-primary/10 text-foreground'
                  : 'border-border bg-card text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {renderStatusDot(tabStatus[tab.id])}
            </button>
          )
        })}
      </nav>

      {/* Região Inferior — Conteúdo da Dimensão Selecionada */}
      <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
        {activeTab === 'identidade' && (
          <div className="space-y-4">
            <div>
              <h3 className="text-base font-semibold">01. Identidade e oferta principal</h3>
              <p className="text-xs text-muted-foreground">
                Quem é a empresa e o que ela entrega de valor real.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="dna-name">Nome da Marca</Label>
                <Input
                  id="dna-name"
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  placeholder="Ex.: Achados da Casa"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="dna-segment">Segmento / Nicho</Label>
                <Input
                  id="dna-segment"
                  value={segment}
                  onChange={(e) => setSegment(e.target.value)}
                  placeholder="Ex.: Varejo e curadoria de produtos"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="dna-tagline">Proposta de valor em 1 frase</Label>
              <Textarea
                id="dna-tagline"
                rows={3}
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                placeholder="Ex.: Selecionamos produtos úteis e bem avaliados com ótimo custo-benefício para facilitar sua rotina."
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="dna-logo">Link do Logotipo (opcional)</Label>
              <Input
                id="dna-logo"
                value={logoUrl}
                onChange={(e) => setLogoUrl(e.target.value)}
                placeholder="https://..."
              />
            </div>
          </div>
        )}

        {activeTab === 'publico' && (
          <div className="space-y-4">
            <div>
              <h3 className="text-base font-semibold">02. Público-alvo e dores reais</h3>
              <p className="text-xs text-muted-foreground">
                Para quem você vende e o que realmente tira o sono desse cliente antes de comprar.
              </p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="dna-audience">Quem é seu cliente ideal?</Label>
              <Textarea
                id="dna-audience"
                rows={3}
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                placeholder="Ex.: Donos de casa entre 25 e 45 anos que buscam praticidade e preço justo."
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="dna-pains">Principais dores, medos e objeções</Label>
              <Textarea
                id="dna-pains"
                rows={3}
                value={painPoints}
                onChange={(e) => setPainPoints(e.target.value)}
                placeholder="Ex.: Medo de comprar produto de baixa qualidade, frete caro ou entrega demorada."
              />
            </div>
          </div>
        )}

        {activeTab === 'verbal' && (
          <div className="space-y-4">
            <div>
              <h3 className="text-base font-semibold">03. Identidade verbal</h3>
              <p className="text-xs text-muted-foreground">
                Como a marca fala. Cole exemplos reais para a IA copiar o seu estilo sem parecer robótica.
              </p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="dna-tone">Tom de voz</Label>
              <Input
                id="dna-tone"
                value={toneOfVoice}
                onChange={(e) => setToneOfVoice(e.target.value)}
                placeholder="Ex.: Direto, próximo, confiável, sem exageros e fácil de ler no celular."
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="dna-examples">Exemplos de comunicação da marca (2 a 3 legendas ou frases)</Label>
              <Textarea
                id="dna-examples"
                rows={5}
                value={communicationExamples}
                onChange={(e) => setCommunicationExamples(e.target.value)}
                placeholder="Cole aqui textos ou legendas que você já usou e acha excelentes..."
              />
            </div>
          </div>
        )}

        {activeTab === 'visual' && (
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-semibold">04. Identidade visual</h3>
                <p className="text-xs text-muted-foreground">
                  Cores e estilo tipográfico que orientam todas as criações visuais.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="dna-c1">Cor principal</Label>
                  <div className="flex items-center gap-2">
                    <input
                      id="dna-c1"
                      type="color"
                      value={primaryColor}
                      onChange={(e) => setPrimaryColor(e.target.value)}
                      className="h-9 w-12 cursor-pointer rounded border border-border bg-transparent"
                    />
                    <Input
                      value={primaryColor}
                      onChange={(e) => setPrimaryColor(e.target.value)}
                      className="h-9 text-xs"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="dna-c2">Cor secundária</Label>
                  <div className="flex items-center gap-2">
                    <input
                      id="dna-c2"
                      type="color"
                      value={secondaryColor}
                      onChange={(e) => setSecondaryColor(e.target.value)}
                      className="h-9 w-12 cursor-pointer rounded border border-border bg-transparent"
                    />
                    <Input
                      value={secondaryColor}
                      onChange={(e) => setSecondaryColor(e.target.value)}
                      className="h-9 text-xs"
                    />
                  </div>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Estilo tipográfico</Label>
                <div className="grid grid-cols-2 gap-2">
                  {FONT_STYLES.map((style) => (
                    <button
                      key={style}
                      type="button"
                      onClick={() => setFontStyle(style)}
                      className={`rounded-xl border px-3 py-2 text-left text-xs transition-colors ${
                        fontStyle === style
                          ? 'border-primary bg-primary/10 font-medium text-foreground'
                          : 'border-border text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {style}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Mini-prévia visual da marca */}
            <div className="flex flex-col justify-between rounded-2xl border border-border p-5" style={{ backgroundColor: secondaryColor }}>
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold uppercase tracking-widest text-white/60">
                  Prévia de Identidade
                </span>
                <div className="flex gap-1.5">
                  <span className="size-4 rounded-full border border-white/20" style={{ backgroundColor: primaryColor }} />
                  <span className="size-4 rounded-full border border-white/20" style={{ backgroundColor: secondaryColor }} />
                </div>
              </div>
              <div className="my-6 space-y-2">
                <div
                  className="inline-flex size-10 items-center justify-center rounded-xl text-sm font-bold text-white"
                  style={{ backgroundColor: primaryColor }}
                >
                  {(brandName || 'MC').slice(0, 2).toUpperCase()}
                </div>
                <p className="text-xl font-bold text-white">
                  {brandName || 'Nome da sua Marca'}
                </p>
                <p className="text-xs text-white/75">
                  {tagline || 'Sua proposta de valor aparece aqui seguindo sua paleta e estilo.'}
                </p>
              </div>
              <div className="flex items-center justify-between border-t border-white/10 pt-3 text-[11px] text-white/70">
                <span>Estilo: {fontStyle}</span>
                <span className="rounded px-2 py-0.5 font-medium text-white" style={{ backgroundColor: primaryColor }}>
                  CTA Exemplo
                </span>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'posicionamento' && (
          <div className="space-y-4">
            <div>
              <h3 className="text-base font-semibold">05. Posicionamento e autoridade</h3>
              <p className="text-xs text-muted-foreground">
                Por que o cliente deve escolher você e não a concorrência.
              </p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="dna-pos">Como você quer ser lembrado?</Label>
              <Textarea
                id="dna-pos"
                rows={3}
                value={positioning}
                onChange={(e) => setPositioning(e.target.value)}
                placeholder="Ex.: A curadoria mais confiável para achar produtos que realmente valem cada centavo."
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="dna-diff">Seus 3 maiores diferenciais</Label>
              <Textarea
                id="dna-diff"
                rows={3}
                value={differentiators}
                onChange={(e) => setDifferentiators(e.target.value)}
                placeholder="Ex.: 1) Só indicamos produtos bem avaliados; 2) Links diretos e seguros; 3) Foco em economia real."
              />
            </div>
          </div>
        )}

        {activeTab === 'comercial' && (
          <div className="space-y-5">
            <div>
              <h3 className="text-base font-semibold">06. Inteligência comercial</h3>
              <p className="text-xs text-muted-foreground">
                Separamos o que é permanente da marca do que muda toda semana (preços e promoções).
              </p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="dna-perm">Argumentos de venda permanentes (não mudam toda hora)</Label>
              <Textarea
                id="dna-perm"
                rows={3}
                value={permanentArguments}
                onChange={(e) => setPermanentArguments(e.target.value)}
                placeholder="Ex.: Garantia, facilidade de pagamento, suporte humanizado, envio rápido."
              />
            </div>
            <div className="space-y-1.5 rounded-xl border border-amber-500/30 bg-amber-500/[0.04] p-4">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="dna-vol" className="text-amber-600 dark:text-amber-400">
                  Ofertas, preços e disponibilidade atuais (volátil)
                </Label>
                <Badge variant="outline" className="border-amber-500/40 text-[10px] text-amber-600 dark:text-amber-400">
                  Atualize quando mudar campanha
                </Badge>
              </div>
              <Textarea
                id="dna-vol"
                rows={3}
                value={volatileOffers}
                onChange={(e) => setVolatileOffers(e.target.value)}
                placeholder="Ex.: Cupom de 15% nesta semana; frete grátis acima de R$ 79."
              />
            </div>
          </div>
        )}
      </section>

<SherpaExtractionModal
        open={sherpaOpen}
        onOpenChange={setSherpaOpen}
        onApply={(data) => {
          if (data.brand_name) setBrandName(data.brand_name)
          if (data.segment) setSegment(data.segment)
          if (data.tagline) setTagline(data.tagline)
          if (data.target_audience) setTargetAudience(data.target_audience)
          if (data.pain_points) setPainPoints(data.pain_points)
          if (data.tone_of_voice) setToneOfVoice(data.tone_of_voice)
          if (data.positioning) setPositioning(data.positioning)
          if (data.differentiators) setDifferentiators(data.differentiators)
          if (data.permanent_arguments) setPermanentArguments(data.permanent_arguments)
        }}
      />

    </div>
  )
}