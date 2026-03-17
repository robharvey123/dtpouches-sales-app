import { createClient } from '@/lib/supabase/server'

export type WorkspaceContext = {
  supabase: Awaited<ReturnType<typeof createClient>>
  userId: string
  organisationId: string
}

export async function getWorkspaceContext(): Promise<
  | { ok: true; ctx: WorkspaceContext }
  | { ok: false; status: number; error: string }
> {
  const supabase = await createClient()
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return { ok: false, status: 401, error: 'Unauthorized' }
  }

  const { data: appUser, error: appUserError } = await supabase
    .from('app_user')
    .select('organisation_id')
    .eq('id', user.id)
    .maybeSingle()

  if (appUserError || !appUser?.organisation_id) {
    return { ok: false, status: 404, error: 'Organisation not found' }
  }

  return {
    ok: true,
    ctx: {
      supabase,
      userId: user.id,
      organisationId: appUser.organisation_id,
    },
  }
}
