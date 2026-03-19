// Parse Research + Checkpoint save
const raw = $input.first().json.content[0].text;
const cleaned = raw.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
const research = JSON.parse(cleaned);

// Checkpoint: save to agent_outputs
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
  body: JSON.stringify({ agent_outputs: { research: research } })
});

return [{ json: { research: research.research || research } }];
