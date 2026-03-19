# MCIS Pipeline — Checklist de Lançamento

## Passo 1: Deploy no Vercel

```bash
git push origin master
```

Depois confirme no painel do Vercel que o deploy foi sucesso.
Verifique que estas páginas funcionam:
- [ ] `/dashboard/content` — mostra as 24 ideas
- [ ] `/dashboard/brand` — mostra o contexto da marca editável
- [ ] `/dashboard/goals` — mostra as metas do mês

---

## Passo 2: Atualizar nó Load Feedback no n8n

No workflow **[6] Biweekly Content Pipeline v3**:
1. Abra o nó **Load Feedback**
2. Substitua o código pelo arquivo `n8n/nodes-v2/02-load-feedback-v2.js`
3. Salve o workflow

Este update faz os agents receberem a performance real dos posts.

---

## Passo 3: Limpar nós órfãos no n8n

No workflow **[6] v3**, delete estes 4 nós que estão desconectados:
- [ ] Call fal.ai
- [ ] Download Image
- [ ] Upload to Storage
- [ ] Save Image Variation

São restos de versões anteriores. Não afetam o pipeline mas poluem o canvas.

---

## Passo 4: Configurar Resend (email de notificação)

1. Acesse [resend.com/domains](https://resend.com/domains)
2. Verifique se tem um domínio configurado
3. Se não tiver, use `onboarding@resend.dev` como remetente de teste
4. No workflow 5 e 6, reconecte o nó de email (estava desconectado)
5. Atualize o `resendFrom` no nó Config de ambos os workflows para o email verificado

---

## Passo 5: Configurar Webhook URL no Vercel

1. Acesse o dashboard do Vercel → Settings → Environment Variables
2. Adicione:
   - `N8N_REGENERATION_WEBHOOK_URL` = URL de produção do Workflow 7

Para encontrar a URL:
1. No n8n, abra o Workflow **[7] Content Regeneration**
2. Clique no nó **Webhook**
3. Copie a **Production URL** (formato: `https://modify.app.n8n.cloud/webhook/content-regenerate`)
4. Cole no Vercel

---

## Passo 6: Publicar Workflows no n8n

### Workflow 5 — Monthly Goals
1. Abra o workflow no n8n
2. Verifique que o schedule está correto: `0 7 1-7 * 1-5` (7h, dias 1-7, seg-sex)
3. Toggle **Active** → ON

### Workflow 6 v3 — Biweekly Pipeline
1. Abra o workflow no n8n
2. Verifique o schedule: `0 6 * * 1` (6h, toda segunda)
3. O Config node verifica se é semana 1 ou 3 internamente
4. Toggle **Active** → ON

### Workflow 7 — Regeneration
1. Abra o workflow no n8n
2. Não tem schedule — é webhook, ativa automaticamente
3. Toggle **Active** → ON
4. Confirme que a Production URL do webhook aparece

---

## Passo 7: Teste completo no dashboard

### 7a. Testar aprovação
1. Acesse `/dashboard/content`
2. Escolha uma idea rank-1 de qualquer dia
3. Clique **"Aprovar e promover"**
4. Confirme que aparece "Promovido para calendário"
5. Verifique em `/dashboard/calendar` se o post aparece

### 7b. Testar métricas de performance
1. Na idea aprovada, clique **"Adicionar métricas"**
2. Preencha dados fictícios (likes: 50, comments: 10, reach: 500, etc.)
3. Clique **"Salvar métricas"**
4. Verifique no Supabase que `post_performance` tem o registro

### 7c. Testar rejeição + regeneração
1. Escolha outra idea rank-1
2. Clique **"Reprovar"**
3. Selecione motivos (ex: "tom errado") e adicione notas
4. Clique **"Reprovar"**
5. Se o Webhook URL está configurado (Passo 5), o Workflow 7 deve executar
6. Verifique no n8n se a execução aparece em Executions
7. A idea deve aparecer com novo conteúdo e `iteration_count: 1`

### 7d. Testar brand context
1. Acesse `/dashboard/brand`
2. Edite algum campo (ex: adicione uma nota em "Notas Adicionais")
3. Clique **"Salvar"**
4. Execute o Workflow 6 manualmente no n8n
5. Verifique que o conteúdo gerado reflete a mudança

---

## Passo 8: Primeiro ciclo real

Quando todos os testes acima passarem:

1. **Limpe os dados de teste**:
   ```sql
   DELETE FROM image_variations;
   DELETE FROM generated_ideas;
   DELETE FROM content_cycles;
   ```

2. **Execute Workflow 5** manualmente → gera metas para o mês
3. **Revise e salve** as metas em `/dashboard/goals`
4. **Execute Workflow 6** manualmente → gera o primeiro ciclo real
5. **Revise o conteúdo** em `/dashboard/content`
6. **Aprove, edite ou reprove** cada idea
7. **Publique** os posts aprovados no Instagram
8. **Registre as métricas** após 24-48h de cada post
9. No próximo ciclo, os agents já terão o feedback

---

## Cronograma sugerido

| Quando | O que |
|--------|-------|
| Agora | Passos 1-6 (setup, ~30 min) |
| Hoje | Passo 7 (testes, ~20 min) |
| Amanhã | Passo 8a-c (primeiro ciclo real) |
| Após publicar | Passo 8d (métricas) |
| Próxima segunda | Primeiro ciclo automático |
