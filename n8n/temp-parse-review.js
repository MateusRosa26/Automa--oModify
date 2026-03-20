const response = $input.first().json;
const raw = response.content[0].text;
const cleaned = raw.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
const review = JSON.parse(cleaned);

const prevData = $('Prepare Review Input').item.json;
const goals = prevData.goals;

return [{
  json: {
    approved: review.approved,
    iteration: prevData.iteration,
    reviewData: {
      overall_score: review.overall_score,
      issues: review.issues,
      suggestions: review.suggestions,
      reasoning: review.reasoning
    },
    month: goals.month,
    followers_target: goals.followers_target,
    reach_target: goals.reach_target,
    engagement_rate_target: goals.engagement_rate_target,
    post_frequency: goals.post_frequency,
    strategic_context: goals.strategic_context,
    content_priorities: goals.content_priorities
  }
}];
