'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { CheckCircle2, ExternalLink, LoaderCircle, Unplug } from 'lucide-react'

export function MetaIntegrationCard({
  connected,
  username,
  pageName,
}: {
  connected: boolean
  username?: string | null
  pageName?: string | null
}) {
  const router = useRouter()
  const [disconnecting, setDisconnecting] = useState(false)

  async function handleDisconnect() {
    setDisconnecting(true)
    const res = await fetch('/api/integrations/meta/disconnect', { method: 'POST' })
    setDisconnecting(false)
    if (!res.ok) return toast.error('Não foi possível desconectar a conta.')
    toast.success('Conta Instagram desconectada.')
    router.refresh()
  }

  return (
    <Card className="flex flex-col justify-between gap-6 rounded-2xl border border-border p-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-semibold">Instagram &amp; Facebook Page</h3>
            <Badge variant={connected ? 'outline' : 'secondary'}>
              {connected && <CheckCircle2 className="mr-1 size-3 text-emerald-500" />}
              {connected ? 'Conectado' : 'Desconectado'}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {connected
              ? `Publicando como ${username ? `@${username}` : 'Conta Comercial'}${pageName ? ` · Página ${pageName}` : ''}`
              : 'Conecte sua conta Instagram Comercial vinculada a uma Página do Facebook.'}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
        <span className="text-xs text-muted-foreground">API Oficial Meta Graph · OAuth Multi-cliente</span>
        <div className="flex items-center gap-2">
          {connected && (
            <Button variant="outline" size="sm" onClick={handleDisconnect} disabled={disconnecting}>
              {disconnecting ? <LoaderCircle className="size-4 animate-spin" /> : <><Unplug className="size-4" />Desconectar</>}
            </Button>
          )}
          <a href="/api/integrations/meta/connect" className={buttonVariants({ size: 'sm' })}>
            <ExternalLink className="size-4" />
            {connected ? 'Reconectar conta' : 'Conectar Instagram'}
          </a>
        </div>
      </div>
    </Card>
  )
}