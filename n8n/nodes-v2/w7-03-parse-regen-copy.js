// Parse regenerated copy + update idea in DB
const raw = $input.first().json.content[0].text;
const cleaned = raw.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
const regen = JSON.parse(cleaned);
const prev = $('Regenerate Copy').item.json;
const config = $('Config').item.json;

// Normalize hashtags
let hashtags = regen.hashtags;
if (typeof hashtags === 'string') {
  hashtags = hashtags.split(/[\s,]+/).filter(h => h.length > 0);
}

// Update the idea
await this.helpers.httpRequest({
  method: 'PATCH',
  url: config.supabaseUrl + '/rest/v1/generated_ideas?id=eq.' + prev.entityId,
  headers: {
    'apikey': config.supabaseKey,
    'Authorization': 'Bearer ' + config.supabaseKey,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    title: regen.title,
    copy: regen.copy,
    hashtags: hashtags,
    cta: regen.cta,
    slide_structure: regen.slide_structure || null,
    iteration_count: prev.currentIteration + 1,
    approval_status: 'pending',
    rejection_reasons: [],
    rejection_notes: null
  })
});

return [{ json: { status: 'copy_regenerated', entityId: prev.entityId, changes: regen.changes_made } }];
