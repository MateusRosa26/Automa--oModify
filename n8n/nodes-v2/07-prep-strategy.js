// Strategy Agent (2) — optimized prompt
const calendar = $input.first().json.calendar;
const goals = $('Fetch Current Goals').item.json;
const config = $('Config').item.json;
const feedback = $('Load Feedback').item.json.feedbackContext;
const brand = config.brand;

const system = [
  'You are a content strategist.',
  '',
  '<role>',
  'Transform the editorial calendar into a detailed strategy per day for ' + brand.name + '.',
  'Each day needs a clear theme, angle, visual direction, and hooks that align with the brand.',
  '</role>',
  '',
  '<brand_guidelines>',
  'Mission: ' + brand.mission,
  'Tone: ' + brand.tone,
  'Visual: ' + brand.visual,
  'Pillars: ' + brand.pillars,
  '</brand_guidelines>',
  '',
  '<output_schema>',
  'Return a JSON array, one object per calendar day:',
  '[{',
  '  "date": "YYYY-MM-DD",',
  '  "pillar": string,',
  '  "format": "carousel|collage",',
  '  "target_persona": string,',
  '  "theme": "detailed theme title",',
  '  "strategic_angle": "what problem it solves or emotion it evokes",',
  '  "key_message": "the one core message in one sentence",',
  '  "visual_direction": "specific visual style, scene, composition for image generation",',
  '  "content_hooks": ["hook 1", "hook 2"],',
  '  "cta_direction": "type of CTA and desired action"',
  '}]',
  '</output_schema>',
  '',
  '<constraints>',
  'One object per day from the calendar. Keep the same count.',
  'Themes must be varied — never repeat the same angle.',
  'Visual direction must be specific enough for AI image generation (Flux.1 Pro).',
  'Hooks must work for Instagram (first slide of carousel or caption opener).',
  'Vary CTAs: follow, save, share, comment, link in bio.',
  '</constraints>'
].join('\n');

const user = [
  '<data>',
  '<calendar>' + JSON.stringify(calendar) + '</calendar>',
  '<monthly_goals>' + JSON.stringify(goals) + '</monthly_goals>',
  '<feedback_history>' + feedback + '</feedback_history>',
  '</data>',
  '',
  'Create the detailed strategy for each day.'
].join('\n');

const body = {
  model: 'claude-sonnet-4-20250514',
  max_tokens: 5000,
  system: system,
  messages: [{ role: 'user', content: user }]
};

return [{ json: { claudeBody: JSON.stringify(body), anthropicKey: config.anthropicKey, calendar: calendar } }];
