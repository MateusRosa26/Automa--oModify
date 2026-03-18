# Marketing Automation — Completion Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Conectar o frontend Next.js já completo ao Supabase real, fazer deploy na Vercel, e configurar os 4 workflows n8n que completam a automação de marketing.

**Architecture:** Frontend (Next.js + Vercel) já está 100% construído com todas as páginas, ações, componentes e tipos. O que falta é: (1) aplicar a migration SQL no Supabase de produção, (2) fazer o deploy na Vercel com as variáveis de ambiente corretas, (3) configurar os 4 workflows n8n para automação de dados (Meta Ads, relatório diário, sync bidirecional com Google Calendar).

**Tech Stack:** Next.js 16 + Supabase + Vercel + n8n Cloud + Meta Ads API + Google Calendar API + Resend (email) + WhatsApp Business API

---

## Mapa de arquivos relevantes

| Arquivo | Responsabilidade |
|---|---|
| `supabase/migrations/001_initial_schema.sql` | Schema completo: enums, tabelas, RLS, triggers |
| `.env.example` | Template com todas as variáveis necessárias |
| `.env.local` | Variáveis de ambiente local (a preencher) |
| `src/lib/supabase/client.ts` | Cliente Supabase browser |
| `src/lib/supabase/server.ts` | Cliente Supabase server-side (SSR) |
| `src/app/actions/posts.ts` | Server actions: CRUD posts + audit log |
| `src/app/actions/ideas.ts` | Server actions: CRUD ideas + promover para post |
| `src/app/actions/users.ts` | Server actions: gestão de usuários |
| `src/app/dashboard/calendar/page.tsx` | Calendário de posts |
| `src/app/dashboard/ideas/page.tsx` | Banco de ideias |
| `src/app/dashboard/ads/page.tsx` | Dashboard Meta Ads |
| `src/app/dashboard/users/page.tsx` | Gestão de usuários |
| `src/types/database.ts` | Tipos TypeScript alinhados com o DB |
| `src/proxy.ts` | Middleware auth (protege rotas /dashboard) |

---

## FASE 1 — Supabase: aplicar schema e validar localmente

### Task 1: Aplicar a migration no Supabase de produção

**Pré-requisito:** Ter acesso ao dashboard do Supabase (app.supabase.com) com o projeto criado.

**Arquivos:**
- Ler: `supabase/migrations/001_initial_schema.sql`

- [ ] **Step 1: Abrir o SQL Editor no Supabase**

  Acesse: `app.supabase.com → seu projeto → SQL Editor → New query`

- [ ] **Step 2: Colar e executar o conteúdo de `001_initial_schema.sql`**

  Copie todo o conteúdo do arquivo e execute no SQL Editor.

  **Verificação esperada:** "Success. No rows returned"

- [ ] **Step 3: Verificar as tabelas criadas**

  No Supabase, vá em `Table Editor` e confirme que existem as tabelas:
  - `users`
  - `posts`
  - `ideas`
  - `idea_comments`
  - `meta_campaign_snapshots`
  - `audit_log`

- [ ] **Step 4: Verificar enums e RLS**

  No SQL Editor, execute:
  ```sql
  -- Verificar enums
  SELECT typname FROM pg_type WHERE typtype = 'e';

  -- Verificar RLS ativo
  SELECT tablename, rowsecurity FROM pg_tables
  WHERE schemaname = 'public'
  ORDER BY tablename;
  ```

  **Resultado esperado:** 5 enums (`idea_origin`, `idea_status`, `post_status`, `sync_source`, `user_role`). RLS = `true` em todas as 6 tabelas.

- [ ] **Step 5: Verificar trigger de auto-criação de usuário**

  No SQL Editor:
  ```sql
  SELECT trigger_name, event_manipulation, event_object_table
  FROM information_schema.triggers
  WHERE trigger_schema = 'public';
  ```

  **Resultado esperado:** trigger `on_auth_user_created` na tabela `auth.users`.

---

### Task 2: Coletar as credenciais do Supabase e preencher `.env.local`

**Arquivos:**
- Modificar: `.env.local`

- [ ] **Step 1: Obter URL e chaves do Supabase**

  No Supabase: `Settings → API`
  - Copie `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
  - Copie `anon public` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
  - Copie `service_role` key → `SUPABASE_SERVICE_ROLE_KEY`

- [ ] **Step 2: Preencher `.env.local`**

  Edite `.env.local` com os valores reais. Para agora, preencha apenas as chaves do Supabase (o resto pode ficar como placeholder):

  ```env
  NEXT_PUBLIC_SUPABASE_URL=https://SEU_PROJETO.supabase.co
  NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhb...
  SUPABASE_SERVICE_ROLE_KEY=eyJhb...

  # Deixar como placeholder por enquanto:
  META_ADS_ACCESS_TOKEN=placeholder
  META_ADS_ACCOUNT_ID=placeholder
  GOOGLE_CALENDAR_ID=placeholder
  GOOGLE_CLIENT_ID=placeholder
  GOOGLE_CLIENT_SECRET=placeholder
  RESEND_API_KEY=placeholder
  RESEND_FROM_EMAIL=reports@yourdomain.com
  WHATSAPP_API_TOKEN=placeholder
  WHATSAPP_PHONE_NUMBER_ID=placeholder
  N8N_WEBHOOK_SECRET=placeholder
  NEXT_PUBLIC_APP_URL=http://localhost:3000
  ```

---

### Task 3: Rodar o app localmente e validar autenticação + CRUD

**Pré-requisito:** Node.js instalado, dependências já presentes (`node_modules/`).

- [ ] **Step 1: Iniciar o servidor de desenvolvimento**

  ```bash
  cd /mnt/c/Users/mateu/OneDrive/Desktop/AutomaçãoModify
  npm run dev
  ```

  **Resultado esperado:** `▲ Next.js 16.1.6 — ready on http://localhost:3000`

- [ ] **Step 2: Testar fluxo de cadastro/login**

  Acesse `http://localhost:3000/auth/login`
  - Crie uma conta com email + senha
  - Confirme o email (checar inbox)
  - Faça login

  **Resultado esperado:** Redirecionado para `/dashboard`

- [ ] **Step 3: Verificar criação automática de usuário no DB**

  No Supabase SQL Editor:
  ```sql
  SELECT id, name, email, role FROM public.users;
  ```

  **Resultado esperado:** Uma linha com o usuário recém-criado, role = `operator`.

- [ ] **Step 4: Promover usuário a Admin**

  No Supabase SQL Editor:
  ```sql
  UPDATE public.users SET role = 'admin' WHERE email = 'SEU_EMAIL';
  ```

- [ ] **Step 5: Testar criação de post no Calendário**

  - Acesse `/dashboard/calendar`
  - Clique em "+ Novo post"
  - Preencha título, plataforma, data
  - Salve

  **Resultado esperado:** Post aparece no calendário. No Supabase, confirmar:
  ```sql
  SELECT id, title, status, sync_source FROM public.posts;
  ```

- [ ] **Step 6: Testar criação de ideia e promoção para post**

  - Acesse `/dashboard/ideas`
  - Crie uma ideia
  - Clique em "Promover para post"

  **Resultado esperado:** Post criado com status `draft` no calendário.

- [ ] **Step 7: Verificar audit log**

  ```sql
  SELECT action, entity_type, created_at FROM public.audit_log ORDER BY created_at DESC;
  ```

  **Resultado esperado:** Entradas para "created post", "created idea", "promoted idea to post".

- [ ] **Step 8: Rodar build para garantir que não há erros de TypeScript**

  ```bash
  npm run build
  ```

  **Resultado esperado:** `✓ Compiled successfully` sem erros de tipo.

---

## FASE 2 — Deploy na Vercel

### Task 4: Deploy inicial na Vercel

**Pré-requisito:** Conta na Vercel, repositório no GitHub (ou GitLab/Bitbucket).

- [ ] **Step 1: Fazer push do código para o GitHub**

  ```bash
  git add -A
  git commit -m "chore: prepare for Vercel deploy"
  git push origin master
  ```

- [ ] **Step 2: Importar projeto na Vercel**

  Acesse `vercel.com/new` → "Import Git Repository" → selecione o repositório.

  Framework: Next.js (detectado automaticamente).

- [ ] **Step 3: Configurar variáveis de ambiente na Vercel**

  Em `Settings → Environment Variables`, adicione todas as variáveis de `.env.local` com os valores reais (incluindo as de produção):

  ```
  NEXT_PUBLIC_SUPABASE_URL
  NEXT_PUBLIC_SUPABASE_ANON_KEY
  SUPABASE_SERVICE_ROLE_KEY
  NEXT_PUBLIC_APP_URL=https://SEU_PROJETO.vercel.app
  ```

  As variáveis de Meta Ads, Google Calendar, n8n, Resend e WhatsApp podem ser adicionadas depois conforme as Tasks avançam.

- [ ] **Step 4: Fazer o primeiro deploy**

  Clique em "Deploy". Aguardar conclusão.

  **Resultado esperado:** Deploy verde. URL tipo `https://seu-projeto.vercel.app`

- [ ] **Step 5: Configurar domínio do app no Supabase (CORS)**

  No Supabase: `Authentication → URL Configuration`
  - `Site URL`: `https://seu-projeto.vercel.app`
  - `Redirect URLs`: adicionar `https://seu-projeto.vercel.app/**`

- [ ] **Step 6: Validar deploy de produção**

  - Acesse `https://seu-projeto.vercel.app`
  - Faça login
  - Crie um post
  - Verifique no Supabase que o post foi salvo

  **Resultado esperado:** Tudo funcionando em produção, sem erros no Vercel function logs.

---

## FASE 3 — n8n: Workflow 3 — Meta Ads daily poll

**Objetivo:** Buscar métricas da Meta Ads API diariamente à meia-noite e salvar em `meta_campaign_snapshots`.

**Pré-requisito:** Conta n8n Cloud ativa. Meta Ads: ter um `Ad Account` e gerar um `User Access Token` com permissão `ads_read`.

### Task 5: Criar credenciais no n8n

- [ ] **Step 1: Criar o nó Config (substitui Variables no plano free)**

  Em **cada workflow**, adicione um nó `Code` imediatamente após o trigger, com nome `Config`:

  ```javascript
  return [{
    json: {
      supabaseUrl: 'https://pzvfwhuwekpvfergvumq.supabase.co',
      supabaseKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB6dmZ3aHV3ZWtwdmZlcmd2dW1xIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3MzQwODA0OCwiZXhwIjoyMDg4OTg0MDQ4fQ.RKGLUZDtiaaFNCPUub47GtGLu9bpS41fFhldbT5hy6E',
      metaToken: 'SEU_META_TOKEN',
      metaAccountId: 'act_SEU_ACCOUNT_ID',
      resendKey: 're_Q5ghT7bm_76WQfEN6XxKgNif9s1Z7KPXY',
      whatsappToken: 'SEU_WHATSAPP_TOKEN',
      whatsappPhoneId: 'SEU_PHONE_NUMBER_ID',
      webhookSecret: 'SEU_WEBHOOK_SECRET',
    }
  }];
  ```

  Referencie nos nós seguintes com: `{{ $('Config').item.json.supabaseKey }}`

- [ ] **Step 2: Criar credencial HTTP Request para Meta Ads**

  No n8n: `Credentials → New → Header Auth`
  - Name: `Meta Ads API`
  - Header: `Authorization`
  - Value: `Bearer SEU_META_ACCESS_TOKEN`

- [ ] **Step 2: Criar credencial para Supabase (HTTP)**

  A Supabase REST API requer **dois headers simultâneos** (`apikey` e `Authorization`). O tipo `Header Auth` do n8n só suporta um header por credencial. Use a seguinte abordagem em **todos** os nós HTTP Request que chamam o Supabase:

  - **Não** use uma credencial pré-configurada para o Supabase nesses nós.
  - Em cada nó HTTP Request para Supabase, vá em `Headers` e adicione **manualmente** os dois headers, referenciando o nó `Config` do workflow:
    ```
    apikey:        {{ $('Config').item.json.supabaseKey }}
    Authorization: Bearer {{ $('Config').item.json.supabaseKey }}
    ```
  - > **Nota:** n8n Variables (`Settings → Variables`) requerem plano pago. No plano free, use um nó `Code` chamado `Config` no início de cada workflow com os valores hardcoded. Ver template do Config node na Task 5, Step 1.

- [ ] **Step 3: Criar credencial para o Google Calendar OAuth2**

  > **Importante:** Esta credencial requer autorização via browser e deve ser criada **antes** de configurar qualquer nó Google Calendar nos workflows. Se feito no meio da configuração, bloqueará o fluxo.

  **Pré-requisitos:**
  - No Google Cloud Console: criar projeto, habilitar "Google Calendar API", criar credenciais OAuth 2.0 (tipo: Web Application)
  - Redirect URI autorizado: `https://seu-n8n.app.n8n.cloud/rest/oauth2-credential/callback`

  No n8n: `Credentials → New → Google Calendar OAuth2 API`
  - Client ID: valor do Google Cloud Console
  - Client Secret: valor do Google Cloud Console
  - Clique em `Connect my account` → autorize na tela do Google
  - Confirme que aparece `Connected` com o email da conta Google do calendário

### Task 6: Montar Workflow 3 no n8n — Meta Ads → Supabase

- [ ] **Step 1: Criar novo workflow**

  No n8n: `+ New Workflow` → nomear `[3] Meta Ads Daily Poll`

- [ ] **Step 2: Adicionar nó Schedule Trigger**

  - Tipo: `Schedule Trigger`
  - Configurar para executar todos os dias às 00:00 (midnight)
  - Timezone: America/Sao_Paulo

- [ ] **Step 3: Adicionar nó HTTP Request — buscar campanhas ativas**

  - Tipo: `HTTP Request`
  - Method: `GET`
  - URL: `https://graph.facebook.com/v19.0/act_SEU_ACCOUNT_ID/campaigns`
  - Query Parameters:
    ```
    fields=id,name,status,daily_budget
    filtering=[{"field":"effective_status","operator":"IN","value":["ACTIVE","PAUSED"]}]
    access_token=SEU_META_ACCESS_TOKEN
    ```
  - Label: `Fetch Active Campaigns`

- [ ] **Step 4: Adicionar nó HTTP Request — buscar insights de cada campanha**

  - Tipo: `HTTP Request`
  - Method: `GET`
  - URL: `https://graph.facebook.com/v19.0/{{ $json.id }}/insights`
  - Query Parameters:
    ```
    fields=spend,reach,impressions,clicks,actions,cpm,cpc
    date_preset=yesterday
    access_token=SEU_META_ACCESS_TOKEN
    ```
  - Label: `Fetch Campaign Insights`
  - Conectar ao nó anterior via `Split In Batches` para processar cada campanha

- [ ] **Step 5: Adicionar nó Code — preparar payload para Supabase**

  ```javascript
  const campaign = $('Fetch Active Campaigns').item.json;
  const insights = $input.item.json.data?.[0] ?? {};
  const actions = insights.actions ?? [];
  const conversions = actions
    .filter(a => a.action_type === 'purchase' || a.action_type === 'lead')
    .reduce((sum, a) => sum + parseInt(a.value ?? '0'), 0);

  const today = new Date();
  today.setDate(today.getDate() - 1); // yesterday
  const date = today.toISOString().split('T')[0];

  return {
    json: {
      campaign_id: campaign.id,
      campaign_name: campaign.name,
      date,
      spend: parseFloat(insights.spend ?? '0'),
      reach: parseInt(insights.reach ?? '0'),
      impressions: parseInt(insights.impressions ?? '0'),
      clicks: parseInt(insights.clicks ?? '0'),
      conversions,
      cpm: parseFloat(insights.cpm ?? '0'),
      cpc: parseFloat(insights.cpc ?? '0'),
      fetched_at: new Date().toISOString(),  // obrigatório: coluna NOT NULL no schema
    }
  };
  ```

- [ ] **Step 6: Adicionar nó HTTP Request — upsert no Supabase**

  - Tipo: `HTTP Request`
  - Method: `POST`
  - URL: `https://SEU_PROJETO.supabase.co/rest/v1/meta_campaign_snapshots`
  - Headers:
    ```
    apikey: SEU_SERVICE_ROLE_KEY
    Authorization: Bearer SEU_SERVICE_ROLE_KEY
    Content-Type: application/json
    Prefer: resolution=merge-duplicates
    ```
  - Body: `{{ $json }}`
  - Label: `Upsert Snapshot`

- [ ] **Step 7: Testar o workflow manualmente**

  No n8n, clique em "Test Workflow" (usando dados de ontem).

  **Verificação no Supabase:**
  ```sql
  SELECT campaign_id, campaign_name, date, spend, clicks
  FROM public.meta_campaign_snapshots
  ORDER BY date DESC LIMIT 10;
  ```
  **Resultado esperado:** Snapshots inseridos. Executar novamente — resultado esperado: sem erro de duplicate (upsert funcionando).

- [ ] **Step 8: Ativar o workflow**

  Toggle `Active` no canto superior direito do n8n.

---

## FASE 4 — n8n: Workflow 4 — Relatório diário

**Objetivo:** Enviar relatório diário às 8h via email (Resend) + WhatsApp Business para todos os membros da equipe.

**Pré-requisito:**
- Conta Resend com domínio verificado e `RESEND_API_KEY`
- WhatsApp Business API configurada (número verificado) com `WHATSAPP_API_TOKEN` e `WHATSAPP_PHONE_NUMBER_ID`

### Task 7: Montar Workflow 4 no n8n — Relatório diário

- [ ] **Step 1: Criar novo workflow**

  No n8n: `+ New Workflow` → nomear `[4] Daily Report 8AM`

- [ ] **Step 2: Adicionar nó Schedule Trigger**

  - Trigger: todos os dias às 08:00
  - Timezone: America/Sao_Paulo

- [ ] **Step 3: Adicionar nó HTTP Request — buscar snapshots de ontem**

  - Method: `GET`
  - URL: `https://SEU_PROJETO.supabase.co/rest/v1/meta_campaign_snapshots`
  - Query params:
    ```
    date=eq.YESTERDAY
    select=campaign_name,spend,reach,clicks,conversions,cpm,cpc
    order=spend.desc
    ```
  - Substituir `YESTERDAY` com expressão n8n: `{{ $now.minus({days: 1}).toFormat('yyyy-MM-dd') }}`
  - Headers: apikey + Authorization com service role key

- [ ] **Step 4: Adicionar nó HTTP Request — buscar snapshots de 2 dias atrás (para comparação)**

  Igual ao anterior, mas com `{{ $now.minus({days: 2}).toFormat('yyyy-MM-dd') }}`

- [ ] **Step 5: Adicionar nó HTTP Request — buscar lista de usuários com WhatsApp**

  - URL: `https://SEU_PROJETO.supabase.co/rest/v1/users`
  - Query params: `select=name,email,whatsapp&whatsapp=not.is.null`
  - Headers: apikey + Authorization

- [ ] **Step 6: Adicionar nó Code — montar conteúdo do relatório**

  ```javascript
  const today = $('Fetch Snapshots Yesterday').all();
  const yesterday = $('Fetch Snapshots Day Before').all();

  const totalSpend = today.reduce((s, i) => s + (i.json.spend ?? 0), 0);
  const totalClicks = today.reduce((s, i) => s + (i.json.clicks ?? 0), 0);
  const totalConversions = today.reduce((s, i) => s + (i.json.conversions ?? 0), 0);

  const prevSpend = yesterday.reduce((s, i) => s + (i.json.spend ?? 0), 0);
  const spendDiff = prevSpend > 0 ? ((totalSpend - prevSpend) / prevSpend * 100).toFixed(1) : 'N/A';

  const date = $now.minus({days: 1}).toFormat('dd/MM/yyyy');

  const campaignLines = today.map(i =>
    `• ${i.json.campaign_name}: R$${i.json.spend.toFixed(2)} | ${i.json.clicks} cliques | ${i.json.conversions} conv.`
  ).join('\n');

  const emailHtml = `
  <h2>Relatório Meta Ads — ${date}</h2>
  <table>
    <tr><td><b>Gasto total:</b></td><td>R$ ${totalSpend.toFixed(2)} (${spendDiff}% vs ontem)</td></tr>
    <tr><td><b>Cliques:</b></td><td>${totalClicks.toLocaleString('pt-BR')}</td></tr>
    <tr><td><b>Conversões:</b></td><td>${totalConversions}</td></tr>
  </table>
  <h3>Por campanha:</h3>
  <pre>${campaignLines}</pre>
  `;

  const whatsappText = `📊 *Relatório Meta Ads — ${date}*\n\n💰 Gasto: R$${totalSpend.toFixed(2)} (${spendDiff}%)\n👆 Cliques: ${totalClicks}\n✅ Conversões: ${totalConversions}\n\n${campaignLines}`;

  return [{ json: { emailHtml, whatsappText, date } }];
  ```

- [ ] **Step 7: Adicionar nó Code — extrair lista de emails dos usuários**

  Antes do nó Resend, adicione um nó Code para transformar os usuários em lista de emails:

  ```javascript
  const users = $('Fetch Users').all();
  const emails = users.map(u => u.json.email).filter(Boolean);
  return [{ json: { emails } }];
  ```

- [ ] **Step 8: Adicionar nó HTTP Request — enviar email via Resend**

  - Method: `POST`
  - URL: `https://api.resend.com/emails`
  - Headers:
    ```
    Authorization: Bearer SEU_RESEND_API_KEY
    Content-Type: application/json
    ```
  - Body (usando a lista dinâmica de emails):
    ```json
    {
      "from": "reports@seudominio.com",
      "to": "{{ $('Extract Emails').item.json.emails }}",
      "subject": "📊 Relatório Meta Ads — {{ $('Build Report').item.json.date }}",
      "html": "{{ $('Build Report').item.json.emailHtml }}"
    }
    ```
  - Em `Settings` do nó → habilite **"Retry On Fail"**: 3 tentativas, Wait: 300 segundos

- [ ] **Step 9: Adicionar nó Split In Batches — iterar usuários com WhatsApp**

  Conectar à saída do Step 5 (Fetch Users).

- [ ] **Step 10: Adicionar nó HTTP Request — enviar WhatsApp por usuário**

  - Method: `POST`
  - URL: `https://graph.facebook.com/v19.0/SEU_PHONE_NUMBER_ID/messages`
  - Headers:
    ```
    Authorization: Bearer SEU_WHATSAPP_TOKEN
    Content-Type: application/json
    ```
  - Body:
    ```json
    {
      "messaging_product": "whatsapp",
      "to": "{{ $json.whatsapp }}",
      "type": "text",
      "text": {
        "body": "{{ $('Build Report').item.json.whatsappText }}"
      }
    }
    ```
  - Em `Settings` do nó → habilite **"Retry On Fail"**: 3 tentativas, Wait: 300 segundos

- [ ] **Step 11: Criar workflow de alerta de erro separado**

  > O `Error Trigger` do n8n funciona em um **workflow dedicado**, não pode ser inserido no mesmo workflow como um nó intermediário.

  No n8n: `+ New Workflow` → nomear `[4-ERR] Daily Report Error Alert`

  - Adicione nó `Error Trigger` (detecta erros de qualquer execução do workflow `[4] Daily Report 8AM`)
  - Adicione nó HTTP Request → Resend:
    ```json
    {
      "from": "reports@seudominio.com",
      "to": ["ADMIN_EMAIL"],
      "subject": "⚠️ Falha no relatório diário — {{ $json.workflow.name }}",
      "html": "<p>O workflow {{ $json.workflow.name }} falhou após todas as tentativas de retry.</p><p>Erro: {{ $json.execution.error.message }}</p><p>Verifique em: {{ $json.execution.url }}</p>"
    }
    ```

  Vincule ao workflow principal: no workflow `[4]`, vá em `Settings → Error Workflow` → selecione `[4-ERR] Daily Report Error Alert`.

- [ ] **Step 12: Testar o workflow manualmente**

  Clique em "Test Workflow".

  **Verificação:**
  - Checar inbox do email — relatório recebido com lista dinâmica de destinatários?
  - Checar WhatsApp de todos os usuários cadastrados — mensagens recebidas?
  - Verificar formatting correto

- [ ] **Step 13: Ativar ambos os workflows**

  Toggle `Active` em `[4] Daily Report 8AM` e em `[4-ERR] Daily Report Error Alert`.

---

## FASE 5 — n8n: Workflow 2 — Dashboard → Google Calendar

**Objetivo:** Quando um post é criado/atualizado com `sync_source = 'dashboard'`, criar/atualizar o evento no Google Calendar.

**Pré-requisito:**
- Google Cloud Console: projeto criado, Google Calendar API habilitada, OAuth 2.0 credentials criadas
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALENDAR_ID` disponíveis
- Supabase webhook configurado para a tabela `posts`

### Task 8: Habilitar Supabase Realtime e configurar Webhook para posts

- [ ] **Step 1: Habilitar Realtime na tabela `posts`**

  Os Supabase Database Webhooks dependem do Realtime estar habilitado na tabela. Sem isso, o webhook não dispara.

  No Supabase SQL Editor:
  ```sql
  ALTER PUBLICATION supabase_realtime ADD TABLE posts;
  ```

  **Verificação:**
  No Supabase: `Database → Replication` → confirme que `posts` aparece na lista de tabelas publicadas.

- [ ] **Step 2: Obter URL do webhook n8n**

  No n8n, crie o Workflow 2 (`[2] Dashboard → Google Calendar`) e adicione um nó `Webhook` como trigger:
  - Method: POST
  - Path: `posts-sync`
  - Authentication: Header Auth (`x-webhook-secret: SEU_N8N_WEBHOOK_SECRET`)

  Copie a URL do webhook: `https://seu-n8n.app.n8n.cloud/webhook/posts-sync`

- [ ] **Step 3: Criar webhook no Supabase**

  No Supabase: `Database → Webhooks → Create a new hook`
  - Name: `posts_dashboard_sync`
  - Table: `posts`
  - Events: `INSERT`, `UPDATE`
  - Type: HTTP Request
  - URL: a URL do webhook n8n acima
  - HTTP Headers:
    ```
    Content-Type: application/json
    x-webhook-secret: SEU_N8N_WEBHOOK_SECRET
    ```
  - Payload: deixar padrão (envia `old_record`, `new_record`, `type`)

### Task 9: Montar Workflow 2 no n8n — Dashboard → Google Calendar

- [ ] **Step 1: Adicionar nó Webhook (já criado na Task 8)**

- [ ] **Step 2: Adicionar nó IF — filtrar só eventos do dashboard**

  Condição: `{{ $json.record.sync_source }} === 'dashboard'`

  Se FALSE → Stop (ignora eventos que vieram do Google para evitar loop)

- [ ] **Step 3: Adicionar nó IF — create ou update?**

  Condição: `{{ $json.record.google_event_id }}` está preenchido (não vazio)?
  - TRUE → UPDATE evento existente (post editado no dashboard)
  - FALSE → CREATE novo evento (novo post criado no dashboard)

- [ ] **Step 5: Adicionar nó Google Calendar — Create Event (branch FALSE)**

  - Calendar: `SEU_GOOGLE_CALENDAR_ID`
  - Summary: `{{ $json.record.title }}`
  - Start: `{{ $json.record.scheduled_at }}`
  - End: `{{ DateTime.fromISO($json.record.scheduled_at).plus({hours: 1}).toISO() }}`
  - Description: `Plataformas: {{ $json.record.platforms.join(', ') }}\nStatus: {{ $json.record.status }}`

- [ ] **Step 6: Adicionar nó HTTP Request — salvar google_event_id no post (branch CREATE)**

  Após criar o evento, Google Calendar retorna o `id` do evento. Salve de volta no Supabase:

  - Method: `PATCH`
  - URL: `https://SEU_PROJETO.supabase.co/rest/v1/posts?id=eq.{{ $json.record.id }}`
  - Headers: apikey + Authorization (service role) + `Content-Type: application/json`
  - Body: `{ "google_event_id": "{{ $('Create Event').item.json.id }}" }`

- [ ] **Step 7: Adicionar nó Google Calendar — Update Event (branch TRUE)**

  - Calendar: `SEU_GOOGLE_CALENDAR_ID`
  - Event ID: `{{ $json.record.google_event_id }}`
  - Campos: igual ao Step 5

- [ ] **Step 8: Testar o workflow**

  - No dashboard local, crie um novo post com data agendada
  - Verifique no Google Calendar se o evento apareceu
  - Verifique no Supabase se `google_event_id` foi salvo:
    ```sql
    SELECT title, google_event_id FROM public.posts WHERE google_event_id IS NOT NULL;
    ```

- [ ] **Step 9: Ativar o workflow**

---

## FASE 6 — n8n: Workflow 1 — Google Calendar → Dashboard

**Objetivo:** Quando um evento é criado/atualizado diretamente no Google Calendar, sincronizar de volta para `posts` no Supabase (bidirecional).

### Task 10: Montar Workflow 1 no n8n — Google Calendar → Dashboard

- [ ] **Step 1: Criar novo workflow**

  Nome: `[1] Google Calendar → Dashboard`

- [ ] **Step 2: Adicionar nó Google Calendar Trigger**

  - Tipo: `Google Calendar Trigger`
  - Calendar: `SEU_GOOGLE_CALENDAR_ID`
  - Trigger On: Event Created, Event Updated
  - Poll interval: 1 minuto

- [ ] **Step 3: Adicionar nó HTTP Request — buscar registro existente no Supabase**

  Consulta para verificar se este evento do Google Calendar já está registrado:

  - Method: `GET`
  - URL: `https://SEU_PROJETO.supabase.co/rest/v1/posts?google_event_id=eq.{{ $json.id }}&select=id,sync_source`
  - Headers: apikey + Authorization (service role)
  - Label: `Check Existing Post`

- [ ] **Step 4: Adicionar nó IF — loop prevention (guard 1)**

  Condição: o resultado do Step 3 retornou algum registro?
  - `{{ $('Check Existing Post').all().length > 0 }}` === TRUE

  **Branch TRUE** → ir para Step 5 (verificar sync_source)
  **Branch FALSE** → ir para Step 7 (CREATE novo post)

- [ ] **Step 5: Adicionar nó IF — loop prevention (guard 2 — sync_source)**

  Condição: `{{ $('Check Existing Post').first().json.sync_source }} === 'dashboard'`

  **Branch TRUE → STOP** (este evento foi originalmente criado pelo dashboard, o Google Calendar está apenas "ecoando" o evento que o Workflow 2 criou — não sincronizar de volta para evitar loop)

  **Branch FALSE** (sync_source = 'google') → ir para Step 6 (UPDATE — usuário editou diretamente no Google Calendar)

- [ ] **Step 6 (branch FALSE do Step 5): Adicionar nó HTTP Request — atualizar post no Supabase**

  - Method: `PATCH`
  - URL: `https://SEU_PROJETO.supabase.co/rest/v1/posts?google_event_id=eq.{{ $json.id }}`
  - Headers: apikey + Authorization + `Content-Type: application/json`
  - Body:
    ```json
    {
      "title": "{{ $json.summary }}",
      "scheduled_at": "{{ $json.start.dateTime ?? $json.start.date }}",
      "sync_source": "google"
    }
    ```

- [ ] **Step 7 (branch FALSE do Step 4): Adicionar nó HTTP Request — criar post no Supabase**

  - Method: `POST`
  - URL: `https://SEU_PROJETO.supabase.co/rest/v1/posts`
  - Headers: apikey + Authorization + `Content-Type: application/json` + `Prefer: return=representation`
  - Body:
    ```json
    {
      "title": "{{ $json.summary }}",
      "platforms": [],
      "status": "draft",
      "scheduled_at": "{{ $json.start.dateTime ?? $json.start.date }}",
      "google_event_id": "{{ $json.id }}",
      "sync_source": "google",
      "created_by": "ID_DO_USUARIO_ADMIN"
    }
    ```

  > **Nota:** Para `created_by`, obtenha o UUID do usuário admin no Supabase:
  > ```sql
  > SELECT id FROM public.users WHERE role = 'admin' LIMIT 1;
  > ```

- [ ] **Step 8: Testar o workflow**

  - Crie um evento diretamente no Google Calendar
  - Aguarde até 1 minuto (poll interval)
  - Verifique no Supabase:
    ```sql
    SELECT title, sync_source, google_event_id, scheduled_at
    FROM public.posts
    WHERE sync_source = 'google'
    ORDER BY created_at DESC LIMIT 5;
    ```
  - Verifique no dashboard (Calendar page) que o post aparece

- [ ] **Step 8: Testar loop prevention**

  - Crie um post pelo dashboard
  - Confirme que um evento aparece no Google Calendar (Workflow 2 funcionando)
  - Aguarde 1 minuto (Workflow 1 poll interval)
  - Confirme que o total de posts no Supabase NÃO aumentou (sem duplicata):
    ```sql
    SELECT COUNT(*) FROM public.posts;
    ```
  - Nos logs do n8n, Workflow 1 deve mostrar execução parada no guard "STOP" (sync_source = 'dashboard')

- [ ] **Step 9: Ativar o workflow**

---

## FASE 7 — Validação End-to-End

### Task 11: Checklist de validação final

- [ ] **Step 1: Teste completo de autenticação**

  - [ ] Login com email/senha funciona
  - [ ] Usuário é criado automaticamente em `public.users`
  - [ ] Rota `/dashboard` protegida (redireciona sem login)
  - [ ] Logout funciona

- [ ] **Step 2: Teste de roles**

  Criar 3 usuários com roles diferentes via SQL:
  ```sql
  UPDATE public.users SET role = 'admin' WHERE email = 'admin@teste.com';
  UPDATE public.users SET role = 'operator' WHERE email = 'operator@teste.com';
  UPDATE public.users SET role = 'supervisor' WHERE email = 'supervisor@teste.com';
  ```

  Verificar:
  - [ ] Supervisor vê calendário mas NÃO vê botão "+ Novo post"
  - [ ] Operator consegue criar/editar posts
  - [ ] Admin consegue acessar gestão de usuários

- [ ] **Step 3: Teste do fluxo completo de posts**

  - [ ] Criar post no dashboard → aparece no Google Calendar em < 1 min
  - [ ] Criar evento no Google Calendar → aparece no dashboard em < 1 min
  - [ ] Editar post no dashboard → atualiza o evento no Google Calendar
  - [ ] Promover ideia para post → post criado, audit log registrado, Google Calendar sincronizado

- [ ] **Step 4: Teste do Meta Ads**

  - [ ] Executar Workflow 3 manualmente
  - [ ] Dados aparecem no dashboard `/dashboard/ads`
  - [ ] Gráficos por campanha renderizando
  - [ ] Alertas visuais funcionando para campanhas com performance baixa

- [ ] **Step 5: Teste do relatório diário**

  - [ ] Executar Workflow 4 manualmente
  - [ ] Email recebido com formatação correta
  - [ ] WhatsApp recebido com conteúdo correto
  - [ ] Dados do relatório batem com o que está no dashboard

- [ ] **Step 6: Teste de falha no relatório**

  - Temporariamente colocar RESEND_API_KEY inválido no n8n
  - Executar Workflow 4
  - Verificar se retry acontece (checar logs n8n)
  - Verificar se email de alerta para Admin é enviado após 3 falhas
  - Restaurar a chave correta

- [ ] **Step 7: Verificar audit log completo**

  ```sql
  SELECT
    u.name,
    al.action,
    al.entity_type,
    al.created_at
  FROM public.audit_log al
  JOIN public.users u ON al.user_id = u.id
  ORDER BY al.created_at DESC
  LIMIT 20;
  ```

  Confirmar que todas as ações estão registradas.

- [ ] **Step 8: Verificar performance do build de produção**

  ```bash
  npm run build
  ```

  **Resultado esperado:** Build sem erros, sem warnings de TypeScript.

---

---

## FASE 8 — n8n: Workflow 5 — Geração de Carrosséis

**Objetivo:** A partir de um post no Supabase com `type = 'carousel'`, gerar automaticamente os slides como imagens PNG e salvar as URLs de volta no post.

**Stack:** HTML/CSS template renderizado como imagem.

**Escolha de renderizador (escolher uma opção):**

| Opção | Custo | Hosting | Quando usar |
|---|---|---|---|
| **A — Puppeteer (Railway)** | ~$5/mês | Self-hosted no Railway | Controle total, templates ilimitados, custo fixo baixo |
| **B — htmlcsstoimage.com** | $9/mês (500 imgs) | Gerenciado | Quer evitar qualquer infra, setup mais rápido |

> Para volume < 200 carrosséis/mês: ambas funcionam bem. Railway é mais barato a longo prazo. htmlcsstoimage é mais rápido de configurar.

---

### Task 12: Opção A — Puppeteer no Railway

**Pré-requisito:** Conta no [Railway](https://railway.app).

- [ ] **Step 1: Criar serviço Puppeteer no Railway**

  Crie um repositório com o seguinte `index.js`:

  ```javascript
  const express = require('express');
  const puppeteer = require('puppeteer');
  const app = express();
  app.use(express.json());

  app.post('/render', async (req, res) => {
    const { html, width = 1080, height = 1080 } = req.body;
    const browser = await puppeteer.launch({
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });
    const page = await browser.newPage();
    await page.setViewport({ width, height });
    await page.setContent(html, { waitUntil: 'networkidle0' });
    const screenshot = await page.screenshot({ type: 'png', encoding: 'base64' });
    await browser.close();
    res.json({ image: `data:image/png;base64,${screenshot}` });
  });

  app.listen(process.env.PORT || 3001);
  ```

  `package.json`:
  ```json
  {
    "name": "puppeteer-renderer",
    "scripts": { "start": "node index.js" },
    "dependencies": { "express": "^4.18.0", "puppeteer": "^21.0.0" }
  }
  ```

  Deploy no Railway → copie a URL do serviço: `https://puppeteer-renderer.railway.app`

- [ ] **Step 2: Adicionar variável no n8n**

  `Settings → Variables`:
  - Name: `PUPPETEER_URL` → valor: `https://puppeteer-renderer.railway.app`

- [ ] **Step 3: Montar Workflow 5 no n8n**

  Nome: `[5] Carousel Generator`

  - **Trigger:** Webhook (`POST /generate-carousel`) — chamado pelo frontend ao salvar um post do tipo carrossel
  - **Nó Code — montar HTML dos slides:**

    ```javascript
    const post = $input.item.json;
    const slides = post.carousel_slides ?? [{ title: post.title, body: post.copy }];

    const slidesHtml = slides.map((slide, i) => `
      <div class="slide" id="slide-${i}">
        <div class="bg"></div>
        <div class="content">
          <p class="label">${slide.label ?? ''}</p>
          <h1>${slide.title}</h1>
          <p class="body">${slide.body ?? ''}</p>
        </div>
        <div class="footer">@modifybr</div>
      </div>
    `).join('');

    const html = `
    <html><head><style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      body { width: 1080px; font-family: 'Georgia', serif; background: #F5F4EF; }
      .slide { width: 1080px; height: 1080px; position: relative; display: flex;
               align-items: center; justify-content: center; padding: 80px; }
      .bg { position: absolute; inset: 0; background: #F5F4EF; }
      .content { position: relative; z-index: 1; text-align: center; max-width: 800px; }
      .label { color: #C97B4B; font-size: 18px; letter-spacing: 3px; text-transform: uppercase;
               margin-bottom: 32px; }
      h1 { color: #2D2020; font-size: 56px; line-height: 1.2; margin-bottom: 24px; }
      .body { color: #5C3D2E; font-size: 24px; line-height: 1.6; }
      .footer { position: absolute; bottom: 40px; right: 60px; color: #C97B4B;
                font-size: 18px; letter-spacing: 2px; }
    </style></head><body>${slidesHtml}</body></html>
    `;

    return [{ json: { html, slideCount: slides.length, postId: post.id } }];
    ```

  - **Nó Split In Batches** — iterar por cada slide (use `{{ Array.from({length: $json.slideCount}, (_, i) => i) }}`)
  - **Nó HTTP Request — renderizar slide via Puppeteer:**
    - Method: `POST`
    - URL: `{{ $vars.PUPPETEER_URL }}/render`
    - Body: `{ "html": "...", "width": 1080, "height": 1080 }`
    > Para renderizar cada slide individualmente, passe o HTML de um slide por vez, não do documento inteiro.
  - **Nó Code — acumular URLs dos slides:**
    ```javascript
    // Concatena base64 de cada slide num array
    const allItems = $input.all();
    const images = allItems.map(i => i.json.image);
    return [{ json: { images, postId: $('Montar HTML').first().json.postId } }];
    ```
  - **Nó HTTP Request — salvar URLs no Supabase:**
    - Method: `PATCH`
    - URL: `https://SEU_PROJETO.supabase.co/rest/v1/posts?id=eq.{{ $json.postId }}`
    - Body: `{ "generated_images": {{ $json.images }} }`
    - Headers: apikey + Authorization (service role) + Content-Type

- [ ] **Step 4: Testar**

  Crie um post com `type = 'carousel'` no Supabase e acione o webhook manualmente.

  **Verificação:**
  ```sql
  SELECT id, title, generated_images FROM public.posts
  WHERE generated_images IS NOT NULL
  ORDER BY created_at DESC LIMIT 3;
  ```
  **Resultado esperado:** Array com base64 ou URLs das imagens dos slides.

- [ ] **Step 5: Ativar o workflow**

---

### Task 12-B: Opção B — htmlcsstoimage.com (sem infra própria)

> Use esta task **em vez da Task 12-A** se preferir não gerenciar infra.

**Pré-requisito:** Conta em [htmlcsstoimage.com](https://htmlcsstoimage.com) → obter `HCTI_USER_ID` e `HCTI_API_KEY`.

- [ ] **Step 1: Adicionar variáveis no n8n**

  `Settings → Variables`:
  - `HCTI_USER_ID` → seu user ID do htmlcsstoimage
  - `HCTI_API_KEY` → sua API key

- [ ] **Step 2: Montar Workflow 5 no n8n (variante htmlcsstoimage)**

  Nome: `[5] Carousel Generator`

  - **Trigger:** Webhook (`POST /generate-carousel`)
  - **Nó Code — montar HTML:** igual ao Step 3 da Opção A
  - **Nó HTTP Request — chamar htmlcsstoimage por slide:**
    - Method: `POST`
    - URL: `https://hcti.io/v1/image`
    - Authentication: Basic Auth (`HCTI_USER_ID` / `HCTI_API_KEY`)
    - Body:
      ```json
      {
        "html": "{{ $json.slideHtml }}",
        "css": "",
        "viewport_width": 1080,
        "viewport_height": 1080
      }
      ```
    - Retorna `{ "url": "https://hcti.io/v1/image/UUID.png" }` — URL pública permanente
  - **Nó HTTP Request — salvar URLs no Supabase:** igual à Opção A, mas salvar a `url` pública em vez de base64

- [ ] **Step 3: Testar e ativar**

  Igual ao Step 4–5 da Opção A.

---

## FASE 9 — n8n: Workflow 6 — Geração de Colagens/Moodboards

**Objetivo:** Gerar imagens de moodboard estilo fashion collage via Flux.1 Dev (fal.ai) a partir de um briefing de post.

**Stack:** Flux.1 Dev via [fal.ai](https://fal.ai) — melhor qualidade/preço para conteúdo editorial de moda.

**Custo estimado:** ~$0.025/imagem. Para 50 colagens/mês = ~$1.25/mês.

**Pré-requisito:** Conta no fal.ai → obter `FAL_API_KEY` em `fal.ai/dashboard/keys`.

---

### Task 13: Montar Workflow 6 no n8n — Geração de Colagens

- [ ] **Step 1: Adicionar variável no n8n**

  `Settings → Variables`:
  - Name: `FAL_API_KEY` → valor: sua chave do fal.ai

- [ ] **Step 2: Criar novo workflow**

  Nome: `[6] Collage Generator`

- [ ] **Step 3: Adicionar Webhook Trigger**

  - Method: POST
  - Path: `generate-collage`
  - Espera receber:
    ```json
    {
      "postId": "uuid",
      "theme": "slow fashion feminina verão",
      "pillar": "Descoberta",
      "palette": "terracota, off-white, marrom",
      "style": "fashion editorial, brasilidade contemporânea, luz natural tropical"
    }
    ```

- [ ] **Step 4: Adicionar nó Code — montar prompt Flux**

  ```javascript
  const { theme, pillar, palette, style } = $input.item.json;

  const prompt = [
    `Fashion collage moodboard, ${theme}.`,
    `Style: ${style ?? 'Brazilian contemporary fashion, warm natural light, organic textures'}.`,
    `Color palette: ${palette ?? 'terracotta #C97B4B, off-white #F5F4EF, dark brown #2D2020'}.`,
    `Mood: ${pillar ?? 'Descoberta'} — authentic Brazilian independent fashion brands.`,
    'Composition: editorial collage, multiple fashion elements, textiles, details.',
    'Format: square 1:1, high resolution, magazine quality.',
    'NO text overlays, NO logos, NO watermarks.',
  ].join(' ');

  const negativePrompt = 'fast fashion, low quality, blurry, watermark, text, logo, generic stock photo, white background, plastic, synthetic';

  return [{ json: { prompt, negativePrompt, postId: $input.item.json.postId } }];
  ```

- [ ] **Step 5: Adicionar nó HTTP Request — submeter geração para fal.ai**

  - Method: `POST`
  - URL: `https://queue.fal.run/fal-ai/flux/dev`
  - Headers:
    ```
    Authorization: Key {{ $vars.FAL_API_KEY }}
    Content-Type: application/json
    ```
  - Body:
    ```json
    {
      "prompt": "{{ $json.prompt }}",
      "negative_prompt": "{{ $json.negativePrompt }}",
      "image_size": "square_hd",
      "num_inference_steps": 28,
      "guidance_scale": 3.5,
      "num_images": 1,
      "enable_safety_checker": true
    }
    ```
  - Label: `Submit to Flux`
  - Retorna `{ "request_id": "..." }` — geração é assíncrona

- [ ] **Step 6: Adicionar nó Wait — aguardar processamento**

  - Tipo: `Wait`
  - Resume: `After time interval`
  - Tempo: 15 segundos (Flux Dev leva ~10–20s)

- [ ] **Step 7: Adicionar nó HTTP Request — buscar resultado**

  - Method: `GET`
  - URL: `https://queue.fal.run/fal-ai/flux/dev/requests/{{ $('Submit to Flux').item.json.request_id }}/status`
  - Headers: `Authorization: Key {{ $vars.FAL_API_KEY }}`
  - Label: `Poll Result`

- [ ] **Step 8: Adicionar nó IF — verificar se concluiu**

  Condição: `{{ $json.status }} === 'COMPLETED'`

  - **FALSE** → volta ao Wait (adicionar loop com nó `Loop Over Items` ou segundo Wait de 10s + re-poll)
  - **TRUE** → continua

- [ ] **Step 9: Adicionar nó HTTP Request — buscar imagem final**

  - Method: `GET`
  - URL: `https://queue.fal.run/fal-ai/flux/dev/requests/{{ $('Submit to Flux').item.json.request_id }}`
  - Headers: `Authorization: Key {{ $vars.FAL_API_KEY }}`
  - Retorna: `{ "images": [{ "url": "https://fal.media/files/..." }] }`

- [ ] **Step 10: Adicionar nó HTTP Request — salvar URL no Supabase**

  - Method: `PATCH`
  - URL: `https://SEU_PROJETO.supabase.co/rest/v1/posts?id=eq.{{ $('Poll Result inicial').item.json.postId }}`
  - Headers: apikey + Authorization (service role) + Content-Type
  - Body:
    ```json
    {
      "generated_images": ["{{ $json.images[0].url }}"],
      "image_prompt": "{{ $('Montar Prompt').item.json.prompt }}"
    }
    ```

- [ ] **Step 11: Testar**

  Acione o webhook com payload de teste:
  ```json
  {
    "postId": "UUID_DE_UM_POST_EXISTENTE",
    "theme": "moda praia brasileira verão",
    "pillar": "Descoberta",
    "palette": "terracota, off-white, areia",
    "style": "Brazilian contemporary fashion, warm natural light, beach editorial"
  }
  ```

  **Verificação no Supabase:**
  ```sql
  SELECT title, generated_images, image_prompt
  FROM public.posts
  WHERE generated_images IS NOT NULL
  ORDER BY updated_at DESC LIMIT 3;
  ```

  Abra a URL retornada no browser — confirme qualidade da imagem gerada.

- [ ] **Step 12: Ativar o workflow**

---

## Critérios de Sucesso (da spec)

| Critério | Como verificar |
|---|---|
| Post criado no dashboard aparece no Google Calendar em < 1 min | Task 11, Step 3 |
| Post criado no Google Calendar aparece no dashboard em < 1 min | Task 11, Step 3 |
| Meta Ads visíveis no dashboard, atualizado diariamente | Task 11, Step 4 |
| Relatório chega por email + WhatsApp até 8:30h | Task 11, Step 5 |
| Falhas no relatório geram alerta para Admin | Task 11, Step 6 |
| 3 usuários com roles distintos funcionando corretamente | Task 11, Step 2 |
| Carrossel gerado com slides PNG da identidade visual Modify | Task 12 (A ou B) |
| Colagem fashion gerada via Flux e salva no post | Task 13 |

---

## Ordem de execução recomendada

```
Task 1 (migration)
  → Task 2 (env vars)
    → Task 3 (validar local)
      → Task 4 (deploy Vercel)
        → Task 5+6 (n8n Meta Ads)
          → Task 7 (n8n relatório)
            → Task 8+9 (n8n Dashboard→GCal)
              → Task 10 (n8n GCal→Dashboard)
                → Task 11 (E2E validation)
                  → Task 12-A ou 12-B (carrosséis)
                    → Task 13 (colagens Flux)
```

Cada fase depende da anterior. Não avance para a próxima fase sem passar na verificação da fase atual.
