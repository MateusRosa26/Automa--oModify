// Regenerate Copy — fetch idea + feedback, call Claude Agent 3
const config = $input.first().json;

// Fetch the idea
const ideas = await this.helpers.httpRequest({
  method: 'GET',
  url: config.supabaseUrl + '/rest/v1/generated_ideas?id=eq.' + config.entityId + '&select=*',
  headers: { 'apikey': config.supabaseKey, 'Authorization': 'Bearer ' + config.supabaseKey }
});
const idea = ideas[0];

// Fetch feedback history
const feedbacks = await this.helpers.httpRequest({
  method: 'GET',
  url: config.supabaseUrl + '/rest/v1/agent_feedback?entity_id=eq.' + config.entityId + '&order=created_at.desc&limit=5',
  headers: { 'apikey': config.supabaseKey, 'Authorization': 'Bearer ' + config.supabaseKey }
});

const system = [
  'You are a social media copywriter for ' + config.brand.name + '.',
  '',
  '<role>',
  'Regenerate content based on operator feedback. Keep what worked, fix what was flagged.',
  '</role>',
  '',
  '<brand_voice>' + config.brand.tone + '</brand_voice>',
  '',
  '<output_schema>',
  'Return JSON: { "title": string, "copy": string (max 2200 chars), "hashtags": [string], "cta": string, "slide_structure": array or [], "changes_made": "what you changed and why" }',
  'hashtags must be an array of strings.',
  '</output_schema>',
  '',
  '<edge_cases>',
  'If feedback is empty/generic ("nao gostei"): change angle and tone, keep theme.',
  'If copy exceeds 2200 chars after edits: trim from end, never cut opening hook.',
  'Keep what worked in previous version — only fix what was flagged.',
  'In changes_made, explain specifically what changed and why.',
  '</edge_cases>'
].join('\n');

const user = [
  '<data>',
  '<original_idea>' + JSON.stringify(idea) + '</original_idea>',
  '<rejection_feedback>',
  'Type: ' + config.feedbackType.join(', '),
  'Notes: ' + config.feedbackNotes,
  '</rejection_feedback>',
  '<feedback_history>' + JSON.stringify(feedbacks) + '</feedback_history>',
  '</data>',
  '',
  'Regenerate the copy fixing the issues above.'
].join('\n');

const body = {
  model: 'claude-sonnet-4-20250514',
  max_tokens: 3000,
  system: system,
  messages: [{ role: 'user', content: user }]
};

return [{
  json: {
    claudeBody: JSON.stringify(body),
    anthropicKey: config.anthropicKey,
    entityId: config.entityId,
    currentIteration: idea.iteration_count || 0
  }
}];
