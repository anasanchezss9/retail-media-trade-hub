// Exporta os dados sintéticos de src/data.js como JSON Lines, um arquivo por tabela gold.
// Uso: node scripts/export_data.mjs <pasta-de-saida>
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  CAMPAIGNS, SUPPLIERS, SEGMENTS, REGIONS, FORMATS, TRADE_AGREEMENTS, EXECUTION_AUDITS, STORES,
  formatById, segmentById, regionById, liftSeries, inventoryOccupancy, rng, TODAY,
} from '../src/data.js';

const out = process.argv[2] || 'export';
mkdirSync(out, { recursive: true });
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const write = (name, rows) => {
  writeFileSync(join(out, `${name}.json`), rows.map((r) => JSON.stringify(r)).join('\n'));
  console.log(name, rows.length);
};
const round = (v, d = 2) => Math.round(v * 10 ** d) / 10 ** d;

write('dim_fornecedor', SUPPLIERS.map((s) => ({ id_fornecedor: s.id, nome_fornecedor: s.name, categoria: s.category, marcas: s.brands })));
write('dim_segmento', SEGMENTS.map((s) => ({ id_segmento: s.id, segmento_cliente: s.name, ticket_medio: s.ticket, participacao_base: s.share })));
write('dim_formato', FORMATS.map((f) => ({ id_formato: f.id, nome_formato: f.name, em_loja: f.inStore, cpm_medio: f.cpm })));

const lojas = [];
const rl = rng(4242);
let n = 1;
for (const r of REGIONS) {
  for (let i = 0; i < r.stores; i++) {
    const nome = n <= STORES.length ? STORES[n - 1] : `Lumiar ${r.name} ${String(i + 1).padStart(2, '0')}`;
    lojas.push({ id_loja: n, nome_loja: nome, id_regiao: r.id, regiao: r.name, porte: rl() > 0.7 ? 'Grande' : rl() > 0.3 ? 'Médio' : 'Compacto', area_vendas_m2: Math.round(4000 + rl() * 4000) });
    n++;
  }
}
write('dim_loja', lojas);

write('campanhas', CAMPAIGNS.map((c) => ({
  id_campanha: c.id,
  nome_campanha: c.name,
  tema: c.name.replace(` ${c.brand}`, ''),
  id_fornecedor: c.supplierId,
  fornecedor: c.supplier,
  marca: c.brand,
  categoria: c.category,
  formatos: c.formats,
  formatos_nomes: c.formats.map((f) => formatById[f].name),
  id_segmento: c.segment,
  segmento_cliente: segmentById[c.segment].name,
  regioes: c.regions.map((r) => regionById[r].name),
  nacional: c.national,
  qtd_lojas: c.stores,
  data_inicio: iso(c.start),
  data_fim: iso(c.end),
  dias: c.days,
  status: c.status,
  pct_executado: round(c.progress, 4),
  investimento_planejado: c.investment,
  investimento_realizado: round(c.investment * c.progress),
  impressoes: c.impressions,
  alcance_clientes: c.reach,
  venda_base: round(c.baseSales),
  venda_incremental: round(c.incremental),
  iroas: c.status === 'Planejada' ? null : c.iroas,
  lift_teste_controle: c.status === 'Planejada' ? null : round(c.lift, 4),
  pct_novos_compradores: c.status === 'Planejada' ? null : round(c.newBuyers, 4),
  efeito_halo: c.status === 'Planejada' ? null : round(c.halo, 4),
  p_valor: c.status === 'Planejada' ? null : c.pValue,
})));

const cf = [];
for (const c of CAMPAIGNS) {
  const w = c.formats.reduce((a, f) => a + formatById[f].roas, 0);
  for (const f of c.formats) {
    cf.push({
      id_campanha: c.id, id_fornecedor: c.supplierId, fornecedor: c.supplier, formato: f, nome_formato: formatById[f].name, status: c.status,
      investimento: round((c.investment * c.progress) / c.formats.length), venda_incremental: round((c.incremental * formatById[f].roas) / w),
    });
  }
}
write('campanha_formato', cf);

const daily = [];
for (const c of CAMPAIGNS) {
  if (c.status === 'Planejada') continue;
  const { pts, preDays } = liftSeries(c);
  pts.forEach((p, i) => {
    if (p.teste == null) return;
    const date = new Date(c.start.getTime() + (i - preDays) * 864e5);
    daily.push({
      id_campanha: c.id, id_fornecedor: c.supplierId, dia: iso(date), periodo: p.inCampaign ? 'campanha' : 'pre_campanha',
      investimento_dia: p.inCampaign ? round(c.investment / c.days) : 0,
      venda_media_loja_teste: p.teste, venda_media_loja_controle: p.controle,
    });
  });
}
write('campanha_diaria', daily);

const inv = [];
for (const w of inventoryOccupancy()) {
  for (const f of FORMATS) {
    const total = f.inStore ? 313 * 4 : 1000;
    inv.push({ semana: iso(w.start), formato: f.id, nome_formato: f.name, slots_totais: total, slots_vendidos: Math.round(total * w[f.id]), ocupacao: round(w[f.id], 4) });
  }
}
write('inventario_midia', inv);

write('acordos_trade', TRADE_AGREEMENTS.map((t) => ({
  ano: 2026, id_fornecedor: t.supplierId, fornecedor: t.supplier, categoria: t.category,
  verba_contratada: t.contracted, verba_executada: round(t.executed), verba_comprovada: round(t.evidenced),
  saldo_a_executar: round(t.contracted - t.executed), compliance_execucao: round(t.compliance, 4), qtd_acoes: t.actions,
})));

write('auditoria_execucao', EXECUTION_AUDITS.map((a) => {
  const [d, rest] = a.when.split('/');
  const hm = rest.split(' ')[1];
  return {
    id_auditoria: a.id + 1, loja: a.store, fornecedor: a.supplier, marca: a.brand, acao: a.action, status_execucao: a.status,
    achado_ia: a.finding, confianca: round(a.confidence, 3), data_auditoria: `${TODAY.getFullYear()}-11-${d.padStart(2, '0')} ${hm}:00`,
  };
}));
