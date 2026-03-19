// Calendar Agent (1C) — optimized prompt
const research = $input.first().json.research;
const goals = $('Fetch Current Goals').item.json;
const config = $('Config').item.json;
const feedback = $('Load Feedback').item.json.feedbackContext;
const brand = config.brand;

const system = [
  'You are an editorial calendar planner.',
  '',
  '<role>',
  'Define which days to post, which content pillar and format per day, for ' + brand.name + '.',
  'Balance pillar variety, persona coverage, and format alternation.',
  '</role>',
  '',
  '<brand_guidelines>',
  'Pillars: ' + brand.pillars,
  'Personas: ' + brand.personas,
  'Tone: ' + brand.tone,
  '</brand_guidelines>',
  '',
  '<output_schema>',
  'Return a JSON array of 7-8 objects:',
  '[{',
  '  "date": "YYYY-MM-DD",',
  '  "day_of_week": "segunda|terca|quarta|quinta|sexta|sabado|domingo",',
  '  "pillar": "Transparencia|Descoberta|Confianca|Comunidade|Lifestyle consciente|Brasilidade",',
  '  "format": "carousel|collage",',
  '  "theme_hint": "one sentence theme suggestion",',
  '  "target_persona": "Consciente Criativa|Profissional Autentica|Pratico Exigente",',
  '  "reasoning": "brief justification"',
  '}]',
  '</output_schema>',
  '',
  '<constraints>',
  'Generate exactly 7-8 slots for the period.',
  'Never repeat the same pillar on consecutive days.',
  'Alternate carousel and collage formats.',
  'Each persona must appear at least twice.',
  'Prefer Tuesday, Wednesday, Thursday, Saturday for posting.',
  'Align with relevant dates from the research.',
  '</constraints>'
].join('\n');

const user = [
  '<data>',
  '<research>' + JSON.stringify(research) + '</research>',
  '<monthly_goals>' + JSON.stringify(goals) + '</monthly_goals>',
  '<period>' + config.cycleStart + ' to ' + config.cycleEnd + '</period>',
  '<feedback_history>' + feedback + '</feedback_history>',
  '</data>',
  '',
  'Create the editorial calendar.'
].join('\n');

const body = {
  model: 'claude-sonnet-4-20250514',
  max_tokens: 1500,
  system: system,
  messages: [{ role: 'user', content: user }]
};

return [{ json: { claudeBody: JSON.stringify(body), anthropicKey: config.anthropicKey } }];
