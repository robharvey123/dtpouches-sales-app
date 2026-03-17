'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import type { TaskRow, TaskTemplate } from '@/lib/workspace/types'
import { WORKSPACE_CATEGORY_LABELS, type WorkspaceTaskCategory } from '@/lib/workspace/constants'
import { KanbanBoard } from './kanban-board'
import { ListView } from './list-view'
import { TaskModal } from './task-modal'
import { TemplateDrawer } from './template-drawer'

export type ViewMode = 'kanban' | 'list'
type CategoryFilter = 'all' | WorkspaceTaskCategory

function formatDate(d: Date) {
  return d.toISOString().slice(0, 10)
}

async function apiFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init)
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: res.statusText }))
    throw new Error(body.error || res.statusText)
  }
  return res.json()
}

export default function WorkspacePage() {
  const [tasks, setTasks] = useState<TaskRow[]>([])
  const [templates, setTemplates] = useState<TaskTemplate[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [viewMode, setViewMode] = useState<ViewMode>('kanban')
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all')
  const [searchQuery, setSearchQuery] = useState('')

  const [selectedTask, setSelectedTask] = useState<TaskRow | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showTemplates, setShowTemplates] = useState(false)

  // Date range for loading (default: 2 months window)
  const [dateFrom] = useState(() => {
    const d = new Date()
    d.setMonth(d.getMonth() - 1)
    return formatDate(d)
  })
  const [dateTo] = useState(() => {
    const d = new Date()
    d.setMonth(d.getMonth() + 1)
    return formatDate(d)
  })

  const loadTasks = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const params = new URLSearchParams({ date_from: dateFrom, date_to: dateTo })
      const data = await apiFetch<{ tasks: TaskRow[] }>(`/api/workspace/tasks?${params}`)
      setTasks(data.tasks)
    } catch (err: any) {
      setError(err.message || 'Failed to load tasks')
    } finally {
      setLoading(false)
    }
  }, [dateFrom, dateTo])

  const loadTemplates = useCallback(async () => {
    try {
      const data = await apiFetch<{ templates: TaskTemplate[] }>('/api/workspace/templates')
      setTemplates(data.templates)
    } catch {
      // Templates are non-critical
    }
  }, [])

  useEffect(() => {
    loadTasks()
    loadTemplates()
  }, [loadTasks, loadTemplates])

  const filteredTasks = useMemo(() => {
    let filtered = tasks
    if (categoryFilter !== 'all') {
      filtered = filtered.filter((t) => t.category === categoryFilter)
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      filtered = filtered.filter(
        (t) => t.title.toLowerCase().includes(q) || t.description?.toLowerCase().includes(q)
      )
    }
    return filtered
  }, [tasks, categoryFilter, searchQuery])

  const handleCreateTask = useCallback(
    async (payload: Record<string, unknown>) => {
      const data = await apiFetch<{ task: TaskRow }>('/api/workspace/tasks/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      await loadTasks()
      return data.task
    },
    [loadTasks]
  )

  const handleUpdateTask = useCallback(
    async (taskId: string, payload: Record<string, unknown>, scope?: 'single' | 'series') => {
      const params = scope === 'series' ? '?scope=series' : ''
      const data = await apiFetch<{ task: TaskRow }>(`/api/workspace/tasks/${taskId}${params}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      await loadTasks()
      return data.task
    },
    [loadTasks]
  )

  const handleDeleteTask = useCallback(
    async (taskId: string, scope?: 'single' | 'series') => {
      const params = scope === 'series' ? '?scope=series' : ''
      await apiFetch(`/api/workspace/tasks/${taskId}${params}`, { method: 'DELETE' })
      setSelectedTask(null)
      await loadTasks()
    },
    [loadTasks]
  )

  const handleStatusChange = useCallback(
    async (taskId: string, status: TaskRow['status']) => {
      await handleUpdateTask(taskId, { status })
    },
    [handleUpdateTask]
  )

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Workspace</h1>
          <p className="text-sm text-gray-500">
            {tasks.length} task{tasks.length !== 1 ? 's' : ''}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowTemplates(true)}
            className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-50"
          >
            Templates
          </button>
          <button
            onClick={() => setShowCreateModal(true)}
            className="rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-700"
          >
            + New Task
          </button>
        </div>
      </div>

      {/* Filters bar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex rounded-lg border border-gray-300 text-sm">
          {(['kanban', 'list'] as const).map((mode) => (
            <button
              key={mode}
              onClick={() => setViewMode(mode)}
              className={`px-3 py-1.5 capitalize ${
                viewMode === mode ? 'bg-indigo-600 text-white' : 'hover:bg-gray-50'
              } ${mode === 'kanban' ? 'rounded-l-lg' : 'rounded-r-lg'}`}
            >
              {mode}
            </button>
          ))}
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as CategoryFilter)}
          className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
        >
          <option value="all">All categories</option>
          {Object.entries(WORKSPACE_CATEGORY_LABELS).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>

        <input
          type="text"
          placeholder="Search tasks..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
        />
      </div>

      {/* Error / Loading */}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
          <button onClick={loadTasks} className="ml-2 underline">
            Retry
          </button>
        </div>
      )}

      {loading && tasks.length === 0 && (
        <div className="py-12 text-center text-gray-400">Loading tasks...</div>
      )}

      {/* Views */}
      {!loading && viewMode === 'kanban' && (
        <KanbanBoard
          tasks={filteredTasks}
          onSelectTask={setSelectedTask}
          onStatusChange={handleStatusChange}
        />
      )}

      {!loading && viewMode === 'list' && (
        <ListView
          tasks={filteredTasks}
          onSelectTask={setSelectedTask}
          onStatusChange={handleStatusChange}
        />
      )}

      {/* Task edit/view modal */}
      {selectedTask && (
        <TaskModal
          task={selectedTask}
          onClose={() => setSelectedTask(null)}
          onUpdate={handleUpdateTask}
          onDelete={handleDeleteTask}
        />
      )}

      {/* Create task modal */}
      {showCreateModal && (
        <TaskModal
          task={null}
          templates={templates}
          onClose={() => setShowCreateModal(false)}
          onCreate={handleCreateTask}
        />
      )}

      {/* Template drawer */}
      {showTemplates && (
        <TemplateDrawer
          templates={templates}
          onClose={() => setShowTemplates(false)}
          onRefresh={loadTemplates}
        />
      )}
    </div>
  )
}
