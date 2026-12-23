import { fmtBRL, fmtNum, fmtPct, fmtX } from './data';
import { L, locale } from './i18n';

const NUM = new Set(['INT', 'LONG', 'DOUBLE', 'DECIMAL', 'FLOAT', 'SHORT', 'BYTE', 'BIGINT']);
const DATE = new Set(['DATE', 'TIMESTAMP', 'TIMESTAMP_NTZ']);
const PALETTE = ['#0b3d91', '#f58220', '#2bb673', '#9b59b6', '#e84393', '#16a085', '#7aa7e8', '#ffb347'];

export const STATUS_STEP = {
  SUBMITTED: 0, FETCHING_METADATA: 0, FILTERING_CONTEXT: 1, ASKING_AI: 2, PENDING_WAREHOUSE: 3, EXECUTING_QUERY: 3,
};

export function formatterFor(name) {
  const n = name.toLowerCase();
  if (/iroas|roas/.test(n)) return (v) => fmtX(v);
  if (/lift|pct|ocupacao|compliance|halo|participacao|efeito|percent|share/.test(n)) return (v) => fmtPct(v);
  if (/p_valor|confianca/.test(n)) return (v) => v.toLocaleString(locale(), { maximumFractionDigits: 3 });
  if (/invest|venda|receita|verba|saldo|ticket|valor|custo|faturamento/.test(n)) return (v) => fmtBRL(v);
  return (v) => fmtNum(v);
}

// Datas das tabelas vêm como AAAA-MM-DD; mostramos no formato do idioma.
function fmtDateStr(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
  if (!m) return s;
  return locale() === 'pt-BR' ? `${m[3]}/${m[2]}/${m[1]}` : `${m[2]}/${m[3]}/${m[1]}`;
}

export function formatCell(col, v) {
  if (v === null || v === undefined) return '—';
  if (NUM.has(col.type)) return formatterFor(col.name)(Number(v));
  if (DATE.has(col.type)) return fmtDateStr(v);
  return v;
}

const pretty = (name) => name.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());

function pickValueCol(cols) {
  const nums = cols.map((c, i) => ({ ...c, i })).filter((c) => NUM.has(c.type));
  for (const re of [/iroas|roas/, /ocupacao/, /saldo/, /receita/, /venda_incremental/, /invest/, /venda|verba/]) {
    const hit = nums.find((c) => re.test(c.name.toLowerCase()));
    if (hit) return hit;
  }
  return nums[0];
}

export function chartFromResult(columns, rows) {
  if (!columns.length || rows.length < 2 || rows.length > 40) return null;
  const [c0, c1, c2] = columns;
  if (columns.length === 3 && (DATE.has(c0.type) || c0.type === 'STRING') && c1.type === 'STRING' && NUM.has(c2.type)) {
    const series = [...new Set(rows.map((r) => r[1]))];
    if (series.length <= 8) {
      const byX = new Map();
      for (const r of rows) {
        const x = DATE.has(c0.type) ? fmtDateStr(r[0]).slice(0, 5) : r[0];
        if (!byX.has(x)) byX.set(x, { name: x });
        byX.get(x)[r[1]] = Number(r[2]);
      }
      return { type: 'line', data: [...byX.values()], series: series.map((s, i) => ({ key: s, color: PALETTE[i % PALETTE.length] })), fmt: formatterFor(c2.name), domain: ['auto', 'auto'] };
    }
  }
  const v = pickValueCol(columns);
  if (!v || v.i === 0 || !(c0.type === 'STRING' || DATE.has(c0.type))) return null;
  const fmt = formatterFor(v.name);
  if (DATE.has(c0.type)) {
    return { type: 'area', data: rows.map((r) => ({ name: fmtDateStr(r[0]).slice(3), value: Number(r[v.i]) })), fmt, label: pretty(v.name) };
  }
  if (rows.length > 15) return null;
  return { type: 'bar', data: rows.map((r, i) => ({ name: String(r[0]), value: Number(r[v.i]), color: i === 0 ? '#f58220' : '#0b3d91' })), fmt, label: pretty(v.name) };
}

export function toResponse(m, conversationId, messageId) {
  const chart = chartFromResult(m.columns, m.rows);
  const table = m.columns.length && (m.rows.length > 1 || m.columns.length > 1)
    ? { cols: m.columns.map((c) => pretty(c.name)), rows: m.rows.slice(0, 50).map((r) => r.map((v, i) => formatCell(m.columns[i], v))) }
    : null;
  return {
    live: true,
    conversationId,
    messageId,
    text: m.text || m.description || L('Query executed.', 'Consulta executada.'),
    sql: m.sql,
    tables: m.tables,
    chart,
    table,
    tableCollapsed: Boolean(chart),
    rowsScanned: m.row_count ? L(`${fmtNum(m.row_count, false)} row(s) in the result`, `${fmtNum(m.row_count, false)} linha(s) no resultado`) : null,
    followups: (m.suggested || []).slice(0, 3),
  };
}

export async function liveConfig() {
  try {
    const r = await fetch('/api/config');
    if (!r.ok) return { genie: false };
    return await r.json();
  } catch {
    return { genie: false };
  }
}

/**
 * Envia a pergunta ao Genie ao vivo. O idioma da interface vai junto: o servidor pede ao Genie
 * para responder nele (ver app.py).
 */
export async function liveAsk(question, conversationId, onStatus) {
  const r = await fetch('/api/genie/ask', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question, conversation_id: conversationId, lang: locale() === 'pt-BR' ? 'pt' : 'en' }),
  });
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).detail || `Error ${r.status}`);
  const { conversation_id, message_id } = await r.json();
  const started = Date.now();
  while (Date.now() - started < 180_000) {
    await new Promise((res) => setTimeout(res, 1500));
    const p = await fetch(`/api/genie/message?conversation_id=${conversation_id}&message_id=${message_id}`);
    if (!p.ok) throw new Error(`Error ${p.status}`);
    const m = await p.json();
    if (m.status === 'COMPLETED') return toResponse(m, conversation_id, message_id);
    if (['FAILED', 'CANCELLED', 'QUERY_RESULT_EXPIRED'].includes(m.status)) {
      throw new Error(m.error || L('Genie could not answer.', 'O Genie não conseguiu responder.'));
    }
    onStatus?.(m.status);
  }
  throw new Error(L('Timed out waiting for Genie.', 'Tempo esgotado esperando o Genie.'));
}

export function liveFeedback(conversationId, messageId, rating) {
  return fetch('/api/genie/feedback', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ conversation_id: conversationId, message_id: messageId, rating }),
  }).catch(() => {});
}
