# n8n Workflows — Modify Marketing Automation

## Como importar

1. Acesse `modify.app.n8n.cloud`
2. Clique em `+ Add workflow` → `Import from File`
3. Selecione o JSON do workflow desejado
4. Configure as credenciais (ver abaixo)
5. Ative o workflow

## Workflows

| # | Arquivo | Descrição | Trigger |
|---|---|---|---|
| 1 | `workflow-1-gcal-to-dashboard.json` | Google Calendar → Supabase (posts) | Google Calendar Trigger (poll 1 min) |
| 2 | `workflow-2-dashboard-to-gcal.json` | Dashboard → Google Calendar | Webhook (Supabase trigger) |
| 3 | `workflow-3-meta-ads-daily-poll.json` | Meta Ads → Supabase (snapshots) | Schedule (meia-noite) |
| 4 | `workflow-4-daily-report.json` | Relatório diário via email + WhatsApp | Schedule (8h) |

## Configuração necessária por workflow

### Todos os workflows
Cada workflow tem um nó `Config` no início com valores hardcoded. Atualize:
- `supabaseUrl` — já preenchido com o URL correto
- `supabaseKey` — já preenchido com a service role key

### Workflow 1 — Google Calendar → Dashboard
- Configurar credencial `Google Calendar OAuth2` no n8n
- No nó `Config`: atualizar `googleCalendarId` e `adminUserId` (UUID do admin no Supabase)
- No nó `Google Calendar Trigger`: selecionar o calendário correto

### Workflow 2 — Dashboard → Google Calendar
- Configurar credencial `Google Calendar OAuth2` no n8n
- No nó `Config`: atualizar `googleCalendarId` e `webhookSecret`
- Configurar Supabase Database Webhook para tabela `posts` (INSERT + UPDATE) apontando para a URL do webhook do n8n
- No Supabase SQL: `ALTER PUBLICATION supabase_realtime ADD TABLE posts;`

### Workflow 3 — Meta Ads Daily Poll
- No nó `Config`: atualizar `metaToken` e `metaAccountId`
- Meta Ads token deve ter permissão `ads_read`

### Workflow 4 — Daily Report
- No nó `Config`: atualizar `resendKey`, `resendFrom`, `whatsappToken`, `whatsappPhoneId`
- Domínio verificado no Resend
- WhatsApp Business API configurada

## Loop Prevention (Workflows 1 e 2)

Os workflows de sync bidirecional com Google Calendar têm proteção contra loops:
- **Workflow 2** só sincroniza posts com `sync_source = 'dashboard'`
- **Workflow 1** verifica se o post já existe e se `sync_source = 'dashboard'` (stop) ou `'google'` (update)

Isso evita que uma criação pelo dashboard gere um loop infinito entre os dois workflows.
