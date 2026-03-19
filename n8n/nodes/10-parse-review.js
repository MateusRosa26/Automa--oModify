// Parse Review
const raw = $input.first().json.content[0].text;
const cleaned = raw.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
const review = JSON.parse(cleaned);
const strategy = $('Prepare Review').item.json.strategy;

return [{ json: { approved: review.approved, review: review, strategy: strategy } }];
