'use client'

import { useState, useMemo } from 'react'
import { toast } from 'sonner'
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import {
  startOfMonth, endOfMonth, startOfWeek, endOfWeek,
  eachDayOfInterval, isSameMonth, isSameDay, format, addMonths, subMonths
} from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { PostCard } from './PostCard'
import { CreatePostModal } from './CreatePostModal'
import { Button } from '@/components/ui/button'
import type { PostRow, UserRow, PostStatus } from '@/types/database'
import { updatePost } from '@/app/actions/posts'

const PLATFORMS = ['instagram', 'facebook', 'twitter', 'youtube', 'tiktok', 'linkedin']

interface CalendarViewProps {
  posts: PostRow[]
  users: Pick<UserRow, 'id' | 'name'>[]
  canEdit: boolean
}

export function CalendarView({ posts, users, canEdit }: CalendarViewProps) {
  const [currentDate, setCurrentDate] = useState(new Date())
  const [view, setView] = useState<'month' | 'week'>('month')
  const [filterStatus, setFilterStatus] = useState<PostStatus | 'todos'>('todos')
  const [filterPlatform, setFilterPlatform] = useState<string>('todos')
  const [filterAssignee, setFilterAssignee] = useState<string>('todos')
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [selectedDate, setSelectedDate] = useState<string | undefined>()
  const [dragOverDay, setDragOverDay] = useState<string | null>(null)

  const days = useMemo(() => {
    if (view === 'month') {
      const start = startOfWeek(startOfMonth(currentDate), { weekStartsOn: 0 })
      const end = endOfWeek(endOfMonth(currentDate), { weekStartsOn: 0 })
      return eachDayOfInterval({ start, end })
    } else {
      const start = startOfWeek(currentDate, { weekStartsOn: 0 })
      const end = endOfWeek(currentDate, { weekStartsOn: 0 })
      return eachDayOfInterval({ start, end })
    }
  }, [currentDate, view])

  const filteredPosts = useMemo(() => {
    return posts.filter(post => {
      if (filterStatus !== 'todos' && post.status !== filterStatus) return false
      if (filterPlatform !== 'todos' && !post.platforms.includes(filterPlatform)) return false
      if (filterAssignee !== 'todos' && post.assigned_to !== filterAssignee) return false
      return true
    })
  }, [posts, filterStatus, filterPlatform, filterAssignee])

  function getPostsForDay(day: Date) {
    return filteredPosts.filter(post => {
      if (!post.scheduled_at) return false
      return isSameDay(new Date(post.scheduled_at), day)
    })
  }

  function handleDayClick(day: Date) {
    if (!canEdit) return
    setSelectedDate(format(day, "yyyy-MM-dd'T'HH:mm"))
    setShowCreateModal(true)
  }

  async function handleDrop(e: React.DragEvent, targetDay: Date) {
    e.preventDefault()
    setDragOverDay(null)
    const postId = e.dataTransfer.getData('text/plain')
    if (!postId || !canEdit) return

    const newScheduledAt = new Date(targetDay)
    // Keep the original time, just change the date
    const existingPost = posts.find(p => p.id === postId)
    if (existingPost?.scheduled_at) {
      const oldDate = new Date(existingPost.scheduled_at)
      newScheduledAt.setHours(oldDate.getHours(), oldDate.getMinutes())
    } else {
      newScheduledAt.setHours(9, 0) // default to 9 AM
    }

    try {
      await updatePost(postId, { scheduled_at: newScheduledAt.toISOString() })
      toast.success('Post reagendado')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao reagendar.')
    }
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Período anterior"
            onClick={() => setCurrentDate(d => view === 'month' ? subMonths(d, 1) : new Date(d.getTime() - 7 * 86400000))}
          >
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <h2 className="text-lg font-semibold text-foreground capitalize">
            {format(currentDate, view === 'month' ? 'MMMM yyyy' : "'Semana de' d MMM yyyy", { locale: ptBR })}
          </h2>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Próximo período"
            onClick={() => setCurrentDate(d => view === 'month' ? addMonths(d, 1) : new Date(d.getTime() + 7 * 86400000))}
          >
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-border overflow-hidden">
            <Button
              variant={view === 'month' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setView('month')}
              className="rounded-none"
            >
              Mês
            </Button>
            <Button
              variant={view === 'week' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setView('week')}
              className="rounded-none"
            >
              Semana
            </Button>
          </div>

          {canEdit && (
            <Button
              onClick={() => { setSelectedDate(undefined); setShowCreateModal(true) }}
            >
              <Plus className="w-4 h-4" />
              Novo post
            </Button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <select
          value={filterStatus}
          onChange={e => setFilterStatus(e.target.value as PostStatus | 'todos')}
          className="text-sm rounded-lg border border-input bg-card text-foreground px-2.5 py-1.5 focus:outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <option value="todos">Todos os status</option>
          <option value="idea">Ideia</option>
          <option value="draft">Rascunho</option>
          <option value="approved">Aprovado</option>
          <option value="published">Publicado</option>
        </select>

        <select
          value={filterPlatform}
          onChange={e => setFilterPlatform(e.target.value)}
          className="text-sm rounded-lg border border-input bg-card text-foreground px-2.5 py-1.5 focus:outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <option value="todos">Todas as plataformas</option>
          {PLATFORMS.map(p => (
            <option key={p} value={p} className="capitalize">{p}</option>
          ))}
        </select>

        <select
          value={filterAssignee}
          onChange={e => setFilterAssignee(e.target.value)}
          className="text-sm rounded-lg border border-input bg-card text-foreground px-2.5 py-1.5 focus:outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <option value="todos">Todos os responsáveis</option>
          {users.map(u => (
            <option key={u.id} value={u.id}>{u.name}</option>
          ))}
        </select>
      </div>

      {/* Calendar grid */}
      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <div className="grid grid-cols-7 border-b border-border">
          {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map(d => (
            <div key={d} className="py-2 text-center text-xs font-medium text-muted-foreground">
              {d}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7">
          {days.map((day, i) => {
            const dayPosts = getPostsForDay(day)
            const isCurrentMonth = isSameMonth(day, currentDate)
            const isToday = isSameDay(day, new Date())

            return (
              <div
                key={i}
                onClick={() => handleDayClick(day)}
                onDragOver={(e) => {
                  e.preventDefault()
                  e.dataTransfer.dropEffect = 'move'
                  setDragOverDay(format(day, 'yyyy-MM-dd'))
                }}
                onDragLeave={() => setDragOverDay(null)}
                onDrop={(e) => handleDrop(e, day)}
                className={`min-h-24 p-2 border-b border-r border-border transition-colors ${
                  !isCurrentMonth ? 'bg-secondary/50' : ''
                } ${canEdit ? 'cursor-pointer hover:bg-secondary/30' : ''} ${
                  dragOverDay === format(day, 'yyyy-MM-dd') ? 'bg-primary/10 ring-1 ring-primary/30' : ''
                }`}
              >
                <div className={`text-xs font-medium mb-1 w-6 h-6 flex items-center justify-center rounded-full ${
                  isToday
                    ? 'bg-primary text-primary-foreground'
                    : isCurrentMonth ? 'text-foreground' : 'text-muted-foreground'
                }`}>
                  {format(day, 'd')}
                </div>

                <div className="space-y-1">
                  {dayPosts.slice(0, 3).map(post => (
                    <PostCard key={post.id} post={post} users={users} canEdit={canEdit} />
                  ))}
                  {dayPosts.length > 3 && (
                    <p className="text-xs text-muted-foreground pl-1">+{dayPosts.length - 3} mais</p>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {showCreateModal && (
        <CreatePostModal
          onClose={() => setShowCreateModal(false)}
          users={users}
          defaultDate={selectedDate}
        />
      )}
    </div>
  )
}
