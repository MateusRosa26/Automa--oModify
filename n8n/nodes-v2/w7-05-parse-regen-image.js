// Parse new image prompt, generate via fal.ai, upload, update DB
const raw = $input.first().json.content[0].text;
const cleaned = raw.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
const regen = JSON.parse(cleaned);
const prev = $('Regenerate Image').item.json;
const config = $('Config').item.json;

// 1. Call fal.ai
const falResponse = await this.helpers.httpRequest({
  method: 'POST',
  url: 'https://queue.fal.run/fal-ai/flux-pro/v1.1',
  headers: {
    'Authorization': 'Key ' + config.falAiKey,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    prompt: regen.prompt,
    image_size: { width: 1080, height: 1080 },
    num_images: 1
  })
});

// 2. Poll for result
let imageUrl;
if (falResponse.images && falResponse.images[0]) {
  imageUrl = falResponse.images[0].url;
} else if (falResponse.request_id) {
  for (let i = 0; i < 30; i++) {
    await new Promise(r => setTimeout(r, 3000));
    try {
      const result = await this.helpers.httpRequest({
        method: 'GET',
        url: 'https://queue.fal.run/fal-ai/flux-pro/requests/' + falResponse.request_id,
        headers: { 'Authorization': 'Key ' + config.falAiKey }
      });
      if (result.images && result.images[0]) {
        imageUrl = result.images[0].url;
        break;
      }
    } catch (e) {}
  }
}
if (!imageUrl) throw new Error('fal.ai timeout');

// 3. Download + Upload
const imageBuffer = await this.helpers.httpRequest({
  method: 'GET', url: imageUrl, encoding: null, json: false
});
const filename = prev.ideaId + '_v' + prev.variationNumber + '_regen_' + Date.now() + '.jpg';
await this.helpers.httpRequest({
  method: 'POST',
  url: config.supabaseUrl + '/storage/v1/object/content-images/' + filename,
  headers: {
    'apikey': config.supabaseKey,
    'Authorization': 'Bearer ' + config.supabaseKey,
    'Content-Type': 'image/jpeg'
  },
  body: imageBuffer, json: false
});
const permanentUrl = config.supabaseUrl + '/storage/v1/object/public/content-images/' + filename;

// 4. Update image_variation
await this.helpers.httpRequest({
  method: 'PATCH',
  url: config.supabaseUrl + '/rest/v1/image_variations?id=eq.' + prev.entityId,
  headers: {
    'apikey': config.supabaseKey,
    'Authorization': 'Bearer ' + config.supabaseKey,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    image_url: permanentUrl,
    prompt_used: regen.prompt,
    iteration_count: prev.currentIteration + 1,
    approval_status: 'pending',
    rejection_reasons: [],
    rejection_notes: null
  })
});

return [{ json: { status: 'image_regenerated', entityId: prev.entityId, image_url: permanentUrl } }];
