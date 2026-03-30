// Quality Review Agent (4B) — reviews all rank-1 ideas + images
const config = $('Config').item.json;
const brand = config.brand;
const cycleId = $('Create Cycle').first().json.id;

// Fetch all rank-1 ideas with their image prompts
const ideas = await this.helpers.httpRequest({
  method: 'GET',
  url: config.supabaseUrl + '/rest/v1/generated_ideas?cycle_id=eq.' + cycleId + '&recommendation_rank=eq.1&select=id,title,copy,hashtags,cta,format,slide_structure,content_pillar,target_persona',
  headers: {
    'apikey': config.supabaseKey,
    'Authorization': 'Bearer ' + config.supabaseKey
  }
});

const images = await this.helpers.httpRequest({
  method: 'GET',
  url: config.supabaseUrl + '/rest/v1/image_variations?select=idea_id,variation_number,prompt_used&order=idea_id,variation_number',
  headers: {
    'apikey': config.supabaseKey,
    'Authorization': 'Bearer ' + config.supabaseKey
  }
});

// Attach image prompts to ideas
const imagesByIdea = {};
for (const img of images || []) {
  if (!imagesByIdea[img.idea_id]) imagesByIdea[img.idea_id] = [];
  imagesByIdea[img.idea_id].push(img);
}

const ideasWithImages = (ideas || []).map(idea => ({
  ...idea,
  image_prompts: (imagesByIdea[idea.id] || []).map(i => i.prompt_used)
}));

const system = [
  'You are a quality reviewer for ' + brand.name + ' content.',
  '',
  '<role>',
  'Evaluate all rank-1 ideas from this cycle against brand guidelines.',
  'Score each idea and flag issues for the operator.',
  'This is a checkpoint — signal problems, do not rewrite.',
  '</role>',
  '',
  '<brand_standards>',
  'Tone: ' + brand.tone,
  'Visual: ' + brand.visual,
  'Pillars: ' + brand.pillars,
  '</brand_standards>',
  '',
  '<scoring>',
  'Each check is pass/fail with points:',
  '- tone_appropriate: 15pts (matches brand voice)',
  '- cta_present: 10pts (clear call to action)',
  '- hashtags_ok: 5pts (5-10 relevant tags, includes #modifybr)',
  '- copy_length_ok: 5pts (under 2200 chars)',
  '- slide_structure_ok: 15pts (coherent if carousel)',
  '- pillar_aligned: 15pts (matches assigned pillar)',
  '- no_fast_fashion: 15pts (no fast fashion language)',
  '- image_prompts_ok: 10pts (prompts match brand visual)',
  '- originality: 10pts (not generic or repetitive)',
  'confidence_score = sum of passed checks (0-100)',
  '</scoring>',
  '',
  '<output_schema>',
  'Return JSON:',
  '{',
  '  "cycle_summary": {',
  '    "total_reviewed": number,',
  '    "avg_score": number,',
  '    "needs_review_count": number',
  '  },',
  '  "reviews": [{',
  '    "idea_id": "uuid",',
  '    "confidence_score": number,',
  '    "checks": {',
  '      "tone_appropriate": { "pass": boolean, "note": "string if failed" },',
  '      "cta_present": { "pass": boolean, "note": "" },',
  '      "hashtags_ok": { "pass": boolean, "note": "" },',
  '      "copy_length_ok": { "pass": boolean, "note": "" },',
  '      "slide_structure_ok": { "pass": boolean, "note": "" },',
  '      "pillar_aligned": { "pass": boolean, "note": "" },',
  '      "no_fast_fashion": { "pass": boolean, "note": "" },',
  '      "image_prompts_ok": { "pass": boolean, "note": "" },',
  '      "originality": { "pass": boolean, "note": "" }',
  '    },',
  '    "issues": ["actionable issue"],',
  '    "suggestions": ["improvement suggestion"]',
  '  }]',
  '}',
  '</output_schema>',
  '',
  '<constraints>',
  'Review ALL ideas provided. Do not skip any.',
  'Be objective — flag real problems, not perfectionism.',
  'Issues must be actionable with clear fix.',
  'Do not block content for minor style preferences.',
  'Block for: wrong tone, fast fashion vibes, missing CTA, off-palette, off-pillar.',
  '</constraints>',
  '',
  '<edge_cases>',
  'If score is 55-65 (borderline): approve but list all suggestions — operator decides.',
  'If ideas array is empty: return cycle_summary with all counters at zero, empty reviews.',
  'If image_prompts not available: mark image_prompts_ok as pass with note "Prompts nao disponiveis".',
  'If all ideas share the same pillar: flag as medium-severity issue in the first review.',
  'If slide_structure is empty for a carousel format: mark slide_structure_ok as fail.',
  '</edge_cases>'
].join('\n');

const user = [
  '<data>',
  '<ideas>' + JSON.stringify(ideasWithImages) + '</ideas>',
  '</data>',
  '',
  'Review all ideas and score them.'
].join('\n');

const body = {
  model: 'claude-haiku-4-5-20251001', // Reviewer agent — structured scoring, Haiku is sufficient
  max_tokens: 4000,
  system: system,
  messages: [{ role: 'user', content: user }]
};

return [{ json: { claudeBody: JSON.stringify(body), anthropicKey: config.anthropicKey } }];
