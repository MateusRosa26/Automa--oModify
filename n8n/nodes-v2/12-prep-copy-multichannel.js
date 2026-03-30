// Copy Writer Agent (3) — Multi-channel: Instagram + TikTok
// Generates 3 Instagram + 3 TikTok variations per day in a single call
const items = $input.all();
const config = $('Config').item.json;
const feedback = $('Agent Context Builder').item.json.feedbackContext;
const styleProfile = $('Agent Context Builder').item.json.styleProfile;
const brand = config.brand;

// Build style context block
let styleBlock = '';
if (styleProfile) {
  if (styleProfile.operator_preferences) {
    styleBlock += '\n<operator_preferences>\n' + JSON.stringify(styleProfile.operator_preferences) + '\n</operator_preferences>\n';
  }
  if (styleProfile.performance) {
    styleBlock += '\n<performance_patterns>\n' + JSON.stringify(styleProfile.performance.patterns) + '\n</performance_patterns>\n';
  }
}

// Copy references
const copyRefs = $('Agent Context Builder').item.json.copyReferences || [];
let copyRefsBlock = '';
if (copyRefs.length > 0) {
  copyRefsBlock = '\n<copy_references>\n' + copyRefs.map(r => '- ' + r.description + ' [' + (r.tags || []).join(', ') + ']').join('\n') + '\n</copy_references>\n';
}

const system = [
  'You are a social media copywriter for ' + brand.name + '.',
  '',
  '<role>',
  'Create content for BOTH Instagram AND TikTok for the assigned day.',
  'For Instagram: 3 ranked content variations (carousel/collage, caption).',
  'For TikTok: 3 ranked content variations (video script with timestamps, strong 3s hook).',
  'Total: 6 variations (3 Instagram + 3 TikTok).',
  'Rank 1: strongest idea, most creative, best aligned with strategy.',
  'Rank 2: alternative angle, different approach.',
  'Rank 3: safe fallback, proven format.',
  '</role>',
  '',
  '<brand_voice>',
  brand.tone,
  '</brand_voice>',
  '',
  '<brand_context>',
  'Mission: ' + brand.mission,
  'Tagline: ' + brand.tagline,
  'Personas: ' + brand.personas,
  '</brand_context>',
  styleBlock,
  copyRefsBlock,
  '<output_schema>',
  'Return a JSON array of exactly 6 objects (3 Instagram, then 3 TikTok):',
  '[{',
  '  "channel": "instagram",',
  '  "recommendation_rank": 1,',
  '  "title": "post title or first slide text",',
  '  "copy": "full caption, max 2200 chars, use \\n\\n for paragraphs",',
  '  "hashtags": ["#modifybr", "#tag2", "..."],',
  '  "cta": "call to action text",',
  '  "format": "carousel|collage",',
  '  "content_pillar": "pillar name",',
  '  "target_persona": "persona name",',
  '  "slide_structure": [{"slide": 1, "text": "...", "visual_note": "..."}],',
  '  "approach_description": "what makes this variation unique"',
  '}, {',
  '  "channel": "tiktok",',
  '  "recommendation_rank": 1,',
  '  "title": "hook dos primeiros 3 segundos",',
  '  "copy": "script completo do vídeo",',
  '  "hashtags": ["#modifybr", "#modaautoral", "#fashiontok"],',
  '  "cta": "call to action for TikTok",',
  '  "format": "reel",',
  '  "content_pillar": "pillar name",',
  '  "target_persona": "persona name",',
  '  "slide_structure": [{"timestamp": "0-3s", "type": "hook", "text": "..."}, {"timestamp": "3-15s", "type": "content", "text": "..."}, {"timestamp": "15-20s", "type": "cta", "text": "..."}],',
  '  "approach_description": "what makes this variation unique"',
  '}]',
  '',
  'INSTAGRAM rules:',
  '- For collage format, set slide_structure to [].',
  '- hashtags: 5-10 items, always include #modifybr.',
  '- Max 2200 characters per copy.',
  '',
  'TIKTOK rules:',
  '- format is always "reel".',
  '- slide_structure uses timestamps (0-3s, 3-15s, etc.).',
  '- Hook must grab attention in first 3 seconds.',
  '- Use trending language, more casual and direct.',
  '- hashtags: 3-7 items, include #modifybr and relevant TikTok tags.',
  '- Copy is the full video script with natural speech patterns.',
  '</output_schema>',
  '',
  '<constraints>',
  'Write in natural Brazilian Portuguese.',
  'Each variation must have a genuinely different approach.',
  'Instagram: first carousel slide must have a strong hook (max 50 chars). Intermediate slides max 150 chars.',
  'TikTok: first 3 seconds must have an irresistible hook (question, bold statement, or surprising fact).',
  'Never use fast fashion language or excessive emojis.',
  'Both channels should tell the same core story but adapted for each format.',
  '</constraints>',
  '',
  '<tone_per_persona>',
  'Consciente Criativa: inspirador, storytelling, proposito, brasilidade.',
  'Profissional Autentica: sofisticado, pratico, qualidade, exclusividade.',
  'Pratico Exigente: direto, eficiente, duravel, sem enrolacao.',
  '</tone_per_persona>',
  '',
  '<edge_cases>',
  'If strategy has no content_hooks: create your own based on theme and strategic_angle.',
  'If format is collage: return slide_structure as [] for Instagram.',
  'If feedback is empty/generic: change angle and tone, keep theme.',
  'If copy exceeds 2200 chars: trim from end, never cut the opening hook.',
  '</edge_cases>'
].join('\n');

return items.map(item => {
  const day = item.json;

  const user = [
    '<data>',
    '<assignment>',
    'Date: ' + day.date,
    'Pillar: ' + day.pillar,
    'Format: ' + day.format,
    'Persona: ' + day.target_persona,
    'Theme: ' + day.theme_hint,
    '</assignment>',
    '<strategy>' + JSON.stringify(day.strategy) + '</strategy>',
    '<feedback_history>' + feedback + '</feedback_history>',
    '</data>',
    '',
    'Create 3 Instagram + 3 TikTok ranked variations for this day.'
  ].join('\n');

  const body = {
    model: 'claude-sonnet-4-20250514',
    max_tokens: 6000,
    system: system,
    messages: [{ role: 'user', content: user }]
  };

  return {
    json: {
      claudeBody: JSON.stringify(body),
      anthropicKey: config.anthropicKey,
      date: day.date
    }
  };
});
