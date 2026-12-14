import { createClient } from '@/lib/supabase/server'
import { PlaybooksGallery } from '@/components/playbooks/PlaybooksGallery'
import { Badge } from '@/components/ui/badge'
import { LibraryBig } from 'lucide-react'

export const dynamic = 'force-dynamic'

export default async function PlaybooksPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const [{ data: dnaData }, { data: wallet }] = await Promise.all([
    user
      ? supabase.from('brand_dna').select('*').eq('user_id', user.id).maybeSingle()
      : Promise.resolve({ data: null }),
    user
      ? supabase.from('user_wallets').select('balance').eq('user_id', user.id).maybeSingle()
      : Promise.resolve({ data: null }),
  ])

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-5 py-8 lg:px-9">
      <header className="border-b border-border pb-6">
        <div className="mb-3 flex items-center gap-2">
          <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <LibraryBig className="size-4" />
          </span>
          <Badge className="border-primary/30 bg-primary/10 text-primary" variant="outline">
            Receitas de Alta Conversão
          </Badge>
        </div>
        <h1 className="text-3xl font-semibold tracking-tight">Playbooks & Ângulos Prontos</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Escolha uma estrutura validada de marketing. O sistema cruza automaticamente a fórmula com o seu Cofre de DNA da Marca e aciona o Sherpa especialista ideal.
        </p>
      </header>

      <PlaybooksGallery brandDna={dnaData} walletBalance={wallet?.balance ?? 500} />
    </div>
  )
}