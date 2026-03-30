// Calendar Agent (1C) — optimized prompt
const research = $input.first().json.research;
const goals = $('Fetch Current Goals').item.json;
const config = $('Config').item.json;
const feedback = $('Agent Context Builder').item.json.feedbackContext;
const recentThemes = $('Agent Context Builder').item.json.recentThemes || [];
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
  'Do NOT repeat themes or angles used in recent cycles (see recent_themes in data).',
  '</constraints>',
  '',
  '<edge_cases>',
  'If no relevant dates in period: distribute posts evenly, focus on prioritized pillars.',
  'If a high-relevance date falls on Sunday/Monday (low engagement): publish on nearest prior/next day.',
  'If post_frequency from goals differs from 7-8, adapt to 7-8 and note in first slot reasoning.',
  'If two prioritized pillars are very similar, diversify with a 3rd pillar to avoid monotony.',
  '</edge_cases>',
  '',
  '<example_output>',
  '[{"date":"2026-05-01","day_of_week":"quinta","pillar":"Comunidade","format":"collage","theme_hint":"O trabalho invisivel por tras de cada peca autoral","target_persona":"Consciente Criativa","reasoning":"Dia do Trabalho — conectar com valorizacao dos criadores."}]',
  '</example_output>'
].join('\n');

const user = [
  '<data>',
  '<research>' + JSON.stringify(research) + '</research>',
  '<monthly_goals>' + JSON.stringify(goals) + '</monthly_goals>',
  '<period>' + config.cycleStart + ' to ' + config.cycleEnd + '</period>',
  '<feedback_history>' + feedback + '</feedback_history>',
  '<recent_themes>' + JSON.stringify(recentThemes) + '</recent_themes>',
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
