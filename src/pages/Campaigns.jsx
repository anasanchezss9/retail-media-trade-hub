import { useEffect, useMemo, useState } from 'react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, ReferenceArea, Legend, BarChart, Bar, Cell } from 'recharts';
import { Search, Sparkles, Share2, FileText, Calendar, Store, Users, FlaskConical } from 'lucide-react';
import {
  CAMPAIGNS, SUPPLIERS, formatById, segmentById, regionById, liftSeries, rng,
  fmtBRL, fmtX, fmtPct, fmtNum, fmtDate,
} from '../data';
import { Card, tooltipStyle, useToast, useTyping, Md } from '../components/ui';
import { L, locale, getLang } from '../i18n';

const statusTag = { Ativa: 'blue', Finalizada: 'green', Planejada: 'gray' };
const STATUS_ORDER = { Ativa: 0, Finalizada: 1, Planejada: 2 };
// Os status vêm dos dados (em português); aqui só mudam de rótulo.
const statusLabel = (s) => ({ Ativa: L('Active', 'Ativa'), Finalizada: L('Ended', 'Finalizada'), Planejada: L('Planned', 'Planejada'), Todas: L('All', 'Todas') })[s] ?? s;

function supplierReport(c) {
  const pval = c.pValue.toLocaleString(locale());
  const formats = c.formats.map((f) => formatById[f].name).join(', ');
  if (getLang() === 'en') {
    return `**Campaign summary: ${c.name}** (${fmtDate(c.start)} to ${fmtDate(c.end)})

The **${c.brand}** campaign ran in ${c.stores} stores with ${formats}, targeting the **${segmentById[c.segment].name}** audience.

**Result:** exposed stores sold **${fmtPct(c.lift)} more** than control stores (comparable groups by region, store size and history). That equals **${fmtBRL(c.incremental)} in incremental sales**, with an iROAS of **${fmtX(c.iroas)}**. The result is statistically significant (p = ${pval}).

**New buyers:** ${fmtPct(c.newBuyers, 0)} of the customers who bought ${c.brand} during the period had not bought the brand in the previous 6 months. There was also a **halo effect of ${fmtPct(c.halo)}** on sales in the ${c.category} category.

**Recommendation:** repeat the campaign ${c.iroas > 4 ? 'with the same formats' : 'reinforcing CRM/WhatsApp Lumiar Club and the Meu Lumiar App, which have higher return'}, and prioritize the food service and reseller audiences, which have the highest incremental return in the network.`;
  }
  return `**Resumo da campanha ${c.name}** (${fmtDate(c.start)} a ${fmtDate(c.end)})

A campanha da **${c.brand}** rodou em ${c.stores} lojas com ${formats}, focada no público **${segmentById[c.segment].name}**.

**Resultado:** as lojas expostas venderam **${fmtPct(c.lift)} a mais** que as lojas controle (grupos comparáveis por região, porte e histórico). Isso equivale a **${fmtBRL(c.incremental)} em vendas incrementais**, com iROAS de **${fmtX(c.iroas)}**. O resultado é estatisticamente significativo (p = ${pval}).

**Novos compradores:** ${fmtPct(c.newBuyers, 0)} de quem comprou ${c.brand} no período não tinha comprado a marca nos 6 meses anteriores. Também houve **efeito halo de ${fmtPct(c.halo)}** nas vendas da categoria ${c.category}.

**Recomendação:** repetir a campanha reforçando ${c.iroas > 4 ? 'os mesmos formatos' : 'CRM/WhatsApp Lumiar Club e App Meu Lumiar, que têm retorno maior'} e priorizar o público Transformador e Revendedor, que tem o maior retorno incremental na rede.`;
}

export default function Campaigns({ params, openGenie }) {
  const toast = useToast();
  const [status, setStatus] = useState('Todas');
  const [supplier, setSupplier] = useState(params?.supplier || 'all');
  const [search, setSearch] = useState('');
  const [selId, setSelId] = useState(null);
  const [report, setReport] = useState(false);

  useEffect(() => { if (params?.supplier) setSupplier(params.supplier); }, [params]);

  const list = useMemo(() => CAMPAIGNS.filter((c) =>
    (status === 'Todas' || c.status === status)
    && (supplier === 'all' || c.supplierId === supplier)
    && (!search || `${c.name} ${c.supplier} ${c.id}`.toLowerCase().includes(search.toLowerCase())))
    .sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || (a.status === 'Planejada' ? a.start - b.start : b.start - a.start)), [status, supplier, search]);

  const featured = useMemo(() => [...list].filter((c) => c.status === 'Finalizada' && c.month >= 6).sort((a, b) => b.iroas - a.iroas)[0], [list]);
  const sel = CAMPAIGNS.find((c) => c.id === selId) || featured || list.find((c) => c.status !== 'Planejada') || list[0];
  useEffect(() => setReport(false), [sel?.id]);

  const { pts, preDays } = useMemo(() => (sel ? liftSeries(sel) : { pts: [], preDays: 0 }), [sel]);
  const regionBreak = useMemo(() => {
    if (!sel) return [];
    const rand = rng(parseInt(sel.id.slice(4), 10));
    return sel.regions.map((id) => ({ name: regionById[id].name, lift: Math.max(0.01, sel.lift * (0.6 + rand() * 0.8)) })).sort((a, b) => b.lift - a.lift);
  }, [sel]);
  const reportText = useMemo(() => (sel ? supplierReport(sel) : ''), [sel]);
  const typed = useTyping(reportText, 10, report);

  return (
    <div className="grid g-1-2" style={{ alignItems: 'start' }}>
      <Card style={{ position: 'sticky', top: 90 }}>
        <div className="col" style={{ gap: 10 }}>
          <div className="row" style={{ position: 'relative' }}>
            <Search size={15} style={{ position: 'absolute', left: 12, color: '#8592ad' }} />
            <input className="input" style={{ paddingLeft: 34 }} placeholder={L('Search campaign, brand or ID', 'Buscar campanha, marca ou ID')} value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select className="select" value={supplier} onChange={(e) => setSupplier(e.target.value)}>
            <option value="all">{L('All suppliers', 'Todos os fornecedores')}</option>
            {SUPPLIERS.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <div className="chips">
            {['Todas', 'Ativa', 'Finalizada', 'Planejada'].map((s) => (
              <button key={s} className={`chip ${status === s ? 'on' : ''}`} onClick={() => setStatus(s)}>{statusLabel(s)}</button>
            ))}
          </div>
          <div className="small muted">{L(`${list.length} campaigns`, `${list.length} campanhas`)}</div>
          <div className="col" style={{ gap: 6, maxHeight: 'calc(100vh - 360px)', overflow: 'auto', paddingRight: 4 }}>
            {list.map((c) => (
              <button
                key={c.id}
                onClick={() => setSelId(c.id)}
                className="suggestion"
                style={{ flexDirection: 'column', alignItems: 'stretch', gap: 4, borderColor: sel?.id === c.id ? 'var(--orange)' : undefined, background: sel?.id === c.id ? 'var(--orange-100)' : undefined }}
              >
                <div className="row between">
                  <span className="bold">{c.name}</span>
                  <span className={`tag ${statusTag[c.status]}`}>{statusLabel(c.status)}</span>
                </div>
                <div className="row between small muted">
                  <span>{c.supplier} · {fmtDate(c.start)}–{fmtDate(c.end)}</span>
                  {c.status !== 'Planejada' && <span className="bold" style={{ color: 'var(--green)' }}>{fmtX(c.iroas)}</span>}
                </div>
              </button>
            ))}
            {list.length === 0 && <div className="empty">{L('No campaigns found', 'Nenhuma campanha encontrada')}</div>}
          </div>
        </div>
      </Card>

      {sel && (
        <div className="col" style={{ gap: 20 }}>
          <div className="card">
            <div className="row between wrap" style={{ gap: 12 }}>
              <div>
                <div className="row small muted"><span>{sel.id}</span>·<span>{sel.supplier}</span>·<span>{sel.category}</span></div>
                <h2 style={{ fontSize: 22, letterSpacing: -0.4, marginTop: 4 }}>{sel.name}</h2>
                <div className="row wrap small" style={{ marginTop: 8, gap: 14, color: 'var(--ink-2)' }}>
                  <span className="row" style={{ gap: 5 }}><Calendar size={14} /> {fmtDate(sel.start)} – {fmtDate(sel.end)} ({L(`${sel.days} days`, `${sel.days} dias`)})</span>
                  <span className="row" style={{ gap: 5 }}><Store size={14} /> {sel.national ? L('National', 'Nacional') : sel.regions.map((r) => regionById[r].name).join(', ')} · {L(`${sel.stores} stores`, `${sel.stores} lojas`)}</span>
                  <span className="row" style={{ gap: 5 }}><Users size={14} /> {segmentById[sel.segment].name}</span>
                </div>
                <div className="chips" style={{ marginTop: 10 }}>
                  {sel.formats.map((f) => <span key={f} className="tag" style={{ background: `${formatById[f].color}1a`, color: formatById[f].color }}>{formatById[f].name}</span>)}
                </div>
              </div>
              <div className="row">
                <span className={`tag ${statusTag[sel.status]}`} style={{ fontSize: 13, padding: '4px 10px' }}>{statusLabel(sel.status)}{sel.status === 'Ativa' ? ` · ${fmtPct(sel.progress, 0)}` : ''}</span>
              </div>
            </div>
          </div>

          {sel.status === 'Planejada' ? (
            <Card title={L('Planned campaign', 'Campanha planejada')}>
              <div className="col">
                <div>{L('Planned investment:', 'Investimento previsto:')} <b>{fmtBRL(sel.investment)}</b> · {L('Planned impressions:', 'Impressões previstas:')} <b>{fmtNum(sel.plannedImpressions)}</b></div>
                <div className="muted small">{L(
                  'Lift measurement starts automatically on day 1, with control stores selected by similarity (region, store size, mix and sales history).',
                  'A mensuração de lift começa automaticamente no 1º dia, com lojas controle selecionadas por similaridade (região, porte, mix e histórico de vendas).',
                )}</div>
              </div>
            </Card>
          ) : (
            <>
              <div className="grid g5">
                {[
                  [L('Investment', 'Investimento'), fmtBRL(sel.investment * sel.progress)],
                  [L('Incremental sales', 'Vendas incrementais'), fmtBRL(sel.incremental)],
                  ['iROAS', fmtX(sel.iroas)],
                  [L('Lift test vs control', 'Lift teste vs controle'), `+${fmtPct(sel.lift)}`],
                  [L('New buyers', 'Novos compradores'), fmtPct(sel.newBuyers, 0)],
                ].map(([l, v]) => (
                  <div key={l} className="card kpi" style={{ padding: '14px 16px' }}>
                    <div className="label">{l}</div>
                    <div className="value" style={{ fontSize: 22 }}>{v}</div>
                  </div>
                ))}
              </div>

              <Card
                tour="lift"
                title={L('Lift measurement: test vs control stores', 'Mensuração de lift: lojas teste vs lojas controle')}
                hint={L('Average daily sales per store for the advertised product. Orange area = campaign period', 'Venda média diária por loja do produto anunciado. Área laranja = período da campanha')}
                right={<span className="tag green"><FlaskConical size={12} /> {L('Significant', 'Significativo')} · p = {sel.pValue.toLocaleString(locale())}</span>}
              >
                <ResponsiveContainer width="100%" height={280}>
                  <LineChart data={pts}>
                    <CartesianGrid vertical={false} stroke="#eef1f6" />
                    <XAxis dataKey="day" fontSize={11} stroke="#4a5876" interval={6} />
                    <YAxis tickFormatter={(v) => fmtBRL(v)} fontSize={11} stroke="#8592ad" width={70} />
                    <Tooltip formatter={(v, n) => [fmtBRL(v, false), n === 'teste' ? L('Exposed stores', 'Lojas expostas') : L('Control stores', 'Lojas controle')]} {...tooltipStyle} />
                    <ReferenceArea x1={pts[preDays]?.day} x2={pts[pts.length - 1]?.day} fill="#f58220" fillOpacity={0.08} />
                    <Legend formatter={(v) => (v === 'teste' ? L('Exposed stores (test)', 'Lojas expostas (teste)') : L('Control stores', 'Lojas controle'))} iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                    <Line dataKey="controle" stroke="#8592ad" strokeWidth={2} dot={false} strokeDasharray="5 4" />
                    <Line dataKey="teste" stroke="#f58220" strokeWidth={2.5} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </Card>

              <div className="grid g2">
                <Card title={L('Lift by region', 'Lift por região')}>
                  <ResponsiveContainer width="100%" height={Math.max(160, regionBreak.length * 32)}>
                    <BarChart data={regionBreak} layout="vertical" margin={{ right: 30 }}>
                      <XAxis type="number" tickFormatter={(v) => fmtPct(v, 0)} fontSize={11} stroke="#8592ad" />
                      <YAxis type="category" dataKey="name" width={110} fontSize={12} stroke="#4a5876" />
                      <Tooltip formatter={(v) => [fmtPct(v), 'Lift']} {...tooltipStyle} />
                      <Bar dataKey="lift" radius={[0, 6, 6, 0]}>
                        {regionBreak.map((_, i) => <Cell key={i} fill={i === 0 ? '#f58220' : '#0b3d91'} />)}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </Card>
                <Card title={L('Supporting metrics', 'Métricas complementares')}>
                  <div className="col" style={{ gap: 14 }}>
                    {[
                      [L('Impressions delivered', 'Impressões entregues'), fmtNum(sel.impressions), sel.impressions / sel.plannedImpressions],
                      [L('Reach (unique identified customers)', 'Alcance (clientes únicos identificados)'), fmtNum(sel.reach), Math.min(1, sel.reach / 4e6)],
                      [L('Halo effect in the category', 'Efeito halo na categoria'), `+${fmtPct(sel.halo)}`, sel.halo / 0.06],
                      [L('New brand buyers', 'Novos compradores da marca'), fmtPct(sel.newBuyers, 0), sel.newBuyers / 0.4],
                    ].map(([l, v, p]) => (
                      <div key={l}>
                        <div className="row between small"><span>{l}</span><b>{v}</b></div>
                        <div className="progress" style={{ marginTop: 6 }}><div style={{ width: `${Math.min(100, p * 100)}%`, background: 'var(--blue)' }} /></div>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>

              <Card
                tour="relatorio"
                title={L('Supplier report', 'Relatório para o fornecedor')}
                hint={L('Generated with ai_query() over the measurement table', 'Gerado com ai_query() sobre a tabela de mensuração')}
                right={
                  <>
                    <button className="btn sm" onClick={() => openGenie(L(`Which ${sel.supplier} campaigns performed best?`, `Quais campanhas da ${sel.supplier} performaram melhor?`))}><Sparkles size={14} /> {L('Ask Genie', 'Perguntar ao Genie')}</button>
                    <button className="btn sm" onClick={() => toast(L(`Results shared with ${sel.supplier} via Delta Sharing`, `Resultados compartilhados com ${sel.supplier} via Delta Sharing`))}><Share2 size={14} /> {L('Share', 'Compartilhar')}</button>
                    <button className="btn sm orange" onClick={() => setReport(true)}><FileText size={14} /> {L('Generate with AI', 'Gerar com IA')}</button>
                  </>
                }
              >
                {report ? (
                  <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.6, fontSize: 14 }} className={typed.length < reportText.length ? 'typing' : ''}>
                    <Md text={typed} />
                  </div>
                ) : (
                  <div className="muted small">{L(
                    <>Click <b>Generate with AI</b> to draft the results report for the supplier, in business language and with recommendations.</>,
                    <>Clique em <b>Gerar com IA</b> para redigir o relatório de resultados que vai para a indústria, em linguagem de negócio e com recomendações.</>,
                  )}</div>
                )}
              </Card>
            </>
          )}
        </div>
      )}
    </div>
  );
}
