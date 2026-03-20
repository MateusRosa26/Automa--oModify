// Parse Copy Multichannel — handles 6 ideas (3 Instagram + 3 TikTok) per day
// Adds channel field + original_snapshot for edit diff tracking
const allResponses = $input.all();
const cycleId = $('Create Cycle').first().json.id;
const dates = $('Prepare Copy Multichannel').all().map(i => i.json.date);
const results = [];

for (let idx = 0; idx < allResponses.length; idx++) {
  const raw = allResponses[idx].json.content[0].text;
  const cleaned = raw.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
  const ideas = JSON.parse(cleaned);
  const date = dates[idx];

  for (const idea of ideas) {
    // Normalize hashtags
    let hashtags = idea.hashtags;
    if (typeof hashtags === 'string') {
      hashtags = hashtags.split(/[\s,]+/).filter(h => h.length > 0);
    }

    // Determine channel (default to instagram for backwards compatibility)
    const channel = idea.channel || 'instagram';

    // Build the idea record
    const record = {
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
      slide_structure: idea.slide_structure || null,
      channel: channel,
      // Snapshot of original state for edit diff tracking
      original_snapshot: {
        title: idea.title,
        copy: idea.copy,
        hashtags: hashtags,
        cta: idea.cta,
        slide_structure: idea.slide_structure || null
      }
    };

    results.push({
      json: record,
      pairedItem: { item: idx }
    });
  }
}

return results;
