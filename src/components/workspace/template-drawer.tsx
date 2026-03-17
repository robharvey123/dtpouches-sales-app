'use client'

import { useState } from 'react'
import type { TaskTemplate } from '@/lib/workspace/types'
import { WORKSPACE_CATEGORY_LABELS } from '@/lib/workspace/constants'

interface TemplateDrawerProps {
  templates: TaskTemplate[]
  onClose: () => void
  onRefresh: () => void
}

async function apiFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init)
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: res.statusText }))
    throw new Error(body.error || res.statusText)
  }
  return res.json()
}

export function TemplateDrawer({ templates, onClose, onRefresh }: TemplateDrawerProps) {
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const [editDescription, setEditDescription] = useState('')
  const [editCategory, setEditCategory] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // New template form
  const [showNew, setShowNew] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [newDescription, setNewDescription] = useState('')
  const [newCategory, setNewCategory] = useState('')

  function startEdit(tmpl: TaskTemplate) {
    setEditingId(tmpl.id)
    setEditTitle(tmpl.title)
    setEditDescription(tmpl.description || '')
    setEditCategory(tmpl.category || '')
  }

  async function saveEdit() {
    if (!editingId || !editTitle.trim()) return
    setSaving(true)
    setError(null)
    try {
      await apiFetch(`/api/workspace/templates/${editingId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: editTitle.trim(),
          description: editDescription.trim() || null,
          category: editCategory || null,
        }),
      })
      setEditingId(null)
      onRefresh()
    } catch (err: any) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function deleteTemplate(id: string) {
    setSaving(true)
    try {
      await apiFetch(`/api/workspace/templates/${id}`, { method: 'DELETE' })
      onRefresh()
    } catch (err: any) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function createTemplate() {
    if (!newTitle.trim()) return
    setSaving(true)
    setError(null)
    try {
      await apiFetch('/api/workspace/templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newTitle.trim(),
          description: newDescription.trim() || null,
          category: newCategory || null,
        }),
      })
      setShowNew(false)
      setNewTitle('')
      setNewDescription('')
      setNewCategory('')
      onRefresh()
    } catch (err: any) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const CATEGORIES = Object.entries(WORKSPACE_CATEGORY_LABELS)

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/30" onClick={onClose}>
      <div
        className="h-full w-full max-w-md overflow-y-auto bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b px-5 py-4">
          <h2 className="text-lg font-semibold">Task Templates</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">✕</button>
        </div>

        {error && (
          <div className="mx-5 mt-3 rounded-lg border border-red-200 bg-red-50 p-2 text-xs text-red-700">{error}</div>
        )}

        <div className="p-5 space-y-3">
          {templates.length === 0 && !showNew && (
            <p className="text-sm text-gray-400">No templates yet.</p>
          )}

          {templates.map((tmpl) =>
            editingId === tmpl.id ? (
              <div key={tmpl.id} className="space-y-2 rounded-lg border border-indigo-200 bg-indigo-50 p-3">
                <input
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full rounded border border-gray-300 px-2 py-1 text-sm"
                />
                <textarea
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  rows={2}
                  className="w-full rounded border border-gray-300 px-2 py-1 text-sm"
                />
                <select
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value)}
                  className="rounded border border-gray-300 px-2 py-1 text-sm"
                >
                  <option value="">No category</option>
                  {CATEGORIES.map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
                <div className="flex gap-2">
                  <button onClick={saveEdit} disabled={saving} className="rounded bg-indigo-600 px-3 py-1 text-xs text-white">
                    {saving ? 'Saving…' : 'Save'}
                  </button>
                  <button onClick={() => setEditingId(null)} className="text-xs text-gray-500">Cancel</button>
                </div>
              </div>
            ) : (
              <div key={tmpl.id} className="flex items-start justify-between rounded-lg border border-gray-200 p-3">
                <div>
                  <p className="text-sm font-medium">{tmpl.title}</p>
                  {tmpl.description && <p className="text-xs text-gray-500">{tmpl.description}</p>}
                  {tmpl.category && (
                    <span className="mt-1 inline-block rounded bg-gray-100 px-1.5 py-0.5 text-[10px]">
                      {WORKSPACE_CATEGORY_LABELS[tmpl.category as keyof typeof WORKSPACE_CATEGORY_LABELS] || tmpl.category}
                    </span>
                  )}
                </div>
                <div className="flex gap-1">
                  <button onClick={() => startEdit(tmpl)} className="text-xs text-indigo-600 hover:underline">
                    Edit
                  </button>
                  <button onClick={() => deleteTemplate(tmpl.id)} className="text-xs text-red-500 hover:underline">
                    Delete
                  </button>
                </div>
              </div>
            )
          )}

          {showNew ? (
            <div className="space-y-2 rounded-lg border border-green-200 bg-green-50 p-3">
              <input
                placeholder="Template title"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="w-full rounded border border-gray-300 px-2 py-1 text-sm"
                autoFocus
              />
              <textarea
                placeholder="Description (optional)"
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                rows={2}
                className="w-full rounded border border-gray-300 px-2 py-1 text-sm"
              />
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="rounded border border-gray-300 px-2 py-1 text-sm"
              >
                <option value="">No category</option>
                {CATEGORIES.map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
              <div className="flex gap-2">
                <button onClick={createTemplate} disabled={saving} className="rounded bg-green-600 px-3 py-1 text-xs text-white">
                  {saving ? 'Creating…' : 'Create'}
                </button>
                <button onClick={() => setShowNew(false)} className="text-xs text-gray-500">Cancel</button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setShowNew(true)}
              className="w-full rounded-lg border border-dashed border-gray-300 py-2 text-sm text-gray-500 hover:border-indigo-400 hover:text-indigo-600"
            >
              + New Template
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
