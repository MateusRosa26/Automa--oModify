// Regenerate Image — fetch image + parent idea, generate new prompts + images
const config = $input.first().json;

// Fetch the image variation
const images = await this.helpers.httpRequest({
  method: 'GET',
  url: config.supabaseUrl + '/rest/v1/image_variations?id=eq.' + config.entityId + '&select=*',
  headers: { 'apikey': config.supabaseKey, 'Authorization': 'Bearer ' + config.supabaseKey }
});
const image = images[0];

// Fetch parent idea
const ideas = await this.helpers.httpRequest({
  method: 'GET',
  url: config.supabaseUrl + '/rest/v1/generated_ideas?id=eq.' + image.idea_id + '&select=id,title,copy,format,content_pillar',
  headers: { 'apikey': config.supabaseKey, 'Authorization': 'Bearer ' + config.supabaseKey }
});
const idea = ideas[0];

const system = [
  'You are an art director for ' + config.brand.name + '.',
  '',
  '<role>',
  'Create a new image prompt based on feedback. Fix the visual issues flagged.',
  '</role>',
  '',
  '<brand_visual>' + config.brand.visual + '</brand_visual>',
  '',
  '<output_schema>',
  'Return JSON: { "prompt": "detailed prompt in ENGLISH, 80-150 words", "negative_prompt": "string", "description_pt": "Portuguese description", "changes_made": "what changed" }',
  '</output_schema>',
  '',
  '<edge_cases>',
  'If feedback is about colors/palette: use brand hex codes — Terracota (#C97B4B), Off-white (#F5F4EF), Marrom (#2D2020), Rosa (#F5D5C0).',
  'If feedback says "too generic": add more specific Brazilian elements (azulejos, tropical plants, natural wood).',
  'Never add detailed faces or text to images even if feedback requests it.',
  'Keep the same variation style (editorial/collage/conceptual) unless feedback explicitly asks to change.',
  '</edge_cases>'
].join('\n');

const user = [
  '<data>',
  '<original_prompt>' + (image.prompt_used || '') + '</original_prompt>',
  '<parent_idea>Title: ' + idea.title + ' | Pillar: ' + idea.content_pillar + '</parent_idea>',
  '<feedback>Type: ' + config.feedbackType.join(', ') + ' | Notes: ' + config.feedbackNotes + '</feedback>',
  '</data>',
  '',
  'Create a corrected image prompt.'
].join('\n');

const body = {
  model: 'claude-sonnet-4-20250514',
  max_tokens: 1500,
  system: system,
  messages: [{ role: 'user', content: user }]
};

return [{
  json: {
    claudeBody: JSON.stringify(body),
    anthropicKey: config.anthropicKey,
    entityId: config.entityId,
    ideaId: image.idea_id,
    variationNumber: image.variation_number,
    currentIteration: image.iteration_count || 0
  }
}];
