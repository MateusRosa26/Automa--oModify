// Submit to fal.ai queue — one item at a time (n8n iterates)
const config = $('Config').item.json;
const prompt = $input.first().json;

// Submit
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

// Poll for result (this single image)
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
  throw new Error('fal.ai timeout for prompt: ' + prompt.prompt.substring(0, 50));
}

return [{
  json: {
    idea_id: prompt.idea_id,
    variation_number: prompt.variation_number,
    style: prompt.style,
    prompt_used: prompt.prompt,
    fal_image_url: imageUrl,
    filename: prompt.idea_id + '_v' + prompt.variation_number + '_' + Date.now() + '.jpg'
  }
}];
