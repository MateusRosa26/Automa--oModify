// Load Feedback History — runs after Create Cycle
// Fetches last 20 feedbacks + last 3 cycles' approval patterns
const config = $('Config').item.json;
const supabaseUrl = config.supabaseUrl;
const supabaseKey = config.supabaseKey;

// Fetch recent feedback
const feedbackResp = await this.helpers.httpRequest({
  method: 'GET',
  url: supabaseUrl + '/rest/v1/agent_feedback?order=created_at.desc&limit=20',
  headers: {
    'apikey': supabaseKey,
    'Authorization': 'Bearer ' + supabaseKey
  }
});

// Fetch recent approved/rejected ideas for learning
const ideasResp = await this.helpers.httpRequest({
  method: 'GET',
  url: supabaseUrl + '/rest/v1/generated_ideas?approval_status=neq.pending&order=updated_at.desc&limit=30&select=title,content_pillar,approval_status,rejection_reasons,quality_review',
  headers: {
    'apikey': supabaseKey,
    'Authorization': 'Bearer ' + supabaseKey
  }
});

const approved = (ideasResp || []).filter(i => i.approval_status === 'approved');
const rejected = (ideasResp || []).filter(i => i.approval_status === 'rejected');

const feedbackContext = {
  total_feedbacks: (feedbackResp || []).length,
  recent_feedbacks: (feedbackResp || []).slice(0, 5).map(f => ({
    type: f.feedback_type,
    notes: f.feedback_notes,
    entity: f.entity_type
  })),
  approval_patterns: {
    approved_count: approved.length,
    rejected_count: rejected.length,
    common_rejections: rejected.slice(0, 5).map(r => ({
      title: r.title,
      reasons: r.rejection_reasons
    })),
    successful_pillars: approved.map(a => a.content_pillar).filter(Boolean)
  }
};

return [{
  json: {
    feedbackContext: JSON.stringify(feedbackContext)
  }
}];
