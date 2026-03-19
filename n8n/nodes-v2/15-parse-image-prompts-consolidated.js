// Parse ALL image prompts — with error handling
const raw = $input.first().json.content[0].text;

// Clean markdown fences and any text before/after JSON
let cleaned = raw.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();

// Find the JSON array in the response (skip any text before it)
const arrayStart = cleaned.indexOf('[');
const arrayEnd = cleaned.lastIndexOf(']');
if (arrayStart === -1 || arrayEnd === -1) {
  throw new Error('No JSON array found in response: ' + cleaned.substring(0, 100));
}
cleaned = cleaned.substring(arrayStart, arrayEnd + 1);

let allPrompts;
try {
  allPrompts = JSON.parse(cleaned);
} catch (e) {
  throw new Error('Invalid JSON: ' + e.message + ' | First 200 chars: ' + cleaned.substring(0, 200));
}

return allPrompts.map((p, idx) => ({
  json: {
    idea_id: p.idea_id,
    variation_number: p.variation_number,
    style: p.style,
    prompt: p.prompt,
    negative_prompt: p.negative_prompt || 'ugly, deformed, blurry, low quality, text, watermark, logo'
  },
  pairedItem: { item: 0 }
}));
