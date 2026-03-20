// Workflow 8 — Performance Collector
// Daily at 10h: fetch Instagram metrics for published posts
// Nodes: Config → Fetch Posts → Loop API → Save Metrics → Mark Finalized

// ═══════════════════════════════════════════════════════════════
// NODE 1: Config (same as Workflow 6 Config, copy this)
// ═══════════════════════════════════════════════════════════════

// --- START NODE: w8-config ---
// Type: n8n-nodes-base.code
const SK = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.' + 'eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB6dmZ3aHV3ZWtwdmZlcmd2dW1xIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3MzQwODA0OCwiZXhwIjoyMDg4OTg0MDQ4fQ.' + 'RKGLUZDtiaaFNCPUub47GtGLu9bpS41fFhldbT5hy6E';
const supabaseUrl = 'https://pzvfwhuwekpvfergvumq.supabase.co';
const headers = { 'apikey': SK, 'Authorization': 'Bearer ' + SK };

// Load Instagram token from system_credentials (auto-refreshed by Workflow 9)
let igToken = '';
let igUserId = '';
try {
  const cred = await this.helpers.httpRequest({
    method: 'GET',
    url: supabaseUrl + '/rest/v1/system_credentials?id=eq.instagram_token&limit=1',
    headers
  });
  if (cred && cred.length > 0) {
    igToken = cred[0].value;
    igUserId = (cred[0].metadata || {}).ig_user_id || '';
  }
} catch (e) {
  // No token available — will skip gracefully
}

return [{
  json: {
    supabaseUrl,
    supabaseKey: SK,
    igToken,
    igUserId
  }
}];
// --- END NODE: w8-config ---


// ═══════════════════════════════════════════════════════════════
// NODE 2: Fetch Posts with instagram_post_id
// ═══════════════════════════════════════════════════════════════

// --- START NODE: w8-fetch-posts ---
// Type: n8n-nodes-base.code
// Fetches posts that have an instagram_post_id and need metrics
/*
const config = $('Config').item.json;
const url = config.supabaseUrl;
const key = config.supabaseKey;
const headers = { 'apikey': key, 'Authorization': 'Bearer ' + key };

// Get posts with instagram_post_id that aren't finalized yet
const posts = await this.helpers.httpRequest({
  method: 'GET',
  url: url + '/rest/v1/posts?instagram_post_id=not.is.null&select=id,instagram_post_id,created_at',
  headers
});

// Get existing performance records to check which are finalized
const perfRecords = await this.helpers.httpRequest({
  method: 'GET',
  url: url + '/rest/v1/post_performance?metrics_finalized=eq.true&select=post_id',
  headers
});

const finalizedPostIds = new Set((perfRecords || []).map(p => p.post_id));
const now = new Date();

const toFetch = (posts || []).filter(p => {
  // Skip already finalized
  if (finalizedPostIds.has(p.id)) return false;

  // Only fetch if post is at least 48h old
  const postAge = (now - new Date(p.created_at)) / (1000 * 60 * 60);
  return postAge >= 48;
});

if (toFetch.length === 0) {
  return [{ json: { skip: true, reason: 'No posts need metric fetching' } }];
}

return toFetch.map(p => ({
  json: {
    postId: p.id,
    shortcode: p.instagram_post_id,
    postAge: Math.floor((now - new Date(p.created_at)) / (1000 * 60 * 60 * 24)),
    config
  }
}));
*/
// --- END NODE: w8-fetch-posts ---


// ═══════════════════════════════════════════════════════════════
// NODE 3: Instagram Graph API — fetch metrics per post
// ═══════════════════════════════════════════════════════════════

// --- START NODE: w8-fetch-metrics ---
// Type: n8n-nodes-base.code
// This node runs once per post (after Split/Loop)
// Token is loaded from system_credentials by Config node (auto-refreshed by Workflow 9)
/*
const item = $input.first().json;
const config = item.config;
const igToken = config.igToken;
const igUserId = config.igUserId;

if (!igToken || !igUserId) {
  return [{ json: { ...item, skip: true, reason: 'No Instagram token in system_credentials. Run setup first (see w9-token-refresher.js).' } }];
}

try {
  // Step 1: Resolve shortcode to media ID
  // List recent media and find matching shortcode
  const mediaList = await this.helpers.httpRequest({
    method: 'GET',
    url: 'https://graph.facebook.com/v19.0/' + igUserId + '/media',
    qs: {
      fields: 'id,shortcode,timestamp',
      limit: 50,
      access_token: igToken
    }
  });

  const media = (mediaList.data || []).find(m => m.shortcode === item.shortcode);
  if (!media) {
    return [{ json: { ...item, skip: true, reason: 'Shortcode not found in recent media' } }];
  }

  // Step 2: Fetch insights
  const insights = await this.helpers.httpRequest({
    method: 'GET',
    url: 'https://graph.facebook.com/v19.0/' + media.id + '/insights',
    qs: {
      metric: 'impressions,reach,saved,likes,comments,shares',
      access_token: igToken
    }
  });

  const metricsMap = {};
  for (const metric of (insights.data || [])) {
    metricsMap[metric.name] = metric.values?.[0]?.value || 0;
  }

  const reach = metricsMap.reach || 0;
  const engagement = (metricsMap.likes || 0) + (metricsMap.comments || 0) + (metricsMap.saved || 0) + (metricsMap.shares || 0);
  const engagementRate = reach > 0 ? ((engagement / reach) * 100) : 0;

  return [{
    json: {
      postId: item.postId,
      shortcode: item.shortcode,
      postAge: item.postAge,
      metrics: {
        impressions: metricsMap.impressions || 0,
        reach: reach,
        likes: metricsMap.likes || 0,
        comments: metricsMap.comments || 0,
        saves: metricsMap.saved || 0,
        shares: metricsMap.shares || 0,
        engagement_rate: Math.round(engagementRate * 100) / 100
      },
      shouldFinalize: item.postAge >= 7,
      config
    }
  }];

} catch (err) {
  // If 401, token expired
  if (err.statusCode === 401 || (err.message && err.message.includes('OAuthException'))) {
    return [{ json: { ...item, skip: true, reason: 'Instagram token expired — needs refresh', error: err.message } }];
  }
  throw err;
}
*/
// --- END NODE: w8-fetch-metrics ---


// ═══════════════════════════════════════════════════════════════
// NODE 4: Save metrics to post_performance
// ═══════════════════════════════════════════════════════════════

// --- START NODE: w8-save-metrics ---
// Type: n8n-nodes-base.code
/*
const item = $input.first().json;
if (item.skip) {
  return [{ json: item }];
}

const config = item.config;
const url = config.supabaseUrl;
const key = config.supabaseKey;
const headers = {
  'apikey': key,
  'Authorization': 'Bearer ' + key,
  'Content-Type': 'application/json',
  'Prefer': 'resolution=merge-duplicates'
};

const m = item.metrics;

// Upsert: if post_performance record exists for this post, update it; otherwise create
// First check if record exists
const existing = await this.helpers.httpRequest({
  method: 'GET',
  url: url + '/rest/v1/post_performance?post_id=eq.' + item.postId + '&limit=1',
  headers: { 'apikey': key, 'Authorization': 'Bearer ' + key }
});

if (existing && existing.length > 0) {
  // Update existing record
  await this.helpers.httpRequest({
    method: 'PATCH',
    url: url + '/rest/v1/post_performance?id=eq.' + existing[0].id,
    headers,
    body: JSON.stringify({
      likes: m.likes,
      comments: m.comments,
      saves: m.saves,
      shares: m.shares,
      reach: m.reach,
      impressions: m.impressions,
      engagement_rate: m.engagement_rate,
      metrics_finalized: item.shouldFinalize
    })
  });
} else {
  // Create new record
  await this.helpers.httpRequest({
    method: 'POST',
    url: url + '/rest/v1/post_performance',
    headers,
    body: JSON.stringify({
      post_id: item.postId,
      likes: m.likes,
      comments: m.comments,
      saves: m.saves,
      shares: m.shares,
      reach: m.reach,
      impressions: m.impressions,
      engagement_rate: m.engagement_rate,
      metrics_finalized: item.shouldFinalize,
      published_at: new Date().toISOString()
    })
  });
}

return [{
  json: {
    status: item.shouldFinalize ? 'finalized' : 'updated',
    postId: item.postId,
    engagement_rate: m.engagement_rate
  }
}];
*/
// --- END NODE: w8-save-metrics ---
