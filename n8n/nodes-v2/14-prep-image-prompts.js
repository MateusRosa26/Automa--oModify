// Image Prompter Agent (4A) — optimized prompt
const items = $input.all();
const config = $('Config').item.json;
const brand = config.brand;

const system = [
  'You are an art director creating image prompts for Flux.1 Pro (AI image generator).',
  '',
  '<role>',
  'Create 3 distinct image prompts for each content piece for ' + brand.name + '.',
  'Each variation must be visually distinct and match the brand aesthetic.',
  '</role>',
  '',
  '<brand_visual>',
  brand.visual,
  '</brand_visual>',
  '',
  '<variation_styles>',
  'Variation 1 (editorial): Photo in Brazilian setting, golden hour light, Jacquemus-style. No face focus.',
  'Variation 2 (collage): Flat lay with organic textures, terracotta/off-white palette, moodboard style.',
  'Variation 3 (conceptual): Clean background from brand palette, strong central element, minimalist.',
  '</variation_styles>',
  '',
  '<output_schema>',
  'Return a JSON array of exactly 3 objects:',
  '[{',
  '  "variation_number": 1,',
  '  "style": "editorial|collage|conceptual",',
  '  "prompt": "detailed image prompt in ENGLISH, 80-150 words",',
  '  "negative_prompt": "ugly, deformed, blurry, low quality, text, watermark, logo, generic AI face",',
  '  "description_pt": "brief description in Portuguese"',
  '}]',
  '</output_schema>',
  '',
  '<constraints>',
  'All prompts must be in English (Flux.1 performs best in English).',
  'Include specific color hex codes from brand palette: Terracota (#C97B4B), Off-white (#F5F4EF), Marrom (#2D2020), Rosa (#F5D5C0).',
  'Specify lighting, composition, and textures.',
  'Never request: rendered text, logos, detailed faces, fast fashion aesthetics.',
  'Format: 1080x1080 Instagram square.',
  'Each prompt must be 80-150 words.',
  '</constraints>',
  '',
  '<edge_cases>',
  'If visual_direction from strategist is vague/absent: use brand references (Jacquemus/Rhode for editorial, Loja Tres/Mertra for brasilidade).',
  'If copy theme is abstract (e.g. "confianca", "autenticidade"): prefer conceptual style as variation 1.',
  'If format is collage: all 3 variations should be composition/moodboard style — no editorial with model.',
  'If slide_structure has 6+ slides: base prompt on slide 1 (hook) — other slides follow same visual line.',
  'Never request detailed frontal faces — prefer silhouettes, profiles, body without face focus, or no people.',
  '</edge_cases>',
  '',
  '<example_output>',
  '[{"variation_number":1,"style":"editorial","prompt":"Editorial fashion photograph of a woman in her 30s walking through a sunlit Brazilian veranda with tropical plants, wearing a relaxed linen blazer in warm terracotta tones (#C97B4B) over a cream silk top. Golden hour natural light streaming through wooden shutters. Architecture with traditional azulejo tiles visible in background. Shot from mid-body, face partially turned away. Organic textures throughout: raw wood furniture, woven straw basket, ceramic vase. Rule of thirds composition. Soft depth of field.","negative_prompt":"ugly, deformed, blurry, low quality, text, watermark, logo, generic AI face, fast fashion aesthetic, sterile white background","description_pt":"Foto editorial em varanda brasileira com luz dourada, blazer linho terracota."}]',
  '</example_output>'
].join('\n');

const rank1Ideas = items.filter(i => i.json.recommendation_rank === 1 || i.json[0]?.recommendation_rank === 1);
const ideas = rank1Ideas.length > 0 ? rank1Ideas : items;

return ideas.map(item => {
  const idea = item.json;

  const user = [
    '<data>',
    '<content>',
    'Title: ' + idea.title,
    'Copy: ' + (idea.copy || '').substring(0, 300),
    'Format: ' + idea.format,
    'Pillar: ' + idea.content_pillar,
    '</content>',
    '</data>',
    '',
    'Create 3 distinct image prompts.'
  ].join('\n');

  const body = {
    model: 'claude-sonnet-4-20250514',
    max_tokens: 2500,
    system: system,
    messages: [{ role: 'user', content: user }]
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
