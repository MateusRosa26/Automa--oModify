const SK = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.' + 'eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB6dmZ3aHV3ZWtwdmZlcmd2dW1xIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3MzQwODA0OCwiZXhwIjoyMDg4OTg0MDQ4fQ.' + 'RKGLUZDtiaaFNCPUub47GtGLu9bpS41fFhldbT5hy6E';
const AK = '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';
const FK = '5db6513e-77a8-4050-858b-594614eba3a0:c8a41af61ef77208e5f3d07247ba3149';

const payload = $input.first().json.body;

// Fetch brand context from DB
const brandData = await this.helpers.httpRequest({
  method: 'GET',
  url: 'https://pzvfwhuwekpvfergvumq.supabase.co/rest/v1/brand_context?limit=1',
  headers: { 'apikey': SK, 'Authorization': 'Bearer ' + SK }
});
const b = brandData[0] || {};

return [{
  json: {
    supabaseUrl: 'https://pzvfwhuwekpvfergvumq.supabase.co',
    supabaseKey: SK,
    anthropicKey: AK,
    falAiKey: FK,
    action: payload.action,
    entityId: payload.entity_id,
    feedbackType: payload.feedback_type || [],
    feedbackNotes: payload.feedback_notes || '',
    brand: {
      name: b.brand_name || 'Modify',
      tone: b.tone_of_voice || '',
      visual: b.visual_identity || '',
      pillars: b.content_pillars || '',
      personas: b.target_personas || ''
    }
  }
}];
