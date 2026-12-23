import { useMemo, useState } from 'react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, ReferenceDot } from 'recharts';
import { Wallet, CheckCircle2, FileCheck2, ScanEye, Camera, Loader2, Sparkles } from 'lucide-react';
import { TRADE_AGREEMENTS, EXECUTION_AUDITS, STORES, SUPPLIERS, CATEGORIES, TOTAL_STORES, rng, fmtBRL, fmtPct, termEN } from '../data';
import { Card, Kpi, tooltipStyle, useToast } from '../components/ui';
import { L } from '../i18n';

const ELASTIC = { Bebidas: 3.2, Mercearia: 2.4, Limpeza: 2.8, 'Higiene & Beleza': 2.6, 'Frios & Laticínios': 2.2, Carnes: 3.0 };
const BASE = { Bebidas: 9800, Mercearia: 12400, Limpeza: 6100, 'Higiene & Beleza': 5400, 'Frios & Laticínios': 7300, Carnes: 14800 };
const mechOf = () => ({
  ponta: { name: L('Shelf display', 'Ponta de gôndola'), boost: 0.12, cost: 650 },
  ilha: { name: L('Promo island', 'Ilha promocional'), boost: 0.18, cost: 1100 },
  tabloide: { name: L('Flyer + screens', 'Tabloide + telas'), boost: 0.09, cost: 380 },
  combo: { name: L('Buy more, pay less', 'Leve mais, pague menos'), boost: 0.15, cost: 300 },
});
const statusTag = { Conforme: 'green', Parcial: 'yellow', 'Não executado': 'red' };
const statusLabel = (s) => ({ Conforme: L('Compliant', 'Conforme'), Parcial: L('Partial', 'Parcial'), 'Não executado': L('Not executed', 'Não executado'), Todas: L('All', 'Todas') })[s] ?? s;

function Shelf({ seed, status }) {
  const rand = rng(seed + 5);
  const colors = ['#0b3d91', '#f58220', '#2bb673', '#e84393', '#7aa7e8', '#ffb347'];
  const brand = colors[seed % colors.length];
  return (
    <div style={{ background: 'linear-gradient(180deg,#e9edf5,#d8dfeb)', borderRadius: 10, padding: 8, display: 'flex', flexDirection: 'column', gap: 5, height: 110, position: 'relative' }}>
      {[0, 1, 2].map((row) => (
        <div key={row} style={{ display: 'flex', gap: 3, flex: 1, borderBottom: '3px solid #9aa6bd', paddingBottom: 2 }}>
          {Array.from({ length: 9 }).map((_, i) => {
            const x = rand();
            const gap = status === 'Parcial' ? x < 0.3 : status === 'Não executado' ? x < 0.15 : x < 0.03;
            const other = status === 'Não executado' ? x > 0.35 : status === 'Parcial' ? x > 0.75 : false;
            return <div key={i} style={{ flex: 1, borderRadius: 3, background: gap ? 'transparent' : other ? colors[(seed + i + 2) % colors.length] : brand, opacity: gap ? 0 : 0.85 }} />;
          })}
        </div>
      ))}
      {status !== 'Conforme' && (
        <div style={{ position: 'absolute', inset: 6, border: `2px dashed ${status === 'Parcial' ? '#e6a700' : '#d64545'}`, borderRadius: 8 }} />
      )}
    </div>
  );
}

export default function Trade({ openGenie }) {
  const toast = useToast();
  const MECH = mechOf();
  const [auditFilter, setAuditFilter] = useState('Todas');
  const [audits, setAudits] = useState(EXECUTION_AUDITS);
  const [analyzing, setAnalyzing] = useState(false);
  const [cat, setCat] = useState('Bebidas');
  const [mech, setMech] = useState('ponta');
  const [discount, setDiscount] = useState(12);
  const [weeks, setWeeks] = useState(2);
  const [stores, setStores] = useState(150);
  const [funding, setFunding] = useState(60);

  const totals = TRADE_AGREEMENTS.reduce((a, t) => ({ c: a.c + t.contracted, e: a.e + t.executed, v: a.v + t.evidenced }), { c: 0, e: 0, v: 0 });
  const compliance = TRADE_AGREEMENTS.reduce((a, t) => a + t.compliance, 0) / TRADE_AGREEMENTS.length;
  const shownAudits = audits.filter((a) => auditFilter === 'Todas' || a.status === auditFilter);

  const sim = useMemo(() => {
    const d = discount / 100;
    const m = MECH[mech];
    const uplift = ELASTIC[cat] * d + m.boost;
    const base = BASE[cat] * stores * weeks;
    const promoRevenue = base * (1 + uplift) * (1 - d);
    const incRevenue = promoRevenue - base;
    const discountCost = base * (1 + uplift) * d;
    const funded = discountCost * (funding / 100);
    const execCost = m.cost * stores;
    const marginInc = base * (1 + uplift) * 0.19 - base * 0.19;
    const net = marginInc - (discountCost - funded) - execCost * 0.3;
    const supplierInc = base * uplift * 0.62;
    const curve = Array.from({ length: 31 }, (_, i) => {
      const dd = i / 100;
      const up = ELASTIC[cat] * dd + m.boost;
      const n = base * (1 + up) * 0.19 - base * 0.19 - base * (1 + up) * dd * (1 - funding / 100) - execCost * 0.3;
      return { d: i, uplift: +(up * 100).toFixed(1), net: Math.round(n) };
    });
    const best = curve.reduce((a, b) => (b.net > a.net ? b : a));
    return { uplift, incRevenue, discountCost, funded, net, supplierInc, curve, best, promoRevenue };
  }, [cat, mech, discount, weeks, stores, funding]);

  const analyzeNew = () => {
    setAnalyzing(true);
    setTimeout(() => {
      const r = Math.random();
      const status = r > 0.5 ? 'Conforme' : r > 0.2 ? 'Parcial' : 'Não executado';
      const sup = SUPPLIERS[Math.floor(Math.random() * SUPPLIERS.length)];
      const finding = {
        Conforme: 'Execução conforme acordo. 12 frentes, preço correto e material de PDV presente.',
        Parcial: 'Ruptura em 3 SKUs e cartaz de preço ausente. Recomendar reposição imediata.',
        'Não executado': 'Espaço contratado ocupado por marca concorrente.',
      }[status];
      setAudits((a) => [{ id: Date.now(), store: STORES[Math.floor(Math.random() * STORES.length)], supplier: sup.name, brand: sup.brands[0], action: 'Ponta de gôndola', status, finding, confidence: 0.9 + Math.random() * 0.09, when: L('now', 'agora'), fresh: true }, ...a]);
      setAnalyzing(false);
      toast(L(`Photo analyzed: ${statusLabel(status)}`, `Foto analisada: ${status}`));
    }, 1800);
  };

  return (
    <>
      <div className="grid g4">
        <Kpi label={L('Trade budget contracted (2026)', 'Verba de trade contratada (2026)')} value={fmtBRL(totals.c)} icon={Wallet} />
        <Kpi label={L('Executed', 'Executada')} value={fmtBRL(totals.e)} delta={L(`${fmtPct(totals.e / totals.c, 0)} of contracted`, `${fmtPct(totals.e / totals.c, 0)} do contratado`)} icon={CheckCircle2} color="var(--green)" bg="var(--green-100)" />
        <Kpi label={L('Proven with evidence', 'Comprovada com evidência')} value={fmtBRL(totals.v)} delta={L(`${fmtPct(totals.v / totals.e, 0)} of executed`, `${fmtPct(totals.v / totals.e, 0)} do executado`)} icon={FileCheck2} color="var(--orange)" bg="var(--orange-100)" />
        <Kpi label={L('In-store execution compliance', 'Compliance de execução em loja')} value={fmtPct(compliance, 0)} delta={L('▲ 9 pp after AI audits', '▲ 9 p.p. após auditoria por IA')} icon={ScanEye} color="#9b59b6" bg="#f3e8fa" />
      </div>

      <div className="grid g-2-1">
        <Card tour="acordos" title={L('Trade agreements by supplier', 'Acordos comerciais por fornecedor')} hint={L('Contracted → executed → proven', 'Contratado → executado → comprovado')} right={<button className="btn sm" onClick={() => openGenie(L('How much trade budget is still unspent?', 'Qual a verba de trade ainda não executada?'))}><Sparkles size={14} /> {L('Ask Genie', 'Perguntar ao Genie')}</button>}>
          <div className="table-wrap" style={{ maxHeight: 420 }}>
            <table className="t">
              <thead><tr><th>{L('Supplier', 'Fornecedor')}</th><th className="num">{L('Contracted', 'Contratado')}</th><th style={{ width: '30%' }}>{L('Execution', 'Execução')}</th><th className="num">{L('Balance', 'Saldo')}</th><th>Compliance</th></tr></thead>
              <tbody>
                {TRADE_AGREEMENTS.map((t) => (
                  <tr key={t.supplierId}>
                    <td><div className="bold">{t.supplier}</div><div className="small muted">{t.category} · {L(`${t.actions} actions`, `${t.actions} ações`)}</div></td>
                    <td className="num">{fmtBRL(t.contracted)}</td>
                    <td>
                      <div className="progress" style={{ position: 'relative', height: 10 }}>
                        <div style={{ width: `${(t.executed / t.contracted) * 100}%`, background: '#b9cdf0', position: 'absolute' }} />
                        <div style={{ width: `${(t.evidenced / t.contracted) * 100}%`, background: 'var(--blue)', position: 'absolute' }} />
                      </div>
                      <div className="small muted" style={{ marginTop: 3 }}>{L(
                        `${fmtPct(t.executed / t.contracted, 0)} executed · ${fmtPct(t.evidenced / t.contracted, 0)} proven`,
                        `${fmtPct(t.executed / t.contracted, 0)} executado · ${fmtPct(t.evidenced / t.contracted, 0)} comprovado`,
                      )}</div>
                    </td>
                    <td className="num bold" style={{ color: 'var(--orange-600)' }}>{fmtBRL(t.contracted - t.executed)}</td>
                    <td><span className={`tag ${t.compliance > 0.88 ? 'green' : t.compliance > 0.78 ? 'yellow' : 'red'}`}>{fmtPct(t.compliance, 0)}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card tour="simulador" title={L('Promotion simulator', 'Simulador de ação promocional')} hint={L('Price elasticity estimated from sales history', 'Elasticidade-preço estimada com histórico de vendas')}>
          <div className="col" style={{ gap: 14 }}>
            <div className="grid g2" style={{ gap: 10 }}>
              <select className="select" value={cat} onChange={(e) => setCat(e.target.value)}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
              <select className="select" value={mech} onChange={(e) => setMech(e.target.value)}>{Object.entries(MECH).map(([k, m]) => <option key={k} value={k}>{m.name}</option>)}</select>
            </div>
            <div className="field"><label>{L('Discount', 'Desconto')} <b>{discount}%</b></label><input type="range" min={0} max={30} value={discount} onChange={(e) => setDiscount(+e.target.value)} /></div>
            <div className="grid g2" style={{ gap: 10 }}>
              <div className="field"><label>{L('Weeks', 'Semanas')} <b>{weeks}</b></label><input type="range" min={1} max={6} value={weeks} onChange={(e) => setWeeks(+e.target.value)} /></div>
              <div className="field"><label>{L('Stores', 'Lojas')} <b>{stores}</b></label><input type="range" min={20} max={TOTAL_STORES} value={stores} onChange={(e) => setStores(+e.target.value)} /></div>
            </div>
            <div className="field"><label>{L('Supplier funding of the discount', 'Verba da indústria cobrindo o desconto')} <b>{funding}%</b></label><input type="range" min={0} max={100} step={5} value={funding} onChange={(e) => setFunding(+e.target.value)} /></div>
            <div className="grid g2" style={{ gap: 10 }}>
              <div style={{ background: 'var(--blue-50)', borderRadius: 10, padding: 10 }}>
                <div className="small muted">{L('Volume uplift', 'Aumento de volume')}</div>
                <div className="bold" style={{ fontSize: 20, color: 'var(--blue)' }}>+{fmtPct(sim.uplift, 0)}</div>
              </div>
              <div style={{ background: sim.net >= 0 ? 'var(--green-100)' : 'var(--red-100)', borderRadius: 10, padding: 10 }}>
                <div className="small muted">{L('Net result for Lumiar', 'Resultado líquido Lumiar')}</div>
                <div className="bold" style={{ fontSize: 20, color: sim.net >= 0 ? 'var(--green)' : 'var(--red)' }}>{fmtBRL(sim.net)}</div>
              </div>
              <div style={{ background: '#f6f8fc', borderRadius: 10, padding: 10 }}>
                <div className="small muted">{L('Promo sales', 'Venda na promoção')}</div>
                <div className="bold">{fmtBRL(sim.promoRevenue)}</div>
              </div>
              <div style={{ background: '#f6f8fc', borderRadius: 10, padding: 10 }}>
                <div className="small muted">{L('Supplier funding', 'Verba da indústria')}</div>
                <div className="bold">{fmtBRL(sim.funded)}</div>
              </div>
            </div>
            <ResponsiveContainer width="100%" height={130}>
              <LineChart data={sim.curve} margin={{ left: -10, right: 10 }}>
                <CartesianGrid vertical={false} stroke="#eef1f6" />
                <XAxis dataKey="d" tickFormatter={(v) => `${v}%`} fontSize={10} stroke="#8592ad" />
                <YAxis tickFormatter={fmtBRL} fontSize={10} stroke="#8592ad" width={70} />
                <Tooltip formatter={(v) => [fmtBRL(v), L('Net result', 'Resultado líquido')]} labelFormatter={(v) => L(`Discount ${v}%`, `Desconto ${v}%`)} {...tooltipStyle} />
                <Line dataKey="net" stroke="#0b3d91" strokeWidth={2} dot={false} />
                <ReferenceDot x={discount} y={sim.curve[discount].net} r={6} fill="#f58220" stroke="#fff" strokeWidth={2} />
                <ReferenceDot x={sim.best.d} y={sim.best.net} r={4} fill="#1f9d5c" stroke="#fff" />
              </LineChart>
            </ResponsiveContainer>
            <div className="small" style={{ color: 'var(--green)' }}>● {L('Optimal discount for Lumiar:', 'Desconto ótimo para o Lumiar:')} <b>{sim.best.d}%</b> ({fmtBRL(sim.best.net)})</div>
          </div>
        </Card>
      </div>

      <Card
        tour="auditoria-foto"
        title={L('In-store execution audit with AI', 'Auditoria de execução em loja com IA')}
        hint={L('Promoters send photos through the app. A vision model compares them with the planogram and the trade agreement.', 'Promotores enviam fotos pelo app. Um modelo de visão compara com o planograma e o acordo comercial.')}
        right={
          <>
            <div className="chips">
              {['Todas', 'Conforme', 'Parcial', 'Não executado'].map((s) => <button key={s} className={`chip ${auditFilter === s ? 'on' : ''}`} onClick={() => setAuditFilter(s)}>{statusLabel(s)}</button>)}
            </div>
            <button className="btn sm orange" onClick={analyzeNew} disabled={analyzing}>{analyzing ? <Loader2 size={14} className="spin" /> : <Camera size={14} />} {analyzing ? L('Analyzing photo...', 'Analisando foto...') : L('Analyze new photo', 'Analisar nova foto')}</button>
          </>
        }
      >
        <div className="grid g4">
          {shownAudits.map((a) => (
            <div key={a.id} className="card" style={{ padding: 12, boxShadow: 'none', borderColor: a.fresh ? 'var(--orange)' : undefined }}>
              <Shelf seed={typeof a.id === 'number' ? a.id % 997 : 1} status={a.status} />
              <div className="row between" style={{ marginTop: 10 }}>
                <span className="bold small">{a.store}</span>
                <span className={`tag ${statusTag[a.status]}`}>{statusLabel(a.status)}</span>
              </div>
              <div className="small muted">{a.supplier} · {a.brand} · {termEN(a.action)}</div>
              <div className="small" style={{ marginTop: 6, lineHeight: 1.45 }}><Sparkles size={12} color="#f58220" /> {termEN(a.finding)}</div>
              <div className="small muted" style={{ marginTop: 6 }}>{L('Confidence', 'Confiança')} {fmtPct(a.confidence, 0)} · {a.when === 'agora' ? L('now', 'agora') : a.when}</div>
            </div>
          ))}
        </div>
      </Card>
    </>
  );
}
