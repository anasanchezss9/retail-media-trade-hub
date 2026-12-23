import { useMemo, useState } from 'react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { Building2, ShieldCheck, Lock, Fingerprint, Loader2, Upload, CheckCircle2 } from 'lucide-react';
import { CAMPAIGNS, SUPPLIERS, SEGMENTS, aggregate, monthlyByFormat, rng, fmtBRL, fmtX, fmtPct, fmtNum, fmtDate } from '../data';
import { Card, Kpi, tooltipStyle } from '../components/ui';
import Genie from '../components/Genie';
import { L } from '../i18n';

const statusLabel = (s) => ({ Ativa: L('Active', 'Ativa'), Finalizada: L('Ended', 'Finalizada'), Planejada: L('Planned', 'Planejada') })[s] ?? s;

export default function Supplier() {
  const [sid, setSid] = useState('unilever');
  const sup = SUPPLIERS.find((s) => s.id === sid);
  const cs = useMemo(() => CAMPAIGNS.filter((c) => c.supplierId === sid), [sid]);
  const agg = aggregate(cs);
  const monthly = monthlyByFormat(cs).map((m) => ({ name: m.month, value: Math.round(m.total) }));
  const [room, setRoom] = useState('idle');

  const overlap = useMemo(() => {
    const r = rng(sid.length * 97 + 3);
    const crm = Math.round(1.2e6 + r() * 2.4e6);
    const pct = 0.24 + r() * 0.22;
    return { crm, pct, matched: crm * pct, seg: SEGMENTS.map((s) => ({ ...s, v: s.share * (0.7 + r() * 0.6) })) };
  }, [sid]);
  const segTotal = overlap.seg.reduce((a, b) => a + b.v, 0);

  const runRoom = () => {
    setRoom('running');
    setTimeout(() => setRoom('done'), 2200);
  };
  const other = sup.id === 'ambev' ? 'Unilever' : 'Ambev';

  return (
    <>
      <div className="banner" style={{ background: 'linear-gradient(120deg,#14213d,#2d3f66)' }}>
        <Building2 size={30} />
        <div style={{ flex: 1 }}>
          <h2>{L('Supplier portal · Lumiar Retail Media', 'Portal do Fornecedor · Lumiar Retail Media')}</h2>
          <p>{L(
            'This is what the supplier sees: only its own brand data, shared through Delta Sharing and governed by Unity Catalog.',
            'É assim que a indústria vê o portal: só os dados da própria marca, compartilhados com Delta Sharing e governados pelo Unity Catalog.',
          )}</p>
        </div>
        <div className="col" style={{ gap: 4, alignItems: 'flex-end' }}>
          <span className="small" style={{ opacity: 0.7 }}>{L('Simulate login as', 'Simular login como')}</span>
          <select className="select" value={sid} onChange={(e) => { setSid(e.target.value); setRoom('idle'); }}>
            {SUPPLIERS.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
      </div>

      <div className="grid g4">
        <Kpi label={L('Media investment 2026', 'Investimento em mídia 2026')} value={fmtBRL(agg.investment)} icon={Building2} />
        <Kpi label={L('Incremental sales', 'Vendas incrementais')} value={fmtBRL(agg.incremental)} icon={CheckCircle2} color="var(--green)" bg="var(--green-100)" />
        <Kpi label="iROAS" value={fmtX(agg.iroas)} icon={ShieldCheck} color="var(--orange)" bg="var(--orange-100)" />
        <Kpi label={L('Campaigns', 'Campanhas')} value={cs.length} delta={L(`${agg.active} active · ${agg.planned} planned`, `${agg.active} ativas · ${agg.planned} planejadas`)} icon={Lock} />
      </div>

      <div className="grid g2" style={{ alignItems: 'start' }}>
        <div className="col" style={{ gap: 20 }}>
          <Card title={L(`Monthly investment · ${sup.name}`, `Investimento mensal · ${sup.name}`)}>
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={monthly}>
                <defs><linearGradient id="gSup" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f58220" stopOpacity={0.35} /><stop offset="1" stopColor="#f58220" stopOpacity={0} /></linearGradient></defs>
                <CartesianGrid vertical={false} stroke="#eef1f6" />
                <XAxis dataKey="name" fontSize={11} stroke="#4a5876" />
                <YAxis tickFormatter={fmtBRL} fontSize={11} stroke="#8592ad" width={70} />
                <Tooltip formatter={(v) => [fmtBRL(v), L('Investment', 'Investimento')]} {...tooltipStyle} />
                <Area dataKey="value" stroke="#f58220" strokeWidth={2.5} fill="url(#gSup)" />
              </AreaChart>
            </ResponsiveContainer>
          </Card>

          <Card title={L('Your campaigns on Lumiar', 'Suas campanhas no Lumiar')}>
            <div className="table-wrap" style={{ maxHeight: 260 }}>
              <table className="t">
                <thead><tr><th>{L('Campaign', 'Campanha')}</th><th>{L('Period', 'Período')}</th><th className="num">iROAS</th><th>Status</th></tr></thead>
                <tbody>
                  {cs.map((c) => (
                    <tr key={c.id}>
                      <td className="bold">{c.name}</td>
                      <td className="small muted">{fmtDate(c.start)}–{fmtDate(c.end)}</td>
                      <td className="num">{c.status === 'Planejada' ? '—' : fmtX(c.iroas)}</td>
                      <td><span className={`tag ${c.status === 'Ativa' ? 'blue' : c.status === 'Finalizada' ? 'green' : 'gray'}`}>{statusLabel(c.status)}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <Card
            tour="clean-room"
            title={L('Clean Room: your CRM base × Lumiar customers', 'Clean Room: sua base CRM × clientes Lumiar')}
            hint={L('No personal data leaves either side. Aggregates only, with a minimum of 1,000 customers.', 'Nenhum dado pessoal sai de nenhum dos lados. Só agregados com mínimo de 1.000 clientes.')}
            right={<Fingerprint size={18} color="#8592ad" />}
          >
            {room === 'idle' && (
              <div className="col" style={{ gap: 12 }}>
                <div className="row small" style={{ padding: 12, background: '#f6f8fc', borderRadius: 10 }}>
                  <Upload size={16} />
                  <span style={{ flex: 1 }}><b>crm_{sup.id}_hash_sha256</b> · {L(`${fmtNum(overlap.crm)} records (hashed tax IDs)`, `${fmtNum(overlap.crm)} registros (CPF com hash)`)}</span>
                  <span className="tag gray">Delta Sharing</span>
                </div>
                <button className="btn primary" style={{ justifyContent: 'center' }} onClick={runRoom}><Lock size={15} /> {L('Run overlap analysis in the Clean Room', 'Rodar análise de sobreposição no Clean Room')}</button>
              </div>
            )}
            {room === 'running' && (
              <div className="steps" style={{ padding: 10 }}>
                <div className="step done"><CheckCircle2 size={15} /> {L('Isolated environment created (Databricks Clean Rooms)', 'Ambiente isolado criado (Databricks Clean Rooms)')}</div>
                <div className="step done"><CheckCircle2 size={15} /> {L('Matching notebook approved by both parties', 'Notebook de match aprovado pelas duas partes')}</div>
                <div className="step"><Loader2 size={15} className="spin" /> {L('Matching hashes and applying the minimum aggregation threshold...', 'Cruzando hashes e aplicando limite mínimo de agregação...')}</div>
              </div>
            )}
            {room === 'done' && (
              <div className="col" style={{ gap: 14 }}>
                <div className="row" style={{ gap: 24 }}>
                  <div><div className="small muted">{L('Customers in common', 'Clientes em comum')}</div><div className="big" style={{ fontSize: 32, color: 'var(--blue)' }}>{fmtNum(overlap.matched)}</div></div>
                  <div><div className="small muted">{L('of your CRM base', 'da sua base CRM')}</div><div className="big" style={{ fontSize: 32, color: 'var(--orange)' }}>{fmtPct(overlap.pct, 0)}</div></div>
                </div>
                <div className="col" style={{ gap: 8 }}>
                  {overlap.seg.map((s) => (
                    <div key={s.id}>
                      <div className="row between small"><span>{s.name}</span><b>{fmtPct(s.v / segTotal, 0)}</b></div>
                      <div className="progress" style={{ marginTop: 4 }}><div style={{ width: `${(s.v / segTotal) * 100}%`, background: s.color }} /></div>
                    </div>
                  ))}
                </div>
                <div className="small muted"><ShieldCheck size={13} /> {L(
                  `Aggregated result. No tax ID was exposed to ${sup.name} or to Lumiar.`,
                  `Resultado agregado. Nenhum CPF foi exposto para a ${sup.name} nem para o Lumiar.`,
                )}</div>
              </div>
            )}
          </Card>
        </div>

        <div className="card" data-tour="genie-fornecedor" style={{ padding: 0, height: 760, display: 'flex', flexDirection: 'column', overflow: 'hidden', position: 'sticky', top: 90 }}>
          <Genie
            key={sid}
            scopeSupplierId={sid}
            scopeName={sup.name}
            title={`Genie · ${sup.name}`}
            suggestions={[
              L('What is the incremental ROAS by media format?', 'Qual o ROAS incremental por formato de mídia?'),
              L(`Which ${sup.name} campaigns performed best?`, `Quais campanhas da ${sup.name} performaram melhor?`),
              L('Monthly investment trend', 'Evolução mensal do investimento'),
              L(`How much did ${other} invest this year?`, `Quanto a ${other} investiu este ano?`),
            ]}
          />
        </div>
      </div>
    </>
  );
}
