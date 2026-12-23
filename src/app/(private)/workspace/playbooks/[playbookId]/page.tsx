import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getPlaybookById } from '@/lib/ai/playbooks'
import { PlaybookStudio } from '@/components/playbooks/PlaybookStudio'

export const dynamic = 'force-dynamic'

export default async function PlaybookStudioPage({
  params,
}: {
  params: Promise<{ playbookId: string }>
}) {
  const { playbookId } = await params
  const playbook = getPlaybookById(playbookId)
  if (!playbook) notFound()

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
          .select('brand_name, target_audience, tone_of_voice')
          .eq('user_id', user.id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ])

  return (
    <div className="mx-auto max-w-5xl px-5 py-8 lg:px-9">
      <PlaybookStudio
        playbook={playbook}
        walletBalance={wallet?.balance ?? 500}
        brandName={dna?.brand_name ?? null}
        defaultAudience={dna?.target_audience ?? ''}
        defaultTone={dna?.tone_of_voice ?? ''}
      />
    </div>
  )
}