// Demo guiada: os 7 atos do docs/roteiro.md, na mesma ordem. `aba` é a página do app; os
// alvos são os data-tour (nos Cards, pela prop `tour`). Textos em { en, pt }: `localizarPasso`
// escolhe o idioma atual da interface.
import { pick } from './i18n.js';

export const PASSOS = [
  {
    aba: 'overview', alvos: ['filtros'], tipo: 'escrita',
    tempo: { en: '1 min', pt: '1 min' },
    titulo: { en: 'Overview with filters', pt: 'Visão geral com filtros' },
    fala: {
      en: 'This is the conversation you have every Monday, on one screen: how much media billed, how much incremental sales it generated, and how much inventory is still available to sell.',
      pt: 'Essa é a conversa que vocês têm toda segunda-feira, só que numa tela: quanto a mídia faturou, quanto gerou de venda incremental e quanto inventário ainda dá para vender.',
    },
    acao: {
      en: 'Set the region to "Nordeste" and the category to "Bebidas", then click "Clear filters".',
      pt: 'Troque a região para “Nordeste” e a categoria para “Bebidas”; depois clique em “Limpar filtros”.',
    },
  },
  {
    aba: 'overview', alvos: ['receita'], tipo: 'escrita',
    tempo: { en: '45 s', pt: '45 s' },
    titulo: { en: 'Revenue by format', pt: 'Receita por formato' },
    fala: {
      en: 'Each media format on the same scale. You can isolate one and see how it evolves week by week.',
      pt: 'Cada formato de mídia na mesma régua. Dá para isolar um só e ver como ele evolui semana a semana.',
    },
    acao: { en: 'Click the "CRM" chip under the chart to isolate that format.', pt: 'Clique na legenda “CRM” do gráfico para isolar o formato.' },
  },
  {
    aba: 'overview', alvos: ['ocupacao'], tipo: 'leitura',
    tempo: { en: '1 min', pt: '1 min' },
    titulo: { en: 'Inventory occupancy', pt: 'Ocupação do inventário' },
    fala: {
      en: 'Black Friday is sold out, but December is green: that is money left on the table.',
      pt: 'A Black Friday está esgotada, mas dezembro está verde: é dinheiro na mesa.',
    },
  },
  {
    aba: 'overview', alvos: ['insights'], tipo: 'escrita',
    tempo: { en: '30 s', pt: '30 s' },
    titulo: { en: 'Insights of the day', pt: 'Insights do dia' },
    fala: {
      en: 'AI-generated insights on top of the lakehouse. The CRM one points to the format with the highest incremental return that is getting little budget.',
      pt: 'Insights gerados por IA em cima do lakehouse. O de CRM aponta o formato com maior retorno incremental recebendo pouca verba.',
    },
    acao: { en: 'Click "Ask Genie" on the CRM insight.', pt: 'Clique em “Perguntar ao Genie” no insight de CRM.' },
  },
  {
    aba: 'overview', alvos: ['genie-drawer'], tipo: 'escrita',
    tempo: { en: '3 min', pt: '3 min' },
    titulo: { en: 'Live Genie', pt: 'Genie ao vivo' },
    pergunta: { en: 'What is the incremental ROAS by media format?', pt: 'Qual o ROAS incremental por formato de mídia?' },
    fala: {
      en: 'I did not write this SQL, and nobody on the data team did. Genie uses the definitions you approve once, shows the query for anyone who wants to audit it, and remembers the context.',
      pt: 'Eu não escrevi esse SQL, e ninguém do time de dados escreveu. O Genie usa as definições que vocês aprovam uma vez e mostra a consulta para quem quiser auditar. E lembra do contexto.',
    },
    acao: {
      en: 'Walk through the answer steps, click "Show SQL", and type the follow-up: "And by customer segment?"',
      pt: 'Mostre as etapas da resposta, clique em “Ver SQL” e digite a continuação: “E por segmento de cliente?”.',
    },
  },
  {
    aba: 'campaigns', alvos: ['lift'], tipo: 'leitura',
    tempo: { en: '1 min 30 s', pt: '1 min 30 s' },
    titulo: { en: 'Lift: exposed stores vs. control', pt: 'Lift: lojas expostas vs. controle' },
    fala: {
      en: 'Today the campaign report takes weeks. Here, measurement with a control group runs by itself: exposed stores against control stores, with statistical significance.',
      pt: 'Hoje o relatório de campanha leva semanas. Aqui a mensuração com grupo controle roda sozinha: lojas expostas contra lojas controle, com significância estatística.',
    },
  },
  {
    aba: 'campaigns', alvos: ['relatorio'], tipo: 'escrita',
    tempo: { en: '1 min 30 s', pt: '1 min 30 s' },
    titulo: { en: 'Report for the supplier', pt: 'Relatório para o fornecedor' },
    fala: {
      en: 'AI writes the report for the supplier in business language, ready to share.',
      pt: 'A IA escreve o relatório para a indústria em linguagem de negócio, pronto para compartilhar.',
    },
    acao: { en: 'Click "Generate with AI", then "Share".', pt: 'Clique em “Gerar com IA” e depois em “Compartilhar”.' },
  },
  {
    aba: 'audiences', alvos: ['audiencia-ia'], tipo: 'escrita',
    tempo: { en: '2 min', pt: '2 min' },
    titulo: { en: 'Audience described in plain language', pt: 'Audiência descrita em português' },
    fala: {
      en: 'Our differentiator is B2B: food service and resellers. No other retailer delivers that audience to the supplier industry.',
      pt: 'O diferencial do Lumiar é o B2B: transformador e revendedor. Nenhum outro varejista entrega esse público para a indústria.',
    },
    acao: {
      en: 'Click the example "Owners of snack bars and pizzerias in SP…" and move the frequency slider.',
      pt: 'Clique no exemplo “Donos de lanchonete e pizzaria em SP…” e mexa no slider de frequência.',
    },
  },
  {
    aba: 'audiences', alvos: ['ativar'], tipo: 'escrita',
    tempo: { en: '15 s', pt: '15 s' },
    titulo: { en: 'Activate in a campaign', pt: 'Ativar em campanha' },
    fala: {
      en: 'The audience becomes a campaign without exporting a spreadsheet: the Planner opens with the brand and the audience.',
      pt: 'O público vira campanha sem exportar planilha: o Planejador abre com a marca e a audiência.',
    },
    acao: { en: 'Click "Activate in campaign".', pt: 'Clique em “Ativar em campanha”.' },
  },
  {
    aba: 'planner', alvos: ['briefing'], tipo: 'escrita',
    tempo: { en: '1 min', pt: '1 min' },
    titulo: { en: 'Planner with the agent', pt: 'Planejador com o agente' },
    fala: {
      en: 'An agent builds the ideal mix from history, free inventory and the audience.',
      pt: 'Um agente monta o mix ideal com base no histórico, no inventário livre e na audiência.',
    },
    acao: { en: 'Click "Generate plan with agent".', pt: 'Clique em “Gerar plano com o agente”.' },
  },
  {
    aba: 'planner', alvos: ['raciocinio', 'briefing'], tipo: 'leitura',
    tempo: { en: '1 min', pt: '1 min' },
    titulo: { en: "The agent's reasoning", pt: 'O raciocínio do agente' },
    fala: {
      en: 'You can see every tool the agent called and with what data, in real time. No black box.',
      pt: 'Dá para ver cada ferramenta que o agente chamou e com que dado, em tempo real. Nada de caixa-preta.',
    },
  },
  {
    aba: 'planner', alvos: ['mix', 'briefing'], tipo: 'escrita',
    tempo: { en: '1 min 30 s', pt: '1 min 30 s' },
    titulo: { en: 'Mix and proposal', pt: 'Mix e proposta' },
    fala: {
      en: 'Return is recalculated with saturation curves at every change, and the proposal is drafted for you.',
      pt: 'O retorno é recalculado com curvas de saturação a cada ajuste, e a proposta sai redigida.',
    },
    acao: { en: 'Drag a mix slider and click "Draft proposal".', pt: 'Arraste um slider do mix e clique em “Redigir proposta”.' },
  },
  {
    aba: 'trade', alvos: ['acordos'], tipo: 'leitura',
    tempo: { en: '1 min', pt: '1 min' },
    titulo: { en: 'Agreements and balance', pt: 'Acordos e saldo' },
    fala: {
      en: 'Contracted, executed and evidenced in the same table. The Balance column is trade budget that has not turned into execution yet.',
      pt: 'Contratado, executado e comprovado na mesma tabela. A coluna Saldo é a verba de trade que ainda não virou execução.',
    },
  },
  {
    aba: 'trade', alvos: ['auditoria-foto'], tipo: 'escrita',
    tempo: { en: '1 min', pt: '1 min' },
    titulo: { en: 'Photo-based execution audit', pt: 'Auditoria de execução por foto' },
    fala: {
      en: 'The promoter sends a photo, and a vision model compares it with the planogram and the trade agreement.',
      pt: 'O promotor manda a foto e um modelo de visão compara com o planograma e com o acordo comercial.',
    },
    acao: { en: 'Click "Analyze new photo".', pt: 'Clique em “Analisar nova foto”.' },
  },
  {
    aba: 'trade', alvos: ['simulador'], tipo: 'escrita',
    tempo: { en: '1 min 30 s', pt: '1 min 30 s' },
    titulo: { en: 'Promotion simulator', pt: 'Simulador de promoção' },
    fala: {
      en: "Price elasticity estimated from sales history: the green dot is the optimal discount for the supplier's budget.",
      pt: 'Elasticidade-preço estimada com o histórico de vendas: o ponto verde é o desconto ótimo para a verba da indústria.',
    },
    acao: { en: 'Change the discount and the supplier budget, and point to the green dot.', pt: 'Mexa no desconto e na verba da indústria e mostre o ponto verde.' },
  },
  {
    aba: 'supplier', alvos: ['genie-fornecedor'], tipo: 'escrita',
    tempo: { en: '1 min 30 s', pt: '1 min 30 s' },
    titulo: { en: 'Supplier portal: governance', pt: 'Portal do fornecedor: governança' },
    fala: {
      en: 'Each supplier only sees its own data. This is Unity Catalog enforcing governance, not a rule in the app.',
      pt: 'Cada indústria só enxerga os próprios dados. Isso é o Unity Catalog fazendo a governança, não uma regra no app.',
    },
    acao: {
      en: 'Logged in as Unilever, click the question "How much did Ambev invest this year?": Genie blocks it.',
      pt: 'Logado como Unilever, clique na pergunta “Quanto a Ambev investiu este ano?”: o Genie bloqueia.',
    },
  },
  {
    aba: 'supplier', alvos: ['clean-room'], tipo: 'escrita',
    tempo: { en: '1 min 30 s', pt: '1 min 30 s' },
    titulo: { en: 'Clean Room', pt: 'Clean Room' },
    fala: {
      en: "The supplier's CRM base is matched with Lumiar's customers, and no personal data leaves either side: only aggregates.",
      pt: 'A base CRM da indústria cruza com os clientes Lumiar sem que nenhum dado pessoal saia de nenhum dos lados: só agregados.',
    },
    acao: { en: 'Click "Run overlap analysis in the Clean Room".', pt: 'Clique em “Rodar análise de sobreposição no Clean Room”.' },
  },
  {
    aba: 'architecture', alvos: ['arquitetura'], tipo: 'escrita',
    tempo: { en: '1 min 30 s', pt: '1 min 30 s' },
    titulo: { en: 'Architecture', pt: 'Arquitetura' },
    fala: {
      en: 'Everything you have seen, on one platform. In green, what Lumiar has already contracted.',
      pt: 'Tudo o que vocês viram, numa plataforma só. Em verde, o que o Lumiar já tem contratado.',
    },
    acao: { en: 'Check "Highlight what Lumiar has already contracted".', pt: 'Marque “Destacar o que o Lumiar já tem contratado”.' },
  },
  {
    aba: 'architecture', alvos: ['roadmap'], tipo: 'leitura',
    tempo: { en: '1 min 30 s', pt: '1 min 30 s' },
    titulo: { en: 'Three-phase roadmap', pt: 'Roadmap em três fases' },
    fala: {
      en: 'Start with what is already contracted and deliver value in each phase: first the Retail Media and Trade Genie, then the measurement app and supplier portal, and finally agents and Clean Rooms.',
      pt: 'Começa pelo que já está contratado e entrega valor a cada fase: primeiro o Genie de Retail Media e Trade, depois o app de mensuração e o portal do fornecedor, e por fim agentes e Clean Rooms.',
    },
  },
]

/** Textos do passo no idioma atual da interface. */
export const localizarPasso = (p) => ({
  ...p,
  tempo: pick(p.tempo),
  titulo: pick(p.titulo),
  fala: pick(p.fala),
  acao: p.acao ? pick(p.acao) : undefined,
  pergunta: p.pergunta ? pick(p.pergunta) : undefined,
})
