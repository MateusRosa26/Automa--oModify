'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import { getAuditLogPaginated } from '@/app/actions/users'
import type { AuditLogRow } from '@/types/database'

interface AuditLogClientProps {
  initialLogs: AuditLogRow[]
  totalCount: number
}

export function AuditLogClient({ initialLogs, totalCount }: AuditLogClientProps) {
  const [logs, setLogs] = useState(initialLogs)
  const [loadingMore, setLoadingMore] = useState(false)
  const hasMore = logs.length < totalCount

  async function handleLoadMore() {
    setLoadingMore(true)
    try {
      const { logs: moreLogs } = await getAuditLogPaginated(logs.length)
      setLogs(prev => [...prev, ...moreLogs])
    } catch {
      toast.error('Erro ao carregar mais registros.')
    } finally {
      setLoadingMore(false)
    }
  }

  return (
    <div className="bg-card border border-border rounded-xl overflow-hidden">
      <div className="px-5 py-4 border-b border-border">
        <h2 className="text-sm font-semibold text-foreground">
          Log de auditoria ({logs.length} de {totalCount})
        </h2>
      </div>
      <div className="divide-y divide-border">
        {logs.length === 0 ? (
          <p className="text-sm text-muted-foreground px-5 py-8 text-center">Nenhuma ação registrada ainda</p>
        ) : (
          logs.map(log => (
            <div key={log.id} className="px-5 py-3 flex items-center justify-between gap-4">
              <div>
                <span className="text-sm text-foreground">{log.action}</span>
                <span className="text-xs text-muted-foreground ml-2">em {log.entity_type}</span>
              </div>
              <time className="text-xs text-muted-foreground flex-shrink-0">
                {new Date(log.created_at).toLocaleString('pt-BR', {
                  day: '2-digit', month: 'short', year: 'numeric',
                  hour: '2-digit', minute: '2-digit',
                })}
              </time>
            </div>
          ))
        )}
      </div>
      {hasMore && (
        <div className="flex justify-center py-4 border-t border-border">
          <Button variant="outline" size="sm" onClick={handleLoadMore} disabled={loadingMore}>
            {loadingMore ? 'Carregando…' : `Carregar mais (${logs.length}/${totalCount})`}
          </Button>
        </div>
      )}
    </div>
  )
}
