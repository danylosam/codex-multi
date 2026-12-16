'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { BotMessageSquare, Cable, Dna, LibraryBig, Rocket, Send } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from 'cn'

const navigation = [
  { href: '/workspace/marca', label: 'DNA da Marca', icon: Dna },
  { href: '/workspace/studio', label: 'Estúdio Livre Multi-IA', icon: BotMessageSquare },
  { href: '/workspace/campanhas', label: 'Campanhas Sprint', icon: Rocket },
  { href: '/workspace/playbooks', label: 'Playbooks Prontos', icon: LibraryBig },
  { href: '/workspace/publisher', label: 'Esteira Social', icon: Send },
  { href: '/workspace/integracoes', label: 'Integrações Meta', icon: Cable },
]

export function WorkspaceNav() {
  const pathname = usePathname()

  return (
    <nav aria-label="Navegação principal" className="flex flex-col items-center gap-2">
      {navigation.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`)
        return (
          <Button
            key={href}
            render={<Link href={href} />}
            variant="ghost"
            size="icon"
            aria-label={label}
            aria-current={active ? 'page' : undefined}
            title={label}
            className={cn(
              'size-11 rounded-xl transition-colors',
              active
                ? 'bg-primary/15 text-primary hover:bg-primary/20'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            <Icon data-icon="inline-start" />
          </Button>
        )
      })}
    </nav>
  )
}