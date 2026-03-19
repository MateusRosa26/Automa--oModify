const allResponses = $input.all();
const cycleId = $('Create Cycle').first().json.id;
const dates = $('Prepare Copy').all().map(i => i.json.date);

const results = [];

for (let idx = 0; idx < allResponses.length; idx++) {
  const raw = allResponses[idx].json.content[0].text;
  const cleaned = raw.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
  const ideas = JSON.parse(cleaned);
  const date = dates[idx];

  for (const idea of ideas) {
    // Normalize hashtags: ensure always an array
    let hashtags = idea.hashtags;
    if (typeof hashtags === 'string') {
      hashtags = hashtags.split(/[\s,]+/).filter(h => h.length > 0);
    }
    if (!Array.isArray(hashtags)) {
      hashtags = [];
    }

    // Normalize slide_structure: ensure null or valid object
    let slides = idea.slide_structure;
    if (Array.isArray(slides) && slides.length === 0) {
      slides = null;
    }

    results.push({
      json: {
        cycle_id: cycleId,
        scheduled_date: date,
        recommendation_rank: idea.recommendation_rank,
        title: idea.title,
        copy: idea.copy,
        hashtags: hashtags,
        cta: idea.cta,
        format: idea.format,
        content_pillar: idea.content_pillar,
        target_persona: idea.target_persona,
        slide_structure: slides
      },
      pairedItem: { item: idx }
    });
  }
}

return results;
