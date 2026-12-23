import { useMemo, useState } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell, PieChart, Pie } from 'recharts';
import { DollarSign, TrendingUp, Target, Megaphone, Eye, Sparkles, ArrowRight } from 'lucide-react';
import {
  CAMPAIGNS, FORMATS, REGIONS, CATEGORIES, SEGMENTS, aggregate, monthlyByFormat, bySupplier, byFormat, bySegment,
  inventoryOccupancy, fmtBRL, fmtX, fmtNum, fmtPct,
} from '../data';
import { Card, Kpi, tooltipStyle } from '../components/ui';
import { L } from '../i18n';

const periodsOf = () => ({
  ytd: { label: L('2026 (YTD)', '2026 (YTD)'), months: [0, 11] },
  q4: { label: L('Q4', '4º trimestre'), months: [9, 11] },
  q3: { label: L('Q3', '3º trimestre'), months: [6, 8] },
  s1: { label: L('1st half', '1º semestre'), months: [0, 5] },
});

function heatColor(v) {
  if (v >= 0.9) return { background: '#d64545', color: '#fff' };
  if (v >= 0.75) return { background: '#f58220', color: '#fff' };
  if (v >= 0.55) return { background: '#ffd29e', color: '#7a3d00' };
  return { background: '#e3f6ec', color: '#1f7a4a' };
}

export default function Overview({ go, openGenie }) {
  const [period, setPeriod] = useState('ytd');
  const [region, setRegion] = useState('all');
  const [category, setCategory] = useState('all');
  const [segment, setSegment] = useState('all');
  const [hidden, setHidden] = useState({});
  const PERIODS = periodsOf();

  const cs = useMemo(() => {
    const [a, b] = PERIODS[period].months;
    return CAMPAIGNS.filter((c) =>
      c.month >= a && c.month <= b
      && (region === 'all' || c.regions.includes(region))
      && (category === 'all' || c.category === category)
      && (segment === 'all' || c.segment === segment));
  }, [period, region, category, segment]);

  const agg = aggregate(cs);
  const monthly = monthlyByFormat(cs).filter((_, i) => i >= PERIODS[period].months[0] && i <= PERIODS[period].months[1]);
  const sup = bySupplier(cs).slice(0, 8);
  const fmts = byFormat(cs).filter((f) => f.investment > 0).sort((a, b) => b.iroas - a.iroas);
  const segs = bySegment(cs);
  const inv = inventoryOccupancy();
  const filtered = period !== 'ytd' || region !== 'all' || category !== 'all' || segment !== 'all';
  const crm = fmts.find((f) => f.id === 'crm');

  return (
    <>
      <div className="row between wrap">
        <div className="filters" data-tour="filtros">
          <select className="select" value={period} onChange={(e) => setPeriod(e.target.value)}>
            {Object.entries(PERIODS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
          <select className="select" value={region} onChange={(e) => setRegion(e.target.value)}>
            <option value="all">{L('All regions (313 stores)', 'Todas as regiões (313 lojas)')}</option>
            {REGIONS.map((r) => <option key={r.id} value={r.id}>{r.name} ({r.stores} {L('stores', 'lojas')})</option>)}
          </select>
          <select className="select" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="all">{L('All categories', 'Todas as categorias')}</option>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
          <select className="select" value={segment} onChange={(e) => setSegment(e.target.value)}>
            <option value="all">{L('All segments', 'Todos os segmentos')}</option>
            {SEGMENTS.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          {filtered && <button className="btn ghost sm" onClick={() => { setPeriod('ytd'); setRegion('all'); setCategory('all'); setSegment('all'); }}>{L('Clear filters', 'Limpar filtros')}</button>}
        </div>
        <span className="small muted">{L('Updated 12 min ago · Lakeflow pipeline', 'Atualizado há 12 min · pipeline Lakeflow')}</span>
      </div>

      <div className="grid g5">
        <Kpi label={L('Media revenue', 'Receita de mídia')} value={fmtBRL(agg.investment)} delta={L('▲ 38% vs 2025', '▲ 38% vs 2025')} icon={DollarSign} />
        <Kpi label={L('Incremental sales', 'Vendas incrementais')} value={fmtBRL(agg.incremental)} delta={L('▲ 44% vs 2025', '▲ 44% vs 2025')} icon={TrendingUp} color="var(--green)" bg="var(--green-100)" />
        <Kpi label={L('Average iROAS', 'iROAS médio')} value={fmtX(agg.iroas)} delta={L('▲ 0.4x vs 2025', '▲ 0,4x vs 2025')} icon={Target} color="var(--orange)" bg="var(--orange-100)" />
        <Kpi label={L('Active campaigns', 'Campanhas ativas')} value={agg.active} delta={L(`${agg.planned} planned`, `${agg.planned} planejadas`)} icon={Megaphone} />
        <Kpi label={L('Impressions delivered', 'Impressões entregues')} value={fmtNum(agg.impressions)} delta={L(`${agg.suppliers} active suppliers`, `${agg.suppliers} fornecedores ativos`)} icon={Eye} color="#9b59b6" bg="#f3e8fa" />
      </div>

      <div className="grid g-2-1">
        <Card tour="receita" title={L('Retail media revenue by format', 'Receita de retail media por formato')} hint={L('Click a legend item to isolate a format', 'Clique na legenda para isolar formatos')}>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={monthly}>
              <CartesianGrid vertical={false} stroke="#eef1f6" />
              <XAxis dataKey="month" fontSize={12} stroke="#4a5876" />
              <YAxis tickFormatter={fmtBRL} fontSize={11} stroke="#8592ad" width={80} />
              <Tooltip formatter={(v, k) => [fmtBRL(v), FORMATS.find((f) => f.id === k)?.name]} {...tooltipStyle} />
              {FORMATS.filter((f) => !hidden[f.id]).map((f, i, arr) => (
                <Bar key={f.id} dataKey={f.id} stackId="a" fill={f.color} radius={i === arr.length - 1 ? [5, 5, 0, 0] : 0} animationDuration={600} />
              ))}
            </BarChart>
          </ResponsiveContainer>
          <div className="chips" style={{ marginTop: 8 }}>
            {FORMATS.map((f) => (
              <button key={f.id} className="chip" style={{ opacity: hidden[f.id] ? 0.4 : 1 }} onClick={() => setHidden((h) => ({ ...h, [f.id]: !h[f.id] }))}>
                <span className="dot" style={{ background: f.color }} /> {f.short}
              </button>
            ))}
          </div>
        </Card>

        <Card tour="insights" title={L('Insights of the day', 'Insights do dia')} hint={L('Generated by AI on the lakehouse data', 'Gerados por IA sobre os dados do lakehouse')} right={<Sparkles size={16} color="#f58220" />}>
          <div className="col" style={{ gap: 12 }}>
            {[
              {
                t: L(
                  `CRM/WhatsApp Lumiar Club has the highest iROAS (${fmtX(crm?.iroas || 6)}), but gets only ${fmtPct((crm?.investment || 0) / (agg.investment || 1), 0)} of the budget.`,
                  `CRM/WhatsApp Lumiar Club tem o maior iROAS (${fmtX(crm?.iroas || 6)}), mas recebe só ${fmtPct((crm?.investment || 0) / (agg.investment || 1), 0)} da verba.`,
                ),
                q: L('What is the incremental ROAS by media format?', 'Qual o ROAS incremental por formato de mídia?'),
                tag: L('Opportunity', 'Oportunidade'), c: 'green',
              },
              {
                t: L('Black Friday inventory for screens and shelf is above 90%. There are open windows in December.', 'Inventário de telas e pontas da Black Friday está acima de 90%. Há janelas livres em dezembro.'),
                q: L('What is the inventory occupancy for the next weeks?', 'Qual a ocupação do inventário nas próximas semanas?'),
                tag: L('Inventory', 'Inventário'), c: 'orange',
              },
              {
                t: L('Beverage suppliers have not used the Meu Lumiar App in 2026.', 'Fornecedores de Bebidas ainda não usaram o App Meu Lumiar em 2026.'),
                q: L('Which Beverages suppliers have not advertised on the App yet?', 'Quais fornecedores de Bebidas ainda não anunciaram no App?'),
                tag: L('Sales', 'Venda'), c: 'blue',
              },
              {
                t: L('There is contracted trade budget not yet executed. There is still time to use it at Christmas.', 'Há verba de trade contratada e não executada. Ainda dá tempo de usar no Natal.'),
                q: L('How much trade budget is still unspent?', 'Qual a verba de trade ainda não executada?'),
                tag: 'Trade', c: 'yellow',
              },
            ].map((x) => (
              <button key={x.q} className="suggestion" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 6 }} onClick={() => openGenie(x.q)}>
                <span className={`tag ${x.c}`}>{x.tag}</span>
                <span>{x.t}</span>
                <span className="small" style={{ color: 'var(--blue)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}>{L('Ask Genie', 'Perguntar ao Genie')} <ArrowRight size={13} /></span>
              </button>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid g3">
        <Card title={L('Top suppliers (brands)', 'Top fornecedores (indústrias)')} hint={L('Click to see the campaigns', 'Clique para ver as campanhas')}>
          {sup.length === 0 ? <div className="empty">{L('No data for this filter', 'Sem dados para o filtro')}</div> : (
            <ResponsiveContainer width="100%" height={290}>
              <BarChart data={sup} layout="vertical" margin={{ right: 20 }}>
                <XAxis type="number" tickFormatter={fmtBRL} fontSize={10} stroke="#8592ad" />
                <YAxis type="category" dataKey="supplier" width={110} fontSize={12} stroke="#4a5876" />
                <Tooltip formatter={(v) => [fmtBRL(v), L('Investment', 'Investimento')]} {...tooltipStyle} />
                <Bar dataKey="investment" radius={[0, 6, 6, 0]} cursor="pointer" onClick={(d) => go('campaigns', { supplier: d.supplierId })}>
                  {sup.map((_, i) => <Cell key={i} fill={i === 0 ? '#f58220' : '#0b3d91'} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>

        <Card title={L('iROAS by format', 'iROAS por formato')} hint={L('Incremental sales ÷ investment (test vs control)', 'Venda incremental ÷ investimento (teste vs controle)')}>
          <ResponsiveContainer width="100%" height={290}>
            <BarChart data={fmts}>
              <CartesianGrid vertical={false} stroke="#eef1f6" />
              <XAxis dataKey="short" fontSize={11} stroke="#4a5876" interval={0} angle={-25} textAnchor="end" height={50} />
              <YAxis tickFormatter={(v) => `${v}x`} fontSize={11} stroke="#8592ad" />
              <Tooltip formatter={(v) => [fmtX(v), 'iROAS']} {...tooltipStyle} />
              <Bar dataKey="iroas" radius={[6, 6, 0, 0]}>
                {fmts.map((f) => <Cell key={f.id} fill={f.color} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card title={L('Investment by customer segment', 'Investimento por segmento de cliente')} hint={L('Lumiar B2B2C model', 'Modelo B2B2C do Lumiar')}>
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie data={segs} dataKey="investment" nameKey="short" innerRadius={50} outerRadius={80} paddingAngle={3}>
                {segs.map((s) => <Cell key={s.id} fill={s.color} />)}
              </Pie>
              <Tooltip formatter={(v) => fmtBRL(v)} {...tooltipStyle} />
            </PieChart>
          </ResponsiveContainer>
          <div className="col" style={{ gap: 6 }}>
            {segs.map((s) => (
              <div key={s.id} className="row small">
                <span className="dot" style={{ background: s.color }} />
                <span style={{ flex: 1 }}>{s.short}</span>
                <span className="muted">{fmtBRL(s.investment)}</span>
                <span className="tag gray" style={{ minWidth: 50, justifyContent: 'center' }}>{fmtX(s.iroas)}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card
        tour="ocupacao"
        title={L('Media inventory occupancy: next 8 weeks', 'Ocupação do inventário de mídia: próximas 8 semanas')}
        hint={L('% of slots sold by format. Red = sold out; green = available for sale', '% de slots vendidos por formato. Vermelho = esgotado; verde = disponível para venda')}
        right={<button className="btn sm" onClick={() => go('planner')}><Sparkles size={14} /> {L('Build plan with free space', 'Montar plano com espaço livre')}</button>}
      >
        <div className="heat" style={{ gridTemplateColumns: `170px repeat(${inv.length}, 1fr)` }}>
          <div />
          {inv.map((w) => <div key={w.week} className="collabel">{w.week.replace('Sem ', '')}</div>)}
          {FORMATS.map((f) => (
            <div key={f.id} style={{ display: 'contents' }}>
              <div className="rowlabel"><span className="dot" style={{ background: f.color, marginRight: 8 }} />{f.name}</div>
              {inv.map((w) => (
                <div key={w.week} className="cell" style={heatColor(w[f.id])} title={`${f.name} · ${w.week}: ${Math.round(w[f.id] * 100)}%`}>
                  {Math.round(w[f.id] * 100)}%
                </div>
              ))}
            </div>
          ))}
        </div>
      </Card>
    </>
  );
}
