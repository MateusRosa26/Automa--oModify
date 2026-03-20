const goals = $input.first().json;
const config = $('Config').item.json;
const iteration = $('Config').item.json.reviewIteration || 1;

const body = {
  model: 'claude-sonnet-4-20250514',
  max_tokens: 4096,
  system: 'Voce e o revisor de metas da Modify. Avalie as metas propostas e decida se estao adequadas. Criterios: 1) Metas realistas para um MVP recem-lancado? 2) Prioridades de pilares fazem sentido para o mes? 3) Strategic context e especifico (nao generico)? 4) Post frequency e sustentavel? 5) Engagement rate target e alcancavel? Retorne EXCLUSIVAMENTE JSON valido com: approved (boolean), overall_score (1-5), issues (array de problemas), suggestions (array de melhorias), reasoning (string explicando decisao). Aprove se overall_score >= 3.5.',
  messages: [{
    role: 'user',
    content: 'Metas propostas para ' + goals.month + ':\n' + JSON.stringify(goals) + '\n\nIteracao: ' + iteration + ' de 2\n\nAvalie as metas.'
  }]
};

return [{
  json: {
    reviewBody: JSON.stringify(body),
    anthropicKey: config.anthropicKey,
    goals: goals,
    iteration: iteration
  }
}];
