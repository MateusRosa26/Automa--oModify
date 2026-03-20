# Guia Passo a Passo — Criando os 4 Workflows no n8n

> Abra `modify.app.n8n.cloud` no navegador e siga cada seção na ordem.
>
> Baseado na documentação oficial do n8n (março 2026).

---

## ETAPA 0 — Pré-requisitos e Credenciais

### 0.1 — Criar credencial Google Calendar OAuth2

> Necessário para Workflows 1 e 2. Faça PRIMEIRO.

**Parte A — No Google Cloud Console (console.cloud.google.com):**

1. Faça login com a conta Google que tem o calendário
2. No menu superior, clique no dropdown de projeto → `New Project`
3. Nome: `n8n Calendar Sync` → clique `Create`
4. Com o projeto selecionado, vá em `APIs & Services` → `Library`
5. Busque **"Google Calendar API"** → clique nele → clique `Enable`
6. Vá em `APIs & Services` → `Credentials`
7. Clique `+ CREATE CREDENTIALS` → `OAuth client ID`
8. Se pedir, configure a **OAuth consent screen** primeiro:
   - User Type: `External` → `Create`
   - App name: `n8n Calendar Sync`
   - User support email: seu email
   - Developer contact: seu email
   - Clique `Save and Continue` em todas as telas até finalizar
9. Volte em `Credentials` → `+ CREATE CREDENTIALS` → `OAuth client ID`
10. Application type: **`Web application`**
11. Name: `n8n Calendar Sync`
12. Em **Authorized redirect URIs**, clique `+ ADD URI` e cole:
    ```
    https://modify.app.n8n.cloud/rest/oauth2-credential/callback
    ```
13. Clique `Create`
14. **Copie e guarde** o `Client ID` e `Client Secret` que aparecem no popup

**Parte B — No n8n (modify.app.n8n.cloud):**

1. Na tela principal, procure o **botão laranja** no canto superior
2. Clique na **setinha dropdown** ao lado do botão → selecione **`Credential`**
   - Alternativa: se você ver abas no topo da página (Workflows | Credentials), clique na aba **Credentials** e depois no botão de criar
3. Busque **`Google Calendar OAuth2 API`** e selecione
4. Preencha:
   - **Client ID**: cole o valor do Google
   - **Client Secret**: cole o valor do Google
5. Clique no botão **`Sign in with Google`** (botão azul no topo do formulário)
6. Autorize com a conta Google do calendário
7. Confirme que aparece **"Connected"** com o email
8. Clique **`Save`**

### 0.2 — Anotar informações necessárias

Preencha esta tabela antes de começar — vai usar estes valores nos workflows:

| Informação | Onde encontrar | Seu valor |
|---|---|---|
| Meta Ads Access Token | developers.facebook.com → Tools → Access Token | `___________` |
| Meta Ads Account ID | Facebook Business Manager → conta de anúncios | `act_________` |
| Google Calendar ID | Google Calendar → Configurações do calendário → "ID da agenda" | `___________` |
| Admin User UUID | Supabase SQL: `SELECT id FROM public.users WHERE role = 'admin' LIMIT 1;` | `___________` |
| Resend API Key | resend.com → API Keys | `___________` |
| Resend From Email | Email do domínio verificado no Resend | `___________` |
| WhatsApp API Token | Meta Business → WhatsApp → API Setup | `___________` |
| WhatsApp Phone ID | Meta Business → WhatsApp → Phone Numbers | `___________` |

> Os valores do Supabase (URL e service role key) já estão preenchidos nos códigos abaixo.

---

## Referência rápida — Como fazer coisas no n8n

Antes de começar os workflows, leia estas referências curtas:

### Como criar um workflow
1. Na tela principal, clique no botão **`+ Add workflow`** (ou no botão laranja → `Workflow`)
2. O editor de canvas abre com um nó vazio
3. Para **renomear**: clique no nome "My workflow" no topo da tela e digite o novo nome

### Como adicionar um nó
1. Clique no **`+`** que aparece à direita do último nó, ou
2. Pressione a tecla **`N`** no teclado para abrir o painel de nós
3. Busque o nome do nó desejado na barra de pesquisa
4. Clique no nó para adicioná-lo ao canvas

### Como configurar um nó
1. Clique duas vezes no nó no canvas (ou clique uma vez para abrir o painel lateral)
2. O painel de configuração tem duas abas: **Parameters** (configuração principal) e **Settings** (opções avançadas)
3. Preencha os campos conforme as instruções de cada passo

### Como renomear um nó
1. Abra o nó (clique duplo)
2. Clique no **nome do nó** no topo do painel (ex: "HTTP Request")
3. Digite o novo nome e pressione Enter

### Como conectar nós em paralelo
1. Passe o mouse sobre a **bolinha de saída** (lado direito) de um nó
2. Arraste até a **bolinha de entrada** (lado esquerdo) do nó de destino
3. Repita para conectar múltiplos nós ao mesmo nó de origem

### Como configurar o HTTP Request node
1. **Method**: dropdown no topo — escolha GET, POST, PATCH, etc.
2. **URL**: campo de texto — pode usar expressões `{{ }}`
3. **Send Query Parameters**: toggle/checkbox — ative para adicionar parâmetros de query
   - Clique **`Add Parameter`** para adicionar Name/Value
   - Para valores dinâmicos, clique no campo Value e selecione **Expression** (em vez de Fixed)
4. **Send Headers**: toggle — ative para adicionar headers
   - Clique **`Add Header`** para adicionar Name/Value
5. **Send Body**: toggle — ative para enviar corpo da requisição
   - **Body Content Type**: selecione `JSON`
   - **Specify Body**: selecione `Using JSON`
   - Cole o JSON no campo que aparece
   - Para valores dinâmicos, use expressões `{{ }}`

### Como configurar o Code node
1. **Language**: já vem como JavaScript (mantenha)
2. **Mode**:
   - `Run Once for Each Item` (padrão) — executa o código para cada item
   - `Run Once for All Items` — executa uma vez só, com todos os items disponíveis
3. Cole o código JavaScript na área de edição
4. Para testar: clique em **`Execute Node`** (botão no canto inferior do nó)

---

## WORKFLOW 3 — Meta Ads Daily Poll

> Busca métricas da Meta Ads API todo dia à meia-noite e salva no Supabase.

### Passo 1: Criar o workflow

1. Clique `+ Add workflow`
2. Clique no nome "My workflow" no topo → renomeie para: **`[3] Meta Ads Daily Poll`**

### Passo 2: Schedule Trigger

1. O canvas já mostra um nó inicial — clique nele e busque **`Schedule Trigger`**
2. Clique no nó para configurar. Em **Parameters**:
   - **Trigger Interval**: selecione `Days`
   - **Days Between Triggers**: `1`
   - **Trigger at Hour**: `12am` (meia-noite) — ou selecione `0` se o campo for numérico
   - **Trigger at Minute**: `0`
3. Clique na aba **Settings**:
   - **Timezone**: digite `America/Sao_Paulo` e selecione

### Passo 3: Config (nó Code)

1. Clique no `+` à direita do Schedule Trigger → busque **`Code`** → selecione
2. Renomeie o nó para **`Config`**
3. Language: JavaScript (padrão), Mode: `Run Once for Each Item` (padrão)
4. Apague o código existente e cole:

```javascript
return [{
  json: {
    supabaseUrl: 'https://pzvfwhuwekpvfergvumq.supabase.co',
    supabaseKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB6dmZ3aHV3ZWtwdmZlcmd2dW1xIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3MzQwODA0OCwiZXhwIjoyMDg4OTg0MDQ4fQ.RKGLUZDtiaaFNCPUub47GtGLu9bpS41fFhldbT5hy6E',
    metaToken: 'COLE_SEU_META_TOKEN_AQUI',
    metaAccountId: 'act_COLE_SEU_ACCOUNT_ID_AQUI',
  }
}];
```

5. **SUBSTITUA** os dois placeholders pelos seus valores reais da tabela 0.2
6. Clique fora do nó para fechar

### Passo 4: Fetch Active Campaigns (HTTP Request)

1. Clique no `+` à direita do Config → busque **`HTTP Request`** → selecione
2. Renomeie para **`Fetch Active Campaigns`**
3. Configure:
   - **Method**: `GET`
   - **URL**: clique no campo, selecione **Expression**, e cole:
     ```
     https://graph.facebook.com/v19.0/{{ $('Config').item.json.metaAccountId }}/campaigns
     ```
   - Ative **Send Query Parameters** → clique `Add Parameter` 3 vezes:

     | Name | Value (Fixed) |
     |---|---|
     | `fields` | `id,name,status,daily_budget` |
     | `filtering` | `[{"field":"effective_status","operator":"IN","value":["ACTIVE","PAUSED"]}]` |
     | `access_token` | (mude para **Expression**) `{{ $('Config').item.json.metaToken }}` |

### Passo 5: Split Campaigns (Code)

1. `+` → **`Code`** → renomeie para **`Split Campaigns`**
2. Cole:

```javascript
const items = $input.item.json.data ?? [];
return items.map(c => ({ json: c }));
```

### Passo 6: Fetch Campaign Insights (HTTP Request)

1. `+` → **`HTTP Request`** → renomeie para **`Fetch Campaign Insights`**
2. Configure:
   - **Method**: `GET`
   - **URL** (Expression):
     ```
     https://graph.facebook.com/v19.0/{{ $json.id }}/insights
     ```
   - Ative **Send Query Parameters** → `Add Parameter` 3 vezes:

     | Name | Value |
     |---|---|
     | `fields` | `spend,reach,impressions,clicks,actions,cpm,cpc` (Fixed) |
     | `date_preset` | `yesterday` (Fixed) |
     | `access_token` | (Expression) `{{ $('Config').item.json.metaToken }}` |

### Passo 7: Prepare Payload (Code)

1. `+` → **`Code`** → renomeie para **`Prepare Payload`**
2. Cole:

```javascript
const campaign = $('Split Campaigns').item.json;
const insights = $input.item.json.data?.[0] ?? {};
const actions = insights.actions ?? [];
const conversions = actions
  .filter(a => a.action_type === 'purchase' || a.action_type === 'lead')
  .reduce((sum, a) => sum + parseInt(a.value ?? '0'), 0);

const today = new Date();
today.setDate(today.getDate() - 1);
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
    fetched_at: new Date().toISOString(),
  }
};
```

### Passo 8: Upsert Snapshot (HTTP Request)

1. `+` → **`HTTP Request`** → renomeie para **`Upsert Snapshot`**
2. Configure:
   - **Method**: `POST`
   - **URL** (Expression):
     ```
     {{ $('Config').item.json.supabaseUrl }}/rest/v1/meta_campaign_snapshots
     ```
   - Ative **Send Headers** → `Add Header` 4 vezes:

     | Name | Value (use Expression para os 2 primeiros) |
     |---|---|
     | `apikey` | (Expression) `{{ $('Config').item.json.supabaseKey }}` |
     | `Authorization` | (Expression) `Bearer {{ $('Config').item.json.supabaseKey }}` |
     | `Content-Type` | (Fixed) `application/json` |
     | `Prefer` | (Fixed) `resolution=merge-duplicates` |

   - Ative **Send Body**:
     - **Body Content Type**: `JSON`
     - **Specify Body**: `Using JSON`
     - No campo JSON, mude para **Expression** e cole:
       ```
       {{ JSON.stringify($json) }}
       ```

### Passo 9: Testar e ativar

1. Clique **`Test Workflow`** (botão no topo central do editor)
2. Verifique se cada nó mostra output verde (sucesso)
   - Se der erro no Fetch Active Campaigns: verifique o token Meta
   - Se não houver campanhas ativas: Split Campaigns retorna vazio (normal)
3. Verifique no Supabase: `Table Editor → meta_campaign_snapshots`
4. Se tudo OK: clique no toggle **`Active`** (canto superior direito) para ativar
5. Clique **`Save`** (Ctrl+S)

> **Importante**: Mudanças no Schedule Trigger só entram em vigor após publicar (ativar) o workflow.

### Diagrama do canvas:

```
[Schedule Trigger] → [Config] → [Fetch Active Campaigns] → [Split Campaigns] → [Fetch Campaign Insights] → [Prepare Payload] → [Upsert Snapshot]
```

---

## WORKFLOW 4 — Daily Report 8AM

> Envia relatório diário às 8h via email (Resend) e WhatsApp para toda a equipe.

### Passo 1: Criar o workflow

1. `+ Add workflow` → renomeie para **`[4] Daily Report 8AM`**

### Passo 2: Schedule Trigger

1. Selecione **Schedule Trigger** no nó inicial
2. Configure:
   - **Trigger Interval**: `Days`
   - **Days Between Triggers**: `1`
   - **Trigger at Hour**: `8am` (ou `8`)
   - **Trigger at Minute**: `0`
3. **Settings** → **Timezone**: `America/Sao_Paulo`

### Passo 3: Config (Code)

1. `+` → **`Code`** → renomeie para **`Config`**
2. Cole (substitua os placeholders):

```javascript
return [{
  json: {
    supabaseUrl: 'https://pzvfwhuwekpvfergvumq.supabase.co',
    supabaseKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB6dmZ3aHV3ZWtwdmZlcmd2dW1xIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3MzQwODA0OCwiZXhwIjoyMDg4OTg0MDQ4fQ.RKGLUZDtiaaFNCPUub47GtGLu9bpS41fFhldbT5hy6E',
    resendKey: 'COLE_SUA_RESEND_API_KEY',
    resendFrom: 'COLE_SEU_EMAIL@seudominio.com',
    whatsappToken: 'COLE_SEU_WHATSAPP_TOKEN',
    whatsappPhoneId: 'COLE_SEU_PHONE_NUMBER_ID',
  }
}];
```

### Passo 4: Fetch Snapshots Yesterday (HTTP Request)

1. `+` → **`HTTP Request`** → renomeie para **`Fetch Snapshots Yesterday`**
2. Configure:
   - **Method**: `GET`
   - **URL** (Expression): `{{ $('Config').item.json.supabaseUrl }}/rest/v1/meta_campaign_snapshots`
   - Ative **Send Headers** → `Add Header` 2 vezes:

     | Name | Value (Expression) |
     |---|---|
     | `apikey` | `{{ $('Config').item.json.supabaseKey }}` |
     | `Authorization` | `Bearer {{ $('Config').item.json.supabaseKey }}` |

   - Ative **Send Query Parameters** → `Add Parameter` 3 vezes:

     | Name | Value |
     |---|---|
     | `date` | (Expression) `eq.{{ $now.minus({days: 1}).toFormat('yyyy-MM-dd') }}` |
     | `select` | (Fixed) `campaign_name,spend,reach,clicks,conversions,cpm,cpc` |
     | `order` | (Fixed) `spend.desc` |

### Passo 5: Fetch Snapshots Day Before (HTTP Request) — EM PARALELO

> Este nó sai do Config em paralelo ao anterior.

1. Volte ao nó **Config** no canvas
2. Arraste a **bolinha de saída** (lado direito do Config) até um espaço vazio → busque **`HTTP Request`**
3. Renomeie para **`Fetch Snapshots Day Before`**
4. Mesma configuração do Passo 4, exceto:
   - Query param `date`: (Expression) `eq.{{ $now.minus({days: 2}).toFormat('yyyy-MM-dd') }}`
   - **Remova** o query param `order`

### Passo 6: Fetch Users (HTTP Request) — EM PARALELO

1. Arraste outra conexão do nó **Config** → busque **`HTTP Request`**
2. Renomeie para **`Fetch Users`**
3. Configure:
   - **Method**: `GET`
   - **URL** (Expression): `{{ $('Config').item.json.supabaseUrl }}/rest/v1/users`
   - **Headers**: mesmos 2 (apikey + Authorization) do Passo 4
   - **Query Parameters** → 1 parâmetro:
     - `select` → (Fixed) `name,email,whatsapp`

### Passo 7: Build Report (Code)

1. Adicione nó **`Code`** no canvas → renomeie para **`Build Report`**
2. **Conecte os 3 nós anteriores a este nó**:
   - Arraste a saída do `Fetch Snapshots Yesterday` → entrada do `Build Report`
   - Arraste a saída do `Fetch Snapshots Day Before` → entrada do `Build Report`
   - Arraste a saída do `Fetch Users` → entrada do `Build Report`
3. **IMPORTANTE**: Mude o **Mode** para **`Run Once for All Items`**
4. Cole:

```javascript
const today = $('Fetch Snapshots Yesterday').all();
const yesterday = $('Fetch Snapshots Day Before').all();

const totalSpend = today.reduce((s, i) => s + (i.json.spend ?? 0), 0);
const totalClicks = today.reduce((s, i) => s + (i.json.clicks ?? 0), 0);
const totalConversions = today.reduce((s, i) => s + (i.json.conversions ?? 0), 0);

const prevSpend = yesterday.reduce((s, i) => s + (i.json.spend ?? 0), 0);
const spendDiff = prevSpend > 0
  ? ((totalSpend - prevSpend) / prevSpend * 100).toFixed(1)
  : 'N/A';

const date = $now.minus({days: 1}).toFormat('dd/MM/yyyy');

const campaignLines = today.map(i =>
  `• ${i.json.campaign_name}: R$${i.json.spend.toFixed(2)} | ${i.json.clicks} cliques | ${i.json.conversions} conv.`
).join('\n');

const emailHtml = `
<h2>Relatório Meta Ads — ${date}</h2>
<table>
  <tr><td><b>Gasto total:</b></td><td>R$ ${totalSpend.toFixed(2)} (${spendDiff}% vs dia anterior)</td></tr>
  <tr><td><b>Cliques:</b></td><td>${totalClicks}</td></tr>
  <tr><td><b>Conversões:</b></td><td>${totalConversions}</td></tr>
</table>
<h3>Por campanha:</h3>
<pre>${campaignLines}</pre>
`;

const whatsappText = `📊 *Relatório Meta Ads — ${date}*\n\n💰 Gasto: R$${totalSpend.toFixed(2)} (${spendDiff}%)\n👆 Cliques: ${totalClicks}\n✅ Conversões: ${totalConversions}\n\n${campaignLines}`;

return [{ json: { emailHtml, whatsappText, date } }];
```

### Passo 8: Extract Emails (Code)

1. `+` saindo do Build Report → **`Code`** → renomeie para **`Extract Emails`**
2. Mode: `Run Once for All Items`
3. Cole:

```javascript
const users = $('Fetch Users').all();
const emails = users.map(u => u.json.email).filter(Boolean);
return [{ json: { emails } }];
```

### Passo 9: Send Email via Resend (HTTP Request)

1. `+` → **`HTTP Request`** → renomeie para **`Send Email (Resend)`**
2. Configure:
   - **Method**: `POST`
   - **URL**: `https://api.resend.com/emails` (Fixed)
   - **Send Headers** → 2 headers:

     | Name | Value |
     |---|---|
     | `Authorization` | (Expression) `Bearer {{ $('Config').item.json.resendKey }}` |
     | `Content-Type` | (Fixed) `application/json` |

   - **Send Body** → Body Content Type: `JSON` → Specify Body: `Using JSON`
   - No campo JSON, mude para **Expression** e cole:
     ```
     {
       "from": "{{ $('Config').item.json.resendFrom }}",
       "to": {{ JSON.stringify($('Extract Emails').item.json.emails) }},
       "subject": "📊 Relatório Meta Ads — {{ $('Build Report').item.json.date }}",
       "html": {{ JSON.stringify($('Build Report').item.json.emailHtml) }}
     }
     ```

3. Na aba **Settings** do nó:
   - Ative **Retry On Fail**
   - **Max Tries**: `3`
   - **Wait Between Tries (ms)**: `300000` (5 minutos)

### Passo 10: Filter WhatsApp Users (Code) — EM PARALELO ao email

1. Volte ao nó **Build Report** → arraste nova conexão → **`Code`**
2. Renomeie para **`Filter WhatsApp Users`**
3. Mode: `Run Once for All Items`
4. Cole:

```javascript
const users = $('Fetch Users').all();
const withWhatsapp = users.filter(u => u.json.whatsapp);
return withWhatsapp.map(u => ({
  json: { name: u.json.name, whatsapp: u.json.whatsapp }
}));
```

### Passo 11: Send WhatsApp (HTTP Request)

1. `+` → **`HTTP Request`** → renomeie para **`Send WhatsApp`**
2. Configure:
   - **Method**: `POST`
   - **URL** (Expression): `https://graph.facebook.com/v19.0/{{ $('Config').item.json.whatsappPhoneId }}/messages`
   - **Send Headers** → 2 headers:

     | Name | Value |
     |---|---|
     | `Authorization` | (Expression) `Bearer {{ $('Config').item.json.whatsappToken }}` |
     | `Content-Type` | (Fixed) `application/json` |

   - **Send Body** → JSON (Expression):
     ```
     {
       "messaging_product": "whatsapp",
       "to": "{{ $json.whatsapp }}",
       "type": "text",
       "text": {
         "body": {{ JSON.stringify($('Build Report').item.json.whatsappText) }}
       }
     }
     ```

3. **Settings**: Retry On Fail = on, Max Tries = 3, Wait = 300000

### Passo 12: Testar e ativar

1. `Test Workflow` → verificar email e WhatsApp
2. Toggle `Active` → `Save`

### Diagrama:

```
                                         ┌→ [Extract Emails] → [Send Email (Resend)]
[Schedule] → [Config] ─┬→ [Fetch Yesterday]   ─┐
                        ├→ [Fetch Day Before]   ├→ [Build Report] ─┤
                        └→ [Fetch Users]        ─┘                 └→ [Filter WhatsApp] → [Send WhatsApp]
```

---

## WORKFLOW 2 — Dashboard → Google Calendar

> Quando um post é criado/editado no dashboard, sincroniza para o Google Calendar.

### Pré-requisito: Habilitar Realtime no Supabase

No **Supabase SQL Editor**, execute:
```sql
ALTER PUBLICATION supabase_realtime ADD TABLE posts;
```

### Passo 1: Criar o workflow

1. `+ Add workflow` → renomeie para **`[2] Dashboard → Google Calendar`**

### Passo 2: Webhook Trigger

1. No nó inicial, busque **`Webhook`** e selecione
2. Configure:
   - **HTTP Method**: `POST`
   - **Path**: `posts-sync`
3. No topo do painel do nó, você verá **`Test URL`** e **`Production URL`**
4. Clique em **`Production URL`** para ver a URL de produção
5. **COPIE essa URL** (algo como `https://modify.app.n8n.cloud/webhook/posts-sync`)
6. Guarde — vai usar no Passo 9

> A Production URL só funciona quando o workflow está **ativo** (publicado).

### Passo 3: Config (Code)

1. `+` → **`Code`** → renomeie para **`Config`**
2. Cole (substitua o Calendar ID):

```javascript
return [{
  json: {
    supabaseUrl: 'https://pzvfwhuwekpvfergvumq.supabase.co',
    supabaseKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB6dmZ3aHV3ZWtwdmZlcmd2dW1xIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3MzQwODA0OCwiZXhwIjoyMDg4OTg0MDQ4fQ.RKGLUZDtiaaFNCPUub47GtGLu9bpS41fFhldbT5hy6E',
    googleCalendarId: 'COLE_SEU_GOOGLE_CALENDAR_ID',
  }
}];
```

### Passo 4: Is Dashboard Source? (IF)

1. `+` → busque **`IF`** → selecione
2. Renomeie para **`Is Dashboard Source?`**
3. Configure a condição:
   - **Value 1**: clique, selecione **Expression**, cole:
     ```
     {{ $('Webhook').item.json.body.record.sync_source }}
     ```
   - **Operation**: `is equal to`
   - **Value 2**: ` ` (Fixed)

### Passo 5: Has Google Event ID? (IF)

1. Na saída **true** (verde, lado de cima) do nó anterior → `+` → **`IF`**
2. Renomeie para **`Has Google Event ID?`**
3. Configure:
   - **Value 1** (Expression): `{{ $('Webhook').item.json.body.record.google_event_id }}`
   - **Operation**: `is not empty`

### Passo 6: Create Event (saída FALSE — nó Google Calendar)

1. Na saída **false** (vermelha, lado de baixo) do "Has Google Event ID?" → `+`
2. Busque **`Google Calendar`** → selecione
3. Renomeie para **`Create Event`**
4. Configure:
   - **Credential**: selecione a credencial OAuth2 criada na Etapa 0
     - Se não aparece, clique em **`Create New Credential`** e siga o processo da Etapa 0
   - **Resource**: `Event`
   - **Operation**: `Create`
   - **Calendar**: selecione seu calendário ou cole o Calendar ID
   - **Start** (Expression): `{{ $('Webhook').item.json.body.record.scheduled_at }}`
   - **End** (Expression): `{{ DateTime.fromISO($('Webhook').item.json.body.record.scheduled_at).plus({hours: 1}).toISO() }}`
   - Expanda **Additional Fields**:
     - **Summary** (Expression): `{{ $('Webhook').item.json.body.record.title }}`
     - **Description** (Expression): `Status: {{ $('Webhook').item.json.body.record.status }}`

### Passo 7: Save Event ID to Supabase (HTTP Request)

1. `+` saindo do Create Event → **`HTTP Request`**
2. Renomeie para **`Save Event ID to Supabase`**
3. Configure:
   - **Method**: `PATCH`
   - **URL** (Expression):
     ```
     {{ $('Config').item.json.supabaseUrl }}/rest/v1/posts?id=eq.{{ $('Webhook').item.json.body.record.id }}
     ```
   - **Send Headers** → 3 headers:

     | Name | Value |
     |---|---|
     | `apikey` | (Expression) `{{ $('Config').item.json.supabaseKey }}` |
     | `Authorization` | (Expression) `Bearer {{ $('Config').item.json.supabaseKey }}` |
     | `Content-Type` | (Fixed) `application/json` |

   - **Send Body** → JSON (Expression):
     ```
     { "google_event_id": "{{ $('Create Event').item.json.id }}" }
     ```

### Passo 8: Update Event (saída TRUE — nó Google Calendar)

1. Volte ao nó "Has Google Event ID?" → na saída **true** (verde) → `+`
2. Busque **`Google Calendar`** → selecione
3. Renomeie para **`Update Event`**
4. Configure:
   - **Credential**: mesma credencial OAuth2
   - **Resource**: `Event`
   - **Operation**: `Update`
   - **Calendar**: mesmo calendário
   - **Event ID** (Expression): `{{ $('Webhook').item.json.body.record.google_event_id }}`
   - **Update Fields**:
     - **Start** (Expression): `{{ $('Webhook').item.json.body.record.scheduled_at }}`
     - **End** (Expression): `{{ DateTime.fromISO($('Webhook').item.json.body.record.scheduled_at).plus({hours: 1}).toISO() }}`
     - **Summary** (Expression): `{{ $('Webhook').item.json.body.record.title }}`

### Passo 9: Configurar Supabase Database Webhook

**No Supabase Dashboard:**

1. Vá em `Database` → `Webhooks` (no menu lateral)
2. Clique `Create a new hook`
3. Configure:
   - **Name**: `posts_dashboard_sync`
   - **Table**: `posts`
   - **Events**: marque **`INSERT`** e **`UPDATE`**
   - **Type**: `HTTP Request`
   - **Method**: `POST`
   - **URL**: cole a **Production URL** copiada no Passo 2
   - **HTTP Headers**: adicione:
     - Name: `Content-Type` → Value: `application/json`
4. Clique `Create`

### Passo 10: Ativar e testar

1. **PRIMEIRO**: Ative o workflow (toggle `Active`) — webhooks de produção só funcionam com workflow ativo
2. `Save`
3. No dashboard do app, crie um novo post com data agendada
4. Verifique no Google Calendar: evento deve aparecer
5. No Supabase: `SELECT title, google_event_id FROM public.posts WHERE google_event_id IS NOT NULL;`

### Diagrama:

```
                                                     TRUE → [Update Event]
[Webhook] → [Config] → [Is Dashboard Source?] ─TRUE→ [Has Event ID?] ─┤
                              │                                        FALSE → [Create Event] → [Save Event ID]
                              FALSE → (fim)
```

---

## WORKFLOW 1 — Google Calendar → Dashboard

> Quando um evento é criado/editado no Google Calendar, sincroniza para o Supabase.

### Passo 1: Criar o workflow

1. `+ Add workflow` → renomeie para **`[1] Google Calendar → Dashboard`**

### Passo 2: Google Calendar Trigger

1. No nó inicial, busque **`Google Calendar Trigger`** → selecione
2. Configure:
   - **Credential**: selecione a credencial OAuth2 criada na Etapa 0
   - **Poll Times**: selecione `Every Minute`
   - **Calendar**: selecione ou cole seu Calendar ID
   - **Trigger On**: `Event Created or Updated`

### Passo 3: Config (Code)

1. `+` → **`Code`** → renomeie para **`Config`**
2. Cole (substitua os placeholders):

```javascript
return [{
  json: {
    supabaseUrl: 'https://pzvfwhuwekpvfergvumq.supabase.co',
    supabaseKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB6dmZ3aHV3ZWtwdmZlcmd2dW1xIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3MzQwODA0OCwiZXhwIjoyMDg4OTg0MDQ4fQ.RKGLUZDtiaaFNCPUub47GtGLu9bpS41fFhldbT5hy6E',
    adminUserId: 'COLE_O_UUID_DO_ADMIN_AQUI',
  }
}];
```

> Para encontrar o UUID do admin, execute no Supabase SQL Editor:
> `SELECT id FROM public.users WHERE role = 'admin' LIMIT 1;`

### Passo 4: Check Existing Post (HTTP Request)

1. `+` → **`HTTP Request`** → renomeie para **`Check Existing Post`**
2. Configure:
   - **Method**: `GET`
   - **URL** (Expression): `{{ $('Config').item.json.supabaseUrl }}/rest/v1/posts`
   - **Send Headers** → 2 headers (Expression):
     - `apikey` → `{{ $('Config').item.json.supabaseKey }}`
     - `Authorization` → `Bearer {{ $('Config').item.json.supabaseKey }}`
   - **Send Query Parameters** → 2 parâmetros:
     - `google_event_id` → (Expression) `eq.{{ $('Google Calendar Trigger').item.json.id }}`
     - `select` → (Fixed) `id,sync_source`

### Passo 5: Post Exists? (IF)

1. `+` → **`IF`** → renomeie para **`Post Exists?`**
2. Configure:
   - **Value 1** (Expression): `{{ $json.length }}`
   - **Operation**: `is greater than`
   - **Value 2**: `0` (Fixed, tipo Number)

### Passo 6: Source is Google? (IF) — saída TRUE

1. Saída **true** → `+` → **`IF`** → renomeie para **`Source is Google?`**
2. Configure:
   - **Value 1** (Expression): `{{ $('Check Existing Post').item.json[0].sync_source }}`
   - **Operation**: `is equal to`
   - **Value 2**: `google` (Fixed)

### Passo 7: Update Post in Supabase (HTTP Request) — saída TRUE de "Source is Google?"

1. Saída **true** → `+` → **`HTTP Request`** → renomeie para **`Update Post in Supabase`**
2. Configure:
   - **Method**: `PATCH`
   - **URL** (Expression):
     ```
     {{ $('Config').item.json.supabaseUrl }}/rest/v1/posts?google_event_id=eq.{{ $('Google Calendar Trigger').item.json.id }}
     ```
   - **Send Headers** → 3 headers: apikey + Authorization + Content-Type (mesmo padrão)
   - **Send Body** → JSON (Expression):
     ```
     {
       "title": {{ JSON.stringify($('Google Calendar Trigger').item.json.summary ?? 'Sem título') }},
       "scheduled_at": "{{ $('Google Calendar Trigger').item.json.start?.dateTime ?? $('Google Calendar Trigger').item.json.start?.date }}",
       "sync_source": "google"
     }
     ```

### Passo 8: Stop — Loop Prevention — saída FALSE de "Source is Google?"

1. Saída **false** → `+` → busque **`No Operation, do nothing`** → selecione
2. Renomeie para **`Stop (Loop Prevention)`**

> Este nó serve como documentação visual: se o post veio do dashboard, não sincronizamos de volta (evita loop infinito).

### Passo 9: Create Post in Supabase (HTTP Request) — saída FALSE de "Post Exists?"

1. Volte ao nó **"Post Exists?"** → saída **false** (vermelha) → `+`
2. **`HTTP Request`** → renomeie para **`Create Post in Supabase`**
3. Configure:
   - **Method**: `POST`
   - **URL** (Expression): `{{ $('Config').item.json.supabaseUrl }}/rest/v1/posts`
   - **Send Headers** → 4 headers:
     - `apikey` → (Expression) `{{ $('Config').item.json.supabaseKey }}`
     - `Authorization` → (Expression) `Bearer {{ $('Config').item.json.supabaseKey }}`
     - `Content-Type` → (Fixed) `application/json`
     - `Prefer` → (Fixed) `return=representation`
   - **Send Body** → JSON (Expression):
     ```
     {
       "title": {{ JSON.stringify($('Google Calendar Trigger').item.json.summary ?? 'Sem título') }},
       "platforms": [],
       "status": "draft",
       "scheduled_at": "{{ $('Google Calendar Trigger').item.json.start?.dateTime ?? $('Google Calendar Trigger').item.json.start?.date }}",
       "google_event_id": "{{ $('Google Calendar Trigger').item.json.id }}",
       "sync_source": "google",
       "created_by": "{{ $('Config').item.json.adminUserId }}"
     }
     ```

### Passo 10: Ativar e testar

1. Toggle **`Active`** → `Save`
2. Crie um evento no Google Calendar
3. Aguarde ~1 minuto
4. No Supabase: `SELECT title, sync_source, google_event_id FROM public.posts WHERE sync_source = 'google' ORDER BY created_at DESC LIMIT 5;`

### Diagrama:

```
                                                                TRUE → [Update Post]
[GCal Trigger] → [Config] → [Check Existing] → [Post Exists?] ─TRUE→ [Source is Google?] ─┤
                                                     │                                     FALSE → [Stop (Loop)]
                                                     FALSE → [Create Post]
```

---

## Teste de Loop Prevention (após ativar Workflows 1 e 2)

1. Crie um post pelo **dashboard** com data agendada
2. Espere ~1 min → verifique no **Google Calendar** se o evento apareceu (Workflow 2)
3. Espere mais ~1 min → verifique no Supabase que o total de posts **NÃO aumentou**
4. Nos logs do n8n (aba **Executions**), o Workflow 1 deve mostrar que parou no nó "Stop (Loop Prevention)"

---

## Ordem recomendada de ativação

| Ordem | Workflow | Motivo |
|---|---|---|
| 1° | `[3] Meta Ads Daily Poll` | Sem dependências, pode ativar primeiro |
| 2° | `[4] Daily Report 8AM` | Depende do Workflow 3 já ter dados |
| 3° | `[2] Dashboard → Google Calendar` | Ativar ANTES do Workflow 1 |
| 4° | `[1] Google Calendar → Dashboard` | Ativar por último |

---

## Fontes da documentação

- [Schedule Trigger | n8n Docs](https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.scheduletrigger/)
- [HTTP Request node | n8n Docs](https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.httprequest/)
- [Code node | n8n Docs](https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.code/)
- [Webhook node | n8n Docs](https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.webhook/)
- [Google Calendar OAuth2 | n8n Docs](https://docs.n8n.io/integrations/builtin/credentials/google/oauth-single-service/)
- [Create and edit credentials | n8n Docs](https://docs.n8n.io/credentials/add-edit-credentials/)
- [Create workflows | n8n Docs](https://docs.n8n.io/workflows/create/)
