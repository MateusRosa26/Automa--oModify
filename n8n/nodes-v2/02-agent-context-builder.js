// Agent Context Builder — replaces Load Feedback v2
// Builds unified context: brand + style profile (performance, edit diffs, references) + feedback
const config = $('Config').item.json;
const url = config.supabaseUrl;
const key = config.supabaseKey;
const headers = { 'apikey': key, 'Authorization': 'Bearer ' + key };

// ── 1. Recent operator feedback (approvals/rejections) ──
const feedbacks = await this.helpers.httpRequest({
  method: 'GET',
  url: url + '/rest/v1/agent_feedback?order=created_at.desc&limit=20',
  headers
});

// ── 2. Recent idea approval patterns ──
const ideas = await this.helpers.httpRequest({
  method: 'GET',
  url: url + '/rest/v1/generated_ideas?approval_status=neq.pending&order=updated_at.desc&limit=30&select=title,content_pillar,format,target_persona,approval_status,rejection_reasons,channel',
  headers
});

// ── 3. Post performance data ──
const performance = await this.helpers.httpRequest({
  method: 'GET',
  url: url + '/rest/v1/post_performance?order=engagement_rate.desc&limit=20&select=idea_id,likes,comments,saves,shares,reach,impressions,engagement_rate,notes,metrics_finalized,generated_ideas(title,content_pillar,format,target_persona)',
  headers
});

// ── 4. Edit diffs (last 50) ──
const editDiffs = await this.helpers.httpRequest({
  method: 'GET',
  url: url + '/rest/v1/edit_diffs?order=created_at.desc&limit=50&select=field,diff_category,diff_detail',
  headers
});

// ── 5. Inspiration references (active only) ──
const references = await this.helpers.httpRequest({
  method: 'GET',
  url: url + '/rest/v1/inspiration_references?active=eq.true&order=created_at.desc&limit=15&select=type,description,tags,pillar',
  headers
});

// ── 6. Recent cycle themes (last 2 cycles) — avoid repetition ──
const recentIdeas = await this.helpers.httpRequest({
  method: 'GET',
  url: url + '/rest/v1/generated_ideas?recommendation_rank=eq.1&order=created_at.desc&limit=16&select=title,content_pillar,target_persona,format,scheduled_date,cycle_id',
  headers
});

// Group by cycle and extract themes
const cycleMap = {};
for (const idea of (recentIdeas || [])) {
  if (!cycleMap[idea.cycle_id]) cycleMap[idea.cycle_id] = [];
  cycleMap[idea.cycle_id].push({
    title: idea.title,
    pillar: idea.content_pillar,
    persona: idea.target_persona,
    format: idea.format,
    date: idea.scheduled_date
  });
}
const recentCycles = Object.values(cycleMap).slice(0, 2);
const recentThemes = recentCycles.flat();

// ── Build Style Profile ──

// Performance patterns
const approved = (ideas || []).filter(i => i.approval_status === 'approved');
const rejected = (ideas || []).filter(i => i.approval_status === 'rejected');

const topPosts = (performance || []).slice(0, 5).map(p => ({
  title: p.generated_ideas?.title,
  pillar: p.generated_ideas?.content_pillar,
  format: p.generated_ideas?.format,
  persona: p.generated_ideas?.target_persona,
  engagement_rate: p.engagement_rate,
  likes: p.likes,
  saves: p.saves,
  reach: p.reach
}));

const lowPosts = (performance || []).filter(p => p.engagement_rate < 2).slice(0, 3).map(p => ({
  title: p.generated_ideas?.title,
  pillar: p.generated_ideas?.content_pillar,
  format: p.generated_ideas?.format,
  engagement_rate: p.engagement_rate,
  notes: p.notes
}));

// Performance insights
let performanceInsights = null;
if (topPosts.length > 0) {
  // Best pillar by frequency in top posts
  const pillarCounts = {};
  topPosts.forEach(p => { if (p.pillar) pillarCounts[p.pillar] = (pillarCounts[p.pillar] || 0) + 1; });
  const bestPillar = Object.entries(pillarCounts).sort((a, b) => b[1] - a[1])[0];

  // Best format
  const formatCounts = {};
  topPosts.forEach(p => { if (p.format) formatCounts[p.format] = (formatCounts[p.format] || 0) + 1; });
  const bestFormat = Object.entries(formatCounts).sort((a, b) => b[1] - a[1])[0];

  const avgEngagement = topPosts.reduce((s, p) => s + (p.engagement_rate || 0), 0) / topPosts.length;

  performanceInsights = {
    best_pillar: bestPillar ? `${bestPillar[0]} (${bestPillar[1]} dos top ${topPosts.length})` : null,
    best_format: bestFormat ? `${bestFormat[0]} (${bestFormat[1]} dos top ${topPosts.length})` : null,
    avg_top_engagement: avgEngagement.toFixed(2) + '%',
    total_tracked: (performance || []).length
  };
}

// Edit diffs patterns
let operatorPreferences = null;
const diffs = editDiffs || [];
if (diffs.length > 0) {
  const categoryCounts = {};
  const fieldCounts = {};
  diffs.forEach(d => {
    categoryCounts[d.diff_category] = (categoryCounts[d.diff_category] || 0) + 1;
    fieldCounts[d.field] = (fieldCounts[d.field] || 0) + 1;
  });

  const topCategory = Object.entries(categoryCounts).sort((a, b) => b[1] - a[1])[0];
  const topField = Object.entries(fieldCounts).sort((a, b) => b[1] - a[1])[0];

  // Recent diff details for context
  const recentDetails = diffs.slice(0, 10)
    .filter(d => d.diff_detail)
    .map(d => `${d.field}: ${d.diff_detail}`);

  operatorPreferences = {
    total_edits: diffs.length,
    most_edited_field: topField ? `${topField[0]} (${topField[1]}x)` : null,
    most_common_change: topCategory ? `${topCategory[0]} (${topCategory[1]}x)` : null,
    recent_patterns: recentDetails.slice(0, 5)
  };
}

// References grouped by type
const refs = references || [];
const refsByType = {
  visual: refs.filter(r => r.type === 'visual').slice(0, 5).map(r => ({ description: r.description, tags: r.tags })),
  copy: refs.filter(r => r.type === 'copy').slice(0, 5).map(r => ({ description: r.description, tags: r.tags })),
  concept: refs.filter(r => r.type === 'concept').slice(0, 3).map(r => ({ description: r.description, tags: r.tags }))
};

// Feedback context
const feedbackContext = {
  total: (feedbacks || []).length,
  recent: (feedbacks || []).slice(0, 5).map(f => ({
    type: f.feedback_type,
    notes: f.feedback_notes
  }))
};

const approvalPatterns = {
  approved_count: approved.length,
  rejected_count: rejected.length,
  approved_pillars: approved.map(a => a.content_pillar).filter(Boolean),
  approved_formats: approved.map(a => a.format).filter(Boolean),
  rejected_reasons: rejected.slice(0, 5).map(r => ({
    title: r.title,
    reasons: r.rejection_reasons
  }))
};

// ── Build unified context ──
const styleProfile = {
  performance: performanceInsights ? {
    top_posts: topPosts,
    worst_posts: lowPosts,
    patterns: performanceInsights
  } : null,
  operator_preferences: operatorPreferences,
  references: refsByType,
  feedback: {
    operator_feedback: feedbackContext,
    approval_patterns: approvalPatterns
  }
};

return [{
  json: {
    feedbackContext: JSON.stringify(styleProfile),
    styleProfile,
    visualReferences: refsByType.visual,
    copyReferences: refsByType.copy,
    conceptReferences: refsByType.concept,
    recentThemes,
    hasPerformanceData: !!performanceInsights,
    hasEditDiffs: diffs.length > 0,
    hasReferences: refs.length > 0,
    hasRecentThemes: recentThemes.length > 0
  }
}];
