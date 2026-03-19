// Generate image via fal.ai, upload to Supabase Storage, save to DB
const config = $('Config').item.json;
const prompt = $input.first().json;

// 1. Call fal.ai (queue mode)
const falResponse = await this.helpers.httpRequest({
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

// 2. Poll for result if queued
let imageUrl;
if (falResponse.images && falResponse.images[0]) {
  imageUrl = falResponse.images[0].url;
} else if (falResponse.request_id) {
  const reqId = falResponse.request_id;
  for (let i = 0; i < 30; i++) {
    await new Promise(r => setTimeout(r, 3000));
    try {
      const result = await this.helpers.httpRequest({
        method: 'GET',
        url: 'https://queue.fal.run/fal-ai/flux-pro/requests/' + reqId,
        headers: { 'Authorization': 'Key ' + config.falAiKey }
      });
      if (result.images && result.images[0]) {
        imageUrl = result.images[0].url;
        break;
      }
    } catch (e) {
      // Still processing, continue polling
    }
  }
}

if (!imageUrl) {
  throw new Error('fal.ai did not return image URL after polling');
}

// 3. Download image as buffer
const imageBuffer = await this.helpers.httpRequest({
  method: 'GET',
  url: imageUrl,
  encoding: null,
  json: false,
  resolveWithFullResponse: false
});

// 4. Upload to Supabase Storage
const filename = prompt.idea_id + '_v' + prompt.variation_number + '_' + Date.now() + '.jpg';
await this.helpers.httpRequest({
  method: 'POST',
  url: config.supabaseUrl + '/storage/v1/object/content-images/' + filename,
  headers: {
    'apikey': config.supabaseKey,
    'Authorization': 'Bearer ' + config.supabaseKey,
    'Content-Type': 'image/jpeg'
  },
  body: imageBuffer,
  json: false
});

const permanentUrl = config.supabaseUrl + '/storage/v1/object/public/content-images/' + filename;

// 5. Save to image_variations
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
    image_url: permanentUrl,
    prompt_used: prompt.prompt,
    format: prompt.style === 'collage' ? 'collage' : 'single_image'
  })
});

return [{
  json: {
    idea_id: prompt.idea_id,
    variation_number: prompt.variation_number,
    image_url: permanentUrl,
    status: 'saved'
  },
  pairedItem: { item: 0 }
}];
