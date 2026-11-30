import { createClient } from '@/lib/supabase/server'
import { MetaIntegrationCard } from '@/components/integrations/MetaIntegrationCard'
import { Link2 } from 'lucide-react'

export const dynamic = 'force-dynamic'

export default async function IntegrationsPage({
  searchParams,
}: {
  searchParams: Promise<{ connected?: string; error?: string }>
}) {
  const params = await searchParams
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: integration } = user
    ? await supabase
        .from('social_integrations')
        .select('instagram_account_id, instagram_username, facebook_page_name')
        .eq('user_id', user.id)
        .eq('provider', 'meta')
        .maybeSingle()
    : { data: null }

  const connected = Boolean(integration?.instagram_account_id)

  return (
    <div className="mx-auto w-full max-w-7xl space-y-8 px-6 py-9 lg:px-10">
      <header className="max-w-3xl space-y-3 border-b border-border pb-7">
        <p className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.16em] text-muted-foreground">
          <Link2 className="size-3.5" strokeWidth={1.75} />Workspace · Configurações
        </p>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-[28px]">Integrações &amp; Conexões oficiais</h1>
        <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
          Conecte os canais que os seus Sherpas usam para preparar e publicar ativos de marketing.
        </p>
      </header>

      {params.connected && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">
          Conta Instagram conectada com sucesso! Seus posts agora serão publicados automaticamente sem ferramentas externas.
        </div>
      )}

      {params.error && (
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          Não foi possível concluir a conexão com a Meta ({params.error}). Verifique se sua conta do Instagram é Comercial e está vinculada a uma Página do Facebook.
        </div>
      )}

      <section aria-labelledby="available-integrations" className="space-y-4">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <h2 id="available-integrations" className="text-sm font-medium">Redes sociais</h2>
          <span className="text-xs text-muted-foreground">1 integração disponível</span>
        </div>
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <MetaIntegrationCard
            connected={connected}
            username={integration?.instagram_username}
            pageName={integration?.facebook_page_name}
          />
        </div>
      </section>
    </div>
  )
}