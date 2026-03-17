'use client'

import { useCallback, useEffect, useState } from 'react'

interface TaskStats {
  total: number
  open: number
  in_progress: number
  done: number
  overdue: number
  blocked: number
}

function KpiCard({ label, value, accent }: { label: string; value: string | number; accent?: string }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4">
      <p className="text-xs font-medium text-gray-500">{label}</p>
      <p className={`mt-1 text-2xl font-bold ${accent || 'text-gray-900'}`}>{value}</p>
    </div>
  )
}

export default function DashboardPage() {
  const [stats, setStats] = useState<TaskStats | null>(null)

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/workspace/tasks')
      if (!res.ok) return
      const data = await res.json()
      const tasks = data.tasks || []
      const today = new Date().toISOString().slice(0, 10)
      setStats({
        total: tasks.length,
        open: tasks.filter((t: any) => t.status === 'open').length,
        in_progress: tasks.filter((t: any) => t.status === 'in_progress').length,
        done: tasks.filter((t: any) => t.status === 'done').length,
        overdue: tasks.filter(
          (t: any) => t.scheduled_date < today && t.status !== 'done' && t.status !== 'cancelled'
        ).length,
        blocked: tasks.filter(
          (t: any) =>
            (t.blocked_by_tasks || []).some(
              (dep: any) => dep.status !== 'done' && dep.status !== 'cancelled'
            )
        ).length,
      })
    } catch {
      // non-critical
    }
  }, [])

  useEffect(() => { load() }, [load])

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Dashboard</h1>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
        <KpiCard label="Total Tasks" value={stats?.total ?? '—'} />
        <KpiCard label="Open" value={stats?.open ?? '—'} />
        <KpiCard label="In Progress" value={stats?.in_progress ?? '—'} accent="text-blue-600" />
        <KpiCard label="Done" value={stats?.done ?? '—'} accent="text-green-600" />
        <KpiCard label="Overdue" value={stats?.overdue ?? '—'} accent={stats?.overdue ? 'text-red-600' : ''} />
        <KpiCard label="Blocked" value={stats?.blocked ?? '—'} accent={stats?.blocked ? 'text-orange-600' : ''} />
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-6">
        <h2 className="mb-2 text-sm font-semibold text-gray-700">Getting Started</h2>
        <ul className="space-y-1 text-sm text-gray-600">
          <li>1. Go to <a href="/upload" className="text-indigo-600 underline">Upload</a> to ingest sales CSV data</li>
          <li>2. Use the <a href="/workspace" className="text-indigo-600 underline">Workspace</a> to manage tasks across your team</li>
          <li>3. Sales analytics charts will appear here once data is uploaded</li>
        </ul>
      </div>
    </div>
  )
}
