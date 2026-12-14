import { createClient } from '@/lib/supabase/server'
import { CampaignSprintBuilder } from '@/components/campaigns/CampaignSprintBuilder'
import { Badge } from '@/components/ui/badge'
import { Rocket } from 'lucide-react'

export const dynamic = 'force-dynamic'

export default async function CampanhasPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { data: wallet } = user
    ? await supabase.from('user_wallets').select('balance').eq('user_id', user.id).maybeSingle()
    : { data: null }

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-5 py-8 lg:px-9">
      <header className="border-b border-border pb-6">
        <div className="mb-3 flex items-center gap-2">
          <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Rocket className="size-4" />
          </span>
          <Badge className="border-primary/30 bg-primary/10 text-primary" variant="outline">
            Automação em Lote · Multi-Dias
          </Badge>
        </div>
        <h1 className="text-3xl font-semibold tracking-tight">Campanhas Sprint com Sherpas</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Abasteça sua semana inteira em 15 segundos. O Sherpa escolhido cria uma sequência narrativa encadeada usando seu DNA da Marca e agenda todos os dias direto na Esteira Social.
        </p>
      </header>

      <CampaignSprintBuilder walletBalance={wallet?.balance ?? 500} />
    </div>
  )
}