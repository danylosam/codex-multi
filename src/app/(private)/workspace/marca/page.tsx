import { createClient } from '@/lib/supabase/server'
import { BrandIntelligenceCenter } from '@/components/brand/BrandIntelligenceCenter'

export const dynamic = 'force-dynamic'

export default async function MarcaPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { data: dna } = user
    ? await supabase.from('brand_dna').select('*').eq('user_id', user.id).maybeSingle()
    : { data: null }

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-5 py-8 lg:px-9">
      <header className="border-b border-border pb-5">
        <h1 className="text-3xl font-semibold tracking-tight">Cofre de DNA da Marca</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Construa a inteligência central da sua empresa nas 6 dimensões estratégicas. Tudo o que você salvar aqui orienta automaticamente seus Playbooks, artes e legendas.
        </p>
      </header>

      <BrandIntelligenceCenter initialData={dna} />
    </div>
  )
}