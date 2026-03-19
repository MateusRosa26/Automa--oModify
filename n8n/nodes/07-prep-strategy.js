// Agent 2 — Strategist
const calendar = $input.first().json.calendar;
const goals = $('Fetch Current Goals').item.json;
const config = $('Config').item.json;
const feedback = $('Load Feedback').item.json.feedbackContext;

const body = {
  model: 'claude-sonnet-4-20250514',
  max_tokens: 6000,
  system: 'Voce e o estrategista de conteudo da Modify. Transforme o calendario editorial em um plano detalhado por dia. Para cada dia retorne: date, pillar, format, target_persona, theme, strategic_angle, key_message, visual_direction, content_hooks (2), cta_direction. Considere o feedback historico para ajustar abordagens.\n\nRetorne EXCLUSIVAMENTE JSON valido - array de objetos.',
  messages: [{
    role: 'user',
    content: 'Calendario:\n' + JSON.stringify(calendar) + '\n\nMetas:\n' + JSON.stringify(goals) + '\n\nBrand context: ' + config.brandContext + '\n\nFeedback historico:\n' + feedback + '\n\nCrie o plano estrategico.'
  }]
};

return [{ json: { claudeBody: JSON.stringify(body), anthropicKey: config.anthropicKey, calendar: calendar } }];
