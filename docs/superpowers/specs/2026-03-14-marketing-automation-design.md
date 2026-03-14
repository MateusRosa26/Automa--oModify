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
| WhatsApp notifications | WhatsApp Business API (official) | Per message |
| Email notifications | SMTP / Resend | Free tier |

---

## Module 1: Posting Calendar

### User-facing features
- Monthly and weekly calendar view with post cards
- Each post contains: date/time, platform (Instagram, Facebook, etc.), status, assigned user, and creative link
- Status flow: `idea → draft → approved → published`
- Filter by platform, status, and assignee
- Create new post manually

### Google Calendar sync (bidirectional via n8n)
- Post created/edited in dashboard → n8n creates/updates corresponding Google Calendar event
- Event created/moved in Google Calendar → n8n detects change and updates dashboard
- Each post appears as a Calendar event with title, description, and platform — visible on any team member's phone

### Creative Ideas Bank
- Separate section (not on the calendar) for undated ideas
- Each idea contains: title, description, visual references (links or uploads), origin (`team` / `AI-assisted` / `AI-generated`), and status (`idea → in development → ready to schedule`)
- One-click promotion from idea to scheduled post on the calendar

---

## Module 2: Paid Traffic (Meta Ads)

### User-facing features
- Overview of active campaigns: name, status, daily budget, spend to date, reach, impressions, clicks, CPM/CPC
- 7-day and 30-day performance chart per campaign
- Visual alerts for underperforming campaigns or campaigns approaching budget limit
- Historical metrics stored in Supabase (accessible after campaigns end)

### Data collection (n8n)
- n8n polls Meta Ads API every hour and saves results to Supabase
- Dashboard reads from Supabase (fast, no real-time dependency on Meta API)

### Daily automated reports
- Trigger: every day at a fixed time (e.g., 8:00 AM)
- Content:
  - Previous day spend per campaign
  - Key metrics: reach, clicks, conversions
  - Day-over-day comparison
  - Alerts for anomalies
- Delivery: **email** + **WhatsApp Business API** simultaneously to all 3 team members

---

## Module 3: Users and Permissions

| Role | Who | Capabilities |
|---|---|---|
| **Admin** | Owner / designated | Full access: settings, integrations, user management |
| **Operator** | Main daily user | Create/edit posts and ideas, view metrics, receive reports |
| **Supervisor** | 2 occasional users | View calendar and metrics, comment on ideas — no editing |

- Authentication: email/password or Google OAuth (Supabase Auth)
- All actions are logged (who created, who approved, when)

---

## Data Model (Supabase)

### `posts`
| Field | Type | Description |
|---|---|---|
| id | uuid | Primary key |
| title | text | Post title |
| platform | enum | instagram, facebook, etc. |
| status | enum | idea, draft, approved, published |
| scheduled_at | timestamptz | Scheduled date/time |
| google_event_id | text | Linked Google Calendar event ID |
| created_by | uuid | FK → users |
| creative_url | text | Link to creative asset |
| created_at | timestamptz | Record creation timestamp |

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

### `meta_campaign_snapshots`
| Field | Type | Description |
|---|---|---|
| id | uuid | Primary key |
| campaign_id | text | Meta campaign ID |
| campaign_name | text | Campaign name |
| date | date | Snapshot date |
| spend | numeric | Daily spend |
| reach | integer | Reach |
| impressions | integer | Impressions |
| clicks | integer | Clicks |
| cpm | numeric | Cost per thousand impressions |
| cpc | numeric | Cost per click |
| fetched_at | timestamptz | When data was pulled |

### `users`
| Field | Type | Description |
|---|---|---|
| id | uuid | Supabase Auth user ID |
| name | text | Display name |
| email | text | Email address |
| role | enum | admin, operator, supervisor |
| whatsapp | text | WhatsApp number for reports |

---

## n8n Workflows

### 1. Google Calendar → Dashboard sync
- Trigger: Google Calendar webhook (new/updated event)
- Action: Upsert post in Supabase `posts` table

### 2. Dashboard → Google Calendar sync
- Trigger: Supabase webhook on `posts` insert/update
- Action: Create/update Google Calendar event via Calendar API

### 3. Meta Ads hourly poll
- Trigger: Schedule (every 1 hour)
- Action: Fetch campaign metrics from Meta Ads API → insert into `meta_campaign_snapshots`

### 4. Daily report
- Trigger: Schedule (daily at 8:00 AM)
- Action: Query Supabase for yesterday's snapshots → generate report → send via email (Resend) + WhatsApp Business API to all team members

---

## Out of Scope (Phase 1)

- Automated content creation (text, images, video)
- Direct post publishing to social platforms
- TikTok, LinkedIn, or other platform integrations
- AI chat interface for idea generation (future phase)

---

## Success Criteria

- Team can plan and visualize posts on a calendar synchronized with Google Calendar
- Meta Ads metrics are visible in the dashboard without logging into Meta
- Daily reports arrive via email and WhatsApp every morning before 8:30 AM
- All 3 team members can access the system with appropriate permissions
