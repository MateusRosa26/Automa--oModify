export type UserRole = 'admin' | 'operator' | 'supervisor'
export type PostStatus = 'idea' | 'draft' | 'approved' | 'published'
export type SyncSource = 'dashboard' | 'google'
export type IdeaOrigin = 'team' | 'ai_assisted' | 'ai_generated'
export type IdeaStatus = 'idea' | 'in_development' | 'ready'

export interface IdeaReference {
  url: string
  label?: string
}

// ── Row types ─────────────────────────────────────────────────────────────────

export interface UserRow {
  id: string
  name: string
  email: string
  role: UserRole
  whatsapp: string | null
}

export interface PostRow {
  id: string
  title: string
  platforms: string[]
  status: PostStatus
  scheduled_at: string | null
  google_event_id: string | null
  sync_source: SyncSource
  created_by: string
  assigned_to: string | null
  creative_url: string | null
  created_at: string
  updated_at: string
}

export interface IdeaRow {
  id: string
  title: string
  description: string | null
  origin: IdeaOrigin
  status: IdeaStatus
  references: IdeaReference[] | null
  created_by: string
  created_at: string
  updated_at: string
}

export interface IdeaCommentRow {
  id: string
  idea_id: string
  user_id: string
  content: string
  created_at: string
}

export interface MetaCampaignSnapshotRow {
  id: string
  campaign_id: string
  campaign_name: string
  date: string
  spend: number
  reach: number
  impressions: number
  clicks: number
  conversions: number
  cpm: number
  cpc: number
  fetched_at: string
}

export interface AuditLogRow {
  id: string
  user_id: string
  action: string
  entity_type: string
  entity_id: string
  created_at: string
}

// ── Insert types ──────────────────────────────────────────────────────────────

export interface PostInsert {
  title: string
  platforms: string[]
  status?: PostStatus
  scheduled_at?: string | null
  google_event_id?: string | null
  sync_source?: SyncSource
  created_by: string
  assigned_to?: string | null
  creative_url?: string | null
}

export interface IdeaInsert {
  title: string
  description?: string | null
  origin?: IdeaOrigin
  status?: IdeaStatus
  references?: IdeaReference[] | null
  created_by: string
}

export interface AuditLogInsert {
  user_id: string
  action: string
  entity_type: string
  entity_id: string
}

// ── Supabase Database type (must satisfy GenericSchema from @supabase/supabase-js) ──

export interface Database {
  public: {
    Tables: {
      users: {
        Row: UserRow
        Insert: { name: string; email: string; role?: UserRole; whatsapp?: string | null }
        Update: Partial<{ name: string; email: string; role: UserRole; whatsapp: string | null }>
        Relationships: []
      }
      posts: {
        Row: PostRow
        Insert: PostInsert
        Update: Partial<PostInsert>
        Relationships: []
      }
      ideas: {
        Row: IdeaRow
        Insert: IdeaInsert
        Update: Partial<IdeaInsert>
        Relationships: []
      }
      idea_comments: {
        Row: IdeaCommentRow
        Insert: { idea_id: string; user_id: string; content: string }
        Update: never
        Relationships: []
      }
      meta_campaign_snapshots: {
        Row: MetaCampaignSnapshotRow
        Insert: Omit<MetaCampaignSnapshotRow, 'id' | 'fetched_at'>
        Update: Partial<Omit<MetaCampaignSnapshotRow, 'id' | 'fetched_at'>>
        Relationships: []
      }
      audit_log: {
        Row: AuditLogRow
        Insert: AuditLogInsert
        Update: never
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
  }
}
