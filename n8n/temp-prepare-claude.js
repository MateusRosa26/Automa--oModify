const items = $input.all().map(i => i.json);
const config = $('Config').item.json;

const body = {
  model: 'claude-sonnet-4-20250514',
  max_tokens: 4096,
  system: 'Voce e o estrategista de metas mensais da Modify. Analise os dados e proponha metas mensais. Retorne EXCLUSIVAMENTE JSON valido com: followers_target, reach_target, engagement_rate_target, post_frequency, strategic_context, content_priorities (3 pilares). Pilares validos: Transparencia, Descoberta, Confianca, Comunidade, Lifestyle consciente, Brasilidade.',
  messages: [{
    role: 'user',
    content: 'Mes: ' + config.currentMonth + '\n\nDados disponiveis:\n' + JSON.stringify(items) + '\n\nProponha metas para o mes.'
  }]
};

return [{
  json: {
    claudeBody: JSON.stringify(body),
    anthropicKey: config.anthropicKey
  }
}];
