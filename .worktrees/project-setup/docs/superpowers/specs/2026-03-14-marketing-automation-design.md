# Marketing Automation System — Design Spec

**Date:** 2026-03-14
**Status:** Approved

---

## Overview

A marketing automation system to support a small team (1 main operator + 2 occasional supervisors) in planning and scheduling social media posts, managing creative ideas, and monitoring paid traffic campaigns on Meta Ads. The end goal is full publication automation; this spec covers Phase 1: calendar management, creative planning, and Meta Ads monitoring with daily automated reports.

---

## Architecture

```
┌─────────────────────────────────────────────────────┐
│                   USERS                             │
│         (1 operator + 2 supervisors)                │
└──────────────────────┬──────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────┐
│            DASHBOARD (Next.js + Vercel)             │
│  • Posting calendar                                 │
│  • Creative ideas bank                              │
│  • Meta Ads metrics (visualization)                 │
│  • User management                                  │
└──────────┬──────────────────────────┬───────────────┘
           │                          │
           ▼                          ▼
┌──────────────────┐      ┌───────────────────────────┐
│    SUPABASE      │      │       n8n Cloud            │
│  (database +     │◄─────│  (automation engine)       │
│   auth)          │      │                           │
└──────────────────┘      └─────┬───────┬──────┬──────┘
                                │       │      │
                    ┌───────────┘   ┌───┘      └──────────┐
                    ▼               ▼                      ▼
          ┌─────────────┐  ┌──────────────┐   ┌──────────────────┐
          │   Google    │  │   Meta Ads   │   │  Email + WhatsApp │
          │  Calendar   │  │     API      │   │  Business API     │
          └─────────────┘  └──────────────┘   └──────────────────┘
```

### Stack

| Layer | Technology | Cost |
|---|---|---|
| Frontend / Dashboard | Next.js deployed on Vercel | Free |
| Database + Auth | Supabase (already configured) | Free tier |
| Automation engine | n8n Cloud | ~$20/month |
| WhatsApp notifications | WhatsApp Business API (official) | ~$0.05–0.08 per conversation (≈ $5–8/month for 3 users/day) |
| Email notifications | Resend | Free tier (up to 3,000/month) |

---

## Module 1: Posting Calendar

### User-facing features
- Monthly and weekly calendar view with post cards
- Each post contains: date/time, platform(s), status, creator, assignee, and creative link
- Status flow: `idea → draft → approved → published`
- Filter by platform, status, and assignee
- Create new post manually

### Platform handling
Each post supports **multiple platforms simultaneously** (e.g., a single post scheduled for both Instagram and Facebook). This is stored as an array field on `posts.platforms` rather than a single enum, allowing cross-posting without duplication.

### Google Calendar sync (bidirectional via n8n)

**Loop prevention:** The `posts` table includes a `sync_source` field (`dashboard` or `google`). Each workflow sets this field when writing and checks it before triggering the outbound sync to avoid infinite loops.

- **Dashboard → Google Calendar (Workflow 2):** Triggered by a Supabase webhook on `posts` insert/update where `sync_source = 'dashboard'`. Creates/updates the corresponding Google Calendar event and stores the returned `google_event_id`.
- **Google Calendar → Dashboard (Workflow 1):** Triggered by a Google Calendar webhook. Before writing to Supabase, checks whether the event's `google_event_id` already exists and whether `sync_source = 'google'` to skip if the change originated from the dashboard.

Each post appears as a Calendar event with title, description, and platform(s) — visible on any team member's phone.

### Idea-to-post promotion
When a user promotes an idea to a scheduled post (one-click), the resulting `posts` record is created with `sync_source = 'dashboard'`, which triggers Workflow 2 and creates the corresponding Google Calendar event automatically.

### Creative Ideas Bank
- Separate section (not on the calendar) for undated ideas
- Each idea contains: title, description, visual references (links or uploads), origin (`team` / `ai_assisted` / `ai_generated`), and status (`idea → in_development → ready`)
- Supervisors can comment on ideas (see `idea_comments` table)
- One-click promotion from idea to scheduled post on the calendar

---

## Module 2: Paid Traffic (Meta Ads)

### User-facing features
- Overview of active campaigns: name, status, daily budget, spend to date, reach, impressions, clicks, conversions, CPM/CPC
- 7-day and 30-day performance chart per campaign
- Visual alerts for underperforming campaigns or campaigns approaching budget limit
- Historical metrics stored in Supabase (accessible after campaigns end)

### Data collection (n8n)
- n8n polls Meta Ads API **once per day at midnight** and saves one snapshot per campaign per day to Supabase
- This aligns with the daily report granularity and avoids duplicate data
- Dashboard reads from Supabase (fast, no real-time dependency on Meta API)
- A unique constraint on `(campaign_id, date)` prevents duplicate snapshots if the workflow is re-triggered

### Daily automated reports
- Trigger: every day at **8:00 AM**
- Content:
  - Previous day spend per campaign
  - Key metrics: reach, clicks, conversions
  - Day-over-day comparison
  - Alerts for anomalies
- Delivery: **email (Resend)** + **WhatsApp Business API** simultaneously to all 3 team members
- **Retry logic:** If delivery fails, n8n retries up to 3 times with a 5-minute interval. Persistent failures trigger an internal alert email to the Admin.

---

## Module 3: Users and Permissions

| Role | Who | Capabilities |
|---|---|---|
| **Admin** | Owner / designated | Full access: settings, integrations, user management |
| **Operator** | Main daily user | Create/edit posts and ideas, assign posts, view metrics, receive reports |
| **Supervisor** | 2 occasional users | View calendar and metrics, comment on ideas — no editing |

- Authentication: email/password or Google OAuth (Supabase Auth)
- All create/update/delete actions are recorded in the `audit_log` table (who, what, when)

---

## Data Model (Supabase)

### `posts`
| Field | Type | Description |
|---|---|---|
| id | uuid | Primary key |
| title | text | Post title |
| platforms | text[] | Array of platforms (instagram, facebook, etc.) |
| status | enum | idea, draft, approved, published |
| scheduled_at | timestamptz | Scheduled date/time |
| google_event_id | text | Linked Google Calendar event ID |
| sync_source | enum | dashboard, google — used for loop prevention |
| created_by | uuid | FK → users (author) |
| assigned_to | uuid | FK → users (responsible person) |
| creative_url | text | Link to creative asset |
| created_at | timestamptz | Record creation timestamp |
| updated_at | timestamptz | Last update timestamp |

### `ideas`
| Field | Type | Description |
|---|---|---|
| id | uuid | Primary key |
| title | text | Idea title |
| description | text | Full description |
| origin | enum | team, ai_assisted, ai_generated |
| status | enum | idea, in_development, ready |
| references | jsonb | Array of reference links/files |
| created_by | uuid | FK → users |
| created_at | timestamptz | Record creation timestamp |
| updated_at | timestamptz | Last update timestamp |

### `idea_comments`
| Field | Type | Description |
|---|---|---|
| id | uuid | Primary key |
| idea_id | uuid | FK → ideas |
| user_id | uuid | FK → users |
| content | text | Comment text |
| created_at | timestamptz | Comment timestamp |

### `meta_campaign_snapshots`
| Field | Type | Description |
|---|---|---|
| id | uuid | Primary key |
| campaign_id | text | Meta campaign ID |
| campaign_name | text | Campaign name |
| date | date | Snapshot date (one row per campaign per day) |
| spend | numeric | Daily spend |
| reach | integer | Reach |
| impressions | integer | Impressions |
| clicks | integer | Clicks |
| conversions | integer | Conversions |
| cpm | numeric | Cost per thousand impressions |
| cpc | numeric | Cost per click |
| fetched_at | timestamptz | When data was pulled |

**Unique constraint:** `UNIQUE (campaign_id, date)`

### `users`
| Field | Type | Description |
|---|---|---|
| id | uuid | Supabase Auth user ID |
| name | text | Display name |
| email | text | Email address |
| role | enum | admin, operator, supervisor |
| whatsapp | text | WhatsApp number for reports |

### `audit_log`
| Field | Type | Description |
|---|---|---|
| id | uuid | Primary key |
| user_id | uuid | FK → users |
| action | text | e.g., "created post", "approved idea" |
| entity_type | text | posts, ideas, etc. |
| entity_id | uuid | ID of the affected record |
| created_at | timestamptz | Timestamp of the action |

---

## n8n Workflows

### 1. Google Calendar → Dashboard sync
- Trigger: Google Calendar webhook (new/updated event)
- Check: skip if event's `google_event_id` already exists with `sync_source = 'google'` (prevents loop)
- Action: Upsert post in Supabase `posts` table with `sync_source = 'google'`

### 2. Dashboard → Google Calendar sync
- Trigger: Supabase webhook on `posts` insert/update where `sync_source = 'dashboard'`
- Action: Create/update Google Calendar event via Calendar API; store returned `google_event_id`

### 3. Meta Ads daily poll
- Trigger: Schedule (daily at midnight)
- Action: Fetch campaign metrics from Meta Ads API → upsert into `meta_campaign_snapshots` using `(campaign_id, date)` unique constraint

### 4. Daily report
- Trigger: Schedule (daily at 8:00 AM)
- Action: Query Supabase for previous day's snapshots → generate report → send via Resend (email) + WhatsApp Business API to all team members
- Retry: up to 3 attempts with 5-minute interval on failure; persistent failure sends alert to Admin email

---

## Out of Scope (Phase 1)

- Automated content creation (text, images, video)
- Direct post publishing to social platforms
- TikTok, LinkedIn, or other platform integrations
- AI chat interface for idea generation (future phase)
- Real-time Meta Ads data (data is refreshed once per day)

---

## Success Criteria

- Team can plan and visualize posts on a calendar synchronized with Google Calendar in both directions
- A post created on the dashboard appears in Google Calendar within 1 minute, and vice versa
- Meta Ads metrics for all active campaigns are visible in the dashboard, updated daily
- Daily reports arrive via email and WhatsApp every morning by 8:30 AM under normal operation; failures trigger an Admin alert automatically
- All 3 team members can log in and access features according to their assigned role
