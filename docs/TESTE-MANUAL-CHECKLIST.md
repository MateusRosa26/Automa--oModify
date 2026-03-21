# Checklist de Teste Manual — Dashboard Modify

> Abra `npm run dev` ou teste na Vercel. Marque cada item conforme testar.

## 1. Autenticação

- [ ] Login com email/senha → redireciona para `/dashboard`
- [ ] Acessar `/dashboard` sem login → redireciona para `/auth/login`
- [ ] Auth callback com código inválido → redireciona para `/auth/login?error=auth_failed`
- [ ] Logout (sidebar) → redireciona para login, mostra toast de erro se falhar

## 2. Sidebar / Navegação

- [ ] Desktop: sidebar icon-rail (w-14) expande no hover (w-56)
- [ ] Desktop: link "Settings" NÃO aparece
- [ ] Desktop: links Marca e Usuários aparecem para admin
- [ ] Mobile: botão hamburger visível (canto superior esquerdo)
- [ ] Mobile: clicar hamburger → sidebar overlay abre
- [ ] Mobile: clicar em um link → sidebar fecha e navega
- [ ] Mobile: clicar no backdrop → sidebar fecha
- [ ] Toggle dark/light mode funciona

## 3. Overview (`/dashboard`)

- [ ] KPIs carregam (Posts, Engagement, Alcance, Pendentes)
- [ ] Meta Ads card aparece (gasto, cliques, impressões, conversões) ou "Sem dados"
- [ ] Metas do mês aparecem com progresso circular (se meta definida)
- [ ] Chart de engagement renderiza (ou estado vazio)
- [ ] Pipeline status mostra geradas/aprovadas/publicadas
- [ ] Quick actions funcionam (links para pages corretas)
- [ ] Posts futuros listados
- [ ] Atividade recente com nomes de usuários

## 4. Calendário (`/dashboard/calendar`)

- [ ] Visualização mês/semana toggle funciona
- [ ] Filtros (status, plataforma, atribuído) filtram posts
- [ ] Clicar em dia → abre modal "Criar Post"
- [ ] Criar post com título + plataforma → post aparece no dia
- [ ] **Editar post** → clicar "Editar" (ícone lápis) → modal com dados pré-preenchidos
- [ ] Editar título/status/data → salvar → dados atualizados
- [ ] Avançar status (idea → draft → approved → published) → funciona sequencialmente
- [ ] Tentar pular status (idea → published) → erro "Transição inválida"
- [ ] Deletar post → confirmação → post removido

## 5. Ideias (`/dashboard/ideas`)

- [ ] Página carrega com até 20 ideias
- [ ] Contador mostra "X de Y ideias"
- [ ] **Busca textual** → digitar no campo filtra por título/descrição
- [ ] Filtros de status e origem funcionam
- [ ] Busca + filtros combinam corretamente
- [ ] **Carregar mais** → botão aparece se >20 ideias → carrega próximas 20
- [ ] Criar nova ideia → modal → preencher → ideia aparece na lista
- [ ] Expandir ideia → mostra descrição, referências, comentários
- [ ] Avançar status (idea → em desenvolvimento → pronta)
- [ ] Promover ideia pronta → cria post no calendário
- [ ] **Adicionar comentário** → texto aparece com nome do usuário
- [ ] **Deletar comentário** (próprio) → X aparece, clica → remove
- [ ] **Deletar ideia** → botão "Excluir" (vermelho) → confirma → remove

## 6. Metas (`/dashboard/goals`)

- [ ] Formulário de meta mensal abre
- [ ] **Validação** → tentar salvar sem nenhuma meta → toast "Defina pelo menos uma meta"
- [ ] Salvar com 1+ meta → toast de sucesso
- [ ] Metas históricas aparecem abaixo

## 7. Conteúdo Gerado (`/dashboard/content`)

- [ ] Filtro padrão = "Pendente" (rejeitadas NÃO aparecem por padrão)
- [ ] Mudar filtro para "Todos" → mostra todas incluindo rejeitadas
- [ ] Mudar filtro para "Reprovado" → mostra só rejeitadas
- [ ] Filtro de canal (Instagram/TikTok) funciona
- [ ] **Aprovar ideia** → botão verde → toast "aprovada e promovida" → post no calendário
- [ ] **Reprovar ideia** → botão vermelho → modal feedback → selecionar motivos → toast "reprovada"
- [ ] Ideia rejeitada mostra badges de motivo (mesmo collapsed)
- [ ] Ideia rejeitada mostra "Iteração N" se iterada
- [ ] **Deletar ideia rejeitada** → botão "Excluir" → confirma → removida permanentemente
- [ ] **Reprovar novamente** → botão em rejeitada → novo feedback
- [ ] **Criar novo ciclo** → botão "Novo Ciclo" → modal com datas e meta opcional → cria
- [ ] Performance form → expandir em ideia aprovada → salvar métricas → toast sucesso

## 8. Ads (`/dashboard/ads`)

- [ ] Cards de resumo (gasto, cliques, impressões, conversões)
- [ ] Campanhas listadas com métricas
- [ ] Expandir campanha → gráfico aparece

## 9. Marca (`/dashboard/brand`)

- [ ] 11 campos do formulário renderizam
- [ ] Editar campo → salvar → toast "Marca atualizada"
- [ ] **Erro no save** → toast de erro (testar desconectando internet momentaneamente)

## 10. Referências (`/dashboard/references`)

- [ ] Página carrega com até 20 referências
- [ ] **Busca textual** → filtra por descrição/tags/URL/pilar
- [ ] Filtro por tipo (visual/copy/conceito) funciona
- [ ] **Carregar mais** → botão aparece se >20 refs → carrega próximas 20
- [ ] Criar referência → modal → preencher → aparece na lista
- [ ] **Editar referência** → ícone lápis → modal pré-preenchido → salvar
- [ ] Toggle ativo/inativo → referência fica com opacidade reduzida
- [ ] Deletar referência → confirmação → removida

## 11. Usuários (`/dashboard/users`) — Admin only

- [ ] Tabela de usuários com nome, papel, WhatsApp
- [ ] Editar papel de outro usuário
- [ ] Editar WhatsApp
- [ ] **Audit log paginado** → mostra "X de Y" → "Carregar mais" funciona
- [ ] Não-admin redireciona para `/dashboard`

## 12. Error Handling Global

- [ ] Qualquer form: erro de rede → toast de erro (não 500 silencioso)
- [ ] Error boundary (`/dashboard/error.tsx`) → renderiza se page crashar
- [ ] Loading skeleton (`/dashboard/loading.tsx`) → aparece durante carregamento
