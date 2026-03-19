const SK = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.' + 'eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB6dmZ3aHV3ZWtwdmZlcmd2dW1xIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3MzQwODA0OCwiZXhwIjoyMDg4OTg0MDQ4fQ.' + 'RKGLUZDtiaaFNCPUub47GtGLu9bpS41fFhldbT5hy6E';
const AK = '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';
const FK = '5db6513e-77a8-4050-858b-594614eba3a0:c8a41af61ef77208e5f3d07247ba3149';

const now = new Date();
const dayOfMonth = now.getDate();
const weekOfMonth = Math.ceil(dayOfMonth / 7);

// Comment out for testing:
// if (weekOfMonth !== 1 && weekOfMonth !== 3) {
//   throw new Error('Nao e semana 1 ou 3 - pulando execucao');
// }

const cycleStart = now.toISOString().slice(0, 10);
const cycleEnd = new Date(now.getTime() + 13 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

return [{
  json: {
    supabaseUrl: 'https://pzvfwhuwekpvfergvumq.supabase.co',
    supabaseKey: SK,
    anthropicKey: AK,
    falAiKey: FK,
    currentMonth: now.toISOString().slice(0, 7) + '-01',
    cycleStart,
    cycleEnd,
    brandContext: 'Modify: marketplace curado de moda autoral brasileira. Pilares: Transparencia, Descoberta, Confianca, Comunidade, Lifestyle consciente, Brasilidade. Tom: amigavel, claro, confiante. Paleta: Terracota (#C97B4B), Off-white (#F5F4EF), Marrom escuro (#2D2020), Rosa claro (#F5D5C0). Estetica: brasilidade contemporanea, minimalismo com calor humano. Personas: Consciente Criativa (25-35), Profissional Autentica (30-45), Pratico Exigente (28-42). Canal: Instagram @modifybr. Referencias: Jacquemus, Rhode, Loja Tres. Nunca: fast fashion, elitista, hype consumista.'
  }
}];
