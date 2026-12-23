import {
  CAMPAIGNS, SUPPLIERS, FORMATS, TRADE_AGREEMENTS, EXECUTION_AUDITS,
  aggregate, bySupplier, byFormat, bySegment, monthlyByFormat, inventoryOccupancy,
  fmtBRL, fmtX, fmtPct, fmtNum, formatById, segmentById,
} from './data';
import { L } from './i18n';

// Modo offline: respostas calculadas no próprio navegador a partir dos mesmos dados das tabelas.
// Serve de plano B quando o Genie ao vivo não responde. Aceita perguntas em inglês e em português.

const norm = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const CAT = 'field_toolbox_catalog.retail_media_trade';

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const hasWord = (text, token) => new RegExp(`(^|[^a-z0-9])${escapeRe(token)}([^a-z0-9]|$)`).test(text);

function detectSupplier(q) {
  const n = norm(q);
  return SUPPLIERS.find((s) => {
    const first = norm(s.name).split(/[ -]/)[0];
    const tokens = [norm(s.name), ...s.brands.map(norm), ...(first.length >= 4 ? [first] : [])];
    return tokens.some((t) => hasWord(n, t));
  });
}

const INTENTS = [
  {
    id: 'top_suppliers',
    keys: ['supplier', 'advertiser', 'spend', 'biggest', 'ranking', 'top', 'invest', 'fornecedor', 'industria', 'anunciante', 'maiores'],
    run: (cs) => {
      const rows = bySupplier(cs).slice(0, 10);
      const top = rows[0];
      const share = fmtPct(rows.slice(0, 3).reduce((a, b) => a + b.investment, 0) / rows.reduce((a, b) => a + b.investment, 0), 0);
      return {
        text: L(
          `In 2026, **${rows.length} suppliers** account for the media spend. **${top.supplier}** leads with ${fmtBRL(top.investment)} invested and an iROAS of ${fmtX(top.iroas)}. The top 3 represent ${share} of the total listed.`,
          `Em 2026, **${rows.length} fornecedores** concentram o investimento. **${top.supplier}** lidera com ${fmtBRL(top.investment)} investidos e iROAS de ${fmtX(top.iroas)}. Os 3 primeiros respondem por ${share} do total listado.`,
        ),
        sql: `SELECT f.nome_fornecedor,\n       SUM(c.investimento_realizado) AS investimento,\n       SUM(c.venda_incremental) / SUM(c.investimento_realizado) AS iroas\nFROM ${CAT}.campanhas c\nJOIN ${CAT}.dim_fornecedor f USING (id_fornecedor)\nWHERE YEAR(c.data_inicio) = 2026\nGROUP BY f.nome_fornecedor\nORDER BY investimento DESC\nLIMIT 10;`,
        chart: { type: 'bar', data: rows.map((x) => ({ name: x.supplier, value: Math.round(x.investment) })), fmt: fmtBRL, label: L('Investment', 'Investimento') },
        followups: [
          L('What is the incremental ROAS by media format?', 'Qual o ROAS incremental por formato de mídia?'),
          L(`Which ${top.supplier} campaigns performed best?`, `Quais campanhas da ${top.supplier} performaram melhor?`),
        ],
      };
    },
  },
  {
    id: 'roas_format',
    keys: ['format', 'roas', 'return', 'channel', 'screen', 'whatsapp', 'shelf', 'media type', 'formato', 'retorno', 'canal', 'midia', 'tela', 'ponta'],
    run: (cs, sup) => {
      const rows = byFormat(cs).filter((x) => x.investment > 0).sort((a, b) => b.iroas - a.iroas);
      const best = rows[0];
      const worst = rows[rows.length - 1];
      const bestName = best.name;
      return {
        text: L(
          `${sup ? `For **${sup.name}**, the` : 'The'} format with the highest incremental return is **${bestName}** (${fmtX(best.iroas)}), followed by ${rows[1]?.name} (${fmtX(rows[1]?.iroas || 0)}). ${worst.name} has the lowest iROAS (${fmtX(worst.iroas)}), good for reach but worth combining with conversion formats. Channels with an identified customer (CRM/WhatsApp and App) stand out because they use the Lumiar Club and Meu Lumiar base.`,
          `${sup ? `Para **${sup.name}**, o` : 'O'} formato com maior retorno incremental é **${bestName}** (${fmtX(best.iroas)}), seguido de ${rows[1]?.name} (${fmtX(rows[1]?.iroas || 0)}). ${worst.name} tem o menor iROAS (${fmtX(worst.iroas)}) — bom para alcance, mas vale combinar com formatos de conversão. Canais com cliente identificado (CRM/WhatsApp e App) se destacam porque usam a base Lumiar Club/Meu Lumiar.`,
        ),
        sql: `SELECT m.formato,\n       SUM(m.investimento) AS investimento,\n       SUM(m.venda_incremental) / SUM(m.investimento) AS iroas\nFROM ${CAT}.campanha_formato m\n${sup ? `WHERE m.id_fornecedor = '${sup.id}'\n` : ''}GROUP BY m.formato\nORDER BY iroas DESC;`,
        chart: { type: 'bar', data: rows.map((x) => ({ name: x.short, value: +x.iroas.toFixed(2), color: x.color })), fmt: fmtX, label: 'iROAS' },
        followups: [
          L('Compare performance by customer segment', 'Compare o desempenho por segmento de cliente'),
          L('What is the inventory occupancy for the next weeks?', 'Qual a ocupação do inventário nas próximas semanas?'),
        ],
      };
    },
  },
  {
    id: 'segment',
    keys: ['segment', 'food service', 'reseller', 'b2b', 'profile', 'customer', 'segmento', 'transformador', 'revendedor', 'consumidor', 'utilizador', 'perfil', 'cliente'],
    run: (cs) => {
      const rows = bySegment(cs).sort((a, b) => b.iroas - a.iroas);
      const finalShare = fmtPct(rows.find((x) => x.id === 'final').investment / rows.reduce((a, b) => a + b.investment, 0), 0);
      return {
        text: L(
          `Campaigns aimed at **${rows[0].name}** deliver the highest iROAS (${fmtX(rows[0].iroas)}). This audience buys in volume and repeats the purchase, so the incremental effect shows up quickly. **Final consumers** receive ${finalShare} of the investment but return less, so there is room to shift budget toward B2B.`,
          `Campanhas direcionadas a **${rows[0].name}** entregam o maior iROAS (${fmtX(rows[0].iroas)}). Esse público compra em volume e repete a compra, então o efeito incremental aparece rápido. **Consumidor final** recebe ${finalShare} do investimento, mas tem retorno menor — há espaço para rebalancear verba para o B2B.`,
        ),
        sql: `SELECT s.segmento_cliente,\n       COUNT(DISTINCT c.id_campanha) AS campanhas,\n       SUM(c.investimento_realizado) AS investimento,\n       SUM(c.venda_incremental) / SUM(c.investimento_realizado) AS iroas\nFROM ${CAT}.campanhas c\nJOIN ${CAT}.dim_segmento s USING (id_segmento)\nGROUP BY s.segmento_cliente\nORDER BY iroas DESC;`,
        chart: { type: 'bar', data: rows.map((x) => ({ name: x.short, value: +x.iroas.toFixed(2), color: x.color })), fmt: fmtX, label: 'iROAS' },
        followups: [
          L('Which Beverages suppliers have not advertised on the App yet?', 'Quais fornecedores de Bebidas ainda não anunciaram no App?'),
          L('Monthly media revenue trend', 'Evolução mensal da receita de mídia'),
        ],
      };
    },
  },
  {
    id: 'inventory',
    keys: ['inventory', 'occupancy', 'available', 'availability', 'next weeks', 'slots', 'sell', 'inventario', 'ocupacao', 'disponivel', 'disponibilidade', 'proximas semanas', 'vender', 'espaco'],
    run: () => {
      const inv = inventoryOccupancy();
      const data = inv.map((w) => ({ name: w.week.replace('Sem ', '').replace('Week ', ''), 'In-store screens': Math.round(w.dooh * 100), App: Math.round(w.app * 100), 'Shelf': Math.round(w.ponta * 100) }));
      const free = inv.slice(3, 6).map((w) => w.week.replace('Sem ', '').replace('Week ', '')).join(', ');
      return {
        text: L(
          `Black Friday inventory is **almost sold out** (in-store screens, shelf, promo islands and CRM above 90%). After that there are open windows in the weeks of **${free}**. Good chance to offer Christmas packages to suppliers who have not yet closed Q4.`,
          `A semana da Black Friday está com o inventário **quase esgotado** (telas, pontas, ilhas e CRM acima de 90%). Depois disso há janelas livres nas semanas de **${free}**. É uma boa oportunidade para oferecer pacotes de Natal a fornecedores que ainda não fecharam o 4º tri.`,
        ),
        sql: `SELECT semana, formato,\n       SUM(slots_vendidos) / SUM(slots_totais) AS ocupacao\nFROM ${CAT}.inventario_midia\nWHERE semana BETWEEN current_date() AND current_date() + INTERVAL 8 WEEKS\nGROUP BY semana, formato\nORDER BY semana;`,
        chart: { type: 'line', data, series: [{ key: 'In-store screens', color: '#0b3d91' }, { key: 'App', color: '#2bb673' }, { key: 'Shelf', color: '#f58220' }], fmt: (v) => `${v}%` },
        followups: [
          L('Which suppliers invested the most in 2026?', 'Quais fornecedores mais investiram em 2026?'),
          L('How much trade budget is still unspent?', 'Qual a verba de trade ainda não executada?'),
        ],
      };
    },
  },
  {
    id: 'monthly',
    keys: ['monthly', 'trend', 'over time', 'history', 'revenue', 'evolution', 'mensal', 'evolucao', 'mes a mes', 'tendencia', 'receita', 'faturamento', 'historico'],
    run: (cs, sup) => {
      const rows = monthlyByFormat(cs).map((m) => ({ name: m.month, value: Math.round(m.total) }));
      const peak = [...rows].sort((a, b) => b.value - a.value)[0];
      const total = fmtBRL(rows.reduce((a, b) => a + b.value, 0));
      return {
        text: L(
          `${sup ? `**${sup.name}**'s investment` : 'Retail media revenue'} totaled **${total}** through November. The peak was in **${peak.name}** (${fmtBRL(peak.value)}), driven by seasonal campaigns. November is still running with Black Friday.`,
          `${sup ? `O investimento da **${sup.name}**` : 'A receita de retail media'} somou **${total}** até novembro. O pico foi em **${peak.name}** (${fmtBRL(peak.value)}), puxado pelas campanhas sazonais. Novembro ainda está em andamento com a Black Friday.`,
        ),
        sql: `SELECT date_trunc('month', dia) AS mes,\n       SUM(investimento_dia) AS receita_midia\nFROM ${CAT}.campanha_diaria\nWHERE YEAR(dia) = 2026${sup ? ` AND id_fornecedor = '${sup.id}'` : ''}\nGROUP BY 1 ORDER BY 1;`,
        chart: { type: 'area', data: rows, fmt: fmtBRL, label: L('Media revenue', 'Receita de mídia') },
        followups: [
          L('How much did the 2026 World Cup generate in incremental sales?', 'Quanto a Copa 2026 gerou de vendas incrementais?'),
          L('What is the incremental ROAS by media format?', 'Qual o ROAS incremental por formato de mídia?'),
        ],
      };
    },
  },
  {
    id: 'copa',
    weight: 4,
    keys: ['world cup', 'black friday', 'christmas', 'easter', 'mother', 'seasonal', 'theme', 'copa', 'natal', 'pascoa', 'dia das maes', 'sazonal', 'tema'],
    run: (cs, sup, q) => {
      const n = norm(q);
      const theme = ['Copa 2026', 'Black Friday', 'Natal', 'Páscoa', 'Dia das Mães'].find((t) => n.includes(norm(t)) || n.includes(norm(t.replace('Copa 2026', 'world cup').replace('Natal', 'christmas').replace('Páscoa', 'easter').replace('Dia das Mães', 'mother'))))
        || 'Copa 2026';
      const themeEn = { 'Copa 2026': 'World Cup 2026', 'Black Friday': 'Black Friday', Natal: 'Christmas', 'Páscoa': 'Easter', 'Dia das Mães': "Mother's Day" }[theme];
      const rows = cs.filter((c) => c.name.startsWith(theme) && c.status !== 'Planejada');
      const agg = aggregate(rows);
      const label = L(themeEn, theme);
      return {
        text: rows.length
          ? L(
            `The **${rows.length} ${themeEn} campaigns** generated **${fmtBRL(agg.incremental)} in incremental sales** on ${fmtBRL(agg.investment)} invested (iROAS ${fmtX(agg.iroas)}). Standout: **${[...rows].sort((a, b) => b.iroas - a.iroas)[0].name}**.`,
            `As **${rows.length} campanhas de ${theme}** geraram **${fmtBRL(agg.incremental)} em vendas incrementais** sobre ${fmtBRL(agg.investment)} investidos (iROAS ${fmtX(agg.iroas)}). Destaque para **${[...rows].sort((a, b) => b.iroas - a.iroas)[0].name}**.`,
          )
          : L(`There are no ${themeEn} campaigns with measured results yet.`, `Ainda não há campanhas de ${theme} com resultado medido.`),
        sql: `SELECT c.nome_campanha, f.nome_fornecedor,\n       c.investimento_realizado, c.venda_incremental, c.iroas\nFROM ${CAT}.campanhas c\nJOIN ${CAT}.dim_fornecedor f USING (id_fornecedor)\nWHERE c.tema = '${theme}'\nORDER BY c.iroas DESC;`,
        table: {
          cols: L(['Campaign', 'Supplier', 'Investment', 'Incremental', 'iROAS'], ['Campanha', 'Fornecedor', 'Investimento', 'Incremental', 'iROAS']),
          rows: [...rows].sort((a, b) => b.iroas - a.iroas).map((c) => [c.name, c.supplier, fmtBRL(c.investment * c.progress), fmtBRL(c.incremental), fmtX(c.iroas)]),
        },
        followups: [
          L('Monthly media revenue trend', 'Evolução mensal da receita de mídia'),
          L('Compare performance by customer segment', 'Compare o desempenho por segmento de cliente'),
        ],
        label,
      };
    },
  },
  {
    id: 'whitespace',
    keys: ['not yet', 'never', 'opportunity', 'whitespace', 'prospect', 'has not', 'upsell', 'ainda nao', 'nunca', 'oportunidade', 'nao anunci'],
    run: (cs, _sup, q) => {
      const n = norm(q);
      const fmt = FORMATS.find((f) => n.includes(norm(f.short))) || formatById.app;
      const cat = ['Bebidas', 'Mercearia', 'Limpeza', 'Higiene', 'Frios', 'Carnes'].find((c) => n.includes(norm(c)) || n.includes(norm({ Bebidas: 'beverages', Mercearia: 'grocery', Limpeza: 'cleaning', Higiene: 'hygiene', Frios: 'dairy', Carnes: 'meat' }[c])));
      const pool = SUPPLIERS.filter((s) => !cat || norm(s.category).includes(norm(cat)));
      const users = new Set(cs.filter((c) => c.formats.includes(fmt.id)).map((c) => c.supplierId));
      const rows = pool.map((s) => {
        const sc = cs.filter((c) => c.supplierId === s.id && c.status !== 'Planejada');
        return { s, used: users.has(s.id), inv: sc.reduce((a, c) => a + c.investment * c.progress, 0) };
      });
      const gaps = rows.filter((x) => !x.used);
      const catPt = cat ? ` ${L(`in ${cat}`, `de ${cat}`)}` : '';
      return {
        text: gaps.length
          ? L(
            `**${gaps.length} supplier(s)${catPt}** have not used **${fmt.name}** in 2026: ${gaps.map((g) => g.s.name).join(', ')}. Together they already invest ${fmtBRL(gaps.reduce((a, b) => a + b.inv, 0))} in other formats. These are upsell opportunities for the media sales team.`,
            `**${gaps.length} fornecedor(es)${catPt}** ainda não usaram **${fmt.name}** em 2026: ${gaps.map((g) => g.s.name).join(', ')}. Juntos já investem ${fmtBRL(gaps.reduce((a, b) => a + b.inv, 0))} em outros formatos — são oportunidades de upsell para o time comercial de mídia.`,
          )
          : L(`All suppliers${catPt} have already used ${fmt.name} in 2026. Worth looking at frequency and share of wallet.`, `Todos os fornecedores${catPt} já usaram ${fmt.name} em 2026. Vale olhar frequência e share of wallet.`),
        sql: `SELECT f.nome_fornecedor, SUM(c.investimento_realizado) AS invest_outros_formatos\nFROM ${CAT}.dim_fornecedor f\nLEFT JOIN ${CAT}.campanhas c USING (id_fornecedor)\n${cat ? `WHERE f.categoria ILIKE '%${cat}%'\n` : ''}GROUP BY f.nome_fornecedor\nHAVING COUNT_IF(array_contains(c.formatos, '${fmt.id}')) = 0;`,
        table: {
          cols: L(['Supplier', 'Category', `Used ${fmt.short}?`, '2026 investment'], ['Fornecedor', 'Categoria', `Já usou ${fmt.short}?`, 'Investimento 2026']),
          rows: rows.sort((a, b) => a.used - b.used || b.inv - a.inv).map((x) => [x.s.name, x.s.category, x.used ? L('Yes', 'Sim') : L('No', 'Não'), fmtBRL(x.inv)]),
        },
        followups: [
          L('What is the inventory occupancy for the next weeks?', 'Qual a ocupação do inventário nas próximas semanas?'),
          L('Which suppliers invested the most in 2026?', 'Quais fornecedores mais investiram em 2026?'),
        ],
      };
    },
  },
  {
    id: 'audits',
    keys: ['execution', 'compliant', 'audit', 'store', 'photo', 'planogram', 'out of stock', 'execucao', 'conforme', 'auditoria', 'loja', 'foto', 'planograma', 'ruptura'],
    run: () => {
      const bad = EXECUTION_AUDITS.filter((a) => a.status !== 'Conforme');
      const notDone = bad.filter((b) => b.status === 'Não executado').length;
      return {
        text: L(
          `This month, **${bad.length} of ${EXECUTION_AUDITS.length} trade execution audits** flagged problems (${notDone} not executed). The AI reviewed the photos sent by the field promoters and matched them against each supplier's trade agreement.`,
          `Neste mês, **${bad.length} de ${EXECUTION_AUDITS.length} auditorias** de execução de trade apontaram problemas (${notDone} não executadas). A IA analisou as fotos enviadas pelos promotores e cruzou com o acordo comercial de cada fornecedor.`,
        ),
        sql: `SELECT a.loja, a.fornecedor, a.acao, a.status_execucao,\n       ai_query('databricks-claude-sonnet-4-5',\n         CONCAT('Describe the non-compliance: ', a.analise_foto)) AS achado\nFROM ${CAT}.auditoria_execucao a\nWHERE a.status_execucao <> 'Conforme'\n  AND a.data_auditoria >= date_trunc('month', current_date());`,
        table: {
          cols: L(['Store', 'Supplier', 'Action', 'Status', 'AI finding'], ['Loja', 'Fornecedor', 'Ação', 'Status', 'Achado da IA']),
          rows: bad.map((a) => [a.store, a.supplier, a.action, a.status, a.finding]),
        },
        followups: [
          L('How much trade budget is still unspent?', 'Qual a verba de trade ainda não executada?'),
          L('Which suppliers invested the most in 2026?', 'Quais fornecedores mais investiram em 2026?'),
        ],
      };
    },
  },
  {
    id: 'trade_budget',
    keys: ['trade', 'budget', 'agreement', 'contract', 'executed', 'evidence', 'rebate', 'unspent', 'verba', 'acordo', 'contrato', 'executad', 'comprovad', 'bonificacao'],
    run: () => {
      const rows = TRADE_AGREEMENTS.map((t) => ({ name: t.supplier, value: Math.round(t.contracted - t.executed) })).sort((a, b) => b.value - a.value).slice(0, 8);
      const total = TRADE_AGREEMENTS.reduce((a, t) => a + t.contracted - t.executed, 0);
      return {
        text: L(
          `There is still **${fmtBRL(total)} of trade budget contracted but not executed** in 2026. **${rows[0].name}** has the largest balance (${fmtBRL(rows[0].value)}). With 7 weeks left in the year, prioritize Christmas activations with these suppliers so the budget is not lost.`,
          `Ainda há **${fmtBRL(total)} de verba de trade contratada e não executada** em 2026. **${rows[0].name}** tem o maior saldo (${fmtBRL(rows[0].value)}). Com 7 semanas até o fim do ano, vale priorizar ações de Natal com esses fornecedores para não perder a verba.`,
        ),
        sql: `SELECT fornecedor,\n       SUM(verba_contratada) - SUM(verba_executada) AS saldo\nFROM ${CAT}.acordos_trade\nWHERE ano = 2026\nGROUP BY fornecedor\nORDER BY saldo DESC LIMIT 8;`,
        chart: { type: 'bar', data: rows, fmt: fmtBRL, label: L('Balance to execute', 'Saldo a executar') },
        followups: [
          L('Which stores had non-compliant execution this month?', 'Quais lojas tiveram execução não conforme este mês?'),
          L('What is the inventory occupancy for the next weeks?', 'Qual a ocupação do inventário nas próximas semanas?'),
        ],
      };
    },
  },
  {
    id: 'best_campaign',
    keys: ['campaign', 'best', 'performed', 'result', 'lift', 'incremental', 'campanha', 'melhor', 'performaram', 'resultado'],
    run: (cs, sup) => {
      const rows = cs.filter((c) => c.status !== 'Planejada').sort((a, b) => b.iroas - a.iroas).slice(0, 6);
      const b = rows[0];
      return {
        text: L(
          `${sup ? `Among **${sup.name}**'s campaigns, the` : 'The'} best one is **${b.name}** (${b.supplier}): iROAS of **${fmtX(b.iroas)}**, a lift of ${fmtPct(b.lift)} in test vs. control stores and ${fmtPct(b.newBuyers, 0)} new brand buyers. Formats: ${b.formats.map((f) => formatById[f].short).join(', ')}. Audience: ${segmentById[b.segment].name}.`,
          `${sup ? `Entre as campanhas da **${sup.name}**, a` : 'A'} melhor é **${b.name}** (${b.supplier}): iROAS de **${fmtX(b.iroas)}**, lift de ${fmtPct(b.lift)} nas lojas teste vs. controle e ${fmtPct(b.newBuyers, 0)} de novos compradores da marca. Formatos: ${b.formats.map((f) => formatById[f].short).join(', ')}. Público: ${segmentById[b.segment].name}.`,
        ),
        sql: `SELECT nome_campanha, fornecedor, iroas, lift_teste_controle, pct_novos_compradores\nFROM ${CAT}.campanhas_mensuracao\nWHERE status <> 'Planejada'${sup ? ` AND id_fornecedor = '${sup.id}'` : ''}\nORDER BY iroas DESC LIMIT 6;`,
        table: {
          cols: L(['Campaign', 'Supplier', 'iROAS', 'Lift', 'Status'], ['Campanha', 'Fornecedor', 'iROAS', 'Lift', 'Status']),
          rows: rows.map((c) => [c.name, c.supplier, fmtX(c.iroas), fmtPct(c.lift), c.status]),
        },
        followups: [
          L('What is the incremental ROAS by media format?', 'Qual o ROAS incremental por formato de mídia?'),
          L('Compare performance by customer segment', 'Compare o desempenho por segmento de cliente'),
        ],
      };
    },
  },
];

export const defaultSuggestions = () => L(
  [
    'Which suppliers invested the most in retail media in 2026?',
    'What is the incremental ROAS by media format?',
    'Which Beverages suppliers have not advertised on the App yet?',
    'What is the inventory occupancy for the next weeks?',
    'How much did the 2026 World Cup generate in incremental sales?',
    'Which stores had non-compliant trade execution this month?',
  ],
  [
    'Quais fornecedores mais investiram em retail media em 2026?',
    'Qual o ROAS incremental por formato de mídia?',
    'Quais fornecedores de Bebidas ainda não anunciaram no App?',
    'Qual a ocupação do inventário nas próximas semanas?',
    'Quanto a Copa 2026 gerou de vendas incrementais?',
    'Quais lojas tiveram execução de trade não conforme este mês?',
  ],
);

export function askGenie(question, scopeSupplierId) {
  const n = norm(question);
  const scoped = scopeSupplierId ? SUPPLIERS.find((s) => s.id === scopeSupplierId) : null;
  const mentioned = detectSupplier(question);
  const sup = scoped || mentioned;
  let cs = CAMPAIGNS;
  if (sup) cs = cs.filter((c) => c.supplierId === sup.id);

  const governance = (what) => ({
    text: L(
      `🔒 I can't show ${what}. This Genie space applies the Unity Catalog **row filter** \`fornecedor = '${scoped.id}'\`, so you only see the data for **${scoped.name}**. Results for other suppliers and internal data (inventory, trade, audits) are not visible.`,
      `🔒 Não posso mostrar ${what}. Este espaço do Genie aplica o **row filter** do Unity Catalog \`fornecedor = '${scoped.id}'\`, então você só enxerga os dados da **${scoped.name}**. Resultados de outros fornecedores e dados internos (inventário, trade, auditorias) não ficam visíveis.`,
    ),
    sql: `-- Policy applied automatically by Unity Catalog\nALTER TABLE ${CAT}.campanhas\n  SET ROW FILTER ${CAT}.filtro_fornecedor ON (id_fornecedor);\n\nCREATE FUNCTION ${CAT}.filtro_fornecedor(id STRING)\nRETURN is_account_group_member(concat('fornecedor_', id));`,
    followups: [
      L('What is the incremental ROAS by media format?', 'Qual o ROAS incremental por formato de mídia?'),
      L('Which campaigns performed best?', 'Quais campanhas performaram melhor?'),
    ],
    tables: [`${CAT}.campanhas`],
    blocked: true,
  });
  if (scoped && mentioned && mentioned.id !== scoped.id) {
    return governance(L(`data for ${mentioned.name}`, `dados da ${mentioned.name}`));
  }

  let best = null;
  let bestScore = 0;
  for (const it of INTENTS) {
    const score = it.keys.reduce((a, k) => a + (n.includes(k) ? k.length : 0), 0) * (it.weight || 1);
    if (score > bestScore) { best = it; bestScore = score; }
  }
  if (scoped && best && ['top_suppliers', 'whitespace', 'trade_budget', 'audits', 'inventory'].includes(best.id)) {
    return governance(L('data from other suppliers or Lumiar internal data', 'dados de outros fornecedores ou dados internos do Lumiar'));
  }

  if (!best) {
    return {
      text: scoped
        ? L(
          `I'm the Genie for the **${scoped.name}** portal. I can answer about your campaign results on Lumiar: return by format, monthly trend, best campaigns and audiences.`,
          `Sou o Genie do portal **${scoped.name}**. Posso responder sobre os resultados das suas campanhas no Lumiar: retorno por formato, evolução mensal, melhores campanhas e públicos.`,
        )
        : L(
          "I couldn't find a reliable answer to that question in the **Retail Media & Trade** space. Try asking about suppliers, media formats, customer segments, inventory, trade budgets or in-store execution.",
          'Não encontrei uma resposta confiável para essa pergunta nos dados do espaço **Retail Media & Trade**. Tente perguntar sobre fornecedores, formatos de mídia, segmentos de cliente, inventário, verbas de trade ou execução em loja.',
        ),
      followups: scoped
        ? [
          L('What is the incremental ROAS by media format?', 'Qual o ROAS incremental por formato de mídia?'),
          L('Which campaigns performed best?', 'Quais campanhas performaram melhor?'),
          L('Monthly investment trend', 'Evolução mensal do investimento'),
        ]
        : defaultSuggestions().slice(0, 3),
      tables: [],
    };
  }

  const res = best.run(cs, sup, question);
  const tables = [`${CAT}.campanhas`];
  if (['inventory'].includes(best.id)) tables.splice(0, 1, `${CAT}.inventario_midia`);
  if (['trade_budget'].includes(best.id)) tables.splice(0, 1, `${CAT}.acordos_trade`);
  if (['audits'].includes(best.id)) tables.splice(0, 1, `${CAT}.auditoria_execucao`);
  if (['top_suppliers', 'whitespace', 'copa'].includes(best.id)) tables.push(`${CAT}.dim_fornecedor`);
  if (best.id === 'segment') tables.push(`${CAT}.dim_segmento`);
  const { label, ...rest } = res;
  if (label && rest.chart) rest.chart = { ...rest.chart, label };
  return { ...rest, tables, rowsScanned: L(`${fmtNum(1_200_000 + question.length * 48_211)} rows scanned`, `${fmtNum(1_200_000 + question.length * 48_211)} linhas lidas`) };
}
