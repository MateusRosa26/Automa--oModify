// Agent 4A v2 — Image prompts with full context, references, and flexible palette
// Only generates for Instagram ideas (TikTok = video, no generated images)
const items = $input.all();
const config = $('Config').item.json;
const brand = config.brand;

// Get visual references from Agent Context Builder
const contextBuilder = $('Agent Context Builder').item.json;
const visualRefs = contextBuilder.visualReferences || [];

// Filter: only Instagram ideas (TikTok is video — no image generation needed)
const instagramIdeas = items.filter(i => (i.json.channel || 'instagram') === 'instagram');

if (instagramIdeas.length === 0) {
  return [{ json: { skip: true, reason: 'No Instagram ideas to generate images for' } }];
}

const ideas = instagramIdeas.map(i => ({
  id: i.json.id,
  title: i.json.title,
  copy: i.json.copy || '',
  format: i.json.format,
  pillar: i.json.content_pillar,
  slide_structure: i.json.slide_structure
}));

// Build visual references block
let refsBlock = '';
if (visualRefs.length > 0) {
  refsBlock = '\n<visual_references>\n' +
    'The operator has saved these visual inspirations. Use them as aesthetic direction:\n' +
    visualRefs.map(r => '- ' + r.description + ' [' + (r.tags || []).join(', ') + ']').join('\n') +
    '\n</visual_references>\n';
}

const system = [
  'You are an art director creating image prompts for Flux.1 Pro.',
  '',
  '<brand_visual>' + brand.visual + '</brand_visual>',
  '',
  '<palette_guidance>',
  'The brand palette (terracotta #C97B4B, off-white #F5F4EF, brown #2D2020, pink #F5D5C0) is a REFERENCE, not a rule.',
  'Priority: the image tells the same story as the copy.',
  'Allow: natural greens, sky blues, scenario colors that make sense for the scene.',
  'Maintain: warm, organic overall tone.',
  'Do NOT force brand colors into every image — let the scene breathe.',
  '</palette_guidance>',
  refsBlock,
  '<variation_styles>',
  'For EACH idea, create 3 variations:',
  'V1 (editorial): Brazilian setting, golden hour, Jacquemus-style. No face focus.',
  'V2 (collage): Flat lay organic textures, terracotta/off-white moodboard.',
  'V3 (conceptual): Clean background, minimalist, strong central element that embodies the copy\'s message.',
  '</variation_styles>',
  '',
  '<output_format>',
  'You must respond with ONLY a valid JSON array. No markdown, no explanation, no text before or after.',
  'The array must have exactly ' + (ideas.length * 3) + ' objects with these fields:',
  '  idea_id (string), variation_number (1|2|3), style (editorial|collage|conceptual),',
  '  prompt (string in English 80-150 words), negative_prompt (string)',
  '</output_format>',
  '',
  '<constraints>',
  'Prompts in English. 80-150 words each.',
  'The image must connect to the concept and story of the copy — not just illustrate the title.',
  'Include brand palette hex: Terracota (#C97B4B), Off-white (#F5F4EF), Marrom (#2D2020), Rosa (#F5D5C0).',
  'Never request: rendered text, logos, detailed faces, fast fashion aesthetics.',
  'Image format: 1080x1080.',
  '</constraints>',
  '',
  '<edge_cases>',
  'If visual_direction is vague: use Jacquemus/Rhode for editorial, Loja Tres/Mertra for brasilidade.',
  'If theme is abstract ("confianca", "autenticidade"): prefer conceptual style as variation 1.',
  'If format is collage: all variations should be composition/moodboard — no editorial with model.',
  'Never request detailed frontal faces — silhouettes, profiles, or no people.',
  '</edge_cases>'
].join('\n');

// Give full copy + slide structure for context
const user = '<ideas>\n' + ideas.map(i => {
  let entry = 'ID: ' + i.id + ' | Title: ' + i.title + ' | Pillar: ' + i.pillar + ' | Format: ' + i.format;
  entry += '\nCopy: ' + i.copy.substring(0, 500);
  if (i.slide_structure && Array.isArray(i.slide_structure) && i.slide_structure.length > 0) {
    entry += '\nSlides: ' + JSON.stringify(i.slide_structure);
  }
  return entry;
}).join('\n---\n') + '\n</ideas>\n\nRespond with ONLY the JSON array. Start your response with [';

const body = {
  model: 'claude-sonnet-4-20250514',
  max_tokens: 12000,
  system: system,
  messages: [
    { role: 'user', content: user },
    { role: 'assistant', content: '[{' }
  ]
};

return [{ json: { claudeBody: JSON.stringify(body), anthropicKey: config.anthropicKey } }];
