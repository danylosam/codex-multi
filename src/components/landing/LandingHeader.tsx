'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight, Menu, X } from 'lucide-react'

const NAV_ITEMS = [
  { label: 'Plataforma', href: '#plataforma' },
  { label: 'Ecossistema', href: '#ecossistema' },
  { label: 'Como funciona', href: '#como-funciona' },
]

export function LandingHeader() {
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <header className="sticky top-0 z-50 w-full border-b border-zinc-800/70 bg-[#09090B]/80 backdrop-blur-md">
      <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Logo à esquerda */}
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 text-base font-semibold tracking-tight text-zinc-100 transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#09090B]"
        >
          <span className="flex size-8 items-center justify-center rounded-lg bg-zinc-100 text-sm font-black text-[#09090B]">
            W
          </span>
          <span>Workspace IA</span>
        </Link>

        {/* Navegação central (Desktop) */}
        <nav aria-label="Navegação principal" className="hidden items-center gap-8 md:flex">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-zinc-400 transition-colors hover:text-zinc-100 focus-visible:outline-none focus-visible:text-zinc-100"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* CTA à direita (Desktop) + Menu recolhível (Mobile) */}
        <div className="flex items-center gap-2">
          <Link
            href="/workspace"
            className="hidden h-10 items-center justify-center gap-1.5 rounded-full bg-zinc-100 px-5 text-sm font-medium text-[#09090B] transition-colors hover:bg-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#09090B] sm:inline-flex"
          >
            Acessar Workspace
            <ArrowUpRight className="size-4" />
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav"
            aria-label={mobileOpen ? 'Fechar menu' : 'Abrir menu'}
            className="inline-flex size-10 items-center justify-center rounded-lg border border-zinc-800 bg-[#18181B]/70 text-zinc-200 transition-colors hover:border-zinc-700 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/60 md:hidden"
          >
            {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {/* Menu Mobile */}
      {mobileOpen && (
        <div
          id="mobile-nav"
          className="border-t border-zinc-800/70 bg-[#09090B]/95 px-4 pb-5 pt-3 backdrop-blur-md md:hidden"
        >
          <nav aria-label="Navegação mobile" className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-zinc-300 transition-colors hover:bg-[#18181B] hover:text-white"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="mt-3 border-t border-zinc-800/70 pt-3">
            <Link
              href="/workspace"
              onClick={() => setMobileOpen(false)}
              className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-full bg-zinc-100 px-5 text-sm font-semibold text-[#09090B] transition-colors hover:bg-zinc-200"
            >
              Acessar Workspace
              <ArrowUpRight className="size-4" />
            </Link>
          </div>
        </div>
      )}
    </header>
  )
}