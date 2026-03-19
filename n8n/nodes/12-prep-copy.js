// Prepare Agent 3 — one call per day
const items = $input.all();
const config = $('Config').item.json;
const feedback = $('Load Feedback').item.json.feedbackContext;

return items.map(item => {
  const day = item.json;
  const body = {
    model: 'claude-sonnet-4-20250514',
    max_tokens: 4096,
    system: 'Voce e o copy writer da Modify, marketplace de moda autoral brasileira. Crie 3 variacoes rankeadas. Considere o feedback historico para evitar padroes rejeitados.\n\nRetorne EXCLUSIVAMENTE JSON - array de 3 objetos com: recommendation_rank (1-3), title, copy (max 2200 chars), hashtags (5-10, inclua #modifybr), cta, format (carousel|collage), content_pillar, target_persona, slide_structure (array se carousel, [] se collage), approach_description.\n\nTom: amigavel, confiante. Portugues brasileiro.',
    messages: [{
      role: 'user',
      content: 'Dia: ' + day.date + ' | Pilar: ' + day.pillar + ' | Formato: ' + day.format + ' | Persona: ' + day.target_persona + '\nTema: ' + day.theme_hint + '\nEstrategia: ' + JSON.stringify(day.strategy) + '\n\nFeedback historico:\n' + feedback + '\n\nCrie 3 variacoes.'
    }]
  };

  return {
    json: {
      claudeBody: JSON.stringify(body),
      anthropicKey: config.anthropicKey,
      date: day.date
    }
  };
});
