'use client'

import { useState, useMemo } from 'react'
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import {
  startOfMonth, endOfMonth, startOfWeek, endOfWeek,
  eachDayOfInterval, isSameMonth, isSameDay, format, addMonths, subMonths
} from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { PostCard } from './PostCard'
import { CreatePostModal } from './CreatePostModal'
import type { PostRow, UserRow, PostStatus } from '@/types/database'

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

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setCurrentDate(d => view === 'month' ? subMonths(d, 1) : new Date(d.getTime() - 7 * 86400000))}
            className="p-2 rounded-lg hover:bg-gray-100"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <h2 className="text-lg font-semibold text-gray-900 capitalize">
            {format(currentDate, view === 'month' ? 'MMMM yyyy' : "'Semana de' d MMM yyyy", { locale: ptBR })}
          </h2>
          <button
            onClick={() => setCurrentDate(d => view === 'month' ? addMonths(d, 1) : new Date(d.getTime() + 7 * 86400000))}
            className="p-2 rounded-lg hover:bg-gray-100"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-gray-200 overflow-hidden">
            <button
              onClick={() => setView('month')}
              className={`px-3 py-1.5 text-sm ${view === 'month' ? 'bg-blue-600 text-white' : 'text-gray-600 hover:bg-gray-50'}`}
            >
              Mês
            </button>
            <button
              onClick={() => setView('week')}
              className={`px-3 py-1.5 text-sm ${view === 'week' ? 'bg-blue-600 text-white' : 'text-gray-600 hover:bg-gray-50'}`}
            >
              Semana
            </button>
          </div>

          {canEdit && (
            <button
              onClick={() => { setSelectedDate(undefined); setShowCreateModal(true) }}
              className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-3 py-1.5 rounded-lg"
            >
              <Plus className="w-4 h-4" />
              Novo post
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <select
          value={filterStatus}
          onChange={e => setFilterStatus(e.target.value as PostStatus | 'todos')}
          className="text-sm border border-gray-200 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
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
          className="text-sm border border-gray-200 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="todos">Todas as plataformas</option>
          {PLATFORMS.map(p => (
            <option key={p} value={p} className="capitalize">{p}</option>
          ))}
        </select>

        <select
          value={filterAssignee}
          onChange={e => setFilterAssignee(e.target.value)}
          className="text-sm border border-gray-200 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="todos">Todos os responsáveis</option>
          {users.map(u => (
            <option key={u.id} value={u.id}>{u.name}</option>
          ))}
        </select>
      </div>

      {/* Calendar grid */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        <div className="grid grid-cols-7 border-b border-gray-200">
          {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map(d => (
            <div key={d} className="py-2 text-center text-xs font-medium text-gray-500">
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
                className={`min-h-24 p-2 border-b border-r border-gray-100 ${
                  !isCurrentMonth ? 'bg-gray-50' : ''
                } ${canEdit ? 'cursor-pointer hover:bg-blue-50/30' : ''}`}
              >
                <div className={`text-xs font-medium mb-1 w-6 h-6 flex items-center justify-center rounded-full ${
                  isToday
                    ? 'bg-blue-600 text-white'
                    : isCurrentMonth ? 'text-gray-700' : 'text-gray-400'
                }`}>
                  {format(day, 'd')}
                </div>

                <div className="space-y-1">
                  {dayPosts.slice(0, 3).map(post => (
                    <PostCard key={post.id} post={post} canEdit={canEdit} />
                  ))}
                  {dayPosts.length > 3 && (
                    <p className="text-xs text-gray-400 pl-1">+{dayPosts.length - 3} mais</p>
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
