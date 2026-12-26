import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { EcosystemPreview } from './EcosystemPreview'

export function LandingHero() {
  return (
    <section
      id="plataforma"
      className="relative overflow-x-clip border-b border-zinc-800/60 pb-20 pt-16 sm:pb-28 sm:pt-24 lg:pt-28"
    >
      {/* Luz ambiente sutil em índigo/violeta */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-0 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-indigo-500/[0.10] blur-[120px]"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-4xl flex-col items-center text-center">
          {/* Selo superior */}
          <div className="inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-[#18181B]/80 px-3.5 py-1.5 text-[11px] font-medium tracking-[0.14em] text-zinc-300 sm:text-xs">
            <span className="size-1.5 rounded-full bg-indigo-400" aria-hidden="true" />
            INTELIGÊNCIA ARTIFICIAL PARA NEGÓCIOS
          </div>

          {/* Headline expressiva e responsiva */}
          <h1 className="mt-7 text-balance text-4xl font-semibold leading-[1.06] tracking-[-0.03em] text-zinc-50 sm:text-6xl lg:text-7xl">
            Seu marketing.
            <br />
            <span className="bg-gradient-to-b from-zinc-100 to-zinc-400 bg-clip-text text-transparent">
              Inteligente. Estratégico. Automatizado.
            </span>
          </h1>

          {/* Subheadline */}
          <p className="mt-6 max-w-2xl text-pretty text-base leading-relaxed text-zinc-400 sm:text-lg">
            Uma inteligência conectada ao seu negócio, que transforma estratégia em conteúdo e
            conteúdo em execução.
          </p>

          {/* CTAs */}
          <div className="mt-9 flex w-full flex-col items-stretch justify-center gap-3 sm:w-auto sm:flex-row sm:items-center">
            <Link
              href="/workspace"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-zinc-100 px-7 text-sm font-semibold text-[#09090B] transition-colors hover:bg-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#09090B]"
            >
              Conhecer o Workspace
              <ArrowRight className="size-4" />
            </Link>
            <Link
              href="#como-funciona"
              className="inline-flex h-12 items-center justify-center rounded-full border border-zinc-800 bg-[#18181B]/70 px-7 text-sm font-medium text-zinc-200 transition-colors hover:border-zinc-700 hover:bg-[#18181B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#09090B]"
            >
              Como funciona
            </Link>
          </div>
        </div>

        {/* Composição visual do ecossistema */}
        <div className="mt-14 sm:mt-16 lg:mt-20">
          <EcosystemPreview />
        </div>
      </div>
    </section>
  )
}