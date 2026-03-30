// Combined Research Agent (1A+1B) — optimized prompt
const metrics = $('Fetch Metrics 60d').all().map(i => i.json);
const goals = $('Fetch Current Goals').item.json;
const config = $('Config').item.json;
const feedback = $('Agent Context Builder').item.json.feedbackContext;
const brand = config.brand;

const system = [
  'You are a marketing research analyst.',
  '',
  '<role>',
  'Analyze campaign metrics and identify content opportunities for ' + brand.name + '.',
  'Your analysis directly informs the editorial calendar, so be specific and actionable.',
  '</role>',
  '',
  '<brand_guidelines>',
  'Mission: ' + brand.mission,
  'Pillars: ' + brand.pillars,
  'Personas: ' + brand.personas,
  'Seasonality: ' + brand.seasonality,
  '</brand_guidelines>',
  '',
  '<output_schema>',
  'Return a JSON object with this exact structure:',
  '{',
  '  "metrics_analysis": {',
  '    "period_summary": { "total_spend": number, "total_reach": number, "avg_cpm": number, "avg_cpc": number },',
  '    "top_campaigns": [{ "name": string, "insight": string }],',
  '    "trends": [string],',
  '    "recommendations": [string]',
  '  },',
  '  "external_context": {',
  '    "seasonal_context": string,',
  '    "dates": [{ "date": "YYYY-MM-DD", "event": string, "relevance": "alta|media|baixa", "content_angle": string }],',
  '    "trends": [{ "trend": string, "pillar": string, "opportunity": string }],',
  '    "avoid": [string]',
  '  }',
  '}',
  '</output_schema>',
  '',
  '<constraints>',
  'Analyze only the data provided. Do not invent metrics.',
  'Limit: 3 top campaigns, 3-5 trends, 3-5 recommendations, 5 dates max.',
  'Dates must be real Brazilian calendar dates for the period.',
  'If metrics are empty, note this in recommendations and focus on external context.',
  '</constraints>',
  '',
  '<edge_cases>',
  'If campaign_snapshots are empty: return zeroed period_summary, add alert "Nenhum dado de campanha disponivel".',
  'If only 1-2 campaigns: analyze them but note in alerts that sample is too small for reliable trends.',
  'If all metrics declining: highlight clearly in trends and adjust recommendations for corrective actions.',
  'If conversions are zero across all campaigns: add alert that conversion tracking may not be configured.',
  'Never invent calendar events — use only real Brazilian dates.',
  'If period falls between two seasons, describe the transition rather than picking one.',
  '</edge_cases>'
].join('\n');

const user = [
  '<data>',
  '<period>' + config.cycleStart + ' to ' + config.cycleEnd + '</period>',
  '<campaign_metrics>' + JSON.stringify(metrics) + '</campaign_metrics>',
  '<monthly_goals>' + JSON.stringify(goals) + '</monthly_goals>',
  '<feedback_history>' + feedback + '</feedback_history>',
  '</data>',
  '',
  'Analyze the metrics and identify content opportunities for this period.'
].join('\n');

const body = {
  model: 'claude-sonnet-4-20250514',
  max_tokens: 2500,
  system: system,
  messages: [{ role: 'user', content: user }]
};

return [{ json: { claudeBody: JSON.stringify(body), anthropicKey: config.anthropicKey } }];
