import { PlaybooksHub } from '@/components/playbooks/PlaybooksHub'

export const dynamic = 'force-dynamic'

export default function PlaybooksPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-6 px-5 py-8 lg:px-9">
      <header className="border-b border-border pb-5">
        <h1 className="text-3xl font-semibold tracking-tight">
          Central Inteligente de Estratégias
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Escolha o resultado que precisa hoje, visualize o que será entregue e abra o Playbook Studio com o DNA da sua marca já aplicado.
        </p>
      </header>

      <PlaybooksHub />
    </div>
  )
}