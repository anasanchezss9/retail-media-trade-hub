export function rng(seed) {
  let s = seed >>> 0;
  return function () {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const r = rng(2026);
const pick = (arr, rand = r) => arr[Math.floor(rand() * arr.length)];
const between = (a, b, rand = r) => a + (b - a) * rand();

import { getLang, locale } from './i18n.js';

export const TODAY = new Date(2026, 10, 13);
export const MONTHS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
export const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const monthLabels = () => (getLang() === 'pt' ? MONTHS : MONTHS_EN);

// Números e moeda seguem o idioma da interface. Os valores são de dados fictícios em reais (BRL).
const big = (en, pt) => (getLang() === 'pt' ? pt : en);
export const fmtBRL = (v, compact = true) => {
  const loc = locale();
  if (!compact) return v.toLocaleString(loc, { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
  const a = Math.abs(v);
  if (a >= 1e9) return `R$ ${(v / 1e9).toLocaleString(loc, { maximumFractionDigits: 1 })} ${big('B', 'bi')}`;
  if (a >= 1e6) return `R$ ${(v / 1e6).toLocaleString(loc, { maximumFractionDigits: 1 })} ${big('M', 'mi')}`;
  if (a >= 1e3) return `R$ ${(v / 1e3).toLocaleString(loc, { maximumFractionDigits: 0 })} ${big('K', 'mil')}`;
  return `R$ ${v.toLocaleString(loc, { maximumFractionDigits: 0 })}`;
};
export const fmtNum = (v, compact = true) => {
  const loc = locale();
  if (!compact) return Math.round(v).toLocaleString(loc);
  const a = Math.abs(v);
  if (a >= 1e9) return `${(v / 1e9).toLocaleString(loc, { maximumFractionDigits: 1 })} ${big('B', 'bi')}`;
  if (a >= 1e6) return `${(v / 1e6).toLocaleString(loc, { maximumFractionDigits: 1 })} ${big('M', 'mi')}`;
  if (a >= 1e3) return `${(v / 1e3).toLocaleString(loc, { maximumFractionDigits: 0 })} ${big("K", "mil")}`;
  return Math.round(v).toLocaleString(loc);
};
export const fmtPct = (v, d = 1) => `${(v * 100).toLocaleString(locale(), { maximumFractionDigits: d, minimumFractionDigits: d })}%`;
export const fmtX = (v) => `${v.toLocaleString(locale(), { maximumFractionDigits: 1, minimumFractionDigits: 1 })}x`;
export const fmtDate = (d) => d.toLocaleDateString(locale(), { day: "2-digit", month: "short" }).replace(".", "");

export const CATEGORIES = ['Mercearia', 'Bebidas', 'Limpeza', 'Higiene & Beleza', 'Frios & Laticínios', 'Carnes'];

export const SUPPLIERS = [
  { id: 'unilever', name: 'Unilever', category: 'Limpeza', brands: ['Omo', 'Comfort', 'Hellmann\u2019s', 'Dove'] },
  { id: 'nestle', name: 'Nestlé', category: 'Mercearia', brands: ['Ninho', 'Nescau', 'Moça', 'Nescafé'] },
  { id: 'ambev', name: 'Ambev', category: 'Bebidas', brands: ['Brahma', 'Skol', 'Guaraná Antarctica', 'Spaten'] },
  { id: 'coca', name: 'Coca-Cola FEMSA', category: 'Bebidas', brands: ['Coca-Cola', 'Fanta', 'Crystal'] },
  { id: 'pg', name: 'P&G', category: 'Higiene & Beleza', brands: ['Pampers', 'Gillette', 'Downy', 'Pantene'] },
  { id: 'brf', name: 'BRF', category: 'Frios & Laticínios', brands: ['Sadia', 'Perdigão', 'Qualy'] },
  { id: 'seara', name: 'Seara', category: 'Carnes', brands: ['Seara', 'Seara Gourmet'] },
  { id: 'pepsico', name: 'PepsiCo', category: 'Mercearia', brands: ['Elma Chips', 'Toddy', 'Quaker'] },
  { id: 'mondelez', name: 'Mondelez', category: 'Mercearia', brands: ['Lacta', 'Oreo', 'Club Social'] },
  { id: 'colgate', name: 'Colgate-Palmolive', category: 'Higiene & Beleza', brands: ['Colgate', 'Palmolive', 'Pinho Sol'] },
  { id: 'mdias', name: 'M. Dias Branco', category: 'Mercearia', brands: ['Vitarella', 'Piraquê', 'Adria'] },
  { id: 'camil', name: 'Camil', category: 'Mercearia', brands: ['Camil', 'União', 'Coqueiro'] },
  { id: 'heineken', name: 'Heineken', category: 'Bebidas', brands: ['Heineken', 'Amstel', 'Devassa'] },
  { id: 'kc', name: 'Kimberly-Clark', category: 'Higiene & Beleza', brands: ['Huggies', 'Neve', 'Intimus'] },
  { id: 'piracanjuba', name: 'Piracanjuba', category: 'Frios & Laticínios', brands: ['Piracanjuba'] },
  { id: 'ypê', name: 'Ypê', category: 'Limpeza', brands: ['Ypê', 'Assolan', 'Tixan'] },
];

export const FORMATS = [
  { id: 'dooh', name: 'Telas digitais em loja', short: 'Telas', color: '#0b3d91', roas: 3.1, cpm: 22, inStore: true },
  { id: 'ponta', name: 'Ponta de gôndola', short: 'Ponta', color: '#f58220', roas: 4.3, cpm: 14, inStore: true },
  { id: 'ilha', name: 'Ilha promocional', short: 'Ilha', color: '#ffb347', roas: 3.7, cpm: 16, inStore: true },
  { id: 'tabloide', name: 'Tabloide de ofertas', short: 'Tabloide', color: '#7aa7e8', roas: 2.8, cpm: 9, inStore: false },
  { id: 'app', name: 'App Meu Lumiar', short: 'App', color: '#2bb673', roas: 5.2, cpm: 30, inStore: false },
  { id: 'crm', name: 'CRM / WhatsApp Lumiar Club', short: 'CRM', color: '#16a085', roas: 6.4, cpm: 45, inStore: false },
  { id: 'radio', name: 'Rádio Lumiar', short: 'Rádio', color: '#9b59b6', roas: 2.2, cpm: 6, inStore: true },
  { id: 'offsite', name: 'Off-site (Meta/Google)', short: 'Off-site', color: '#e84393', roas: 3.4, cpm: 28, inStore: false },
];
export const formatById = Object.fromEntries(FORMATS.map((f) => [f.id, f]));

export const SEGMENTS = [
  { id: 'final', name: 'Consumidor final', short: 'Consumidor', share: 0.52, ticket: 318, color: '#0b3d91' },
  { id: 'transformador', name: 'Transformador (food service)', short: 'Transformador', share: 0.21, ticket: 1460, color: '#f58220' },
  { id: 'revendedor', name: 'Revendedor (mercadinhos)', short: 'Revendedor', share: 0.17, ticket: 2390, color: '#2bb673' },
  { id: 'utilizador', name: 'Utilizador (empresas, escolas, igrejas)', short: 'Utilizador', share: 0.1, ticket: 985, color: '#9b59b6' },
];
export const segmentById = Object.fromEntries(SEGMENTS.map((s) => [s.id, s]));

export const REGIONS = [
  { id: 'sp', name: 'Grande SP', stores: 78 },
  { id: 'spi', name: 'SP Interior', stores: 46 },
  { id: 'rj', name: 'Rio de Janeiro', stores: 41 },
  { id: 'ne', name: 'Nordeste', stores: 72 },
  { id: 'co', name: 'Centro-Oeste', stores: 27 },
  { id: 'mg', name: 'MG / ES', stores: 18 },
  { id: 'no', name: 'Norte', stores: 17 },
  { id: 'su', name: 'Sul', stores: 14 },
];
export const regionById = Object.fromEntries(REGIONS.map((x) => [x.id, x]));
export const TOTAL_STORES = REGIONS.reduce((a, b) => a + b.stores, 0);
export const IDENTIFIED_CUSTOMERS = 18_400_000;

const THEMES = ['Verão', 'Volta às Aulas', 'Carnaval', 'Páscoa', 'Dia das Mães', 'Copa 2026', 'Copa 2026', 'Dia dos Pais', 'Semana do Cliente', 'Dia das Crianças', 'Black Friday', 'Natal'];

function makeCampaigns() {
  const list = [];
  const year = 2026;
  for (let i = 0; i < 72; i++) {
    const sup = pick(SUPPLIERS);
    const brand = pick(sup.brands);
    const month = i < 8 ? 10 : Math.floor(between(0, 12));
    const start = new Date(year, month, Math.floor(between(1, 24)));
    const days = pick([14, 21, 21, 28, 28, 35, 42]);
    const end = new Date(start.getTime() + days * 864e5);
    const nf = pick([1, 2, 2, 3, 3, 4]);
    const formats = [...FORMATS].sort(() => r() - 0.5).slice(0, nf).map((f) => f.id);
    if (month === 10 && !formats.includes('dooh')) formats[0] = 'dooh';
    const segment = pick(['final', 'final', 'transformador', 'revendedor', 'utilizador', 'final']);
    const national = r() > 0.45;
    const regions = national ? REGIONS.map((x) => x.id) : [...REGIONS].sort(() => r() - 0.5).slice(0, Math.floor(between(2, 5))).map((x) => x.id);
    const stores = regions.reduce((a, id) => a + regionById[id].stores, 0);
    const investment = Math.round(between(120_000, 520_000) * nf * (national ? 1.4 : 0.8) / 1000) * 1000;
    const baseRoas = formats.reduce((a, f) => a + formatById[f].roas, 0) / nf;
    const segFactor = { final: 1, transformador: 1.18, revendedor: 1.25, utilizador: 0.95 }[segment];
    const iroas = +(baseRoas * segFactor * between(0.7, 1.3)).toFixed(2);
    const status = end < TODAY ? 'Finalizada' : start > TODAY ? 'Planejada' : 'Ativa';
    const progress = status === 'Finalizada' ? 1 : status === 'Planejada' ? 0 : (TODAY - start) / (end - start);
    const cpm = formats.reduce((a, f) => a + formatById[f].cpm, 0) / nf;
    const impressions = Math.round((investment / cpm) * 1000);
    const incremental = investment * iroas * Math.max(progress, 0);
    const baseSales = incremental / between(0.08, 0.22);
    list.push({
      id: `CMP-${String(1040 + i)}`,
      name: `${THEMES[month]} ${brand}`,
      supplierId: sup.id,
      supplier: sup.name,
      brand,
      category: sup.category,
      formats,
      segment,
      regions,
      national,
      stores,
      start,
      end,
      month,
      days,
      status,
      progress,
      investment,
      iroas,
      impressions: Math.round(impressions * Math.max(progress, 0)),
      plannedImpressions: impressions,
      reach: Math.round(impressions * Math.max(progress, 0) * between(0.18, 0.32)),
      incremental,
      baseSales,
      lift: baseSales ? incremental / baseSales : 0,
      newBuyers: between(0.12, 0.34),
      halo: between(0.01, 0.06),
      pValue: +between(0.001, 0.06).toFixed(3),
    });
  }
  return list.sort((a, b) => b.start - a.start);
}

export const CAMPAIGNS = makeCampaigns();

export function monthlyByFormat(campaigns) {
  const rows = monthLabels().slice(0, 11).map((m) => ({ month: m, ...Object.fromEntries(FORMATS.map((f) => [f.id, 0])), total: 0 }));
  for (const c of campaigns) {
    if (c.status === 'Planejada') continue;
    const share = c.investment / c.formats.length;
    for (let d = new Date(c.start); d <= c.end && d <= TODAY; d = new Date(d.getTime() + 864e5)) {
      const m = d.getMonth();
      if (m > 10) continue;
      for (const f of c.formats) rows[m][f] += share / c.days;
      rows[m].total += c.investment / c.days;
    }
  }
  return rows;
}

export function liftSeries(c) {
  const rand = rng(parseInt(c.id.slice(4), 10) * 7);
  const pre = 28;
  const total = pre + c.days;
  const base = c.baseSales / c.days / c.stores;
  const pts = [];
  for (let d = 0; d < total; d++) {
    const date = new Date(c.start.getTime() + (d - pre) * 864e5);
    const dow = date.getDay();
    const season = dow === 0 || dow === 6 ? 1.25 : dow === 5 ? 1.12 : 1;
    const ctrl = base * season * between(0.92, 1.08, rand);
    const inCampaign = d >= pre;
    const ramp = inCampaign ? Math.min(1, (d - pre + 1) / 4) : 0;
    const test = ctrl * between(0.97, 1.03, rand) * (1 + c.lift * ramp * between(0.75, 1.25, rand));
    const future = date > TODAY;
    pts.push({
      day: fmtDate(date),
      teste: future ? null : Math.round(test),
      controle: future ? null : Math.round(ctrl),
      inCampaign,
    });
  }
  return { pts, preDays: pre };
}

export function inventoryOccupancy() {
  const rand = rng(77);
  const weeks = [];
  for (let w = 0; w < 8; w++) {
    const start = new Date(TODAY.getTime() + (w * 7 - TODAY.getDay() + 1) * 864e5);
    const row = { week: `Sem ${fmtDate(start)}`, start };
    for (const f of FORMATS) {
      if (w >= 1 && w <= 2 && ['dooh', 'ponta', 'ilha', 'crm'].includes(f.id)) row[f.id] = between(0.91, 1, rand);
      else {
        const bf = w <= 2 ? 0.2 : w >= 5 ? 0.12 : 0;
        row[f.id] = Math.min(0.97, between(0.3, 0.72, rand) + bf - w * 0.02);
      }
    }
    weeks.push(row);
  }
  return weeks;
}

export const STORES = [
  'Lumiar Guarulhos Dutra', 'Lumiar Interlagos', 'Lumiar Osasco', 'Lumiar Barra da Tijuca', 'Lumiar Recife Imbiribeira',
  'Lumiar Fortaleza Messejana', 'Lumiar Salvador Paralela', 'Lumiar Campinas Amoreiras', 'Lumiar Ribeirão Preto', 'Lumiar Goiânia Perimetral',
  'Lumiar Brasília Taguatinga', 'Lumiar Manaus Torquato', 'Lumiar BH Contagem', 'Lumiar São Luís', 'Lumiar Belém Augusto Montenegro',
  'Lumiar Curitiba Pinheirinho', 'Lumiar Natal Zona Norte', 'Lumiar Duque de Caxias', 'Lumiar Sorocaba', 'Lumiar João Pessoa',
];

export const TRADE_AGREEMENTS = SUPPLIERS.map((s, i) => {
  const rand = rng(300 + i);
  const contracted = Math.round(between(2.2e6, 14e6, rand) / 1e4) * 1e4;
  const executed = contracted * between(0.55, 0.93, rand);
  const evidenced = executed * between(0.7, 0.98, rand);
  return {
    supplierId: s.id,
    supplier: s.name,
    category: s.category,
    contracted,
    executed,
    evidenced,
    compliance: between(0.68, 0.97, rand),
    actions: Math.floor(between(18, 120, rand)),
  };
}).sort((a, b) => b.contracted - a.contracted);

export const EXECUTION_AUDITS = (() => {
  const rand = rng(911);
  const findings = {
    Conforme: ['Ponta montada conforme planograma, preço visível e material de PDV presente.', 'Ilha completa, 100% das frentes abastecidas, cartaz de oferta correto.', 'Execução conforme acordo. Share de gôndola 34% (meta 30%).'],
    Parcial: ['Ponta montada, mas sem cartaz de preço. Ruptura em 2 de 6 SKUs.', 'Ilha com 60% de abastecimento. Concorrente ocupando metade do espaço.', 'Material de PDV ausente. Produto posicionado na altura dos pés.'],
    'Não executado': ['Espaço contratado ocupado por outra marca.', 'Ponta não montada. Produto ainda no depósito.', 'Sem evidência fotográfica no período.'],
  };
  return STORES.slice(0, 14).map((store, i) => {
    const x = rand();
    const status = x > 0.42 ? 'Conforme' : x > 0.14 ? 'Parcial' : 'Não executado';
    const sup = SUPPLIERS[Math.floor(rand() * SUPPLIERS.length)];
    return {
      id: i,
      store,
      supplier: sup.name,
      brand: sup.brands[0],
      action: pick(['Ponta de gôndola', 'Ilha promocional', 'Display de checkout', 'Cross-merchandising'], rand),
      status,
      finding: pick(findings[status], rand),
      confidence: between(0.86, 0.99, rand),
      when: `${Math.floor(between(1, 12, rand))}/11 ${String(Math.floor(between(8, 20, rand))).padStart(2, '0')}:${String(Math.floor(between(0, 59, rand))).padStart(2, '0')}`,
    };
  });
})();

export function aggregate(campaigns) {
  const live = campaigns.filter((c) => c.status !== 'Planejada');
  const investment = live.reduce((a, c) => a + c.investment * Math.max(c.progress, 0), 0);
  const incremental = live.reduce((a, c) => a + c.incremental, 0);
  const impressions = live.reduce((a, c) => a + c.impressions, 0);
  return {
    investment,
    incremental,
    impressions,
    iroas: investment ? incremental / investment : 0,
    active: campaigns.filter((c) => c.status === 'Ativa').length,
    planned: campaigns.filter((c) => c.status === 'Planejada').length,
    suppliers: new Set(live.map((c) => c.supplierId)).size,
  };
}

export function bySupplier(campaigns) {
  const m = {};
  for (const c of campaigns) {
    if (c.status === 'Planejada') continue;
    m[c.supplier] ??= { supplier: c.supplier, supplierId: c.supplierId, investment: 0, incremental: 0, campaigns: 0 };
    m[c.supplier].investment += c.investment * c.progress;
    m[c.supplier].incremental += c.incremental;
    m[c.supplier].campaigns += 1;
  }
  return Object.values(m).map((x) => ({ ...x, iroas: x.investment ? x.incremental / x.investment : 0 })).sort((a, b) => b.investment - a.investment);
}

export function byFormat(campaigns) {
  const m = Object.fromEntries(FORMATS.map((f) => [f.id, { ...f, investment: 0, incremental: 0 }]));
  for (const c of campaigns) {
    if (c.status === 'Planejada') continue;
    const w = c.formats.reduce((a, f) => a + formatById[f].roas, 0);
    for (const f of c.formats) {
      m[f].investment += (c.investment * c.progress) / c.formats.length;
      m[f].incremental += (c.incremental * formatById[f].roas) / w;
    }
  }
  return Object.values(m).map((x) => ({ ...x, iroas: x.investment ? x.incremental / x.investment : 0 }));
}

export function bySegment(campaigns) {
  const m = Object.fromEntries(SEGMENTS.map((s) => [s.id, { ...s, investment: 0, incremental: 0, campaigns: 0 }]));
  for (const c of campaigns) {
    if (c.status === 'Planejada') continue;
    m[c.segment].investment += c.investment * c.progress;
    m[c.segment].incremental += c.incremental;
    m[c.segment].campaigns += 1;
  }
  return Object.values(m).map((x) => ({ ...x, iroas: x.investment ? x.incremental / x.investment : 0 }));
}

// Textos de dados que aparecem na interface (achados de auditoria, ações, status): em inglês quando o idioma é EN.
const TERMS_EN = {
  'Ponta de gôndola': 'Shelf display',
  'Ilha promocional': 'Promo island',
  'Display de checkout': 'Checkout display',
  'Cross-merchandising': 'Cross-merchandising',
  'Tabloide + telas': 'Flyer + screens',
  'Leve mais, pague menos': 'Buy more, pay less',
  'Ponta montada conforme planograma, preço visível e material de PDV presente.': 'Shelf display built to planogram, price visible and POS material in place.',
  'Ilha completa, 100% das frentes abastecidas, cartaz de oferta correto.': 'Promo island complete, 100% of facings stocked, offer poster correct.',
  'Execução conforme acordo. Share de gôndola 34% (meta 30%).': 'Execution matches the agreement. Shelf share 34% (target 30%).',
  'Ponta montada, mas sem cartaz de preço. Ruptura em 2 de 6 SKUs.': 'Shelf display built, but no price poster. Out of stock on 2 of 6 SKUs.',
  'Ilha com 60% de abastecimento. Concorrente ocupando metade do espaço.': 'Promo island 60% stocked. A competitor occupies half the space.',
  'Material de PDV ausente. Produto posicionado na altura dos pés.': 'POS material missing. Product placed at floor level.',
  'Espaço contratado ocupado por outra marca.': 'Contracted space occupied by another brand.',
  'Ponta não montada. Produto ainda no depósito.': 'Shelf display not built. Product still in the warehouse.',
  'Sem evidência fotográfica no período.': 'No photo evidence in the period.',
  'Execução conforme acordo. 12 frentes, preço correto e material de PDV presente.': 'Execution matches the agreement. 12 facings, correct price and POS material in place.',
  'Ruptura em 3 SKUs e cartaz de preço ausente. Recomendar reposição imediata.': 'Out of stock on 3 SKUs and price poster missing. Immediate restocking recommended.',
  'Espaço contratado ocupado por marca concorrente.': 'Contracted space occupied by a competing brand.',
};
export const termEN = (pt) => (getLang() === 'pt' ? pt : (TERMS_EN[pt] ?? pt));
