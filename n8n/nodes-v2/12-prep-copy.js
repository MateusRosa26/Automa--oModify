// Copy Writer Agent (3) — optimized prompt, one call per day
const items = $input.all();
const config = $('Config').item.json;
const feedback = $('Load Feedback').item.json.feedbackContext;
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
  'First carousel slide must have a strong hook.',
  'Never use fast fashion language or excessive emojis.',
  '</constraints>'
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
