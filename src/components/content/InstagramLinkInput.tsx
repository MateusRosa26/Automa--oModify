'use client'

import { useState } from 'react'
import { Link2, Check } from 'lucide-react'
import { saveInstagramLink } from '@/app/actions/posts'

interface InstagramLinkInputProps {
  postId: string
  existingShortcode?: string | null
}

export function InstagramLinkInput({ postId, existingShortcode }: InstagramLinkInputProps) {
  const [url, setUrl] = useState('')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(!!existingShortcode)

  if (saved && existingShortcode) {
    return (
      <div className="flex items-center gap-1.5 text-xs text-gray-500">
        <Link2 className="w-3 h-3" />
        <span>instagram.com/p/{existingShortcode}</span>
      </div>
    )
  }

  async function handleSave() {
    if (!url.trim()) return
    setSaving(true)
    try {
      await saveInstagramLink(postId, url.trim())
      setSaved(true)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex items-center gap-2 mt-2">
      <Link2 className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
      <input
        type="url"
        value={url}
        onChange={e => setUrl(e.target.value)}
        placeholder="https://instagram.com/p/..."
        className="flex-1 text-xs border rounded px-2 py-1"
      />
      <button
        onClick={handleSave}
        disabled={saving || !url.trim()}
        className="text-xs bg-gray-100 hover:bg-gray-200 text-gray-700 px-2 py-1 rounded flex items-center gap-1 disabled:opacity-50"
      >
        <Check className="w-3 h-3" />
        {saving ? '...' : 'Salvar'}
      </button>
    </div>
  )
}
