const SK = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.' + 'eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB6dmZ3aHV3ZWtwdmZlcmd2dW1xIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3MzQwODA0OCwiZXhwIjoyMDg4OTg0MDQ4fQ.' + 'RKGLUZDtiaaFNCPUub47GtGLu9bpS41fFhldbT5hy6E';
const AK = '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';
const FK = '5db6513e-77a8-4050-858b-594614eba3a0:c8a41af61ef77208e5f3d07247ba3149';

const now = new Date();
const cycleStart = now.toISOString().slice(0, 10);
const cycleEnd = new Date(now.getTime() + 13 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

// Fetch brand context from DB
const brandData = await this.helpers.httpRequest({
  method: 'GET',
  url: 'https://pzvfwhuwekpvfergvumq.supabase.co/rest/v1/brand_context?limit=1',
  headers: {
    'apikey': SK,
    'Authorization': 'Bearer ' + SK
  }
});

const brand = brandData[0] || {};

return [{
  json: {
    supabaseUrl: 'https://pzvfwhuwekpvfergvumq.supabase.co',
    supabaseKey: SK,
    anthropicKey: AK,
    falAiKey: FK,
    currentMonth: now.toISOString().slice(0, 7) + '-01',
    cycleStart,
    cycleEnd,
    brand: {
      name: brand.brand_name || 'Modify',
      tagline: brand.tagline || '',
      mission: brand.mission || '',
      tone: brand.tone_of_voice || '',
      visual: brand.visual_identity || '',
      personas: brand.target_personas || '',
      pillars: brand.content_pillars || '',
      seasonality: brand.seasonality || '',
      competitors: brand.competitors || '',
      glossary: brand.glossary || '',
      notes: brand.extra_notes || ''
    }
  }
}];
