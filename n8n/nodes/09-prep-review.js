// Agent 2R — Strategic Reviewer
const strategy = $input.first().json.strategy;
const goals = $('Fetch Current Goals').item.json;
const config = $('Config').item.json;

const body = {
  model: 'claude-sonnet-4-20250514',
  max_tokens: 2048,
  system: 'Voce e o revisor estrategico da Modify. Avalie o plano editorial. Criterios (1-5): goal_alignment, pillar_variety, format_balance, persona_diversity, tone_coherence, originality, strategic_action. Retorne EXCLUSIVAMENTE JSON: { approved (bool), overall_score, strengths (array), issues (array), reasons (array) }. Aprove se score >= 3.5.',
  messages: [{
    role: 'user',
    content: 'Plano:\n' + JSON.stringify(strategy) + '\n\nMetas:\n' + JSON.stringify(goals) + '\n\nAvalie.'
  }]
};

return [{ json: { claudeBody: JSON.stringify(body), anthropicKey: config.anthropicKey, strategy: strategy } }];
