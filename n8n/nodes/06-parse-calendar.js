// Parse Calendar + Checkpoint
const raw = $input.first().json.content[0].text;
const cleaned = raw.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
const calendar = JSON.parse(cleaned);

// Checkpoint
const config = $('Config').item.json;
const cycleId = $('Create Cycle').first().json.id;

await this.helpers.httpRequest({
  method: 'PATCH',
  url: config.supabaseUrl + '/rest/v1/content_cycles?id=eq.' + cycleId,
  headers: {
    'apikey': config.supabaseKey,
    'Authorization': 'Bearer ' + config.supabaseKey,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({ agent_outputs: { calendar: calendar } })
});

return [{ json: { calendar: calendar } }];
