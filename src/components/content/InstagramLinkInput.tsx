'use client'

import { useState } from 'react'
import { Link2, Check } from 'lucide-react'
import { toast } from 'sonner'
import { saveInstagramLink } from '@/app/actions/posts'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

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
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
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
      toast.success('Link do Instagram salvo')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex items-center gap-2 mt-2">
      <Link2 className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
      <Input
        type="url"
        value={url}
        onChange={e => setUrl(e.target.value)}
        placeholder="https://instagram.com/p/..."
        className="flex-1 text-xs h-7"
      />
      <Button
        onClick={handleSave}
        disabled={saving || !url.trim()}
        variant="secondary"
        size="sm"
        className="text-xs"
      >
        <Check className="w-3 h-3" />
        {saving ? '...' : 'Salvar'}
      </Button>
    </div>
  )
}
