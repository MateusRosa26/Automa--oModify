const review = $input.first().json;
const config = $('Config').item.json;
const iteration = review.iteration + 1;

if (iteration > 2) {
  // Max 2 iteracoes - aprovar com a versao atual
  return [{
    json: review.goals
  }];
}

const items = $('Merge Data').all().map(i => i.json);

const body = {
  model: 'claude-sonnet-4-20250514',
  max_tokens: 4096,
  system: 'Voce e o estrategista de metas mensais da Modify. Analise os dados e proponha metas mensais CORRIGIDAS baseado no feedback do revisor. Retorne EXCLUSIVAMENTE JSON valido com: followers_target, reach_target, engagement_rate_target, post_frequency, strategic_context, content_priorities (3 pilares).',
  messages: [{
    role: 'user',
    content: 'Mes: ' + config.currentMonth + '\n\nDados disponiveis:\n' + JSON.stringify(items) + '\n\nMetas anteriores que foram REJEITADAS:\n' + JSON.stringify(review.goals) + '\n\nFeedback do revisor:\nProblemas: ' + JSON.stringify(review.issues) + '\nSugestoes: ' + JSON.stringify(review.suggestions) + '\nRazao: ' + review.reasoning + '\n\nCorrija as metas baseado no feedback.'
  }]
};

return [{
  json: {
    claudeBody: JSON.stringify(body),
    anthropicKey: config.anthropicKey,
    reviewIteration: iteration
  }
}];
