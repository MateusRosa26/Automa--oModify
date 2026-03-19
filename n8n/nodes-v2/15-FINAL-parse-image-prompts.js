// Parse ALL image prompts — robust extraction
const raw = $input.first().json.content[0].text;

// Remove markdown fences
let text = raw.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();

// The assistant was prefilled with '[{', so the response continues from there
// Prepend '[{' to make it a complete JSON array
if (!text.startsWith('[')) {
  text = '[{' + text;
} else if (!text.startsWith('[{')) {
  text = '[{' + text.substring(1);
}

// Find the end of the JSON array
const lastBracket = text.lastIndexOf(']');
if (lastBracket !== -1) {
  text = text.substring(0, lastBracket + 1);
}

let allPrompts;
try {
  allPrompts = JSON.parse(text);
} catch (e) {
  // Try to find array in the text
  const start = text.indexOf('[');
  const end = text.lastIndexOf(']');
  if (start !== -1 && end !== -1) {
    try {
      allPrompts = JSON.parse(text.substring(start, end + 1));
    } catch (e2) {
      throw new Error('Cannot parse image prompts JSON: ' + e2.message + ' | First 200: ' + text.substring(0, 200));
    }
  } else {
    throw new Error('No JSON array found: ' + text.substring(0, 200));
  }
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
