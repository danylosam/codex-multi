import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const origin = process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin
  if (!user) {
    return NextResponse.redirect(`${origin}/login`)
  }

  const appId = process.env.META_APP_ID
  if (!appId) {
    return NextResponse.redirect(`${origin}/workspace/integracoes?error=meta_app_missing`)
  }

  const version = process.env.META_GRAPH_API_VERSION || 'v25.0'
  const redirectUri = `${origin}/api/integrations/meta/callback`
  const state = Buffer.from(JSON.stringify({ uid: user.id, ts: Date.now() })).toString('base64url')

  const authUrl = new URL(`https://www.facebook.com/${version}/dialog/oauth`)
  authUrl.searchParams.set('client_id', appId)
  authUrl.searchParams.set('redirect_uri', redirectUri)
  authUrl.searchParams.set('state', state)
  authUrl.searchParams.set('auth_type', 'rerequest')
  authUrl.searchParams.set(
    'scope',
    'instagram_basic,instagram_content_publish,pages_show_list,pages_read_engagement,business_management'
  )

  const response = NextResponse.redirect(authUrl.toString())
  response.cookies.set('meta_oauth_state', state, {
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    maxAge: 600,
    path: '/',
  })
  return response
}