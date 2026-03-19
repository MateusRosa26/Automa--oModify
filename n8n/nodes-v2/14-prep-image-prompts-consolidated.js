// Agent 4A consolidated — ALL rank-1 ideas in 1 Claude call
const items = $input.all();
const config = $('Config').item.json;
const brand = config.brand;

// Collect all rank-1 ideas
const ideas = items.map(i => ({
  id: i.json.id,
  title: i.json.title,
  copy: (i.json.copy || '').substring(0, 200),
  format: i.json.format,
  pillar: i.json.content_pillar
}));

const system = [
  'You are an art director creating image prompts for Flux.1 Pro.',
  '',
  '<brand_visual>' + brand.visual + '</brand_visual>',
  '',
  '<variation_styles>',
  'For EACH idea, create 3 variations:',
  'V1 (editorial): Brazilian setting, golden hour, Jacquemus-style. No face focus.',
  'V2 (collage): Flat lay organic textures, terracotta/off-white moodboard.',
  'V3 (conceptual): Clean brand palette background, minimalist, strong central element.',
  '</variation_styles>',
  '',
  '<output_schema>',
  'Return ONLY a JSON array — no text before or after. ' + (ideas.length * 3) + ' objects total:',
  '[{"idea_id":"uuid","variation_number":1,"style":"editorial","prompt":"ENGLISH 80-150 words","negative_prompt":"..."},...]',
  '</output_schema>',
  '',
  '<constraints>',
  'RESPOND WITH ONLY THE JSON ARRAY. No explanations, no preamble.',
  'All prompts in English. Include hex colors from brand palette.',
  'Never: rendered text, logos, detailed faces, fast fashion aesthetics.',
  '</constraints>'
].join('\n');

const user = '<ideas>\n' + ideas.map(i =>
  'ID: ' + i.id + ' | Title: ' + i.title + ' | Pillar: ' + i.pillar + ' | Format: ' + i.format
).join('\n') + '\n</ideas>\n\nReturn the JSON array now.';

const body = {
  model: 'claude-sonnet-4-20250514',
  max_tokens: 12000,
  system: system,
  messages: [{ role: 'user', content: user }]
};

return [{ json: { claudeBody: JSON.stringify(body), anthropicKey: config.anthropicKey } }];
