'use server'

import { createClient } from '@/lib/supabase/server'

const HAIKU_MODEL = 'claude-haiku-4-5-20251001'
const ANTHROPIC_KEY = process.env.ANTHROPIC_API_KEY ?? ''

export async function calculateAndSaveDiffs(ideaId: string) {
  const supabase = await createClient()

  const { data: idea } = await supabase
    .from('generated_ideas')
    .select('id, cycle_id, title, copy, hashtags, cta, original_snapshot')
    .eq('id', ideaId)
    .single()

  if (!idea?.original_snapshot) return

  const snapshot = idea.original_snapshot as Record<string, unknown>
  const fields = ['title', 'copy', 'hashtags', 'cta'] as const
  const diffs: Array<{ field: string; original: string; edited: string }> = []

  for (const field of fields) {
    const original = JSON.stringify(snapshot[field] ?? '')
    const edited = JSON.stringify(idea[field] ?? '')
    if (original !== edited) {
      diffs.push({ field, original: String(snapshot[field] ?? ''), edited: String(idea[field] ?? '') })
    }
  }

  if (diffs.length === 0) return

  for (const diff of diffs) {
    const classification = await classifyDiff(diff.field, diff.original, diff.edited)
    await supabase.from('edit_diffs').insert({
      idea_id: ideaId,
      cycle_id: idea.cycle_id,
      field: diff.field,
      original_value: diff.original,
      edited_value: diff.edited,
      diff_category: classification.category,
      diff_detail: classification.detail,
    })
  }
}

async function classifyDiff(field: string, original: string, edited: string) {
  if (!ANTHROPIC_KEY) return { category: 'minor_edit', detail: 'No API key' }

  try {
    const resp = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': ANTHROPIC_KEY,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: HAIKU_MODEL,
        max_tokens: 200,
        system: 'Classify this content edit. Return ONLY JSON: {"category":"tone_shift|length_change|hook_change|cta_change|hashtag_change|structure_change|minor_edit","detail":"brief description in Portuguese"}',
        messages: [{
          role: 'user',
          content: `Field: ${field}\nOriginal: ${original.substring(0, 500)}\nEdited: ${edited.substring(0, 500)}\n\nClassify this edit.`
        }]
      })
    })
    const data = await resp.json()
    const text = data.content?.[0]?.text ?? '{}'
    const cleaned = text.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim()
    return JSON.parse(cleaned)
  } catch {
    return { category: 'minor_edit', detail: 'classification failed' }
  }
}
