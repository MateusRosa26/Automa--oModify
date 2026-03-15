export type UserRole = 'admin' | 'operator' | 'supervisor'
export type PostStatus = 'idea' | 'draft' | 'approved' | 'published'
export type SyncSource = 'dashboard' | 'google'
export type IdeaOrigin = 'team' | 'ai_assisted' | 'ai_generated'
export type IdeaStatus = 'idea' | 'in_development' | 'ready'

export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string
          name: string
          email: string
          role: UserRole
          whatsapp: string | null
        }
        Insert: Omit<Database['public']['Tables']['users']['Row'], 'id'>
        Update: Partial<Database['public']['Tables']['users']['Insert']>
      }
      posts: {
        Row: {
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
        Insert: Omit<Database['public']['Tables']['posts']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['posts']['Insert']>
      }
      ideas: {
        Row: {
          id: string
          title: string
          description: string | null
          origin: IdeaOrigin
          status: IdeaStatus
          references: { url: string; label?: string }[] | null
          created_by: string
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['ideas']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['ideas']['Insert']>
      }
      idea_comments: {
        Row: {
          id: string
          idea_id: string
          user_id: string
          content: string
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['idea_comments']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['idea_comments']['Insert']>
      }
      meta_campaign_snapshots: {
        Row: {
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
        Insert: Omit<Database['public']['Tables']['meta_campaign_snapshots']['Row'], 'id' | 'fetched_at'>
        Update: Partial<Database['public']['Tables']['meta_campaign_snapshots']['Insert']>
      }
      audit_log: {
        Row: {
          id: string
          user_id: string
          action: string
          entity_type: string
          entity_id: string
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['audit_log']['Row'], 'id' | 'created_at'>
        Update: never
      }
    }
  }
}

// Convenience row types
export type UserRow = Database['public']['Tables']['users']['Row']
export type PostRow = Database['public']['Tables']['posts']['Row']
export type IdeaRow = Database['public']['Tables']['ideas']['Row']
export type IdeaCommentRow = Database['public']['Tables']['idea_comments']['Row']
export type MetaCampaignSnapshotRow = Database['public']['Tables']['meta_campaign_snapshots']['Row']
export type AuditLogRow = Database['public']['Tables']['audit_log']['Row']
