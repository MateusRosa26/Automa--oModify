const allResponses = $input.all();
const cycleId = $('Create Cycle').first().json.id;
const dates = $('Prepare Agent 3 Input').all().map(i => i.json.date);

const results = [];

for (let idx = 0; idx < allResponses.length; idx++) {
  const raw = allResponses[idx].json.content[0].text;
  const cleaned = raw.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
  const ideas = JSON.parse(cleaned);
  const date = dates[idx];

  for (const idea of ideas) {
    results.push({
      json: {
        cycle_id: cycleId,
        scheduled_date: date,
        recommendation_rank: idea.recommendation_rank,
        title: idea.title,
        copy: idea.copy,
        hashtags: idea.hashtags,
        cta: idea.cta,
        format: idea.format,
        content_pillar: idea.content_pillar,
        target_persona: idea.target_persona,
        slide_structure: idea.slide_structure || null
      },
      pairedItem: { item: idx }
    });
  }
}

return results;
