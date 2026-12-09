import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient as createAdminSupabase } from '@supabase/supabase-js'
import { assertAdminAccess } from './actions'
import {
  AdminWalletsClient,
  type AdminClientRow,
  type AdminLedgerRow,
} from '@/components/admin/AdminWalletsClient'
import { Badge } from '@/components/ui/badge'
import { buttonVariants } from '@/components/ui/button'
import { ArrowLeft, Shield } from 'lucide-react'

export const dynamic = 'force-dynamic'

export default async function AdminPage() {
  try {
    await assertAdminAccess()
  } catch {
    redirect('/workspace/publisher')
  }

  const admin = createAdminSupabase(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  const [{ data: authUsersData }, { data: walletsData }, { data: integrationsData }, { data: ledgerData }] =
    await Promise.all([
      admin.auth.admin.listUsers({ perPage: 200 }),
      admin.from('user_wallets').select('user_id, balance, plan_tier'),
      admin
        .from('social_integrations')
        .select('user_id, instagram_username')
        .eq('provider', 'meta'),
      admin
        .from('credit_ledger')
        .select('id, user_id, amount, balance_after, action_type, model_id, description, created_at')
        .order('created_at', { ascending: false })
        .limit(40),
    ])

  const walletsMap = new Map(
    (walletsData ?? []).map((w) => [w.user_id, { balance: w.balance, plan_tier: w.plan_tier }])
  )
  const igMap = new Map(
    (integrationsData ?? []).map((i) => [i.user_id, i.instagram_username])
  )
  const emailMap = new Map(
    (authUsersData?.users ?? []).map((u) => [u.id, u.email ?? 'sem-email@usuario'])
  )

  const clients: AdminClientRow[] = (authUsersData?.users ?? [])
    .map((u) => {
      const wallet = walletsMap.get(u.id)
      return {
        user_id: u.id,
        email: u.email ?? 'sem-email@usuario',
        created_at: u.created_at,
        instagram_username: igMap.get(u.id) ?? null,
        balance: typeof wallet?.balance === 'number' ? wallet.balance : 500,
        plan_tier: wallet?.plan_tier ?? 'starter',
      }
    })
    .sort((a, b) => b.balance - a.balance)

  const ledger: AdminLedgerRow[] = (ledgerData ?? []).map((row) => ({
    ...row,
    user_email: emailMap.get(row.user_id) ?? row.user_id.slice(0, 8),
  }))

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-5 py-8 lg:px-9">
      <header className="flex flex-col justify-between gap-4 border-b border-border pb-6 sm:flex-row sm:items-end">
        <div>
          <div className="mb-3 flex items-center gap-2">
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Shield className="size-4" />
            </span>
            <Badge
              variant="outline"
              className="border-primary/30 bg-primary/10 text-primary"
            >
              Administração SaaS
            </Badge>
          </div>
          <h1 className="text-3xl font-semibold tracking-tight">Gestão de Créditos & Planos</h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Controle os saldos de créditos, planos ativos e histórico auditável de consumo dos clientes do MultiAgentes Studio.
          </p>
        </div>

        <Link
          href="/workspace/publisher"
          className={buttonVariants({ variant: 'outline', size: 'sm' })}
        >
          <ArrowLeft className="mr-1.5 size-4" />
          Voltar ao Publisher
        </Link>
      </header>

      <AdminWalletsClient clients={clients} ledger={ledger} />
    </div>
  )
}