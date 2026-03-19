// Prepare Agent 4A — one call per rank-1 idea
const items = $input.all();
const config = $('Config').item.json;

// Filter only rank-1 ideas
const rank1 = items.filter(i => i.json.recommendation_rank === 1 || i.json[0]?.recommendation_rank === 1);

// If items come as array from Save Ideas response, handle both formats
const ideas = rank1.length > 0 ? rank1 : items;

return ideas.map(item => {
  const idea = item.json;
  const body = {
    model: 'claude-sonnet-4-20250514',
    max_tokens: 3000,
    system: 'Voce e o diretor de arte da Modify. Crie 3 prompts de imagem distintos para Flux.1 Pro.\n\nVariacao 1 (editorial): foto em cenario brasileiro, luz dourada, estilo Jacquemus. Sem foco no rosto.\nVariacao 2 (collage): flat lay com texturas organicas, paleta terracota/off-white.\nVariacao 3 (conceitual): fundo clean, elemento central forte, minimalista.\n\nPaleta: #C97B4B (terracota), #F5F4EF (off-white), #2D2020 (marrom), #F5D5C0 (rosa)\nSempre em INGLES. 80-150 palavras cada prompt.\nNunca: rostos genericos de IA, texto na imagem, logos.\n\nRetorne EXCLUSIVAMENTE JSON - array de 3 objetos com: variation_number (1-3), style (editorial|collage|conceptual), prompt (ingles), negative_prompt, description_pt.',
    messages: [{
      role: 'user',
      content: 'Idea:\nTitulo: ' + idea.title + '\nCopy: ' + (idea.copy || '').substring(0, 400) + '\nFormato: ' + idea.format + '\nPilar: ' + idea.content_pillar + '\n\nCrie 3 prompts de imagem.'
    }]
  };

  return {
    json: {
      claudeBody: JSON.stringify(body),
      anthropicKey: config.anthropicKey,
      ideaId: idea.id,
      ideaTitle: idea.title
    }
  };
});
