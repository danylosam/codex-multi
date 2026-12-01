import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { createClient as createServerSupabase } from '@/lib/supabase/server'
import { createClient as createAdminSupabase } from '@supabase/supabase-js'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const url = new URL(request.url)
  const origin = process.env.NEXT_PUBLIC_APP_URL || url.origin
  const redirectBase = `${origin}/workspace/integracoes`

  const code = url.searchParams.get('code')
  const state = url.searchParams.get('state')
  const errorParam = url.searchParams.get('error')

  if (errorParam || !code || !state) {
    return NextResponse.redirect(`${redirectBase}?error=oauth_cancelled`)
  }

  const cookieStore = await cookies()
  const savedState = cookieStore.get('meta_oauth_state')?.value
  if (!savedState || savedState !== state) {
    return NextResponse.redirect(`${redirectBase}?error=invalid_state`)
  }

  const supabase = await createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.redirect(`${origin}/login`)
  }

  const appId = process.env.META_APP_ID!
  const appSecret = process.env.META_APP_SECRET!
  const version = process.env.META_GRAPH_API_VERSION || 'v25.0'
  const redirectUri = `${origin}/api/integrations/meta/callback`

  try {
    const tokenUrl = new URL(`https://graph.facebook.com/${version}/oauth/access_token`)
    tokenUrl.searchParams.set('client_id', appId)
    tokenUrl.searchParams.set('client_secret', appSecret)
    tokenUrl.searchParams.set('redirect_uri', redirectUri)
    tokenUrl.searchParams.set('code', code)

    const shortRes = await fetch(tokenUrl.toString(), { cache: 'no-store' })
    const shortData = await shortRes.json()
    if (!shortRes.ok || !shortData.access_token) {
      throw new Error(shortData?.error?.message || 'Falha ao obter token inicial')
    }

    const longUrl = new URL(`https://graph.facebook.com/${version}/oauth/access_token`)
    longUrl.searchParams.set('grant_type', 'fb_exchange_token')
    longUrl.searchParams.set('client_id', appId)
    longUrl.searchParams.set('client_secret', appSecret)
    longUrl.searchParams.set('fb_exchange_token', shortData.access_token)

    const longRes = await fetch(longUrl.toString(), { cache: 'no-store' })
    const longData = await longRes.json()
    const userToken = longData.access_token || shortData.access_token
    const expiresInSeconds = Number(longData.expires_in || 5184000)
    const expiresAt = new Date(Date.now() + expiresInSeconds * 1000).toISOString()

    // Consulta ambos os campos de vínculo (instagram_business_account e connected_instagram_account)
    const pagesRes = await fetch(
      `https://graph.facebook.com/${version}/me/accounts?fields=id,name,access_token,instagram_business_account{id,username},connected_instagram_account{id,username}`,
      {
        headers: { Authorization: `Bearer ${userToken}` },
        cache: 'no-store',
      }
    )
    const pagesData = await pagesRes.json()
    if (!pagesRes.ok || pagesData.error) {
      throw new Error(pagesData?.error?.message || 'Falha ao listar páginas')
    }

    const pages: Array<{
      id: string
      name: string
      access_token: string
      instagram_business_account?: { id: string; username?: string }
      connected_instagram_account?: { id: string; username?: string }
    }> = pagesData?.data ?? []

    const pageWithIg = pages.find(
      (p) => p.instagram_business_account?.id || p.connected_instagram_account?.id
    )
    const igAccount =
      pageWithIg?.instagram_business_account || pageWithIg?.connected_instagram_account

    if (!pageWithIg || !igAccount?.id) {
      const pageNames = pages.map((p) => p.name).join(',') || 'nenhuma_pagina_retornada'
      return NextResponse.redirect(
        `${redirectBase}?error=${encodeURIComponent(`no_instagram_business:${pageNames}`)}`
      )
    }

    // Garante leitura do @username caso venha omitido na primeira chamada
    let igUsername = igAccount.username ?? null
    if (!igUsername) {
      const igInfoRes = await fetch(
        `https://graph.facebook.com/${version}/${igAccount.id}?fields=username`,
        {
          headers: { Authorization: `Bearer ${pageWithIg.access_token}` },
          cache: 'no-store',
        }
      )
      const igInfo = await igInfoRes.json()
      igUsername = igInfo?.username ?? null
    }

    const admin = createAdminSupabase(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    )

    const { error: upsertError } = await admin.from('social_integrations').upsert(
      {
        user_id: user.id,
        provider: 'meta',
        facebook_page_id: pageWithIg.id,
        facebook_page_name: pageWithIg.name,
        instagram_account_id: igAccount.id,
        instagram_username: igUsername,
        access_token: pageWithIg.access_token,
        token_expires_at: expiresAt,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,provider' }
    )

    if (upsertError) {
      throw new Error(`Supabase upsert: ${upsertError.message}`)
    }

    const res = NextResponse.redirect(`${redirectBase}?connected=1`)
    res.cookies.delete('meta_oauth_state')
    return res
  } catch (err) {
    const msg = encodeURIComponent(err instanceof Error ? err.message : 'erro_oauth')
    return NextResponse.redirect(`${redirectBase}?error=${msg}`)
  }
}