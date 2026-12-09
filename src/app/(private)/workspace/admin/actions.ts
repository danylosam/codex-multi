'use server'

import { revalidatePath } from 'next/cache'
import { createClient as createAdminSupabase } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'

function getAdminClient() {
  return createAdminSupabase(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}

export async function assertAdminAccess() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    throw new Error('Sessão expirada. Faça login novamente.')
  }

  const allowedEmails = (process.env.ADMIN_EMAILS ?? '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)

  if (user.email && allowedEmails.includes(user.email.toLowerCase())) {
    return user
  }

  const admin = getAdminClient()
  const { data: wallet } = await admin
    .from('user_wallets')
    .select('plan_tier')
    .eq('user_id', user.id)
    .maybeSingle()

  if (wallet?.plan_tier === 'founder') {
    return user
  }

  throw new Error('Acesso restrito a administradores.')
}

export async function adjustClientCredits(formData: FormData) {
  try {
    await assertAdminAccess()

    const targetUserId = String(formData.get('user_id') ?? '').trim()
    const amount = Number(formData.get('amount') ?? 0)
    const description =
      String(formData.get('description') ?? '').trim() || 'Ajuste administrativo de créditos'

    if (!targetUserId) {
      return { error: 'Usuário inválido.' }
    }
    if (!Number.isInteger(amount) || amount === 0) {
      return { error: 'Informe uma quantidade inteira diferente de zero.' }
    }

    const admin = getAdminClient()

    if (amount > 0) {
      const { data, error } = await admin.rpc('add_user_credits', {
        p_user_id: targetUserId,
        p_amount: amount,
        p_action_type: 'topup',
        p_reference_id: 'admin_panel',
        p_description: description,
      })

      if (error || !data?.ok) {
        return { error: error?.message || 'Não foi possível adicionar os créditos.' }
      }
    } else {
      const debit = Math.abs(amount)
      const { data, error } = await admin.rpc('consume_user_credits', {
        p_user_id: targetUserId,
        p_amount: debit,
        p_action_type: 'admin_debit',
        p_model_id: null,
        p_reference_id: 'admin_panel',
        p_description: description,
      })

      if (error || !data?.ok) {
        return {
          error:
            data?.error === 'INSUFFICIENT_CREDITS'
              ? `Saldo insuficiente para remover ${debit} créditos (saldo atual: ${data?.balance ?? 0}).`
              : error?.message || 'Não foi possível debitar os créditos.',
        }
      }
    }

    revalidatePath('/workspace/admin')
    revalidatePath('/workspace/publisher')
    return { ok: true }
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Erro interno ao ajustar saldo.' }
  }
}

export async function updateClientPlan(userId: string, planTier: string) {
  try {
    await assertAdminAccess()

    if (!['starter', 'pro', 'agency', 'founder'].includes(planTier)) {
      return { error: 'Plano inválido.' }
    }

    const admin = getAdminClient()
    const { error } = await admin.from('user_wallets').upsert(
      {
        user_id: userId,
        plan_tier: planTier,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    )

    if (error) {
      return { error: error.message }
    }

    revalidatePath('/workspace/admin')
    return { ok: true }
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Erro ao atualizar plano.' }
  }
}