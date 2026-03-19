// Image pipeline for ONE prompt: fal.ai -> save URL to DB
// Upload to Storage will be done separately or images served from fal.ai CDN
const config = $('Config').item.json;
const prompt = $input.first().json;

// 1. Submit to fal.ai
const falResp = await this.helpers.httpRequest({
  method: 'POST',
  url: 'https://queue.fal.run/fal-ai/flux-pro/v1.1',
  headers: {
    'Authorization': 'Key ' + config.falAiKey,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    prompt: prompt.prompt,
    image_size: { width: 1080, height: 1080 },
    num_images: 1
  })
});

// 2. Poll for result
let imageUrl = null;
if (falResp.images && falResp.images[0]) {
  imageUrl = falResp.images[0].url;
} else if (falResp.request_id) {
  for (let i = 0; i < 40; i++) {
    await new Promise(r => setTimeout(r, 3000));
    try {
      const result = await this.helpers.httpRequest({
        method: 'GET',
        url: 'https://queue.fal.run/fal-ai/flux-pro/requests/' + falResp.request_id,
        headers: { 'Authorization': 'Key ' + config.falAiKey }
      });
      if (result.images && result.images[0]) {
        imageUrl = result.images[0].url;
        break;
      }
    } catch (e) {}
  }
}

if (!imageUrl) {
  return [{ json: { status: 'skipped', idea_id: prompt.idea_id, reason: 'fal.ai timeout' } }];
}

// 3. Save to image_variations with fal.ai URL
// fal.ai URLs are persistent on their CDN (v3.fal.media)
await this.helpers.httpRequest({
  method: 'POST',
  url: config.supabaseUrl + '/rest/v1/image_variations',
  headers: {
    'apikey': config.supabaseKey,
    'Authorization': 'Bearer ' + config.supabaseKey,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    idea_id: prompt.idea_id,
    variation_number: prompt.variation_number,
    image_url: imageUrl,
    prompt_used: prompt.prompt,
    format: prompt.style === 'collage' ? 'collage' : 'single_image'
  })
});

return [{
  json: {
    status: 'saved',
    idea_id: prompt.idea_id,
    variation_number: prompt.variation_number,
    image_url: imageUrl
  }
}];
