'use client'

import Link from 'next/link'
import type { CustomStudioShortcut } from '@/lib/ai/studio-architect'
import { BusinessCalibrationModal } from './BusinessCalibrationModal'
import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { runStudioChatTurn, runStudioImageGeneration, type StudioTurn } from '@/app/(private)/workspace/studio/actions'
import { CHAT_BRAINS, STUDIO_QUICK_STARTS } from '@/lib/ai/chat-models'
import { ASPECT_RATIOS, IMAGE_MODELS } from '@/lib/ai/models'
import { PostScheduleModal, type PostModalPrefill } from '@/components/publisher/PostScheduleModal'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import {
  Bot,
  CalendarPlus,
  Check,
  Coins,
  Copy,
  Dna,
  Download,
  ImagePlus,
  Link2,
  LoaderCircle,
  MessageSquare,
  Paperclip,
  Send,
  Sparkles,
  User,
  X,
} from 'lucide-react'

type UiMessage = StudioTurn & {
  id: string
  meta?: string
  rawPrompt?: string
}

export function MultiAiStudio({
  initialBalance,
  hasBrandDna,
  brandName,
  initialShortcuts = [],
}: {
  initialBalance: number
  hasBrandDna: boolean
  brandName?: string | null
  initialShortcuts?: CustomStudioShortcut[]
}) {
  const [balance, setBalance] = useState(initialBalance)
  const [mode, setMode] = useState<'content' | 'image' | 'bundle' | 'chat'>('content')
  const [brainId, setBrainId] = useState('claude-sonnet')
  const [imageModelId, setImageModelId] = useState('seedream-5-5')
  const [aspectRatio, setAspectRatio] = useState('4:5')
  const [useBrandDna, setUseBrandDna] = useState(hasBrandDna)
  const [input, setInput] = useState('')
  const [pending, setPending] = useState(false)
  const [messages, setMessages] = useState<UiMessage[]>([])
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [scheduleOpen, setScheduleOpen] = useState(false)
  const [schedulePrefill, setSchedulePrefill] = useState<PostModalPrefill | null>(null)
  const [customShortcuts, setCustomShortcuts] = useState<CustomStudioShortcut[]>(initialShortcuts)
  const [calibrationOpen, setCalibrationOpen] = useState(false)
  const [shortcutTab, setShortcutTab] = useState<'business' | 'general'>(
    initialShortcuts.length > 0 ? 'business' : 'general'
  )

  const [referenceImageUrl, setReferenceImageUrl] = useState<string | null>(null)
  const [showUrlBar, setShowUrlBar] = useState(false)
  const [urlDraft, setUrlDraft] = useState('')
  // Etapa 2: Briefing rápido + Edição inline + Prévia Instagram
  const [briefProduct, setBriefProduct] = useState('')
  const [briefGoal, setBriefGoal] = useState('Gerar vendas')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingDraft, setEditingDraft] = useState('')
  const [previewId, setPreviewId] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const bottomRef = useRef<HTMLDivElement | null>(null)
  const selectedBrain = CHAT_BRAINS.find((b) => b.id === brainId) ?? CHAT_BRAINS[0]
  const selectedImgModel = IMAGE_MODELS.find((m) => m.id === imageModelId) ?? IMAGE_MODELS[3]

  function readFileAsDataUrl(file: File) {
    if (!file.type.startsWith('image/')) {
      toast.error('Envie apenas arquivos de imagem (PNG, JPG ou WebP).')
      return
    }
    if (file.size > 4 * 1024 * 1024) {
      toast.error('A imagem deve ter no máximo 4 MB.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setReferenceImageUrl(reader.result)
        setMode('image')
        toast.success('Imagem anexada! Descreva a alteração desejada.')
      }
    }
    reader.readAsDataURL(file)
  }

  function handlePasteImage(e: React.ClipboardEvent<HTMLTextAreaElement>) {
    const items = e.clipboardData?.items
    if (!items) return
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile()
        if (file) {
          e.preventDefault()
          readFileAsDataUrl(file)
          return
        }
      }
    }
  }

  function handleAttachUrl() {
    const clean = urlDraft.trim()
    if (!clean.startsWith('http://') && !clean.startsWith('https://')) {
      toast.error('Cole um link válido começando com http:// ou https://')
      return
    }
    setReferenceImageUrl(clean)
    setMode('image')
    setUrlDraft('')
    setShowUrlBar(false)
    toast.success('Link da imagem anexado!')
  }

  async function handleSend() {
    const trimmed = input.trim()
    if (!trimmed || pending) return

    const activeRef = referenceImageUrl
    const briefContext =
      (mode === 'content' || mode === 'bundle') && briefProduct.trim()
        ? `\n[Contexto rápido] Produto/Tema: ${briefProduct.trim()} | Objetivo: ${briefGoal}`
        : ''

    const finalPrompt = `${trimmed}${briefContext}`

    const userMsg: UiMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: trimmed,
      imageUrl: activeRef ?? undefined,
      meta:
        mode === 'image'
          ? `Arte · ${selectedImgModel.name}`
          : mode === 'bundle'
            ? `Pacote · ${selectedBrain.name} + ${selectedImgModel.name}`
            : `${selectedBrain.provider} · ${selectedBrain.name}`,
    }

    const nextMessages = [...messages, userMsg]
    setMessages(nextMessages)
    setInput('')
    setPending(true)
    setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50)

    if (mode === 'image') {
      const res = await runStudioImageGeneration({
        prompt: trimmed,
        imageModelId,
        aspectRatio,
        useBrandDna,
        referenceImageUrl: activeRef,
      })
      setReferenceImageUrl(null)
      setPending(false)

      if ('error' in res && res.error) {
        toast.error('Falha ao gerar arte', { description: res.error })
        return
      }

      if ('imageUrl' in res && res.imageUrl) {
        if (typeof res.newBalance === 'number') setBalance(res.newBalance)
        setMessages((prev) => [
          ...prev,
          {
            id: crypto.randomUUID(),
            role: 'assistant',
            content: res.engineeredPrompt || trimmed,
            imageUrl: res.imageUrl,
            rawPrompt: res.engineeredPrompt || trimmed,
            meta: `${res.modelName} · ${aspectRatio}`,
          },
        ])
        setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 80)
      }
      return
    }

    const res = await runStudioChatTurn({
      brainId,
      messages: nextMessages.map((m, idx) => ({
        role: m.role,
        content: idx === nextMessages.length - 1 ? finalPrompt : m.content,
      })),
      useBrandDna,
    })

    setPending(false)

    if ('error' in res && res.error) {
      toast.error('Não foi possível obter resposta', { description: res.error })
      return
    }

    if ('reply' in res && res.reply) {
      if (typeof res.newBalance === 'number') setBalance(res.newBalance)
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          content: res.reply,
          meta: res.brainName,
        },
      ])
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 80)
    }
  }

  function handleCopy(msg: UiMessage) {
    navigator.clipboard.writeText(msg.content)
    setCopiedId(msg.id)
    toast.success('Texto copiado!')
    setTimeout(() => setCopiedId(null), 2000)
  }

  function handleSendToPublisher(msg: UiMessage) {
    if (msg.imageUrl) {
      setSchedulePrefill({
        promptImage: msg.rawPrompt || msg.content,
        imageUrl: msg.imageUrl,
        caption: '',
        modelId: imageModelId,
        aspectRatio,
      })
    } else {
      setSchedulePrefill({
        caption: msg.content,
      })
    }
    setScheduleOpen(true)
  }

  return (
    <div className="space-y-4">
      {/* Cabeçalho do Hub Multi-IA */}
      <header className="space-y-4 border-b border-border pb-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Estúdio Livre Multi-IA
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Seu hub de criação e produção de marketing conectado à identidade da sua marca.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant="outline"
              className="gap-1.5 border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 text-xs text-emerald-500"
            >
              <Dna className="size-3.5" />
              {useBrandDna
                ? brandName
                  ? `DNA: ${brandName}`
                  : 'DNA conectado'
                : 'DNA desligado'}
            </Badge>
            <Badge variant="outline" className="gap-1.5 px-2.5 py-1 text-xs font-medium">
              <Coins className="size-3.5 text-primary" />
              {balance} créditos
            </Badge>
          </div>
        </div>

        {/* Barra do Hub: Seleção Manual de Modelos */}
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card/60 p-2.5">
          <span className="px-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Hub de IA:
          </span>

          {/* Seletor manual de IA de Texto */}
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-muted-foreground">Texto:</span>
            <Select value={brainId} onValueChange={(v) => v && setBrainId(v)}>
              <SelectTrigger className="h-8 w-[180px] text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CHAT_BRAINS.map((brain) => (
                  <SelectItem key={brain.id} value={brain.id} className="text-xs">
                    {brain.name} ({brain.credits} cr)
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Seletor manual de IA de Imagem */}
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-muted-foreground">Imagem:</span>
            <Select value={imageModelId} onValueChange={(v) => v && setImageModelId(v)}>
              <SelectTrigger className="h-8 w-[180px] text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {IMAGE_MODELS.map((model) => (
                  <SelectItem key={model.id} value={model.id} className="text-xs">
                    {model.name} ({model.credits} cr)
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {mode === 'image' && (
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-muted-foreground">Formato:</span>
              <Select value={aspectRatio} onValueChange={(v) => v && setAspectRatio(v)}>
  <SelectTrigger className="h-8 w-[100px] text-xs">
    <SelectValue />
  </SelectTrigger>
  <SelectContent>
    {ASPECT_RATIOS.map((ratio) => (
      <SelectItem key={ratio.id} value={ratio.id} className="text-xs">
        {ratio.label}
      </SelectItem>
    ))}
  </SelectContent>
</Select>
            </div>
          )}

          <button
            type="button"
            onClick={() => setUseBrandDna((v) => !v)}
            className={`ml-auto inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors ${
              useBrandDna
                ? 'border-primary/40 bg-primary/10 text-foreground'
                : 'border-border text-muted-foreground hover:text-foreground'
            }`}
          >
            <Dna className="size-3.5 text-primary" />
            {useBrandDna ? 'Usar DNA' : 'Sem DNA'}
          </button>
        </div>

        {/* Os 4 Modos de Criação */}
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              id: 'content' as const,
              title: 'Texto e legenda',
              desc: 'Conteúdo e copywriting',
              icon: MessageSquare,
            },
            {
              id: 'image' as const,
              title: 'Imagem e criativo',
              desc: 'Artes, produtos e edições',
              icon: ImagePlus,
            },
            {
              id: 'bundle' as const,
              title: 'Pacote de conteúdo',
              desc: 'Texto + arte + variações',
              icon: Sparkles,
            },
            {
              id: 'chat' as const,
              title: 'Conversa livre',
              desc: 'Criação sem roteiro',
              icon: Bot,
            },
          ].map((item) => {
            const Icon = item.icon
            const active = mode === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setMode(item.id)}
                className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition-colors ${
                  active
                    ? 'border-primary bg-primary/10 text-foreground'
                    : 'border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground'
                }`}
              >
                <div
                  className={`mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg ${
                    active ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
                  }`}
                >
                  <Icon className="size-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold leading-tight text-foreground">{item.title}</p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">{item.desc}</p>
                </div>
              </button>
            )
          })}
        </div>

        {/* Faixa enxuta de atalhos rápidos + link para Playbooks */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-muted-foreground">Atalhos rápidos:</span>
            {[
              {
                label: 'Achadinho com Escassez',
                prompt: 'Crie uma legenda curta e direta com escassez real para um achadinho de casa.',
                targetMode: 'bundle' as const,
              },
              {
                label: 'Vitrine de Produto',
                prompt: 'Apresente um produto destacando o principal benefício visual e comercial.',
                targetMode: 'image' as const,
              },
            ].map((s) => (
              <button
                key={s.label}
                type="button"
                onClick={() => {
                  setMode(s.targetMode)
                  setInput(s.prompt)
                }}
                className="rounded-full border border-border bg-card px-3 py-1 text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
              >
                {s.label}
              </button>
            ))}
          </div>

          <Link
            href="/workspace/playbooks"
            className="text-xs font-medium text-primary hover:underline"
          >
            Ver todos os playbooks →
          </Link>
        </div>
      </header>

      {/* Área de Conversação */}
      <Card className="flex min-h-[440px] flex-col justify-between rounded-2xl border border-border p-4 sm:p-6">
        {messages.length === 0 ? (
          <div className="my-auto space-y-6 py-6 text-center">
            <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Sparkles className="size-6" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-xl font-semibold">Estúdio Criativo Livre</h2>
              <p className="mx-auto max-w-lg text-sm text-muted-foreground">
                Alterne livremente entre <strong>Claude Sonnet 4</strong>, <strong>GPT-4.1</strong>, <strong>Gemini 2.5 Pro</strong>, <strong>Grok 3</strong> ou gere imagens profissionais. Tudo conectado ao seu DNA da Marca.
              </p>
            </div>

            {customShortcuts.length === 0 ? (
              <div className="mx-auto max-w-2xl rounded-2xl border border-primary/30 bg-primary/[0.05] p-4 text-left">
                <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
                  <div>
                    <p className="text-sm font-semibold text-foreground">
                      Crie botões exclusivos para o seu negócio em 60 segundos
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Responda 3 perguntas e o Agente Arquiteto monta 6 atalhos sob medida (texto e imagem) blindados contra erros.
                    </p>
                  </div>
                  <Button type="button" size="sm" onClick={() => setCalibrationOpen(true)} className="shrink-0">
                    <Sparkles className="mr-1.5 size-3.5" />
                    Calibrar agora
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex justify-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant={shortcutTab === 'business' ? 'default' : 'outline'}
                  onClick={() => setShortcutTab('business')}
                  className="h-8 text-xs"
                >
                  Atalhos do Meu Negócio ({customShortcuts.length})
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={shortcutTab === 'general' ? 'default' : 'outline'}
                  onClick={() => setShortcutTab('general')}
                  className="h-8 text-xs"
                >
                  Outros Formatos
                </Button>
              </div>
            )}

            <div className="mx-auto grid max-w-3xl gap-2.5 text-left sm:grid-cols-2 lg:grid-cols-3">
              {shortcutTab === 'business' && customShortcuts.length > 0
                ? customShortcuts.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setMode(item.mode)
                        if (item.mode === 'image') {
                          setImageModelId(item.imageModelId)
                          setAspectRatio(item.aspectRatio)
                        } else {
                          setBrainId(item.brainId)
                        }
                        setInput(item.starterPrompt)
                      }}
                      className="rounded-xl border border-primary/25 bg-primary/[0.03] p-3 text-left transition-colors hover:border-primary/60 hover:bg-primary/[0.08]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-foreground">{item.label}</span>
                        <Badge variant="outline" className="text-[10px]">
                          {item.mode === 'image' ? 'Arte' : 'Texto'}
                        </Badge>
                      </div>
                      <span className="mt-1 line-clamp-2 block text-[11px] text-muted-foreground">
                        {item.description}
                      </span>
                    </button>
                  ))
                : STUDIO_QUICK_STARTS.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => {
                        setMode('chat')
                        setBrainId(item.brainId)
                        setInput(item.prompt)
                      }}
                      className="rounded-xl border border-border bg-muted/30 p-3 text-left transition-colors hover:border-primary/40 hover:bg-primary/[0.04]"
                    >
                      <span className="block text-xs font-semibold text-foreground">{item.label}</span>
                      <span className="mt-1 line-clamp-2 block text-[11px] text-muted-foreground">
                        {item.prompt}
                      </span>
                    </button>
                  ))}
            </div>
          </div>
        ) : (
          <div className="max-h-[540px] space-y-4 overflow-y-auto pr-1">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.role === 'assistant' && (
                  <span className="mt-1 flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Bot className="size-4" />
                  </span>
                )}

                <div
                  className={`max-w-[85%] space-y-2.5 rounded-2xl px-4 py-3 text-sm ${
                    msg.role === 'user'
                      ? 'bg-primary text-primary-foreground'
                      : 'border border-border bg-muted/35 text-foreground'
                  }`}
                >
                  {msg.meta && (
                    <span
                      className={`block text-[10px] font-semibold uppercase tracking-wider ${
                        msg.role === 'user' ? 'text-primary-foreground/80' : 'text-primary'
                      }`}
                    >
                      {msg.meta}
                    </span>
                  )}

                  {msg.imageUrl && (
                    <div className="overflow-hidden rounded-xl border border-border bg-background">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={msg.imageUrl}
                        alt={msg.content}
                        className="max-h-[420px] w-full object-contain"
                      />
                    </div>
                  )}

                  {editingId === msg.id ? (
                    <div className="space-y-2">
                      <Textarea
                        rows={5}
                        value={editingDraft}
                        onChange={(e) => setEditingDraft(e.target.value)}
                        className="bg-background text-xs"
                      />
                      <div className="flex justify-end gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          className="h-7 text-xs"
                          onClick={() => setEditingId(null)}
                        >
                          Cancelar
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          className="h-7 text-xs"
                          onClick={() => {
                            setMessages((prev) =>
                              prev.map((m) =>
                                m.id === msg.id ? { ...m, content: editingDraft } : m
                              )
                            )
                            setEditingId(null)
                            toast.success('Texto atualizado sem gastar créditos!')
                          }}
                        >
                          Salvar edição
                        </Button>
                      </div>
                    </div>
                  ) : previewId === msg.id ? (
                    <div className="mx-auto max-w-[320px] overflow-hidden rounded-xl border border-border bg-background text-foreground shadow-sm">
                      <div className="flex items-center gap-2 border-b border-border px-3 py-2">
                        <div className="flex size-6 items-center justify-center rounded-full bg-primary/15 text-[10px] font-bold text-primary">
                          {(brandName || 'M').slice(0, 1).toUpperCase()}
                        </div>
                        <span className="text-xs font-semibold">
                          {brandName || 'Sua Marca'}
                        </span>
                      </div>
                      {msg.imageUrl && (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={msg.imageUrl}
                          alt="Prévia do post"
                          className="aspect-[4/5] w-full object-cover"
                        />
                      )}
                      <div className="space-y-1 p-3 text-xs leading-relaxed">
                        <p className="whitespace-pre-wrap">
                          <span className="mr-1 font-semibold">
                            {brandName || 'Sua Marca'}
                          </span>
                          {msg.content}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="whitespace-pre-wrap leading-relaxed">{msg.content}</div>
                  )}

                  {msg.role === 'assistant' && (
                    <div className="space-y-2 border-t border-border/70 pt-2.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          className="h-7 px-2 text-xs"
                          onClick={() => {
                            setPreviewId(null)
                            setEditingId(msg.id)
                            setEditingDraft(msg.content)
                          }}
                        >
                          Editar
                        </Button>

                        <Button
                          type="button"
                          size="sm"
                          variant={previewId === msg.id ? 'default' : 'ghost'}
                          className="h-7 px-2 text-xs"
                          onClick={() =>
                            setPreviewId((curr) => (curr === msg.id ? null : msg.id))
                          }
                        >
                          {previewId === msg.id ? 'Ver texto' : 'Prévia Instagram'}
                        </Button>

                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          className="h-7 px-2 text-xs"
                          onClick={() => handleCopy(msg)}
                        >
                          {copiedId === msg.id ? (
                            <>
                              <Check className="mr-1 size-3 text-emerald-500" />
                              Copiado
                            </>
                          ) : (
                            <>
                              <Copy className="mr-1 size-3" />
                              Copiar
                            </>
                          )}
                        </Button>

                        {msg.imageUrl && (
                          <a
                            href={msg.imageUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex h-7 items-center gap-1 rounded-md px-2 text-xs font-medium text-muted-foreground hover:bg-accent hover:text-foreground"
                          >
                            <Download className="size-3" />
                            Baixar arte
                          </a>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-background/60 px-2.5 py-2">
                        <span className="text-[11px] font-medium text-muted-foreground">
                          Próximo passo:
                        </span>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-7 px-2.5 text-xs"
                            onClick={() => handleSendToPublisher(msg)}
                          >
                            Enviar para Esteira
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            className="h-7 px-2.5 text-xs"
                            onClick={() => handleSendToPublisher(msg)}
                          >
                            <CalendarPlus className="mr-1 size-3" />
                            Agendar publicação
                          </Button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {msg.role === 'user' && (
                  <span className="mt-1 flex size-8 shrink-0 items-center justify-center rounded-xl bg-secondary text-secondary-foreground">
                    <User className="size-4" />
                  </span>
                )}
              </div>
            ))}

            {pending && (
              <div className="flex items-center gap-2.5 text-xs text-muted-foreground">
                <LoaderCircle className="size-4 animate-spin text-primary" />
                <span>
                  {mode === 'image'
                    ? `Gerando arte com ${selectedImgModel.name}…`
                    : `${selectedBrain.name} está escrevendo…`}
                </span>
              </div>
            )}
            <div ref={bottomRef} />
          </div>
        )}

        {(mode === 'content' || mode === 'bundle') && (
            <div className="grid gap-2 rounded-xl border border-border bg-muted/20 p-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-muted-foreground">
                  Produto ou tema (opcional)
                </label>
                <Input
                  value={briefProduct}
                  onChange={(e) => setBriefProduct(e.target.value)}
                  placeholder="Ex.: Organizador de cozinha, oferta da semana..."
                  className="h-8 bg-background text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-muted-foreground">
                  Objetivo da publicação
                </label>
                <Select value={briefGoal} onValueChange={(v) => v && setBriefGoal(v)}>
                  <SelectTrigger className="h-8 bg-background text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Gerar vendas" className="text-xs">
                      Gerar vendas
                    </SelectItem>
                    <SelectItem value="Aumentar engajamento" className="text-xs">
                      Aumentar engajamento
                    </SelectItem>
                    <SelectItem value="Construir autoridade" className="text-xs">
                      Construir autoridade
                    </SelectItem>
                    <SelectItem value="Divulgar oferta relâmpago" className="text-xs">
                      Divulgar oferta relâmpago
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

        {/* Caixa de Entrada */}
        <div className="mt-5 space-y-2.5 border-t border-border pt-4">
          {referenceImageUrl && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary/[0.05] p-2.5">
              <div className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={referenceImageUrl}
                  alt="Imagem de referência anexada"
                  className="size-12 rounded-lg border border-border object-cover bg-background"
                />
                <div className="space-y-1">
                  <span className="block text-xs font-medium text-foreground">
                    Imagem anexada para edição
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      'Trocar fundo por estúdio limpo e iluminação natural',
                      'Melhorar nitidez, cores e qualidade comercial',
                    ].map((quickEdit) => (
                      <button
                        key={quickEdit}
                        type="button"
                        onClick={() => {
                          setMode('image')
                          setInput(quickEdit)
                        }}
                        className="rounded-md border border-border bg-background px-2 py-0.5 text-[10px] text-muted-foreground hover:border-primary/40 hover:text-foreground"
                      >
                        {quickEdit}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="size-7"
                onClick={() => setReferenceImageUrl(null)}
                title="Remover imagem anexada"
              >
                <X className="size-4" />
              </Button>
            </div>
          )}

          {showUrlBar && (
            <div className="flex gap-2">
              <Input
                value={urlDraft}
                onChange={(e) => setUrlDraft(e.target.value)}
                placeholder="Cole o link direto da imagem (https://...)"
                className="h-9 text-xs"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    handleAttachUrl()
                  }
                }}
              />
              <Button type="button" size="sm" className="h-9" onClick={handleAttachUrl}>
                Anexar
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="h-9"
                onClick={() => setShowUrlBar(false)}
              >
                <X className="size-4" />
              </Button>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) readFileAsDataUrl(file)
                e.target.value = ''
              }}
            />
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-7 gap-1.5 px-2.5 text-[11px]"
              onClick={() => fileInputRef.current?.click()}
            >
              <Paperclip className="size-3 text-primary" />
              Subir imagem
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-7 gap-1.5 px-2.5 text-[11px]"
              onClick={() => setShowUrlBar((v) => !v)}
            >
              <Link2 className="size-3 text-primary" />
              Colar link de imagem
            </Button>
            <span className="text-[11px] text-muted-foreground">
              Ou cole direto com <strong>Ctrl + V</strong> na caixa abaixo
            </span>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <Textarea
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onPaste={handlePasteImage}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  handleSend()
                }
              }}
              placeholder={
                mode === 'image'
                  ? 'Descreva a imagem ou o que alterar na foto anexada (ex.: trocar fundo, melhorar nitidez)...'
                  : `Converse com ${selectedBrain.name} (Enter para enviar, Shift+Enter para nova linha)...`
              }
              className="min-h-[60px] flex-1 resize-none"
            />
            <Button
              type="button"
              onClick={handleSend}
              disabled={pending || !input.trim()}
              className="h-11 shrink-0 px-5"
            >
              {pending ? (
                <LoaderCircle className="size-4 animate-spin" />
              ) : mode === 'image' ? (
                <>
                  <ImagePlus className="mr-1.5 size-4" />
                  Gerar ({selectedImgModel.credits} cr)
                </>
              ) : (
                <>
                  <Send className="mr-1.5 size-4" />
                  Enviar ({selectedBrain.credits} cr)
                </>
              )}
            </Button>
          </div>
        </div>
      </Card>

      <PostScheduleModal
        open={scheduleOpen}
        onOpenChange={setScheduleOpen}
        intent="schedule"
        walletBalance={balance}
        prefill={schedulePrefill}
      />
      <BusinessCalibrationModal
        open={calibrationOpen}
        onOpenChange={setCalibrationOpen}
        onCalibrated={(shortcuts) => {
          setCustomShortcuts(shortcuts)
          setShortcutTab('business')
          setUseBrandDna(true)
        }}
      />
    </div>
  )
}