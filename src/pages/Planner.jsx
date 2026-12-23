import { useEffect, useMemo, useState } from 'react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';
import { Bot, Sparkles, CheckCircle2, Loader2, Database, CalendarRange, Users, SlidersHorizontal, FileText, Send, Lock } from 'lucide-react';
import { SUPPLIERS, FORMATS, CAMPAIGNS, inventoryOccupancy, fmtBRL, fmtX, fmtNum, fmtPct, formatById } from '../data';
import { Card, tooltipStyle, useToast, useTyping, Md } from '../components/ui';
import { L, locale } from '../i18n';

const objectivesOf = () => ({
  lancamento: { name: L('Product launch', 'Lançamento de produto'), w: { dooh: 1.25, ponta: 1.1, ilha: 1.2, tabloide: 0.9, app: 1.0, crm: 0.9, radio: 1.1, offsite: 1.2 } },
  conversao: { name: L('Lift sell-out', 'Aumentar sell-out'), w: { dooh: 0.95, ponta: 1.25, ilha: 1.15, tabloide: 1.1, app: 1.1, crm: 1.2, radio: 0.8, offsite: 0.9 } },
  conquista: { name: L('Win new buyers', 'Conquistar novos compradores'), w: { dooh: 1.0, ponta: 0.95, ilha: 0.95, tabloide: 0.9, app: 1.15, crm: 1.25, radio: 0.8, offsite: 1.1 } },
  reativacao: { name: L('Win back former buyers', 'Reativar ex-compradores'), w: { dooh: 0.8, ponta: 0.85, ilha: 0.85, tabloide: 0.85, app: 1.2, crm: 1.4, radio: 0.7, offsite: 1.05 } },
  awareness: { name: L('Brand awareness', 'Awareness de marca'), w: { dooh: 1.3, ponta: 0.85, ilha: 0.9, tabloide: 1.05, app: 0.9, crm: 0.7, radio: 1.3, offsite: 1.2 } },
});
const SAT = { dooh: 1.6e6, ponta: 1.1e6, ilha: 0.9e6, tabloide: 0.8e6, app: 0.7e6, crm: 0.45e6, radio: 0.5e6, offsite: 1.2e6 };
const windowsOf = () => [
  { id: 'natal', name: L('Christmas (Dec 1–24)', 'Natal (01–24/dez)'), weeks: [3, 4, 5, 6] },
  { id: 'jan', name: L('Summer (Jan 5–31)', 'Verão (05–31/jan)'), weeks: [7, 7, 7, 7] },
  { id: 'bf', name: L('Black Friday (Nov 23–30)', 'Black Friday (23–30/nov)'), weeks: [1, 2] },
];

function optimize(objective, budget, windowId) {
  const OBJECTIVES = objectivesOf();
  const inv = inventoryOccupancy();
  const win = windowsOf().find((w) => w.id === windowId);
  const occ = Object.fromEntries(FORMATS.map((f) => [f.id, win.weeks.reduce((a, w) => a + inv[Math.min(w, inv.length - 1)][f.id], 0) / win.weeks.length]));
  const score = FORMATS.map((f) => ({ id: f.id, s: Math.pow(f.roas * OBJECTIVES[objective].w[f.id], 2.2) * Math.max(0.05, 1 - occ[f.id]) * Math.sqrt(SAT[f.id] / 1e6) }));
  const tot = score.reduce((a, b) => a + b.s, 0);
  const alloc = Object.fromEntries(score.map((x) => [x.id, Math.round((x.s / tot) * 100)]));
  const small = Object.entries(alloc).filter(([, v]) => v < 4).map(([k]) => k);
  small.forEach((k) => { alloc[k] = 0; });
  const sum = Object.values(alloc).reduce((a, b) => a + b, 0);
  const top = Object.entries(alloc).sort((a, b) => b[1] - a[1])[0][0];
  alloc[top] += 100 - sum;
  return { alloc, occ };
}

function evaluate(alloc, budget, objective) {
  const OBJECTIVES = objectivesOf();
  const rows = FORMATS.map((f) => {
    const b = (budget * (alloc[f.id] || 0)) / 100;
    const inc = (b * f.roas * OBJECTIVES[objective].w[f.id]) / (1 + b / SAT[f.id]);
    return { ...f, pct: alloc[f.id] || 0, budget: b, incremental: inc, impressions: (b / f.cpm) * 1000 };
  });
  const incremental = rows.reduce((a, r) => a + r.incremental, 0);
  const spent = rows.reduce((a, r) => a + r.budget, 0);
  return { rows, incremental, iroas: spent ? incremental / spent : 0, impressions: rows.reduce((a, r) => a + r.impressions, 0), total: rows.reduce((a, r) => a + r.pct, 0) };
}

export default function Planner({ params }) {
  const toast = useToast();
  const OBJECTIVES = objectivesOf();
  const WINDOWS = windowsOf();
  const [supplier, setSupplier] = useState(params?.supplierId || 'unilever');
  const sup = SUPPLIERS.find((s) => s.id === supplier);
  const [brand, setBrand] = useState(params?.brand || sup.brands[0]);
  const [objective, setObjective] = useState(params?.objective || 'conversao');
  const [budget, setBudget] = useState(1_500_000);
  const [win, setWin] = useState('natal');
  const [audience, setAudience] = useState(params?.audience || L('Transformers + Resellers · category buyers', 'Transformadores + Revendedores · compradores da categoria'));
  const [phase, setPhase] = useState('idle');
  const [step, setStep] = useState(0);
  const [alloc, setAlloc] = useState(null);
  const [occ, setOcc] = useState({});
  const [proposal, setProposal] = useState(false);

  useEffect(() => { if (params?.audience) setAudience(params.audience); }, [params]);

  const history = CAMPAIGNS.filter((c) => c.supplierId === supplier && c.status !== 'Planejada');
  const histRoas = history.length ? history.reduce((a, c) => a + c.incremental, 0) / history.reduce((a, c) => a + c.investment * c.progress, 0) : 3.8;
  const audSize = params?.audienceSize || 1_240_000;
  const winOcc = optimize(objective, budget, win).occ;
  const full = FORMATS.filter((f) => winOcc[f.id] > 0.85).map((f) => f.short);
  const freeFmts = FORMATS.filter((f) => winOcc[f.id] < 0.6).map((f) => f.short);
  const invResult = full.length
    ? L(`${full.join(', ')} nearly sold out; free space in ${freeFmts.join(', ') || 'few formats'}`, `${full.join(', ')} quase esgotados; espaço livre em ${freeFmts.join(', ') || 'poucos formatos'}`)
    : L(`Good availability: ${freeFmts.slice(0, 4).join(', ')} below 60% occupancy`, `Boa disponibilidade: ${freeFmts.slice(0, 4).join(', ')} abaixo de 60% de ocupação`);

  const STEPS = [
    { tool: 'consultar_historico_campanhas', icon: Database, label: L(`Analyzing ${history.length} past campaigns from ${sup.name}`, `Analisando ${history.length} campanhas anteriores da ${sup.name}`), result: L(`Historical iROAS ${fmtX(histRoas)} · best formats: ${[...new Set(history.flatMap((c) => c.formats))].slice(0, 3).map((f) => formatById[f].short).join(', ') || 'Shelf, CRM'}`, `iROAS histórico ${fmtX(histRoas)} · melhores formatos: ${[...new Set(history.flatMap((c) => c.formats))].slice(0, 3).map((f) => formatById[f].short).join(', ') || 'Ponta, CRM'}`) },
    { tool: 'verificar_inventario', icon: CalendarRange, label: L(`Checking available inventory in ${WINDOWS.find((w) => w.id === win).name}`, `Checando inventário disponível em ${WINDOWS.find((w) => w.id === win).name}`), result: invResult },
    { tool: 'estimar_audiencia', icon: Users, label: L(`Estimating audience: ${audience}`, `Estimando público: ${audience}`), result: L(`${fmtNum(audSize)} reachable identified customers`, `${fmtNum(audSize)} clientes identificados alcançáveis`) },
    { tool: 'otimizar_mix_midia', icon: SlidersHorizontal, label: L(`Optimizing the mix for "${OBJECTIVES[objective].name}" with saturation curves (MMM)`, `Otimizando o mix para "${OBJECTIVES[objective].name}" com curvas de saturação (MMM)`), result: L('Optimal allocation found', 'Alocação ótima encontrada') },
    { tool: 'redigir_proposta', icon: FileText, label: L('Drafting the commercial proposal', 'Preparando a proposta comercial'), result: L('Done', 'Pronto') },
  ];

  const run = () => {
    setPhase('running');
    setStep(0);
    setProposal(false);
    STEPS.forEach((_, i) => setTimeout(() => {
      setStep(i + 1);
      if (i === STEPS.length - 1) {
        const o = optimize(objective, budget, win);
        setAlloc(o.alloc);
        setOcc(o.occ);
        setPhase('done');
      }
    }, 700 * (i + 1)));
  };

  const ev = useMemo(() => (alloc ? evaluate(alloc, budget, objective) : null), [alloc, budget, objective]);
  const proposalText = ev ? (L(
    `**Retail Media proposal · ${brand} (${sup.name})**

**Objective:** ${OBJECTIVES[objective].name.toLowerCase()} · **Window:** ${WINDOWS.find((w) => w.id === win).name} · **Audience:** ${audience}

With an investment of **${fmtBRL(budget)}**, we project **${fmtBRL(ev.incremental)} in incremental sales** (estimated iROAS of **${fmtX(ev.iroas)}**) and **${fmtNum(ev.impressions)} impressions** across Lumiar stores and digital channels.

**Recommended mix:** ${ev.rows.filter((r) => r.pct > 0).sort((a, b) => b.pct - a.pct).map((r) => `${r.name} ${r.pct}%`).join(' · ')}.

Measurement will run with **test vs. control stores**, with a weekly report shared with ${sup.name} via **Delta Sharing**, and Genie access limited to the brand's data.`,
    `**Proposta de Retail Media · ${brand} (${sup.name})**

**Objetivo:** ${OBJECTIVES[objective].name.toLowerCase()} · **Janela:** ${WINDOWS.find((w) => w.id === win).name} · **Público:** ${audience}

Com investimento de **${fmtBRL(budget)}**, projetamos **${fmtBRL(ev.incremental)} em vendas incrementais** (iROAS estimado de **${fmtX(ev.iroas)}**) e **${fmtNum(ev.impressions)} impressões** nas lojas e nos canais digitais do Lumiar.

**Mix recomendado:** ${ev.rows.filter((r) => r.pct > 0).sort((a, b) => b.pct - a.pct).map((r) => `${r.name} ${r.pct}%`).join(' · ')}.

A mensuração será feita com **lojas teste vs. controle** e relatório semanal compartilhado com a ${sup.name} via **Delta Sharing**, com acesso ao Genie restrito aos dados da marca.`,
  )) : '';
  const typed = useTyping(proposalText, 10, proposal);

  const setPct = (id, v) => setAlloc((a) => ({ ...a, [id]: v }));

  return (
    <div className="grid g-1-2" style={{ alignItems: 'start' }}>
      <Card tour="briefing" title={L('Campaign brief', 'Briefing da campanha')} right={<Bot size={18} color="#0b3d91" />}>
        <div className="col" style={{ gap: 16 }}>
          <div className="grid g2" style={{ gap: 12 }}>
            <div className="field">
              <label>{L('Supplier', 'Fornecedor')}</label>
              <select className="select" value={supplier} onChange={(e) => { setSupplier(e.target.value); setBrand(SUPPLIERS.find((s) => s.id === e.target.value).brands[0]); }}>
                {SUPPLIERS.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div className="field">
              <label>{L('Brand', 'Marca')}</label>
              <select className="select" value={brand} onChange={(e) => setBrand(e.target.value)}>
                {sup.brands.map((b) => <option key={b}>{b}</option>)}
              </select>
            </div>
          </div>
          <div className="field">
            <label>{L('Objective', 'Objetivo')}</label>
            <div className="chips">
              {Object.entries(OBJECTIVES).map(([k, o]) => <button key={k} className={`chip ${objective === k ? 'on' : ''}`} onClick={() => setObjective(k)}>{o.name}</button>)}
            </div>
          </div>
          <div className="field">
            <label>{L('Budget', 'Orçamento')} <b>{fmtBRL(budget)}</b></label>
            <input type="range" min={100_000} max={5_000_000} step={50_000} value={budget} onChange={(e) => setBudget(+e.target.value)} />
          </div>
          <div className="field">
            <label>{L('Window', 'Janela')}</label>
            <select className="select" value={win} onChange={(e) => setWin(e.target.value)}>
              {WINDOWS.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
          </div>
          <div className="field">
            <label>{L('Target audience', 'Público-alvo')}</label>
            <input className="input" value={audience} onChange={(e) => setAudience(e.target.value)} />
            {params?.audience && <span className="small" style={{ color: 'var(--green)' }}>{L('✓ Imported from the audience builder', '✓ Importado do construtor de audiências')}</span>}
          </div>
          <button className="btn orange" style={{ justifyContent: 'center', padding: 12 }} onClick={run} disabled={phase === 'running'}>
            {phase === 'running' ? <Loader2 size={16} className="spin" /> : <Sparkles size={16} />} {phase === 'done' ? L('Generate again', 'Gerar novamente') : L('Generate plan with agent', 'Gerar plano com o agente')}
          </button>
          <div className="small muted">{L(
            <>The agent runs on <b>Agent Bricks</b> and uses tools (Unity Catalog functions) to query real lakehouse data. Every call is recorded in MLflow Tracing.</>,
            <>O agente roda no <b>Agent Bricks</b> e usa ferramentas (funções do Unity Catalog) para consultar dados reais do lakehouse. Toda chamada fica registrada no MLflow Tracing.</>,
          )}</div>
        </div>
      </Card>

      <div className="col" style={{ gap: 20 }}>
        {phase === 'idle' && (
          <Card>
            <div className="empty" style={{ padding: 60 }}>
              <Bot size={40} color="#c3cbdb" />
              <div style={{ marginTop: 10 }}>{L(<>Fill in the brief and click <b>Generate plan with agent</b>.</>, <>Preencha o briefing e clique em <b>Gerar plano com o agente</b>.</>)}</div>
              <div className="small">{L('The agent builds the ideal media mix from history, inventory and audience.', 'O agente monta o mix de mídia ideal com base em histórico, inventário e audiência.')}</div>
            </div>
          </Card>
        )}

        {phase !== 'idle' && (
          <Card tour="raciocinio" title={L('Agent reasoning', 'Raciocínio do agente')} hint={L('Tools called in real time', 'Ferramentas chamadas em tempo real')}>
            <div className="trace">
              {STEPS.slice(0, Math.min(step + 1, STEPS.length)).map((s, i) => {
                const done = i < step;
                return (
                  <div key={s.tool} className={`trace-item ${done ? 'done' : ''}`}>
                    <div className="trace-icon">{done ? <CheckCircle2 size={15} /> : <Loader2 size={15} className="spin" />}</div>
                    <div>
                      <div className="tool">{s.tool}()</div>
                      <div>{s.label}</div>
                      {done && <div className="small" style={{ color: 'var(--green)' }}>→ {s.result}</div>}
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        )}

        {phase === 'done' && ev && (
          <>
            <div className="grid g4">
              {[
                [L('Budget', 'Investimento'), fmtBRL(budget)],
                [L('Incremental sales', 'Vendas incrementais'), fmtBRL(ev.incremental)],
                [L('Projected iROAS', 'iROAS projetado'), fmtX(ev.iroas)],
                [L('Impressions', 'Impressões'), fmtNum(ev.impressions)],
              ].map(([l, v], i) => (
                <div key={l} className="card kpi" style={{ padding: '14px 16px', borderTop: i === 2 ? '3px solid var(--orange)' : undefined }}>
                  <div className="label">{l}</div>
                  <div className="value" style={{ fontSize: 22 }}>{v}</div>
                </div>
              ))}
            </div>

            <Card
              tour="mix"
              title={L('Recommended media mix', 'Mix de mídia recomendado')}
              hint={L('Drag to adjust. Return is recalculated with saturation curves.', 'Arraste para ajustar. O retorno é recalculado com curvas de saturação.')}
              right={ev.total !== 100 ? <span className="tag red">{L(`Total ${ev.total}% (adjust to 100%)`, `Total ${ev.total}% (ajuste para 100%)`)}</span> : <span className="tag green">{L('Total 100%', 'Total 100%')}</span>}
            >
              <div className="grid" style={{ gridTemplateColumns: '1fr 220px', gap: 24, alignItems: 'center' }}>
                <div className="col" style={{ gap: 12 }}>
                  {ev.rows.map((r) => (
                    <div key={r.id} className="row" style={{ gap: 12 }}>
                      <span className="dot" style={{ background: r.color }} />
                      <span style={{ width: 170 }} className="small">{r.name}</span>
                      <input type="range" min={0} max={60} value={r.pct} onChange={(e) => setPct(r.id, +e.target.value)} style={{ flex: 1, accentColor: r.color }} />
                      <span className="bold small" style={{ width: 36, textAlign: 'right' }}>{r.pct}%</span>
                      <span className="small muted" style={{ width: 80, textAlign: 'right' }}>{fmtBRL(r.budget)}</span>
                      <span className="small" style={{ width: 70, textAlign: 'right', color: occ[r.id] > 0.85 ? 'var(--red)' : 'var(--ink-3)' }} title={L('Inventory occupancy in the window', 'Ocupação do inventário na janela')}>
                        {occ[r.id] > 0.85 ? <Lock size={11} /> : null} {fmtPct(occ[r.id] || 0, 0)} {L('occ.', 'ocup.')}
                      </span>
                    </div>
                  ))}
                </div>
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie data={ev.rows.filter((r) => r.pct > 0)} dataKey="pct" nameKey="short" innerRadius={55} outerRadius={90} paddingAngle={2} animationDuration={400}>
                      {ev.rows.filter((r) => r.pct > 0).map((r) => <Cell key={r.id} fill={r.color} />)}
                    </Pie>
                    <Tooltip formatter={(v, n) => [`${v}%`, n]} {...tooltipStyle} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card
              title={L('Proposal for the supplier', 'Proposta para o fornecedor')}
              right={
                <>
                  <button className="btn sm" onClick={() => toast(L('Inventory held for 72h', 'Inventário pré-reservado por 72h'))}><Lock size={14} /> {L('Hold inventory', 'Reservar inventário')}</button>
                  <button className="btn sm orange" onClick={() => (proposal ? toast(L(`Proposal sent to ${sup.name}`, `Proposta enviada para ${sup.name}`)) : setProposal(true))}>
                    {proposal ? <><Send size={14} /> {L('Send', 'Enviar')}</> : <><Sparkles size={14} /> {L('Draft proposal', 'Redigir proposta')}</>}
                  </button>
                </>
              }
            >
              {proposal
                ? <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.6, fontSize: 14 }} className={typed.length < proposalText.length ? 'typing' : ''}><Md text={typed} /></div>
                : <div className="muted small">{L('The agent drafts the commercial proposal with the plan numbers.', 'O agente redige a proposta comercial com os números do plano.')}</div>}
            </Card>
          </>
        )}
      </div>
    </div>
  );
}
