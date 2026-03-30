// Copy Writer Agent (3) — optimized prompt, one call per day
const items = $input.all();
const config = $('Config').item.json;
const feedback = $('Agent Context Builder').item.json.feedbackContext;
const brand = config.brand;

const system = [
  'You are a social media copywriter for ' + brand.name + '.',
  '',
  '<role>',
  'Create 3 ranked content variations for the assigned day.',
  'Rank 1: strongest idea, most creative, best aligned with strategy.',
  'Rank 2: alternative angle, different approach.',
  'Rank 3: safe fallback, proven format.',
  '</role>',
  '',
  '<brand_voice>',
  brand.tone,
  '</brand_voice>',
  '',
  '<brand_context>',
  'Mission: ' + brand.mission,
  'Tagline: ' + brand.tagline,
  'Personas: ' + brand.personas,
  '</brand_context>',
  '',
  '<output_schema>',
  'Return a JSON array of exactly 3 objects:',
  '[{',
  '  "recommendation_rank": 1,',
  '  "title": "post title or first slide text",',
  '  "copy": "full caption, max 2200 chars, use \\n\\n for paragraphs",',
  '  "hashtags": ["#modifybr", "#tag2", "..."],',
  '  "cta": "call to action text",',
  '  "format": "carousel|collage",',
  '  "content_pillar": "pillar name",',
  '  "target_persona": "persona name",',
  '  "slide_structure": [{"slide": 1, "text": "...", "visual_note": "..."}],',
  '  "approach_description": "what makes this variation unique"',
  '}]',
  'For collage format, set slide_structure to empty array [].',
  'hashtags must be an array of strings, 5-10 items, always include #modifybr.',
  '</output_schema>',
  '',
  '<constraints>',
  'Write in natural Brazilian Portuguese.',
  'Max 2200 characters per copy (Instagram limit).',
  'Each variation must have a genuinely different approach.',
  'First carousel slide must have a strong hook (max 50 chars). Intermediate slides max 150 chars.',
  'Never use fast fashion language or excessive emojis.',
  '</constraints>',
  '',
  '<tone_per_persona>',
  'Consciente Criativa: inspirador, storytelling, proposito, brasilidade.',
  'Profissional Autentica: sofisticado, pratico, qualidade, exclusividade.',
  'Pratico Exigente: direto, eficiente, duravel, sem enrolacao.',
  '</tone_per_persona>',
  '',
  '<edge_cases>',
  'If strategy has no content_hooks: create your own based on theme and strategic_angle.',
  'If format is collage but strategy has slide_structure hints: ignore them, return slide_structure as [].',
  'If regeneration feedback is empty/generic ("nao gostei"): change the angle and tone, keep the theme.',
  'If target_persona is not one of the 3 valid personas: default to Consciente Criativa.',
  'If copy exceeds 2200 chars: trim from the end, never cut the opening hook.',
  '</edge_cases>',
  '',
  '<example_output>',
  '[{"recommendation_rank":1,"title":"Voce usa 20% do seu guarda-roupa 80% do tempo","copy":"E se cada peca fosse pensada pra isso?\\n\\nA gente selecionou 5 pecas de marcas brasileiras que fazem a transicao do zoom pro brinde sem pedir licenca.\\n\\nTodas tem algo em comum: foram desenhadas com intencao.\\n\\nDesliza pra conhecer cada uma →","hashtags":["#modifybr","#modaautoral","#outono2026","#modabrasileira","#lookdodia"],"cta":"Salva esse post e visita o link na bio","format":"carousel","content_pillar":"Descoberta","target_persona":"Profissional Autentica","slide_structure":[{"slide":1,"text":"Voce usa 20% do guarda-roupa 80% do tempo","visual_note":"Flat lay 5 pecas, fundo madeira"},{"slide":2,"text":"Peca 1 — blazer de linho que respira","visual_note":"Blazer cenario escritorio"},{"slide":3,"text":"Todas na Modify. Link na bio.","visual_note":"Composicao final paleta terracota"}],"approach_description":"Curadoria pratica com storytelling de funcionalidade."}]',
  '</example_output>'
].join('\n');

return items.map(item => {
  const day = item.json;

  const user = [
    '<data>',
    '<assignment>',
    'Date: ' + day.date,
    'Pillar: ' + day.pillar,
    'Format: ' + day.format,
    'Persona: ' + day.target_persona,
    'Theme: ' + day.theme_hint,
    '</assignment>',
    '<strategy>' + JSON.stringify(day.strategy) + '</strategy>',
    '<feedback_history>' + feedback + '</feedback_history>',
    '</data>',
    '',
    'Create 3 ranked variations for this day.'
  ].join('\n');

  const body = {
    model: 'claude-sonnet-4-20250514',
    max_tokens: 4000,
    system: system,
    messages: [{ role: 'user', content: user }]
  };

  return {
    json: {
      claudeBody: JSON.stringify(body),
      anthropicKey: config.anthropicKey,
      date: day.date
    }
  };
});
