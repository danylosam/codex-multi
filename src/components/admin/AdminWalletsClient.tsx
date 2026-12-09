'use client'

import { useMemo, useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { adjustClientCredits, updateClientPlan } from '@/app/(private)/workspace/admin/actions'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Coins, History, LoaderCircle, Plus, Search, ShieldCheck, SlidersHorizontal, Users } from 'lucide-react'

export type AdminClientRow = {
  user_id: string
  email: string
  created_at: string
  instagram_username: string | null
  balance: number
  plan_tier: string
}

export type AdminLedgerRow = {
  id: string
  user_id: string
  user_email: string
  amount: number
  balance_after: number
  action_type: string
  model_id: string | null
  description: string | null
  created_at: string
}

const PLAN_LABELS: Record<string, string> = {
  starter: 'Starter',
  pro: 'Pro',
  agency: 'Agency',
  founder: 'Founder (Admin)',
}

export function AdminWalletsClient({
  clients,
  ledger,
}: {
  clients: AdminClientRow[]
  ledger: AdminLedgerRow[]
}) {
  const [query, setQuery] = useState('')
  const [selectedClient, setSelectedClient] = useState<AdminClientRow | null>(null)
  const [amountInput, setAmountInput] = useState('1000')
  const [descriptionInput, setDescriptionInput] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [quickLoadingId, setQuickLoadingId] = useState<string | null>(null)

  const filteredClients = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return clients
    return clients.filter(
      (c) =>
        c.email.toLowerCase().includes(q) ||
        (c.instagram_username ?? '').toLowerCase().includes(q) ||
        c.user_id.toLowerCase().includes(q)
    )
  }, [clients, query])

  const totalCredits = useMemo(
    () => clients.reduce((acc, item) => acc + item.balance, 0),
    [clients]
  )

  async function handleQuickTopup(client: AdminClientRow, amount: number) {
    setQuickLoadingId(`${client.user_id}-${amount}`)
    const formData = new FormData()
    formData.set('user_id', client.user_id)
    formData.set('amount', String(amount))
    formData.set('description', `Recarga rápida (+${amount} créditos) via Painel Admin`)

    const res = await adjustClientCredits(formData)
    setQuickLoadingId(null)

    if (res.error) {
      toast.error('Falha na recarga', { description: res.error })
      return
    }
    toast.success(`+${amount.toLocaleString('pt-BR')} créditos adicionados para ${client.email}`)
  }

  async function handleCustomSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selectedClient) return

    setSubmitting(true)
    const formData = new FormData()
    formData.set('user_id', selectedClient.user_id)
    formData.set('amount', amountInput)
    formData.set('description', descriptionInput)

    const res = await adjustClientCredits(formData)
    setSubmitting(false)

    if (res.error) {
      toast.error('Erro ao ajustar saldo', { description: res.error })
      return
    }

    toast.success('Saldo atualizado com sucesso!')
    setSelectedClient(null)
    setDescriptionInput('')
  }

  async function handlePlanChange(userId: string, nextPlan: string) {
    const res = await updateClientPlan(userId, nextPlan)
    if (res.error) {
      toast.error('Erro ao alterar plano', { description: res.error })
      return
    }
    toast.success(`Plano atualizado para ${PLAN_LABELS[nextPlan] ?? nextPlan}`)
  }

  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="rounded-2xl border border-border p-5">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-semibold uppercase tracking-wider">Clientes cadastrados</span>
            <Users className="size-4 text-primary" />
          </div>
          <p className="mt-2 text-2xl font-semibold">{clients.length}</p>
        </Card>

        <Card className="rounded-2xl border border-border p-5">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-semibold uppercase tracking-wider">Créditos em circulação</span>
            <Coins className="size-4 text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-amber-600 dark:text-amber-300">
            {totalCredits.toLocaleString('pt-BR')}
          </p>
        </Card>

        <Card className="rounded-2xl border border-border p-5">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-semibold uppercase tracking-wider">Contas Instagram ativas</span>
            <ShieldCheck className="size-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-2xl font-semibold">
            {clients.filter((c) => Boolean(c.instagram_username)).length}
          </p>
        </Card>
      </div>

      <section className="space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-semibold">Carteiras de Clientes</h2>
            <p className="text-xs text-muted-foreground">
              Adicione pacotes de créditos com 1 clique ou faça ajustes personalizados.
            </p>
          </div>
          <div className="relative w-full sm:w-80">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por e-mail ou @instagram..."
              className="pl-9"
            />
          </div>
        </div>

        <Card className="overflow-hidden rounded-2xl border border-border">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Cliente / Canal</th>
                  <th className="px-4 py-3 font-medium">Plano</th>
                  <th className="px-4 py-3 font-medium">Saldo Atual</th>
                  <th className="px-4 py-3 text-right font-medium">Recarga Rápida & Ajuste</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredClients.map((client) => (
                  <tr key={client.user_id} className="hover:bg-muted/20">
                    <td className="px-4 py-3.5">
                      <p className="font-medium">{client.email}</p>
                      <div className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
                        {client.instagram_username ? (
                          <span className="text-emerald-600 dark:text-emerald-400">
                            @{client.instagram_username.replace(/^@/, '')}
                          </span>
                        ) : (
                          <span>Sem Instagram conectado</span>
                        )}
                        <span>·</span>
                        <span className="font-mono text-[11px]">{client.user_id.slice(0, 8)}</span>
                      </div>
                    </td>

                    <td className="px-4 py-3.5">
                      <Select
                        value={client.plan_tier}
                        onValueChange={(val) => val && handlePlanChange(client.user_id, val)}
                      >
                        <SelectTrigger className="h-8 w-36 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="starter">Starter</SelectItem>
                          <SelectItem value="pro">Pro</SelectItem>
                          <SelectItem value="agency">Agency</SelectItem>
                          <SelectItem value="founder">Founder (Admin)</SelectItem>
                        </SelectContent>
                      </Select>
                    </td>

                    <td className="px-4 py-3.5">
                      <Badge
                        variant="outline"
                        className="border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-xs font-semibold text-amber-600 dark:text-amber-300"
                      >
                        <Coins className="mr-1.5 size-3.5" />
                        {client.balance.toLocaleString('pt-BR')}
                      </Badge>
                    </td>

                    <td className="px-4 py-3.5">
                      <div className="flex flex-wrap items-center justify-end gap-1.5">
                        {[500, 1000, 5000].map((qty) => {
                          const loading = quickLoadingId === `${client.user_id}-${qty}`
                          return (
                            <Button
                              key={qty}
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={loading}
                              onClick={() => handleQuickTopup(client, qty)}
                              className="h-8 px-2.5 text-xs"
                            >
                              {loading ? (
                                <LoaderCircle className="size-3.5 animate-spin" />
                              ) : (
                                <>
                                  <Plus className="size-3" />
                                  {qty.toLocaleString('pt-BR')}
                                </>
                              )}
                            </Button>
                          )
                        })}

                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          className="h-8 px-2.5 text-xs"
                          onClick={() => {
                            setSelectedClient(client)
                            setAmountInput('1000')
                            setDescriptionInput('')
                          }}
                        >
                          <SlidersHorizontal className="mr-1 size-3.5" />
                          Ajustar
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}

                {filteredClients.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-4 py-10 text-center text-sm text-muted-foreground">
                      Nenhum cliente encontrado para "{query}".
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </section>

      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <History className="size-4 text-primary" />
          <h2 className="text-lg font-semibold">Últimas Movimentações (Extrato Global)</h2>
        </div>

        <Card className="overflow-hidden rounded-2xl border border-border">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border bg-muted/40 uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Data</th>
                  <th className="px-4 py-3 font-medium">Cliente</th>
                  <th className="px-4 py-3 font-medium">Descrição</th>
                  <th className="px-4 py-3 text-right font-medium">Movimento</th>
                  <th className="px-4 py-3 text-right font-medium">Saldo Após</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {ledger.map((row) => (
                  <tr key={row.id} className="hover:bg-muted/20">
                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                      {new Date(row.created_at).toLocaleString('pt-BR', {
                        timeZone: 'America/Sao_Paulo',
                        day: '2-digit',
                        month: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="px-4 py-3 font-medium">{row.user_email}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {row.description || row.action_type}
                    </td>
                    <td
                      className={`whitespace-nowrap px-4 py-3 text-right font-semibold ${
                        row.amount >= 0
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-amber-600 dark:text-amber-300'
                      }`}
                    >
                      {row.amount >= 0 ? `+${row.amount.toLocaleString('pt-BR')}` : row.amount.toLocaleString('pt-BR')}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-medium">
                      {row.balance_after.toLocaleString('pt-BR')}
                    </td>
                  </tr>
                ))}

                {ledger.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                      Nenhuma movimentação registrada ainda.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </section>

      <Dialog open={Boolean(selectedClient)} onOpenChange={(open) => !open && setSelectedClient(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Ajuste Manual de Créditos</DialogTitle>
            <DialogDescription>
              Cliente: <strong>{selectedClient?.email}</strong> · Saldo atual:{' '}
              <strong>{selectedClient?.balance.toLocaleString('pt-BR')} créditos</strong>
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCustomSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="amount">Quantidade (use valor negativo para remover)</Label>
              <Input
                id="amount"
                type="number"
                step="1"
                required
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                placeholder="Ex.: 2500 ou -500"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Motivo / Observação no extrato</Label>
              <Input
                id="description"
                value={descriptionInput}
                onChange={(e) => setDescriptionInput(e.target.value)}
                placeholder="Ex.: Pacote Pro Pix, Bônus parceria..."
              />
            </div>

            <div className="flex justify-end gap-2 border-t border-border pt-4">
              <Button type="button" variant="outline" onClick={() => setSelectedClient(null)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? <LoaderCircle className="animate-spin" /> : 'Confirmar ajuste'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}