'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { deleteSocialPost, publishPostNow, updatePostCaption } from '@/app/(private)/workspace/publisher/actions'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import { CheckCircle2, Clock3, ImageIcon, LoaderCircle, Pencil, RotateCcw, Send, Trash2, XCircle } from 'lucide-react'

export type PublisherPost = {
  id: string
  platform: 'instagram' | 'facebook'
  visual_prompt: string
  caption: string
  image_url: string | null
  model_id?: string | null
  aspect_ratio?: string | null
  scheduled_for: string
  status: 'pending' | 'processing' | 'published' | 'failed'
  error_message: string | null
  published_at: string | null
}

const statusMap = {
  pending: { label: 'Aguardando horário', icon: Clock3, style: 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300' },
  processing: { label: 'Gerando arte e publicando…', icon: LoaderCircle, style: 'border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300' },
  published: { label: 'Publicado no feed', icon: CheckCircle2, style: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' },
  failed: { label: 'Falhou', icon: XCircle, style: 'border-destructive/30 bg-destructive/10 text-destructive' },
}

export function PostCard({ post, history = false }: { post: PublisherPost; history?: boolean }) {
  const [editing, setEditing] = useState(false)
  const [caption, setCaption] = useState(post.caption)
  const [busy, setBusy] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const current = statusMap[post.status] ?? statusMap.pending
  const Icon = current.icon

  async function saveCaption() {
    setBusy(true)
    const res = await updatePostCaption(post.id, caption)
    setBusy(false)
    if (res.error) return toast.error(res.error)
    setEditing(false)
    toast.success('Legenda atualizada.')
  }

  async function handlePublishNow() {
    setPublishing(true)
    setBusy(true)
    toast.info('Gerando arte e publicando na Meta… aguarde alguns segundos.')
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
        <div className="relative flex aspect-[4/3] w-full items-center justify-center bg-muted/40">
          {post.image_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={post.image_url} alt={post.visual_prompt} className="size-full object-cover" />
          ) : (
            <div className="flex flex-col items-center gap-2 px-4 text-center text-xs text-muted-foreground">
              <ImageIcon className="size-6 opacity-60" />
              <span>Arte será gerada por IA</span>
            </div>
          )}

          <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
            <Badge variant="outline" className={`backdrop-blur-md ${current.style}`}>
              <Icon className={`mr-1 size-3.5 ${post.status === 'processing' || publishing ? 'animate-spin' : ''}`} />
              {publishing ? 'Publicando agora…' : current.label}
            </Badge>
            <Badge variant="secondary" className="capitalize">
              {post.platform}
            </Badge>
          </div>
        </div>

        <div className="space-y-3 p-4">
          <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
            <span className="truncate">Prompt IA · {post.visual_prompt}</span>
            {post.model_id && (
              <Badge variant="outline" className="shrink-0 text-[10px]">
                {post.model_id}
              </Badge>
            )}
          </div>

          {editing ? (
            <div className="space-y-2">
              <Textarea rows={4} value={caption} onChange={(e) => setCaption(e.target.value)} />
              <div className="flex justify-end gap-2">
                <Button size="sm" variant="ghost" onClick={() => { setEditing(false); setCaption(post.caption) }}>Cancelar</Button>
                <Button size="sm" onClick={saveCaption} disabled={busy}>Salvar</Button>
              </div>
            </div>
          ) : (
            <p className="line-clamp-4 text-sm leading-relaxed text-foreground/90">{post.caption}</p>
          )}

          {post.error_message && (
            <p className="rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive">{post.error_message}</p>
          )}
        </div>
      </div>

      {!history && (
        <div className="flex items-center justify-between gap-2 border-t border-border px-4 py-3">
          <span className="text-xs text-muted-foreground">
            {new Date(post.scheduled_for).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}
          </span>
          <div className="flex items-center gap-1">
            <Button size="icon-sm" variant="ghost" onClick={() => setEditing((v) => !v)} disabled={busy} title="Editar legenda">
              <Pencil className="size-3.5" />
            </Button>
            <Button size="sm" variant="outline" onClick={handlePublishNow} disabled={busy} title="Gerar arte e publicar agora">
              {publishing ? (
                <><LoaderCircle className="size-3.5 animate-spin" />Publicando…</>
              ) : post.status === 'processing' ? (
                <><RotateCcw className="size-3.5" />Destravar e publicar</>
              ) : (
                <><Send className="size-3.5" />Publicar agora</>
              )}
            </Button>
            <Button size="icon-sm" variant="ghost" className="text-muted-foreground hover:text-destructive" onClick={handleDelete} disabled={busy} title="Excluir post">
              <Trash2 className="size-3.5" />
            </Button>
          </div>
        </div>
      )}
    </Card>
  )
}