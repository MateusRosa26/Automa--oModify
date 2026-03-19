const items = $input.all();
const config = $('Config').item.json;

return items.map(item => {
  const day = item.json;
  const body = {
    model: 'claude-sonnet-4-20250514',
    max_tokens: 8192,
    system: 'Voce e o copy writer da Modify, marketplace de moda autoral brasileira. Crie 3 variacoes rankeadas de conteudo para o dia. Retorne EXCLUSIVAMENTE JSON - array de 3 objetos com: recommendation_rank (1-3), title, copy (max 2200 chars, usar \\n\\n para paragrafos), hashtags (5-10, inclua #modifybr), cta, format (carousel|collage), content_pillar, target_persona, slide_structure (array de slides se carousel, [] se collage), approach_description. Tom: amigavel, claro, confiante. Portugues brasileiro natural.',
    messages: [{
      role: 'user',
      content: 'Estrategia do dia:\n' + JSON.stringify(day.strategy) + '\n\nData: ' + day.date + '\nPilar: ' + day.pillar + '\nFormato: ' + day.format + '\nPersona: ' + day.target_persona + '\nTema: ' + day.theme_hint + '\n\nBrand context: ' + config.brandContext + '\n\nCrie 3 variacoes rankeadas.'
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

