'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import {
  deleteSocialPost,
  generatePostPreview,
  publishPostNow,
  updatePostCaption,
} from '@/app/(private)/workspace/publisher/actions'
import { getSherpaSpecialist } from '@/lib/ai/sherpas'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  CheckCircle2,
  Clock3,
  Eye,
  ImageIcon,
  LoaderCircle,
  PackageCheck,
  Pencil,
  RefreshCw,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
  Wand2,
  XCircle,
} from 'lucide-react'

export type PublisherPost = {
  id: string
  platform: 'instagram' | 'facebook'
  sherpa_id?: string | null
  visual_prompt: string
  caption: string
  image_url: string | null
  reference_image_url?: string | null
  model_id?: string | null
  aspect_ratio?: string | null
  scheduled_for: string
  status: 'pending' | 'processing' | 'published' | 'failed'
  error_message: string | null
  published_at: string | null
}

const statusMap = {
  pending: {
    label: 'Aguardando horário',
    icon: Clock3,
    style: 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300',
  },
  processing: {
    label: 'Gerando arte e publicando…',
    icon: LoaderCircle,
    style: 'border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300',
  },
  published: {
    label: 'Publicado no feed',
    icon: CheckCircle2,
    style: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  },
  failed: {
    label: 'Falhou',
    icon: XCircle,
    style: 'border-destructive/30 bg-destructive/10 text-destructive',
  },
}

export function PostCard({ post, history = false }: { post: PublisherPost; history?: boolean }) {
  const [editing, setEditing] = useState(false)
  const [caption, setCaption] = useState(post.caption)
  const [visualChatOpen, setVisualChatOpen] = useState(false)
  const [visualCommand, setVisualCommand] = useState('')
  const [busy, setBusy] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const [previewing, setPreviewing] = useState(false)

  const specialist = getSherpaSpecialist(post.sherpa_id)
  const isPreviewReady = post.status === 'pending' && Boolean(post.image_url)
  const current = isPreviewReady
    ? {
        label: 'Prévia pronta · Agendado',
        icon: Eye,
        style: 'border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
      }
    : (statusMap[post.status] ?? statusMap.pending)
  const Icon = current.icon

  async function saveCaption() {
    setBusy(true)
    const res = await updatePostCaption(post.id, caption)
    setBusy(false)
    if (res.error) return toast.error(res.error)
    setEditing(false)
    toast.success('Legenda atualizada.')
  }

  async function handleGeneratePreview(forceRegenerate = false, editInstruction?: string) {
    setPreviewing(true)
    setBusy(true)
    toast.info(
      editInstruction
        ? 'Aplicando seu comando na imagem…'
        : forceRegenerate
          ? 'Gerando nova variação de arte…'
          : post.reference_image_url
            ? 'Ambientando produto real em cenário de estúdio…'
            : 'Gerando prévia visual anti-alucinação…'
    )
    const res = await generatePostPreview(post.id, forceRegenerate, editInstruction)
    setPreviewing(false)
    setBusy(false)
    if (res.error) return toast.error('Não foi possível atualizar a imagem', { description: res.error })
    if (editInstruction) {
      setVisualCommand('')
      setVisualChatOpen(false)
    }
    toast.success('Arte atualizada com sucesso!')
  }

  async function handlePublishNow() {
    setPublishing(true)
    setBusy(true)
    toast.info(post.image_url ? 'Publicando na Meta…' : 'Gerando arte e publicando na Meta…')
    const res = await publishPostNow(post.id)
    setPublishing(false)
    setBusy(false)
    if (res.error) return toast.error(res.error)
    toast.success('Post publicado com sucesso!')
  }

  async function handleDelete() {
    setBusy(true)
    const res = await deleteSocialPost(post.id)
    setBusy(false)
    if (res.error) return toast.error(res.error)
    toast.success('Publicação removida da esteira.')
  }

  return (
    <Card className="flex flex-col justify-between overflow-hidden rounded-2xl border border-border">
      <div>
        <div className="group relative flex aspect-[4/3] w-full items-center justify-center bg-muted/40">
          {post.image_url ? (
            <a
              href={post.image_url}
              target="_blank"
              rel="noreferrer"
              title="Clique para abrir a arte em tamanho original"
              className="block size-full"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={post.image_url}
                alt={post.visual_prompt}
                className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
              />
            </a>
          ) : (
            <div className="flex flex-col items-center gap-2.5 px-4 text-center text-xs text-muted-foreground">
              {post.reference_image_url ? (
                <PackageCheck className="size-6 text-primary" />
              ) : (
                <ImageIcon className="size-6 opacity-60" />
              )}
              <span>
                {post.reference_image_url
                  ? 'Foto real do produto anexada · Pronto para ambientar'
                  : 'Prévia gerada 30 min antes ou sob demanda'}
              </span>
              {!history && (
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  disabled={busy}
                  onClick={() => handleGeneratePreview(false)}
                  className="mt-1 h-8 text-xs"
                >
                  {previewing ? (
                    <>
                      <LoaderCircle className="mr-1.5 size-3.5 animate-spin" />
                      Gerando prévia…
                    </>
                  ) : (
                    <>
                      <Sparkles className="mr-1.5 size-3.5 text-primary" />
                      {post.reference_image_url ? 'Ambientar produto agora' : 'Gerar prévia agora'}
                    </>
                  )}
                </Button>
              )}
            </div>
          )}

          <div className="pointer-events-none absolute inset-x-3 top-3 flex items-center justify-between gap-2">
            <Badge variant="outline" className={`backdrop-blur-md ${current.style}`}>
              <Icon
                className={`mr-1 size-3.5 ${
                  post.status === 'processing' || publishing || previewing ? 'animate-spin' : ''
                }`}
              />
              {previewing ? 'Refinando arte…' : publishing ? 'Publicando agora…' : current.label}
            </Badge>
            <div className="flex items-center gap-1">
              {post.reference_image_url && (
                <Badge variant="secondary" className="gap-1 text-[10px]">
                  <PackageCheck className="size-3 text-primary" />
                  Produto Real
                </Badge>
              )}
              <Badge variant="secondary" className="capitalize">
                {post.platform}
              </Badge>
            </div>
          </div>
        </div>

        <div className="space-y-3 p-4">
          <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
            <span className="truncate">Prompt IA · {post.visual_prompt}</span>
            <div className="flex shrink-0 items-center gap-1">
              <Badge variant="outline" className="border-primary/30 bg-primary/10 text-[10px] text-primary">
                {specialist.shortLabel}
              </Badge>
              {post.model_id && (
                <Badge variant="outline" className="text-[10px]">
                  {post.model_id}
                </Badge>
              )}
            </div>
          </div>

          {visualChatOpen && !history && (
            <div className="space-y-2 rounded-xl border border-primary/30 bg-primary/[0.04] p-2.5">
              <p className="text-[11px] font-medium text-primary">
                Comando de ajuste visual (edita a imagem atual):
              </p>
              <div className="flex gap-1.5">
                <Input
                  value={visualCommand}
                  onChange={(e) => setVisualCommand(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && visualCommand.trim()) {
                      e.preventDefault()
                      handleGeneratePreview(true, visualCommand)
                    }
                  }}
                  placeholder="Ex.: remova o texto, fundo mais claro..."
                  className="h-8 text-xs"
                />
                <Button
                  size="sm"
                  className="h-8 px-2.5 text-xs"
                  disabled={busy || !visualCommand.trim()}
                  onClick={() => handleGeneratePreview(true, visualCommand)}
                >
                  {previewing ? <LoaderCircle className="size-3.5 animate-spin" /> : 'Aplicar'}
                </Button>
              </div>
            </div>
          )}

          {editing ? (
            <div className="space-y-2">
              <Textarea rows={4} value={caption} onChange={(e) => setCaption(e.target.value)} />
              <div className="flex justify-end gap-2">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setEditing(false)
                    setCaption(post.caption)
                  }}
                >
                  Cancelar
                </Button>
                <Button size="sm" onClick={saveCaption} disabled={busy}>
                  Salvar
                </Button>
              </div>
            </div>
          ) : (
            <p className="line-clamp-4 text-sm leading-relaxed text-foreground/90">{post.caption}</p>
          )}

          {post.error_message && (
            <p className="rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {post.error_message}
            </p>
          )}
        </div>
      </div>

      {!history && (
        <div className="flex items-center justify-between gap-2 border-t border-border px-4 py-3">
          <span className="text-xs text-muted-foreground">
            {new Date(post.scheduled_for).toLocaleString('pt-BR', {
              dateStyle: 'short',
              timeStyle: 'short',
            })}
          </span>
          <div className="flex items-center gap-1">
            {post.image_url && (
              <>
                <Button
                  size="icon-sm"
                  variant={visualChatOpen ? 'secondary' : 'ghost'}
                  onClick={() => setVisualChatOpen((v) => !v)}
                  disabled={busy}
                  title="Ajustar imagem por comando (tipo ChatGPT)"
                >
                  <Wand2 className="size-3.5 text-primary" />
                </Button>
                <Button
                  size="icon-sm"
                  variant="ghost"
                  onClick={() => handleGeneratePreview(true)}
                  disabled={busy}
                  title="Gerar nova variação"
                >
                  <RefreshCw className={`size-3.5 ${previewing ? 'animate-spin' : ''}`} />
                </Button>
              </>
            )}
            <Button
              size="icon-sm"
              variant="ghost"
              onClick={() => setEditing((v) => !v)}
              disabled={busy}
              title="Editar legenda"
            >
              <Pencil className="size-3.5" />
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={handlePublishNow}
              disabled={busy}
              title="Publicar agora na Meta"
            >
              {publishing ? (
                <>
                  <LoaderCircle className="size-3.5 animate-spin" />
                  Publicando…
                </>
              ) : post.status === 'processing' ? (
                <>
                  <RotateCcw className="size-3.5" />
                  Destravar e publicar
                </>
              ) : (
                <>
                  <Send className="size-3.5" />
                  Publicar agora
                </>
              )}
            </Button>
            <Button
              size="icon-sm"
              variant="ghost"
              className="text-muted-foreground hover:text-destructive"
              onClick={handleDelete}
              disabled={busy}
              title="Excluir post"
            >
              <Trash2 className="size-3.5" />
            </Button>
          </div>
        </div>
      )}
    </Card>
  )
}