// Parse Quality Review + save to each idea
const raw = $input.first().json.content[0].text;
const cleaned = raw.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
const review = JSON.parse(cleaned);
const config = $('Config').item.json;

// Update each idea with quality_review
for (const r of review.reviews) {
  await this.helpers.httpRequest({
    method: 'PATCH',
    url: config.supabaseUrl + '/rest/v1/generated_ideas?id=eq.' + r.idea_id,
    headers: {
      'apikey': config.supabaseKey,
      'Authorization': 'Bearer ' + config.supabaseKey,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      quality_review: {
        confidence_score: r.confidence_score,
        checks: r.checks,
        issues: r.issues,
        suggestions: r.suggestions
      }
    })
  });
}

// Checkpoint: save review summary to agent_outputs
const cycleId = $('Create Cycle').first().json.id;
await this.helpers.httpRequest({
  method: 'PATCH',
  url: config.supabaseUrl + '/rest/v1/content_cycles?id=eq.' + cycleId,
  headers: {
    'apikey': config.supabaseKey,
    'Authorization': 'Bearer ' + config.supabaseKey,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    agent_outputs: { quality_review: review.cycle_summary }
  })
});

return [{ json: { review: review } }];
