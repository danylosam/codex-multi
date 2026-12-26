import { LandingHeader } from '@/components/landing/LandingHeader'
import { LandingHero } from '@/components/landing/LandingHero'

export default function Home() {
  return (
    <div className="min-h-screen bg-[#09090B] font-sans text-zinc-50 selection:bg-indigo-500/30">
      <LandingHeader />
      <main>
        <LandingHero />
      </main>
    </div>
  )
}