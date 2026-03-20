# Prompt para executar o MCIS v1 Memory Engine

> Cole este prompt inteiro ao abrir um novo chat do Claude Code neste projeto.

---

Leia os seguintes arquivos na ordem:

1. `docs/superpowers/specs/2026-03-19-mcis-v1-memory-engine-design.md` — spec completo da v1
2. `docs/superpowers/plans/2026-03-19-mcis-v1-memory-engine.md` — plano de implementação com 13 tasks
3. `modify_brand_context.md` — contexto da marca Modify
4. `src/types/database.ts` — tipos atuais do banco
5. `n8n/nodes-v2/02-load-feedback-v2.js` — nó atual de Load Feedback (será reescrito)

Depois de ler, execute o plano task por task seguindo estas regras:

## Regras de execução

1. **Uma task por vez** — complete uma task inteira antes de passar para a próxima
2. **Teste após cada task** — rode `npm run build` após cada task de frontend. Para tasks de banco, verifique via Supabase Management API (`curl -s -X POST "https://api.supabase.com/v1/projects/pzvfwhuwekpvfergvumq/database/query" -H "Authorization: Bearer sbp_5f8a33fa086a011993c8d38b0a1ea4bfc7e21fbc" -H "Content-Type: application/json" -d '{"query": "..."}'`)
3. **Commit após cada task** — não acumule mudanças. Use email `mateus9898@gmail.com` e NÃO use Co-Authored-By
4. **Se algo falhar** — pare, investigue, corrija e teste de novo antes de avançar
5. **Para tasks de n8n** — gere os arquivos JS em `n8n/nodes-v2/`. O operador vai copiar para o n8n manualmente. Verifique via MCP quando ele confirmar (`https://modify.app.n8n.cloud/mcp-server/http` com token Bearer)

## Credenciais disponíveis

- **Supabase Management API**: `Authorization: Bearer sbp_5f8a33fa086a011993c8d38b0a1ea4bfc7e21fbc` | Project: `pzvfwhuwekpvfergvumq`
- **Supabase REST**: URL `https://pzvfwhuwekpvfergvumq.supabase.co` | Service Role Key: `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB6dmZ3aHV3ZWtwdmZlcmd2dW1xIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3MzQwODA0OCwiZXhwIjoyMDg4OTg0MDQ4fQ.RKGLUZDtiaaFNCPUub47GtGLu9bpS41fFhldbT5hy6E`
- **Anthropic API**: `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`
- **fal.ai**: `5db6513e-77a8-4050-858b-594614eba3a0:c8a41af61ef77208e5f3d07247ba3149`
- **n8n MCP**: HTTP MCP em `https://modify.app.n8n.cloud/mcp-server/http` com `Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJiMmRhNzcxZC1kNDgwLTQ1MGItOGNlNS1kOThkNTRlOWRiYjYiLCJpc3MiOiJuOG4iLCJhdWQiOiJtY3Atc2VydmVyLWFwaSIsImp0aSI6ImQwZmM3OWMxLTE3MzctNDcxZS04MDE3LWI3Y2I4ZDFjYTE3OSIsImlhdCI6MTc3Mzc5NjM1NH0.nDOimNy7_YbNg6Pso-srrBB-vZDjfcHG-ptgQvNqs4k`

## Contexto técnico

- **Stack**: Next.js 16 + React 19 + Supabase + n8n Cloud + Claude Sonnet 4 + fal.ai Flux.1 Pro
- **Git**: branch `master`, email `mateus9898@gmail.com`, push requer auth manual do operador
- **n8n Cloud**: `modify.app.n8n.cloud` — workflows são editados via UI, não via API. Gere arquivos JS e o operador cola
- **Vercel**: deploy automático no push para master. Email do committer deve ser `mateus9898@gmail.com`
- **Padrão de prompts**: XML tags (`<brand_guidelines>`, `<output_schema>`, `<constraints>`), contexto no topo, instrução no final
- **Padrão de Code nodes n8n**: `$input.first()` para 1 item, `$input.all()` para múltiplos. Usar `this.helpers.httpRequest` (nunca `fetch()`). Limpar markdown fences do Claude com `.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim()`

## Ordem de execução

```
Task 1:  Migration 007 (DB)           → testar via SQL query
Task 2:  TypeScript types             → testar com npm run build
Task 3:  References server actions    → testar com npm run build
Task 4:  References dashboard page    → testar com npm run build + visual
Task 5:  Edit diffs capture           → testar com npm run build
Task 6:  Instagram link input         → testar com npm run build
Task 7:  Channel tabs UI              → testar com npm run build
Task 8:  Agent Context Builder (n8n)  → gerar arquivo, operador aplica
Task 9:  Multi-channel copy (n8n)     → gerar arquivo, operador aplica
Task 10: Image prompts v2 (n8n)       → gerar arquivo, operador aplica
Task 11: Workflow 8 (n8n)             → gerar arquivo + JSON
Task 12: Integration test             → executar pipeline via MCP
Task 13: Deploy + verify              → push + verificar Vercel
```

Comece pela Task 1. Após cada task, mostre o status:
```
✅ Task N completa — [descrição do que foi feito]
🧪 Teste: [resultado do teste]
📦 Commit: [hash do commit]
→ Próxima: Task N+1
```
