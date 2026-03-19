// Load Feedback + Post Performance — self-learning context
const config = $('Config').item.json;
const url = config.supabaseUrl;
const key = config.supabaseKey;
const headers = { 'apikey': key, 'Authorization': 'Bearer ' + key };

// 1. Recent operator feedback (approvals/rejections)
const feedbacks = await this.helpers.httpRequest({
  method: 'GET',
  url: url + '/rest/v1/agent_feedback?order=created_at.desc&limit=20',
  headers
});

// 2. Recent idea approval patterns
const ideas = await this.helpers.httpRequest({
  method: 'GET',
  url: url + '/rest/v1/generated_ideas?approval_status=neq.pending&order=updated_at.desc&limit=30&select=title,content_pillar,format,target_persona,approval_status,rejection_reasons',
  headers
});

// 3. Post performance data — what actually worked
const performance = await this.helpers.httpRequest({
  method: 'GET',
  url: url + '/rest/v1/post_performance?order=engagement_rate.desc&limit=20&select=idea_id,likes,comments,saves,shares,reach,engagement_rate,notes,generated_ideas(title,content_pillar,format,target_persona)',
  headers
});

const approved = (ideas || []).filter(i => i.approval_status === 'approved');
const rejected = (ideas || []).filter(i => i.approval_status === 'rejected');

// Rank posts by engagement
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

const feedbackContext = {
  operator_feedback: {
    total: (feedbacks || []).length,
    recent: (feedbacks || []).slice(0, 5).map(f => ({
      type: f.feedback_type,
      notes: f.feedback_notes
    }))
  },
  approval_patterns: {
    approved_count: approved.length,
    rejected_count: rejected.length,
    approved_pillars: approved.map(a => a.content_pillar).filter(Boolean),
    approved_formats: approved.map(a => a.format).filter(Boolean),
    rejected_reasons: rejected.slice(0, 5).map(r => ({
      title: r.title,
      reasons: r.rejection_reasons
    }))
  },
  post_performance: {
    total_tracked: (performance || []).length,
    top_performing: topPosts,
    low_performing: lowPosts,
    insights: topPosts.length > 0 ? {
      best_pillar: topPosts[0]?.pillar,
      best_format: topPosts[0]?.format,
      best_persona: topPosts[0]?.persona,
      avg_engagement: topPosts.reduce((s, p) => s + (p.engagement_rate || 0), 0) / (topPosts.length || 1)
    } : null
  }
};

return [{
  json: {
    feedbackContext: JSON.stringify(feedbackContext)
  }
}];
