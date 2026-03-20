// Workflow 9 — Instagram Token Auto-Refresh
// Runs weekly (every Sunday at 3h). Refreshes the long-lived token before it expires.
//
// Long-lived tokens last 60 days. Refreshing weekly means the token never expires
// as long as the workflow keeps running. If it fails, the operator gets notified.
//
// Setup: operator runs this ONCE manually with the initial long-lived token
// saved in system_credentials, then activates the schedule.

// ═══════════════════════════════════════════════════════════════
// NODE 1: Config
// ═══════════════════════════════════════════════════════════════

// --- START NODE: w9-config ---
/*
const SK = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.' +
  'eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB6dmZ3aHV3ZWtwdmZlcmd2dW1xIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3MzQwODA0OCwiZXhwIjoyMDg4OTg0MDQ4fQ.' +
  'RKGLUZDtiaaFNCPUub47GtGLu9bpS41fFhldbT5hy6E';

return [{
  json: {
    supabaseUrl: 'https://pzvfwhuwekpvfergvumq.supabase.co',
    supabaseKey: SK,
    // Facebook App credentials — operator must fill these
    fbAppId: 'YOUR_FB_APP_ID',
    fbAppSecret: 'YOUR_FB_APP_SECRET'
  }
}];
*/
// --- END NODE ---


// ═══════════════════════════════════════════════════════════════
// NODE 2: Load Current Token from DB
// ═══════════════════════════════════════════════════════════════

// --- START NODE: w9-load-token ---
/*
const config = $('Config').item.json;
const url = config.supabaseUrl;
const key = config.supabaseKey;
const headers = { 'apikey': key, 'Authorization': 'Bearer ' + key };

const result = await this.helpers.httpRequest({
  method: 'GET',
  url: url + '/rest/v1/system_credentials?id=eq.instagram_token&limit=1',
  headers
});

if (!result || result.length === 0) {
  // No token stored yet — operator needs to save initial token first
  return [{
    json: {
      skip: true,
      reason: 'No Instagram token in system_credentials. Save initial token first.',
      config
    }
  }];
}

const cred = result[0];
const metadata = cred.metadata || {};
const daysSinceRefresh = Math.floor(
  (Date.now() - new Date(cred.updated_at).getTime()) / (1000 * 60 * 60 * 24)
);

return [{
  json: {
    currentToken: cred.value,
    igUserId: metadata.ig_user_id || '',
    daysSinceRefresh,
    // Only refresh if token is older than 7 days (safety margin vs 60-day expiry)
    needsRefresh: daysSinceRefresh >= 7,
    config
  }
}];
*/
// --- END NODE ---


// ═══════════════════════════════════════════════════════════════
// NODE 3: Refresh Token via Facebook API
// ═══════════════════════════════════════════════════════════════

// --- START NODE: w9-refresh-token ---
/*
const item = $input.first().json;

if (item.skip) {
  return [{ json: item }];
}

if (!item.needsRefresh) {
  return [{
    json: {
      ...item,
      skip: true,
      reason: 'Token refreshed ' + item.daysSinceRefresh + ' days ago — still fresh'
    }
  }];
}

const config = item.config;

try {
  // Exchange current long-lived token for a new long-lived token
  // This extends the expiry by another 60 days
  const response = await this.helpers.httpRequest({
    method: 'GET',
    url: 'https://graph.facebook.com/v19.0/oauth/access_token',
    qs: {
      grant_type: 'fb_exchange_token',
      client_id: config.fbAppId,
      client_secret: config.fbAppSecret,
      fb_exchange_token: item.currentToken
    }
  });

  if (!response.access_token) {
    throw new Error('No access_token in response: ' + JSON.stringify(response));
  }

  return [{
    json: {
      newToken: response.access_token,
      expiresIn: response.expires_in, // seconds
      igUserId: item.igUserId,
      config
    }
  }];

} catch (err) {
  // Token might be expired or revoked
  return [{
    json: {
      skip: true,
      error: true,
      reason: 'Token refresh failed: ' + (err.message || err),
      config
    }
  }];
}
*/
// --- END NODE ---


// ═══════════════════════════════════════════════════════════════
// NODE 4: Save New Token to DB
// ═══════════════════════════════════════════════════════════════

// --- START NODE: w9-save-token ---
/*
const item = $input.first().json;

if (item.skip) {
  // If error, we should notify operator
  if (item.error) {
    // You can add a Slack/email notification node after this
    return [{ json: { alert: true, message: 'Instagram token refresh FAILED: ' + item.reason } }];
  }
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

// Upsert token
await this.helpers.httpRequest({
  method: 'POST',
  url: url + '/rest/v1/system_credentials',
  headers: { ...headers, 'Prefer': 'resolution=merge-duplicates' },
  body: JSON.stringify({
    id: 'instagram_token',
    value: item.newToken,
    metadata: {
      ig_user_id: item.igUserId,
      expires_in_seconds: item.expiresIn,
      refreshed_at: new Date().toISOString()
    },
    updated_at: new Date().toISOString()
  })
});

return [{
  json: {
    status: 'token_refreshed',
    expiresInDays: Math.floor((item.expiresIn || 5184000) / 86400),
    refreshedAt: new Date().toISOString()
  }
}];
*/
// --- END NODE ---


// ═══════════════════════════════════════════════════════════════
// SETUP INSTRUCTIONS
// ═══════════════════════════════════════════════════════════════
//
// 1. Create a Facebook App at developers.facebook.com
//    - Type: Business
//    - Add product: Instagram Graph API
//    - Note the App ID and App Secret
//
// 2. Generate initial long-lived token:
//    a. Graph API Explorer → generate short-lived token with permissions:
//       instagram_basic, instagram_manage_insights, pages_show_list, pages_read_engagement
//    b. Exchange for long-lived:
//       GET https://graph.facebook.com/v19.0/oauth/access_token
//         ?grant_type=fb_exchange_token&client_id={APP_ID}&client_secret={APP_SECRET}&fb_exchange_token={SHORT_TOKEN}
//    c. Get Instagram User ID:
//       GET https://graph.facebook.com/v19.0/me/accounts?access_token={LONG_TOKEN}
//       GET https://graph.facebook.com/v19.0/{PAGE_ID}?fields=instagram_business_account&access_token={LONG_TOKEN}
//
// 3. Save initial token to Supabase:
//    INSERT INTO system_credentials (id, value, metadata)
//    VALUES ('instagram_token', '{LONG_LIVED_TOKEN}', '{"ig_user_id": "{IG_USER_ID}"}');
//
// 4. Update Config node with your fbAppId and fbAppSecret
//
// 5. Activate this workflow on weekly schedule
//
// The Workflow 8 (Performance Collector) reads the token from system_credentials
// instead of hardcoded credentials.
