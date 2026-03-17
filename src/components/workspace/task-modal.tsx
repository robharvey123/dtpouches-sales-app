'use client'

import { useState } from 'react'
import type { TaskRow, TaskTemplate, ChecklistItem } from '@/lib/workspace/types'
import { WORKSPACE_CATEGORY_LABELS } from '@/lib/workspace/constants'

interface TaskModalProps {
  task: TaskRow | null
  templates?: TaskTemplate[]
  onClose: () => void
  onCreate?: (payload: Record<string, unknown>) => Promise<TaskRow>
  onUpdate?: (taskId: string, payload: Record<string, unknown>, scope?: 'single' | 'series') => Promise<TaskRow>
  onDelete?: (taskId: string, scope?: 'single' | 'series') => Promise<void>
}

const PRIORITIES = ['low', 'medium', 'high'] as const
const STATUS_OPTIONS: TaskRow['status'][] = ['open', 'assigned', 'in_progress', 'done', 'cancelled']
const CATEGORIES = Object.entries(WORKSPACE_CATEGORY_LABELS)

function todayStr() {
  return new Date().toISOString().slice(0, 10)
}

export function TaskModal({ task, templates, onClose, onCreate, onUpdate, onDelete }: TaskModalProps) {
  const isEdit = Boolean(task)
  const [title, setTitle] = useState(task?.title || '')
  const [description, setDescription] = useState(task?.description || '')
  const [scheduledDate, setScheduledDate] = useState(task?.scheduled_date || todayStr())
  const [category, setCategory] = useState(task?.category || '')
  const [priority, setPriority] = useState(task?.priority || 'medium')
  const [status, setStatus] = useState(task?.status || 'open')
  const [durationMinutes, setDurationMinutes] = useState(task?.duration_minutes || 60)
  const [requiredPeople, setRequiredPeople] = useState(task?.required_people || 1)
  const [plannedStartTime, setPlannedStartTime] = useState(task?.planned_start_time || '')
  const [taskColor, setTaskColor] = useState(task?.task_color || '')
  const [checklist, setChecklist] = useState<ChecklistItem[]>(task?.checklist_items || [])
  const [newCheckItem, setNewCheckItem] = useState('')

  const [saving, setSaving] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [activeTab, setActiveTab] = useState<'details' | 'checklist' | 'info'>('details')

  const isSeries = Boolean(task?.recurrence_parent_task_id || task?.recurrence_cadence)

  function applyTemplate(tmpl: TaskTemplate) {
    setTitle(tmpl.title)
    setDescription(tmpl.description || '')
    setCategory(tmpl.category || '')
    setPriority(tmpl.priority as any || 'medium')
    setDurationMinutes(tmpl.duration_minutes)
    setRequiredPeople(tmpl.required_people)
    setPlannedStartTime(tmpl.planned_start_time || '')
    setTaskColor(tmpl.task_color || '')
    setChecklist(tmpl.checklist_items || [])
  }

  async function handleSave() {
    if (!title.trim()) {
      setErrorMsg('Title is required')
      return
    }
    setSaving(true)
    setErrorMsg(null)
    try {
      const payload: Record<string, unknown> = {
        title: title.trim(),
        description: description.trim() || null,
        scheduled_date: scheduledDate,
        category: category || null,
        priority,
        duration_minutes: durationMinutes,
        required_people: requiredPeople,
        planned_start_time: plannedStartTime || null,
        task_color: taskColor || null,
        checklist_items: checklist,
      }
      if (isEdit && onUpdate && task) {
        payload.status = status
        await onUpdate(task.id, payload)
      } else if (onCreate) {
        await onCreate(payload)
      }
      onClose()
    } catch (err: any) {
      setErrorMsg(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!task || !onDelete) return
    setSaving(true)
    try {
      await onDelete(task.id)
    } catch (err: any) {
      setErrorMsg(err.message)
      setSaving(false)
    }
  }

  function addCheckItem() {
    const text = newCheckItem.trim()
    if (!text) return
    setChecklist([...checklist, { id: crypto.randomUUID(), title: text, done: false }])
    setNewCheckItem('')
  }

  function toggleCheckItem(id: string) {
    setChecklist(checklist.map((c) => (c.id === id ? { ...c, done: !c.done } : c)))
  }

  function removeCheckItem(id: string) {
    setChecklist(checklist.filter((c) => c.id !== id))
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
          <h2 className="text-lg font-semibold">{isEdit ? 'Edit Task' : 'New Task'}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            ✕
          </button>
        </div>

        {/* Template picker for create */}
        {!isEdit && templates && templates.length > 0 && (
          <div className="border-b border-gray-100 px-5 py-3">
            <p className="mb-1.5 text-xs font-medium text-gray-500">Start from template</p>
            <div className="flex flex-wrap gap-1.5">
              {templates.map((tmpl) => (
                <button
                  key={tmpl.id}
                  onClick={() => applyTemplate(tmpl)}
                  className="rounded-lg border border-gray-200 px-2.5 py-1 text-xs hover:bg-indigo-50 hover:border-indigo-300"
                >
                  {tmpl.title}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="flex border-b border-gray-100 px-5 text-sm">
          {(['details', 'checklist', ...(isEdit ? ['info'] : [])] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab as any)}
              className={`border-b-2 px-3 py-2 capitalize ${
                activeTab === tab ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              {tab}
              {tab === 'checklist' && checklist.length > 0 ? ` (${checklist.length})` : ''}
            </button>
          ))}
        </div>

        <div className="px-5 py-4">
          {activeTab === 'details' && (
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">Title</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  autoFocus
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">Description</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">Date</label>
                  <input
                    type="date"
                    value={scheduledDate}
                    onChange={(e) => setScheduledDate(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">Start time</label>
                  <input
                    type="time"
                    value={plannedStartTime}
                    onChange={(e) => setPlannedStartTime(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  >
                    <option value="">None</option>
                    {CATEGORIES.map(([key, label]) => (
                      <option key={key} value={key}>{label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">Priority</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as any)}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  >
                    {PRIORITIES.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>
                {isEdit && (
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-700">Status</label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value as any)}
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                    >
                      {STATUS_OPTIONS.map((s) => (
                        <option key={s} value={s}>{s.replace('_', ' ')}</option>
                      ))}
                    </select>
                  </div>
                )}
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">Duration (min)</label>
                  <input
                    type="number"
                    min={1}
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(Number(e.target.value))}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">People needed</label>
                  <input
                    type="number"
                    min={1}
                    value={requiredPeople}
                    onChange={(e) => setRequiredPeople(Number(e.target.value))}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">Color</label>
                  <input
                    type="color"
                    value={taskColor || '#6366f1'}
                    onChange={(e) => setTaskColor(e.target.value)}
                    className="h-9 w-full cursor-pointer rounded-lg border border-gray-300"
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'checklist' && (
            <div className="space-y-2">
              {checklist.map((item) => (
                <div key={item.id} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={item.done}
                    onChange={() => toggleCheckItem(item.id)}
                    className="rounded border-gray-300"
                  />
                  <span className={`flex-1 text-sm ${item.done ? 'text-gray-400 line-through' : ''}`}>
                    {item.title}
                  </span>
                  <button
                    onClick={() => removeCheckItem(item.id)}
                    className="text-xs text-gray-400 hover:text-red-500"
                  >
                    ✕
                  </button>
                </div>
              ))}
              <div className="flex gap-2 pt-1">
                <input
                  type="text"
                  placeholder="Add checklist item..."
                  value={newCheckItem}
                  onChange={(e) => setNewCheckItem(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addCheckItem()}
                  className="flex-1 rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
                />
                <button
                  onClick={addCheckItem}
                  className="rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-700"
                >
                  Add
                </button>
              </div>
            </div>
          )}

          {activeTab === 'info' && task && (
            <div className="space-y-3 text-sm text-gray-600">
              {(task.assignments || []).length > 0 && (
                <div>
                  <p className="mb-1 font-medium text-gray-700">Assigned to</p>
                  <div className="flex flex-wrap gap-1">
                    {task.assignments.map((a) => (
                      <span key={a.id} className="rounded bg-blue-50 px-2 py-0.5 text-xs">
                        {a.profile_name}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {(task.blocked_by_tasks || []).length > 0 && (
                <div>
                  <p className="mb-1 font-medium text-gray-700">Blocked by</p>
                  {task.blocked_by_tasks.map((dep) => (
                    <div key={dep.id} className="text-xs">
                      {dep.title} ({dep.status})
                    </div>
                  ))}
                </div>
              )}
              {(task.blocking_tasks || []).length > 0 && (
                <div>
                  <p className="mb-1 font-medium text-gray-700">Blocking</p>
                  {task.blocking_tasks.map((dep) => (
                    <div key={dep.id} className="text-xs">
                      {dep.title} ({dep.status})
                    </div>
                  ))}
                </div>
              )}
              {isSeries && (
                <div className="text-xs text-indigo-600">This task is part of a recurring series.</div>
              )}
              {task.created_at && (
                <div className="text-xs text-gray-400">Created: {new Date(task.created_at).toLocaleString()}</div>
              )}
            </div>
          )}
        </div>

        {/* Error */}
        {errorMsg && (
          <div className="mx-5 mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {errorMsg}
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-gray-100 px-5 py-3">
          <div>
            {isEdit && onDelete && (
              confirmDelete ? (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-red-600">Delete{isSeries ? ' entire series' : ''}?</span>
                  <button
                    onClick={handleDelete}
                    disabled={saving}
                    className="rounded bg-red-600 px-2 py-1 text-xs text-white hover:bg-red-700"
                  >
                    Confirm
                  </button>
                  <button
                    onClick={() => setConfirmDelete(false)}
                    className="text-xs text-gray-500 hover:text-gray-700"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setConfirmDelete(true)}
                  className="text-xs text-red-500 hover:text-red-700"
                >
                  Delete
                </button>
              )
            )}
          </div>
          <div className="flex gap-2">
            <button onClick={onClose} className="rounded-lg border border-gray-300 px-4 py-1.5 text-sm hover:bg-gray-50">
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="rounded-lg bg-indigo-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {saving ? 'Saving…' : isEdit ? 'Save Changes' : 'Create Task'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
