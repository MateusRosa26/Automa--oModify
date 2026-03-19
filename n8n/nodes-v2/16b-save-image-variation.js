// Save image variation to DB after upload
// This runs after: fal.ai poll -> HTTP Download -> HTTP Upload
const config = $('Config').item.json;
const allItems = $input.all();
const falData = $('Call fal.ai').all();

const results = [];

for (let idx = 0; idx < allItems.length; idx++) {
  const item = allItems[idx].json;
  const meta = falData[idx]?.json || item;

  const permanentUrl = config.supabaseUrl + '/storage/v1/object/public/content-images/' + meta.filename;

  await this.helpers.httpRequest({
    method: 'POST',
    url: config.supabaseUrl + '/rest/v1/image_variations',
    headers: {
      'apikey': config.supabaseKey,
      'Authorization': 'Bearer ' + config.supabaseKey,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      idea_id: meta.idea_id,
      variation_number: meta.variation_number,
      image_url: permanentUrl,
      prompt_used: meta.prompt_used,
      format: meta.style === 'collage' ? 'collage' : 'single_image'
    })
  });

  results.push({
    json: { idea_id: meta.idea_id, variation_number: meta.variation_number, image_url: permanentUrl },
    pairedItem: { item: idx }
  });
}

return results;
