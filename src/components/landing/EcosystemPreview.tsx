import { ArrowDown, ArrowRight, CalendarClock, Dna, Sparkles } from 'lucide-react'

const MODULES = [
  {
    step: '01',
    title: 'DNA da Marca',
    subtitle: 'Contexto, identidade e posicionamento.',
    icon: Dna,
    items: ['Identidade verbal e visual', 'Público-alvo e objeções', 'Posicionamento comercial'],
  },
  {
    step: '02',
    title: 'Estúdio Multi-IA',
    subtitle: 'Estratégia, criação e produção de conteúdo.',
    icon: Sparkles,
    items: ['Textos e legendas alinhados', 'Imagens e criativos', 'Playbooks e pacotes de conteúdo'],
  },
  {
    step: '03',
    title: 'Esteira Social',
    subtitle: 'Organização, agendamento e publicação.',
    icon: CalendarClock,
    items: ['Rascunhos e revisão', 'Agendamento de publicações', 'Integração com contas Meta'],
  },
]

export function EcosystemPreview() {
  return (
    <div
      id="ecossistema"
      className="relative mx-auto w-full max-w-5xl rounded-2xl border border-zinc-800/80 bg-[#18181B]/60 p-4 shadow-[0_24px_80px_-24px_rgba(0,0,0,0.75)] backdrop-blur-sm sm:p-6"
    >
      {/* Barra superior discreta da janela SaaS */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800/80 pb-4">
        <div className="flex items-center gap-2">
          <span className="size-2.5 rounded-full bg-zinc-700" aria-hidden="true" />
          <span className="size-2.5 rounded-full bg-zinc-700" aria-hidden="true" />
          <span className="size-2.5 rounded-full bg-zinc-700" aria-hidden="true" />
          <span className="ml-2 text-xs font-medium text-zinc-400">
            Workspace IA · Fluxo integrado
          </span>
        </div>

        <span className="inline-flex items-center rounded-full border border-zinc-700/80 bg-[#09090B]/80 px-2.5 py-1 text-[11px] font-medium text-zinc-400">
          Representação da plataforma
        </span>
      </div>

      {/* Três módulos conectados */}
      <div className="grid gap-4 lg:grid-cols-[1fr_auto_1fr_auto_1fr] lg:items-stretch">
        {MODULES.map((mod, idx) => {
          const Icon = mod.icon
          return (
            <div key={mod.step} className="contents">
              <div className="flex flex-col justify-between rounded-xl border border-zinc-800 bg-[#09090B]/90 p-5 transition-colors hover:border-indigo-500/40 motion-reduce:transition-none">
                <div>
                  <div className="mb-4 flex items-center justify-between">
                    <span className="flex size-9 items-center justify-center rounded-lg border border-indigo-500/30 bg-indigo-500/10 text-indigo-400">
                      <Icon className="size-4" />
                    </span>
                    <span className="font-mono text-xs text-zinc-500">{mod.step}</span>
                  </div>

                  <h3 className="text-base font-semibold tracking-tight text-zinc-100">
                    {mod.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">
                    {mod.subtitle}
                  </p>
                </div>

                <ul className="mt-5 space-y-2 border-t border-zinc-800/80 pt-4 text-xs text-zinc-300">
                  {mod.items.map((item) => (
                    <li key={item} className="flex items-center gap-2">
                      <span
                        className="size-1.5 shrink-0 rounded-full bg-indigo-400/80"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {idx < MODULES.length - 1 && (
                <div
                  className="flex items-center justify-center py-0.5 text-zinc-600 lg:px-1"
                  aria-hidden="true"
                >
                  <ArrowDown className="size-4 lg:hidden" />
                  <ArrowRight className="hidden size-4 lg:block" />
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}