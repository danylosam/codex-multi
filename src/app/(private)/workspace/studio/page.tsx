import { createClient } from '@/lib/supabase/server'
import { MultiAiStudio } from '@/components/studio/MultiAiStudio'
import type { CustomStudioShortcut } from '@/lib/ai/studio-architect'
import { Badge } from '@/components/ui/badge'
import { BotMessageSquare } from 'lucide-react'

export const dynamic = 'force-dynamic'

export default async function StudioPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const [{ data: wallet }, { data: dna }] = await Promise.all([
    user
      ? supabase.from('user_wallets').select('balance').eq('user_id', user.id).maybeSingle()
      : Promise.resolve({ data: null }),
    user
      ? supabase
          .from('brand_dna')
          .select('brand_name, master_prompt, custom_shortcuts')
          .eq('user_id', user.id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ])

  const initialShortcuts = Array.isArray(dna?.custom_shortcuts)
    ? (dna.custom_shortcuts as CustomStudioShortcut[])
    : []

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-5 py-8 lg:px-9">
      <header className="border-b border-border pb-5">
        <div className="mb-3 flex items-center gap-2">
          <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <BotMessageSquare className="size-4" />
          </span>
          <Badge className="border-primary/30 bg-primary/10 text-primary" variant="outline">
            Claude · GPT-4.1 · Gemini · Grok · Imagens
          </Badge>
        </div>
        <h1 className="text-3xl font-semibold tracking-tight">Estúdio Livre Multi-IA</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Use os botões calibrados para o seu negócio ou converse livremente com os melhores modelos do mercado — e envie qualquer criação direto para a Esteira Social.
        </p>
      </header>

      <MultiAiStudio
        initialBalance={wallet?.balance ?? 500}
        hasBrandDna={Boolean(dna?.brand_name || dna?.master_prompt)}
        brandName={dna?.brand_name ?? null}
        initialShortcuts={initialShortcuts}
      />
    </div>
  )
}