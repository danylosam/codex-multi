import { NextResponse } from 'next/server'
import { processDueSocialQueue } from '@/lib/social/publisher'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

export async function GET(request: Request) {
  const url = new URL(request.url)
  const cronSecret = process.env.CRON_SECRET

  if (cronSecret) {
    const authHeader = request.headers.get('authorization')
    const querySecret = url.searchParams.get('secret')
    if (authHeader !== `Bearer ${cronSecret}` && querySecret !== cronSecret) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }
  }

  try {
    const processed = await processDueSocialQueue(5)
    return NextResponse.json({
      ok: true,
      processedCount: processed.length,
      results: processed,
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erro interno no cron social-publisher'
    return NextResponse.json({ ok: false, error: message }, { status: 500 })
  }
}