// Combined Agent 1A+1B — single Claude call for metrics + context
const metrics = $('Fetch Metrics 60d').all().map(i => i.json);
const goals = $('Fetch Current Goals').item.json;
const config = $('Config').item.json;
const feedback = $('Load Feedback').item.json.feedbackContext;

const body = {
  model: 'claude-sonnet-4-20250514',
  max_tokens: 3000,
  system: 'Voce e o analista de pesquisa da Modify, marketplace de moda autoral brasileira. Faca DUAS analises em uma resposta:\n\n1) ANALISE DE METRICAS: analise os dados de campanhas Meta Ads. Extraia: period_summary, top_campaigns (max 3), trends (3-5), content_recommendations.\n\n2) CONTEXTO EXTERNO: identifique oportunidades de conteudo baseadas em datas comemorativas e sazonalidade brasileira para o periodo. Inclua: seasonal_context, dates (max 5), trends (max 3), avoid.\n\nConsidere o feedback historico para evitar padroes rejeitados e reforcar os aprovados.\n\nRetorne EXCLUSIVAMENTE JSON valido com: { research: { metrics: {...}, external: {...} } }',
  messages: [{
    role: 'user',
    content: 'Periodo: ' + config.cycleStart + ' a ' + config.cycleEnd + '\n\nMetricas 60d:\n' + JSON.stringify(metrics) + '\n\nMetas:\n' + JSON.stringify(goals) + '\n\nBrand context: ' + config.brandContext + '\n\nFeedback historico:\n' + feedback + '\n\nGere a analise combinada.'
  }]
};

return [{ json: { claudeBody: JSON.stringify(body), anthropicKey: config.anthropicKey } }];
