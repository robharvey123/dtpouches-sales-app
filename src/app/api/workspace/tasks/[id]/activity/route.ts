import { NextRequest, NextResponse } from 'next/server'
import { getWorkspaceContext } from '@/lib/workspace/auth'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await getWorkspaceContext()
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status })

  const { id } = await params
  const { supabase, organisationId } = auth.ctx
  const limit = Math.min(50, Math.max(1, Number(request.nextUrl.searchParams.get('limit') || 20)))

  const taskRes = await supabase.from('workspace_tasks').select('id').eq('id', id).eq('organisation_id', organisationId).maybeSingle()
  if (taskRes.error || !taskRes.data) return NextResponse.json({ error: 'Task not found' }, { status: 404 })

  const activityRes = await supabase
    .from('workspace_task_activity')
    .select('*')
    .eq('organisation_id', organisationId)
    .eq('task_id', id)
    .order('created_at', { ascending: false })
    .limit(limit)

  if (activityRes.error) return NextResponse.json({ error: activityRes.error.message }, { status: 500 })

  const actorIds = Array.from(
    new Set((activityRes.data || []).map((r: any) => String(r.actor_profile_id || '').trim()).filter(Boolean))
  )

  let actorMap = new Map<string, string>()
  if (actorIds.length > 0) {
    const profilesRes = await supabase.from('app_user').select('id, full_name, email').in('id', actorIds)
    if (!profilesRes.error) {
      actorMap = new Map((profilesRes.data || []).map((p: any) => [p.id, p.full_name || p.email || 'Member']))
    }
  }

  return NextResponse.json({
    activity: (activityRes.data || []).map((entry: any) => ({
      ...entry,
      actor_name: entry.actor_profile_id ? actorMap.get(entry.actor_profile_id) || 'Member' : 'System',
    })),
  })
}
