// Agent 1C — Editorial Calendar
const research = $input.first().json.research;
const goals = $('Fetch Current Goals').item.json;
const config = $('Config').item.json;
const feedback = $('Load Feedback').item.json.feedbackContext;

const body = {
  model: 'claude-sonnet-4-20250514',
  max_tokens: 2048,
  system: 'Voce e o planejador editorial da Modify. Defina o calendario de publicacoes para as proximas 2 semanas. Considere o feedback historico: pilares/formatos que foram aprovados devem ser priorizados, os rejeitados devem ser evitados ou ajustados.\n\nRetorne EXCLUSIVAMENTE JSON valido - array de 7-8 objetos com: date (YYYY-MM-DD), day_of_week, pillar (um dos 6), format (carousel|collage), theme_hint (1 frase), target_persona, reasoning.',
  messages: [{
    role: 'user',
    content: 'Pesquisa:\n' + JSON.stringify(research) + '\n\nMetas:\n' + JSON.stringify(goals) + '\n\nPeriodo: ' + config.cycleStart + ' a ' + config.cycleEnd + '\n\nFeedback historico:\n' + feedback + '\n\nCrie o calendario editorial com 7-8 slots.'
  }]
};

return [{ json: { claudeBody: JSON.stringify(body), anthropicKey: config.anthropicKey } }];
