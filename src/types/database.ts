export type UserRole = 'admin' | 'operator' | 'supervisor'
export type PostStatus = 'idea' | 'draft' | 'approved' | 'published'
export type SyncSource = 'dashboard' | 'google'
export type IdeaOrigin = 'team' | 'ai_assisted' | 'ai_generated'
export type IdeaStatus = 'idea' | 'in_development' | 'ready'
export type CycleStatus = 'running' | 'awaiting_approval' | 'approved' | 'completed' | 'failed'
export type ContentApprovalStatus = 'pending' | 'approved' | 'rejected'
export type ContentFormat = 'carousel' | 'collage' | 'single_image' | 'reel'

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
  instagram_post_id: string | null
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

export interface MonthlyGoalRow {
  id: string
  month: string
  followers_target: number | null
  reach_target: number | null
  engagement_rate_target: number | null
  post_frequency: number | null
  strategic_context: string | null
  content_priorities: string[]
  created_by: string | null
  created_at: string
  updated_at: string
}

export interface ContentCycleRow {
  id: string
  cycle_start: string
  cycle_end: string
  goal_id: string | null
  status: CycleStatus
  agent_outputs: Record<string, unknown>
  created_at: string
  updated_at: string
}

export interface GeneratedIdeaRow {
  id: string
  cycle_id: string
  scheduled_date: string
  recommendation_rank: number
  title: string
  copy: string
  hashtags: string[]
  cta: string | null
  format: ContentFormat | null
  slide_structure: Record<string, unknown> | null
  target_persona: string | null
  content_pillar: string | null
  quality_review: Record<string, unknown> | null
  approval_status: ContentApprovalStatus
  rejection_reasons: string[]
  rejection_notes: string | null
  iteration_count: number
  promoted_post_id: string | null
  original_snapshot: Record<string, unknown> | null
  channel: string
  created_at: string
  updated_at: string
}

export interface ImageVariationRow {
  id: string
  idea_id: string
  variation_number: number
  image_url: string
  prompt_used: string | null
  format: ContentFormat | null
  approval_status: ContentApprovalStatus
  rejection_reasons: string[]
  rejection_notes: string | null
  iteration_count: number
  created_at: string
  updated_at: string
}

export interface AgentFeedbackRow {
  id: string
  entity_type: 'idea' | 'image'
  entity_id: string
  feedback_type: string[]
  feedback_notes: string | null
  reviewed_by: string | null
  created_at: string
}

export interface EditDiffRow {
  id: string
  idea_id: string
  cycle_id: string | null
  field: string
  original_value: string | null
  edited_value: string | null
  diff_category: string
  diff_detail: string | null
  created_at: string
}

export interface InspirationReferenceRow {
  id: string
  type: 'visual' | 'copy' | 'concept'
  url: string | null
  description: string
  tags: string[]
  pillar: string | null
  active: boolean
  created_by: string | null
  created_at: string
}

export interface PostPerformanceRow {
  id: string
  post_id: string | null
  idea_id: string | null
  published_at: string | null
  likes: number
  comments: number
  saves: number
  shares: number
  reach: number
  impressions: number
  engagement_rate: number
  link_clicks: number
  profile_visits: number
  follows_from_post: number
  notes: string | null
  metrics_finalized: boolean
  created_at: string
  updated_at: string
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
  instagram_post_id?: string | null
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

export interface MonthlyGoalInsert {
  month: string
  followers_target?: number | null
  reach_target?: number | null
  engagement_rate_target?: number | null
  post_frequency?: number | null
  strategic_context?: string | null
  content_priorities?: string[]
  created_by?: string | null
}

export interface AgentFeedbackInsert {
  entity_type: 'idea' | 'image'
  entity_id: string
  feedback_type?: string[]
  feedback_notes?: string | null
  reviewed_by?: string | null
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
      monthly_goals: {
        Row: MonthlyGoalRow
        Insert: MonthlyGoalInsert
        Update: Partial<MonthlyGoalInsert>
        Relationships: []
      }
      content_cycles: {
        Row: ContentCycleRow
        Insert: { cycle_start: string; cycle_end: string; goal_id?: string | null; status?: CycleStatus; agent_outputs?: Record<string, unknown> }
        Update: Partial<{ status: CycleStatus; agent_outputs: Record<string, unknown> }>
        Relationships: []
      }
      generated_ideas: {
        Row: GeneratedIdeaRow
        Insert: Omit<GeneratedIdeaRow, 'id' | 'created_at' | 'updated_at' | 'approval_status' | 'rejection_reasons' | 'rejection_notes' | 'iteration_count' | 'promoted_post_id' | 'original_snapshot' | 'channel'>
        Update: Partial<{ approval_status: ContentApprovalStatus; rejection_reasons: string[]; rejection_notes: string; iteration_count: number; promoted_post_id: string; original_snapshot: Record<string, unknown>; channel: string }>
        Relationships: []
      }
      image_variations: {
        Row: ImageVariationRow
        Insert: Omit<ImageVariationRow, 'id' | 'created_at' | 'updated_at' | 'approval_status' | 'rejection_reasons' | 'rejection_notes' | 'iteration_count'>
        Update: Partial<{ approval_status: ContentApprovalStatus; rejection_reasons: string[]; rejection_notes: string; iteration_count: number }>
        Relationships: []
      }
      agent_feedback: {
        Row: AgentFeedbackRow
        Insert: AgentFeedbackInsert
        Update: never
        Relationships: []
      }
      edit_diffs: {
        Row: EditDiffRow
        Insert: Omit<EditDiffRow, 'id' | 'created_at'>
        Update: never
        Relationships: []
      }
      inspiration_references: {
        Row: InspirationReferenceRow
        Insert: Omit<InspirationReferenceRow, 'id' | 'created_at' | 'active'>
        Update: Partial<{ description: string; url: string | null; tags: string[]; pillar: string | null; active: boolean }>
        Relationships: []
      }
      post_performance: {
        Row: PostPerformanceRow
        Insert: Omit<PostPerformanceRow, 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Omit<PostPerformanceRow, 'id' | 'created_at' | 'updated_at'>>
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
  }
}
