import Link from "next/link"
import { createClient } from "@/lib/supabase/server"
import { EMPTY_BRAND_DNA, type BrandDna } from "@/lib/brand/dna"
import { BrandDnaForm } from "@/components/brand/BrandDnaForm"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { ArrowLeft, Dna } from "lucide-react"

export const dynamic = "force-dynamic"

export default async function BrandDnaPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const [{ data: dnaData }, { data: integration }] = await Promise.all([
    user
      ? supabase.from("brand_dna").select("*").eq("user_id", user.id).maybeSingle()
      : Promise.resolve({ data: null }),
    user
      ? supabase
          .from("social_integrations")
          .select("instagram_username")
          .eq("user_id", user.id)
          .eq("provider", "meta")
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ])

  const initialDna: BrandDna = dnaData ? (dnaData as BrandDna) : EMPTY_BRAND_DNA
  const defaultBrandName = integration?.instagram_username
    ? `@${integration.instagram_username.replace(/^@/, "")}`
    : ""

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-5 py-8 lg:px-9">
      <header className="flex flex-col justify-between gap-4 border-b border-border pb-6 sm:flex-row sm:items-end">
        <div>
          <div className="mb-3 flex items-center gap-2">
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Dna className="size-4" />
            </span>
            <Badge className="border-primary/30 bg-primary/10 text-primary" variant="outline">
              Camada 1 · Memória Estratégica
            </Badge>
          </div>
          <h1 className="text-3xl font-semibold tracking-tight">Cofre de DNA da Marca</h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Defina uma única vez quem você é, para quem vende e sua identidade visual. Todos os Sherpas e o Piloto Automático herdam esse contexto automaticamente.
          </p>
        </div>

        <Link href="/workspace/publisher" className={buttonVariants({ variant: "outline", size: "sm" })}>
          <ArrowLeft className="mr-1.5 size-4" />
          Voltar ao Publisher
        </Link>
      </header>

      <BrandDnaForm defaultBrandName={defaultBrandName} initialDna={initialDna} />
    </div>
  )
}
