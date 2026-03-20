const response = $input.first().json;
const raw = response.content[0].text;

// Remove markdown code fences if present
const cleaned = raw.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
const goals = JSON.parse(cleaned);

const month = $('Config').item.json.currentMonth;

return [{
  json: {
    month: month,
    followers_target: goals.followers_target,
    reach_target: goals.reach_target,
    engagement_rate_target: goals.engagement_rate_target,
    post_frequency: goals.post_frequency,
    strategic_context: goals.strategic_context,
    content_priorities: goals.content_priorities
  }
}];
