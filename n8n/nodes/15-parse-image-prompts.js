// Parse Agent 4A — extracts 3 prompts per idea
const allResponses = $input.all();
const ideaIds = $('Prepare Image Prompts').all().map(i => i.json.ideaId);

const results = [];

for (let idx = 0; idx < allResponses.length; idx++) {
  const raw = allResponses[idx].json.content[0].text;
  const cleaned = raw.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
  const prompts = JSON.parse(cleaned);
  const ideaId = ideaIds[idx];

  for (const p of prompts) {
    results.push({
      json: {
        idea_id: ideaId,
        variation_number: p.variation_number,
        style: p.style,
        prompt: p.prompt,
        negative_prompt: p.negative_prompt || 'ugly, deformed, blurry, low quality, text, watermark, logo',
        description_pt: p.description_pt
      },
      pairedItem: { item: idx }
    });
  }
}

return results;
