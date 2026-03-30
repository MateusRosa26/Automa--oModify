// Generate Images for promoted rank 2/3 idea — fetch idea, create 3 prompts, generate 3 images
const config = $input.first().json;

// Fetch the idea
const ideas = await this.helpers.httpRequest({
  method: 'GET',
  url: config.supabaseUrl + '/rest/v1/generated_ideas?id=eq.' + config.entityId + '&select=id,title,copy,format,content_pillar,target_persona',
  headers: { 'apikey': config.supabaseKey, 'Authorization': 'Bearer ' + config.supabaseKey }
});
const idea = ideas[0];

const system = [
  'You are an art director for ' + config.brand.name + '.',
  '',
  '<brand_visual>' + config.brand.visual + '</brand_visual>',
  '',
  '<output_schema>',
  'Return JSON array of 3 objects:',
  '[{ "variation_number": 1, "style": "editorial", "prompt": "ENGLISH prompt 80-150 words", "negative_prompt": "string" },',
  ' { "variation_number": 2, "style": "collage", "prompt": "...", "negative_prompt": "..." },',
  ' { "variation_number": 3, "style": "conceptual", "prompt": "...", "negative_prompt": "..." }]',
  '</output_schema>',
  '',
  '<constraints>',
  'Include brand palette hex codes: Terracota (#C97B4B), Off-white (#F5F4EF), Marrom (#2D2020), Rosa (#F5D5C0).',
  'Never request: rendered text, logos, detailed faces, fast fashion aesthetics.',
  'Each prompt 80-150 words in English. Specify lighting, composition, textures.',
  '</constraints>',
  '',
  '<edge_cases>',
  'If content_pillar is abstract (e.g. "Confianca", "Transparencia"): prefer conceptual style as variation 1.',
  'If format is collage: all 3 variations should be composition/moodboard — no editorial with model.',
  'Never request detailed frontal faces — silhouettes, profiles, or no people.',
  'If idea has no copy (promoted before copy was written): base prompts on title and pillar only.',
  '</edge_cases>'
].join('\n');

const user = '<data><content>Title: ' + idea.title + '\nPillar: ' + idea.content_pillar + '\nFormat: ' + idea.format + '</content></data>\n\nCreate 3 image prompts.';

const claudeResp = await this.helpers.httpRequest({
  method: 'POST',
  url: 'https://api.anthropic.com/v1/messages',
  headers: {
    'x-api-key': config.anthropicKey,
    'anthropic-version': '2023-06-01',
    'content-type': 'application/json'
  },
  body: JSON.stringify({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 2500,
    system: system,
    messages: [{ role: 'user', content: user }]
  })
});

const rawText = claudeResp.content[0].text;
const cleanedText = rawText.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
const prompts = JSON.parse(cleanedText);

// Generate 3 images
for (const p of prompts) {
  // fal.ai
  const falResp = await this.helpers.httpRequest({
    method: 'POST',
    url: 'https://queue.fal.run/fal-ai/flux-pro/v1.1',
    headers: { 'Authorization': 'Key ' + config.falAiKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt: p.prompt, image_size: { width: 1080, height: 1080 }, num_images: 1 })
  });

  let imgUrl;
  if (falResp.images && falResp.images[0]) {
    imgUrl = falResp.images[0].url;
  } else if (falResp.request_id) {
    for (let i = 0; i < 30; i++) {
      await new Promise(r => setTimeout(r, 3000));
      try {
        const result = await this.helpers.httpRequest({
          method: 'GET',
          url: 'https://queue.fal.run/fal-ai/flux-pro/requests/' + falResp.request_id,
          headers: { 'Authorization': 'Key ' + config.falAiKey }
        });
        if (result.images && result.images[0]) { imgUrl = result.images[0].url; break; }
      } catch (e) {}
    }
  }
  if (!imgUrl) continue;

  // Download + Upload
  const buf = await this.helpers.httpRequest({ method: 'GET', url: imgUrl, encoding: null, json: false });
  const fname = config.entityId + '_v' + p.variation_number + '_' + Date.now() + '.jpg';
  await this.helpers.httpRequest({
    method: 'POST',
    url: config.supabaseUrl + '/storage/v1/object/content-images/' + fname,
    headers: { 'apikey': config.supabaseKey, 'Authorization': 'Bearer ' + config.supabaseKey, 'Content-Type': 'image/jpeg' },
    body: buf, json: false
  });

  // Save to DB
  await this.helpers.httpRequest({
    method: 'POST',
    url: config.supabaseUrl + '/rest/v1/image_variations',
    headers: { 'apikey': config.supabaseKey, 'Authorization': 'Bearer ' + config.supabaseKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      idea_id: config.entityId,
      variation_number: p.variation_number,
      image_url: config.supabaseUrl + '/storage/v1/object/public/content-images/' + fname,
      prompt_used: p.prompt,
      format: p.style === 'collage' ? 'collage' : 'single_image'
    })
  });
}

return [{ json: { status: 'images_generated', entityId: config.entityId, count: prompts.length } }];
