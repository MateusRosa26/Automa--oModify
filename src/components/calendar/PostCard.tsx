'use client'

import { useState } from 'react'
import { Instagram, Facebook, Twitter, Youtube, ExternalLink, ChevronDown, Trash2 } from 'lucide-react'
import type { PostRow } from '@/types/database'
import { updatePostStatus, deletePost } from '@/app/actions/posts'

const PLATFORM_ICONS: Record<string, React.ReactNode> = {
  instagram: <Instagram className="w-3 h-3" />,
  facebook: <Facebook className="w-3 h-3" />,
  twitter: <Twitter className="w-3 h-3" />,
  youtube: <Youtube className="w-3 h-3" />,
}

const STATUS_COLORS: Record<string, string> = {
  idea: 'bg-gray-100 text-gray-600',
  draft: 'bg-yellow-100 text-yellow-700',
  approved: 'bg-blue-100 text-blue-700',
  published: 'bg-green-100 text-green-700',
}

const STATUS_LABELS: Record<string, string> = {
  idea: 'Ideia',
  draft: 'Rascunho',
  approved: 'Aprovado',
  published: 'Publicado',
}

const STATUS_FLOW = ['idea', 'draft', 'approved', 'published'] as const

interface PostCardProps {
  post: PostRow
  canEdit: boolean
}

export function PostCard({ post, canEdit }: PostCardProps) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)

  const currentIndex = STATUS_FLOW.indexOf(post.status as typeof STATUS_FLOW[number])
  const nextStatus = currentIndex < STATUS_FLOW.length - 1 ? STATUS_FLOW[currentIndex + 1] : null

  async function handleAdvanceStatus() {
    if (!nextStatus || !canEdit) return
    setLoading(true)
    try {
      await updatePostStatus(post.id, nextStatus)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-3 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-gray-900 truncate">{post.title}</p>
          <div className="flex items-center gap-1 mt-1 flex-wrap">
            {post.platforms.map(p => (
              <span key={p} className="inline-flex items-center gap-0.5 text-xs text-gray-500 bg-gray-50 border border-gray-200 rounded px-1.5 py-0.5">
                {PLATFORM_ICONS[p] ?? null}
                {p}
              </span>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-1 flex-shrink-0">
          <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${STATUS_COLORS[post.status]}`}>
            {STATUS_LABELS[post.status]}
          </span>
          {canEdit && (
            <button
              onClick={() => setOpen(o => !o)}
              className="text-gray-400 hover:text-gray-600"
            >
              <ChevronDown className={`w-4 h-4 transition-transform ${open ? 'rotate-180' : ''}`} />
            </button>
          )}
        </div>
      </div>

      {post.scheduled_at && (
        <p className="text-xs text-gray-400 mt-1.5">
          {new Date(post.scheduled_at).toLocaleString('pt-BR', {
            day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
          })}
        </p>
      )}

      {open && canEdit && (
        <div className="mt-2 pt-2 border-t border-gray-100 flex items-center gap-2">
          {nextStatus && (
            <button
              onClick={handleAdvanceStatus}
              disabled={loading}
              className="text-xs bg-blue-600 hover:bg-blue-700 text-white px-2 py-1 rounded disabled:opacity-50"
            >
              {loading ? '…' : `→ ${STATUS_LABELS[nextStatus]}`}
            </button>
          )}
          {post.creative_url && (
            <a
              href={post.creative_url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-blue-600 hover:underline flex items-center gap-0.5"
            >
              <ExternalLink className="w-3 h-3" /> Criativo
            </a>
          )}
          <button
            onClick={async () => {
              if (!confirm('Excluir este post?')) return
              setLoading(true)
              try { await deletePost(post.id) } finally { setLoading(false) }
            }}
            disabled={loading}
            className="text-xs text-red-500 hover:text-red-700 px-2 py-1 rounded hover:bg-red-50 disabled:opacity-50 ml-auto"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      )}
    </div>
  )
}
