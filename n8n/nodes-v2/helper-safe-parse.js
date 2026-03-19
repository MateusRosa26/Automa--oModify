// Safe JSON parse helper — use this pattern in all Parse nodes
// Replace the raw JSON.parse with this:

function safeParseJSON(raw) {
  // 1. Remove markdown fences
  let cleaned = raw.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();

  // 2. Find JSON object or array
  const objStart = cleaned.indexOf('{');
  const arrStart = cleaned.indexOf('[');

  let start, end;
  if (arrStart !== -1 && (objStart === -1 || arrStart < objStart)) {
    start = arrStart;
    end = cleaned.lastIndexOf(']') + 1;
  } else if (objStart !== -1) {
    start = objStart;
    end = cleaned.lastIndexOf('}') + 1;
  } else {
    throw new Error('No JSON found in: ' + cleaned.substring(0, 100));
  }

  cleaned = cleaned.substring(start, end);

  try {
    return JSON.parse(cleaned);
  } catch (e) {
    throw new Error('JSON parse failed: ' + e.message + ' | Content: ' + cleaned.substring(0, 200));
  }
}

// Usage: const data = safeParseJSON($input.first().json.content[0].text);
