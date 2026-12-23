import { useEffect, useMemo, useRef, useState } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell } from 'recharts';
import { Sparkles, Save, Rocket, Share2, Users, Smartphone, MessageCircle, Monitor, Globe, Wand2, Loader2, Trash2 } from 'lucide-react';
import { SEGMENTS, REGIONS, CATEGORIES, SUPPLIERS, IDENTIFIED_CUSTOMERS, TOTAL_STORES, fmtNum, fmtBRL, fmtPct } from '../data';
import { Card, tooltipStyle, useToast } from '../components/ui';
import { L } from '../i18n';

const CAT_PEN = { all: 1, Mercearia: 0.92, Bebidas: 0.78, Limpeza: 0.7, 'Higiene & Beleza': 0.66, 'Frios & Laticínios': 0.6, Carnes: 0.55 };
const behaviorsOf = () => [
  { id: 'all', name: L('All customers', 'Todos os clientes'), short: L('all', 'todos'), f: 1 },
  { id: 'buyers', name: L('Brand buyers', 'Compradores da marca'), short: L('buyers', 'compradores'), f: 0.32 },
  { id: 'conquest', name: L('Buy the category, not the brand', 'Compram a categoria, mas não a marca'), short: L('conquest', 'conquista'), f: 0.41 },
  { id: 'lapsed', name: L('Former buyers (90+ days without buying)', 'Ex-compradores (90+ dias sem comprar)'), short: L('win-back', 'reativação'), f: 0.11 },
  { id: 'heavy', name: L('Heavy brand buyers', 'Heavy buyers da marca'), short: L('heavy buyers', 'heavy buyers'), f: 0.07 },
];
const channelsOf = () => [
  { id: 'app', name: L('Meu Lumiar App', 'App Meu Lumiar'), icon: Smartphone, rate: 0.46, cpm: 30 },
  { id: 'whatsapp', name: 'WhatsApp / CRM', icon: MessageCircle, rate: 0.38, cpm: 45 },
  { id: 'dooh', name: L('In-store screens', 'Telas em loja'), icon: Monitor, rate: 0.71, cpm: 22 },
  { id: 'offsite', name: 'Meta / Google', icon: Globe, rate: 0.55, cpm: 28 },
];
const ALL_BRANDS = SUPPLIERS.flatMap((s) => s.brands.map((b) => ({ brand: b, supplier: s.name, category: s.category })));

const DEFAULT = { segments: ['final', 'transformador', 'revendedor', 'utilizador'], regions: REGIONS.map((r) => r.id), category: 'all', behavior: 'all', brand: '', freq: 1, ticket: 0, recency: 90, channels: ['app', 'whatsapp', 'dooh'], lookalike: false };

function compute(f) {
  const BEHAVIORS = behaviorsOf();
  const regShare = f.regions.reduce((a, id) => a + REGIONS.find((r) => r.id === id).stores, 0) / TOTAL_STORES;
  const beh = BEHAVIORS.find((b) => b.id === f.behavior).f;
  const freqF = Math.exp(-(f.freq - 1) * 0.3);
  const recF = 1 - Math.exp(-f.recency / 32);
  const perSeg = SEGMENTS.filter((s) => f.segments.includes(s.id)).map((s) => {
    const segFreq = s.id === 'final' ? freqF : Math.exp(-(f.freq - 1) * 0.16);
    const ticketF = Math.exp(-f.ticket / (s.ticket * 1.1));
    const size = IDENTIFIED_CUSTOMERS * s.share * regShare * CAT_PEN[f.category] * beh * segFreq * ticketF * recF * (f.lookalike ? 2.4 : 1);
    return { ...s, size };
  });
  const total = perSeg.reduce((a, b) => a + b.size, 0);
  const perReg = REGIONS.filter((r) => f.regions.includes(r.id)).map((r) => ({ name: r.name, size: total * (r.stores / (regShare * TOTAL_STORES)) }));
  const channels = channelsOf().map((c) => ({ ...c, on: f.channels.includes(c.id), reach: total * c.rate }));
  const union = total * (1 - channels.filter((c) => c.on).reduce((a, c) => a * (1 - c.rate), 1));
  const avgTicket = total ? perSeg.reduce((a, s) => a + s.size * s.ticket, 0) / total : 0;
  return { total, perSeg, perReg, channels, union, avgTicket };
}

function useAnimated(v) {
  const [x, setX] = useState(v);
  const from = useRef(v);
  useEffect(() => {
    const start = performance.now();
    const a = from.current;
    let raf;
    const tick = (t) => {
      const p = Math.min(1, (t - start) / 450);
      const e = 1 - Math.pow(1 - p, 3);
      setX(a + (v - a) * e);
      if (p < 1) raf = requestAnimationFrame(tick);
      else from.current = v;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [v]);
  return x;
}

// Lê a descrição em português ou inglês e preenche os critérios (a mesma lógica nos dois idiomas).
function parsePrompt(text) {
  const n = text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const f = { ...DEFAULT, segments: [], regions: [] };
  if (/lanchonete|restaurante|pizzaria|bar|food ?service|transformador|padaria|hamburgueria|snack|pizzeria|restaurant|bakery|burger/.test(n)) f.segments.push('transformador');
  if (/mercadinho|revend|ambulante|minimercado|mercearia de bairro|reseller|corner store|small grocer/.test(n)) f.segments.push('revendedor');
  if (/empresa|escola|igreja|ong|utilizador|condominio|compan|school|church|business/.test(n)) f.segments.push('utilizador');
  if (/familia|consumidor|mae|maes|dona de casa|pessoa fisica|famil|consumer|mom|household/.test(n)) f.segments.push('final');
  if (!f.segments.length) f.segments = DEFAULT.segments;
  const regMap = {
    sp: /sao paulo capital|grande sp|\bsp\b|sao paulo|greater sao paulo/, spi: /interior/, rj: /rio|\brj\b/,
    ne: /nordeste|recife|fortaleza|salvador|bahia|northeast/, co: /centro-oeste|goias|brasilia|\bdf\b|midwest/,
    mg: /minas|\bmg\b|espirito santo/, no: /norte|manaus|belem|north\b/, su: /\bsul\b|curitiba|parana|south\b/,
  };
  for (const [id, re] of Object.entries(regMap)) if (re.test(n)) f.regions.push(id);
  if (f.regions.includes('spi') && !/capital|grande|greater/.test(n)) f.regions = f.regions.filter((r) => r !== 'sp');
  if (!f.regions.length) f.regions = DEFAULT.regions;
  const catMap = {
    Bebidas: /refrigerante|cerveja|bebida|suco|agua|soft drink|beer|beverage|juice|water/,
    Mercearia: /arroz|feijao|oleo|cafe|biscoito|macarrao|mercearia|leite em po|achocolatado|rice|beans|oil|coffee|cookie|pasta|grocery/,
    Limpeza: /limpeza|sabao|detergente|amaciante|cleaning|detergent|softener|laundry/,
    'Higiene & Beleza': /higiene|fralda|shampoo|desodorante|beleza|diaper|hygiene|deodorant|beauty/,
    'Frios & Laticínios': /frios|queijo|presunto|iogurte|laticinio|leite|cheese|ham|yogurt|dairy|milk/,
    Carnes: /carne|frango|churrasco|linguica|meat|chicken|sausage|bbq/,
  };
  for (const [c, re] of Object.entries(catMap)) if (re.test(n)) { f.category = c; break; }
  const brand = ALL_BRANDS.find((b) => n.includes(b.brand.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()));
  if (brand) { f.brand = brand.brand; if (f.category === 'all') f.category = brand.category; }
  if (/nao compra|nunca compr|ainda nao|conquist|concorrente|doesn'?t buy|does not buy|never bought|switch|competitor|don'?t buy/.test(n)) f.behavior = 'conquest';
  else if (/pararam|deixaram|ex-?compr|sumiram|inativ|stopped|lapsed|former|churn/.test(n)) f.behavior = 'lapsed';
  else if (/heavy|fieis|frequentes|mais compram|loyal|frequent|heavy buyers/.test(n)) f.behavior = 'heavy';
  else if (brand) f.behavior = 'buyers';
  const m = n.match(/(\d+)\s*(vezes|x|times)/);
  if (m) f.freq = Math.min(8, +m[1]);
  const t = n.match(/(?:ticket|spend).*?(\d[\d.]*)/);
  if (t) f.ticket = Math.min(3000, +t[1].replace('.', ''));
  if (/semana|ultimos 7|last 7|week/.test(n)) f.recency = 7;
  else if (/ultimo mes|30 dias|last month|30 days/.test(n)) f.recency = 30;
  if (/whatsapp/.test(n)) f.channels = ['whatsapp'];
  else if (/meta|google|instagram|facebook/.test(n)) f.channels = ['offsite'];
  return f;
}

const examplesOf = () => [
  L('Owners of snack bars and pizzerias in SP who buy soft drinks but not Coca-Cola', 'Donos de lanchonete e pizzaria em SP que compram refrigerante, mas não compram Coca-Cola'),
  L('Corner stores in the Northeast that stopped buying Omo', 'Mercadinhos do Nordeste que pararam de comprar Omo'),
  L('Families in Rio who buy diapers at least 2 times a month', 'Famílias no Rio que compram fralda pelo menos 2 vezes por mês'),
];

export default function Audiences({ go }) {
  const toast = useToast();
  const BEHAVIORS = behaviorsOf();
  const CHANNELS = channelsOf();
  const EXAMPLES = examplesOf();
  const [f, setF] = useState(DEFAULT);
  const [prompt, setPrompt] = useState('');
  const [thinking, setThinking] = useState(false);
  const [saved, setSaved] = useState([
    { name: 'Transformers · Beverages · conquest', size: 412_000, created: '11/04' },
    { name: 'Resellers NE · Cleaning · heavy', size: 38_500, created: '10/28' },
  ]);
  const res = useMemo(() => compute(f), [f]);
  const animated = useAnimated(res.total);
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const toggle = (k, id) => setF((x) => ({ ...x, [k]: x[k].includes(id) ? x[k].filter((i) => i !== id) : [...x[k], id] }));

  const runPrompt = (text) => {
    const t = text ?? prompt;
    if (!t.trim()) return;
    setPrompt(t);
    setThinking(true);
    setTimeout(() => { setF(parsePrompt(t)); setThinking(false); }, 1100);
  };

  const audienceName = () => {
    const seg = f.segments.length === 4 ? L('All', 'Todos') : f.segments.map((s) => SEGMENTS.find((x) => x.id === s).short).join('+');
    const beh = BEHAVIORS.find((b) => b.id === f.behavior).short;
    return `${seg} · ${f.category === 'all' ? L('All categories', 'Todas categorias') : f.category}${f.brand ? ` · ${f.brand}` : ''} · ${beh}`;
  };

  const media = res.channels.filter((c) => c.on).reduce((a, c) => a + (c.reach / 1000) * c.cpm * 3, 0);

  return (
    <>
      <div className="banner" data-tour="audiencia-ia">
        <Wand2 size={30} />
        <div style={{ flex: 1 }}>
          <h2>{L('Describe the audience in plain language and AI builds the targeting', 'Descreva o público em português, a IA monta a segmentação')}</h2>
          <div className="row" style={{ marginTop: 10, gap: 8 }}>
            <input className="input" style={{ flex: 1, border: 0 }} placeholder={L('E.g.: snack bar owners in SP who buy soft drinks but not Coca-Cola', 'Ex.: donos de lanchonete em SP que compram refrigerante mas não compram Coca-Cola')} value={prompt} onChange={(e) => setPrompt(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && runPrompt()} />
            <button className="btn orange" onClick={() => runPrompt()} disabled={thinking}>{thinking ? <Loader2 size={16} className="spin" /> : <Sparkles size={16} />} {L('Build audience', 'Gerar público')}</button>
          </div>
          <div className="chips" style={{ marginTop: 8 }}>
            {EXAMPLES.map((e) => <button key={e} className="chip" style={{ background: 'rgba(255,255,255,.12)', color: '#fff', borderColor: 'rgba(255,255,255,.2)' }} onClick={() => runPrompt(e)}>{e}</button>)}
          </div>
        </div>
      </div>

      <div className="grid g-1-2" style={{ alignItems: 'start' }}>
        <Card title={L('Audience criteria', 'Critérios do público')} right={<button className="btn ghost sm" onClick={() => { setF(DEFAULT); setPrompt(''); }}>{L('Clear', 'Limpar')}</button>}>
          <div className="col" style={{ gap: 18, opacity: thinking ? 0.4 : 1, transition: 'opacity .2s' }}>
            <div className="field">
              <label>{L('Customer segment', 'Segmento de cliente')}</label>
              <div className="chips">
                {SEGMENTS.map((s) => (
                  <button key={s.id} className={`chip ${f.segments.includes(s.id) ? 'on' : ''}`} onClick={() => toggle('segments', s.id)}>{s.short}</button>
                ))}
              </div>
            </div>
            <div className="field">
              <label>{L('Region', 'Região')}</label>
              <div className="chips">
                {REGIONS.map((r) => (
                  <button key={r.id} className={`chip ${f.regions.includes(r.id) ? 'on' : ''}`} onClick={() => toggle('regions', r.id)}>{r.name}</button>
                ))}
              </div>
            </div>
            <div className="grid g2" style={{ gap: 12 }}>
              <div className="field">
                <label>{L('Category purchased', 'Categoria comprada')}</label>
                <select className="select" value={f.category} onChange={(e) => set('category', e.target.value)}>
                  <option value="all">{L('Any category', 'Qualquer categoria')}</option>
                  {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div className="field">
                <label>{L('Brand', 'Marca')}</label>
                <select className="select" value={f.brand} onChange={(e) => set('brand', e.target.value)}>
                  <option value="">{L('Any brand', 'Qualquer marca')}</option>
                  {ALL_BRANDS.filter((b) => f.category === 'all' || b.category === f.category).map((b) => <option key={b.brand} value={b.brand}>{b.brand} ({b.supplier})</option>)}
                </select>
              </div>
            </div>
            <div className="field">
              <label>{L('Relationship with the brand', 'Relação com a marca')}</label>
              <select className="select" value={f.behavior} onChange={(e) => set('behavior', e.target.value)}>
                {BEHAVIORS.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </div>
            <div className="field">
              <label>{L('Minimum frequency', 'Frequência mínima')} <b>{L(`${f.freq}x per month`, `${f.freq}x por mês`)}</b></label>
              <input type="range" min={1} max={8} value={f.freq} onChange={(e) => set('freq', +e.target.value)} />
            </div>
            <div className="field">
              <label>{L('Minimum average ticket', 'Ticket médio mínimo')} <b>{fmtBRL(f.ticket, false)}</b></label>
              <input type="range" min={0} max={3000} step={50} value={f.ticket} onChange={(e) => set('ticket', +e.target.value)} />
            </div>
            <div className="field">
              <label>{L('Purchased in the last', 'Comprou nos últimos')} <b>{L(`${f.recency} days`, `${f.recency} dias`)}</b></label>
              <input type="range" min={7} max={180} value={f.recency} onChange={(e) => set('recency', +e.target.value)} />
            </div>
            <div className="field">
              <label>{L('Activation channels', 'Canais de ativação')}</label>
              <div className="chips">
                {CHANNELS.map((c) => (
                  <button key={c.id} className={`chip ${f.channels.includes(c.id) ? 'on-orange' : ''}`} onClick={() => toggle('channels', c.id)}><c.icon size={13} /> {c.name}</button>
                ))}
              </div>
            </div>
            <label className="row small" style={{ cursor: 'pointer' }}>
              <input type="checkbox" checked={f.lookalike} onChange={(e) => set('lookalike', e.target.checked)} />
              <span><b>{L('Expand with lookalike', 'Expandir com lookalike')}</b> {L('(propensity model on Model Serving)', '(modelo de propensão no Model Serving)')}</span>
            </label>
          </div>
        </Card>

        <div className="col" style={{ gap: 20 }}>
          <div className="card" style={{ position: 'relative' }}>
            {thinking && (
              <div style={{ position: 'absolute', inset: 0, background: 'rgba(255,255,255,.85)', borderRadius: 14, display: 'grid', placeItems: 'center', zIndex: 2 }}>
                <div className="row bold" style={{ color: 'var(--blue)' }}><Loader2 className="spin" size={18} /> {L('Interpreting the description and building the filters...', 'Interpretando a descrição e montando os filtros...')}</div>
              </div>
            )}
            <div className="row between wrap" style={{ gap: 16 }}>
              <div>
                <div className="small muted bold">{L('AUDIENCE SIZE', 'TAMANHO DO PÚBLICO')}</div>
                <div className="big" style={{ color: 'var(--blue)' }}>{fmtNum(animated, false)}</div>
                <div className="small muted">{L(
                  `identified customers (tax ID) · ${fmtPct(res.total / IDENTIFIED_CUSTOMERS)} of the Lumiar Club + Meu Lumiar base`,
                  `clientes identificados (CPF/CNPJ) · ${fmtPct(res.total / IDENTIFIED_CUSTOMERS)} da base Lumiar Club + Meu Lumiar`,
                )}</div>
              </div>
              <div className="grid g3" style={{ gap: 16, minWidth: 380 }}>
                <div><div className="small muted">{L('Channel reach', 'Alcance nos canais')}</div><div className="bold" style={{ fontSize: 20 }}>{fmtNum(res.union)}</div></div>
                <div><div className="small muted">{L('Average ticket', 'Ticket médio')}</div><div className="bold" style={{ fontSize: 20 }}>{fmtBRL(res.avgTicket, false)}</div></div>
                <div><div className="small muted">{L('Media value (3 impressions)', 'Valor de mídia (3 impactos)')}</div><div className="bold" style={{ fontSize: 20, color: 'var(--orange)' }}>{fmtBRL(media)}</div></div>
              </div>
            </div>
            <div className="row wrap" style={{ marginTop: 16, gap: 8 }}>
              <span className="small muted">{L('Audience:', 'Público:')}</span> <span className="tag blue">{audienceName()}</span>
              <span style={{ flex: 1 }} />
              <button className="btn sm" onClick={() => { setSaved((s) => [{ name: audienceName(), size: res.total, created: L('now', 'agora') }, ...s]); toast(L('Audience saved to Unity Catalog as a governed table', 'Audiência salva no Unity Catalog como tabela governada')); }}><Save size={14} /> {L('Save', 'Salvar')}</button>
              <button className="btn sm" onClick={() => toast(L('Audience sent to Meta and Google via Clean Room (hashed tax IDs, no personal data exposed)', 'Audiência enviada para Meta e Google via Clean Room (CPFs com hash, sem expor dados pessoais)'))}><Share2 size={14} /> {L('Off-site via Clean Room', 'Off-site via Clean Room')}</button>
              <button className="btn sm orange" data-tour="ativar" onClick={() => {
                const b = ALL_BRANDS.find((x) => x.brand === f.brand);
                go('planner', { audience: audienceName(), audienceSize: res.total, brand: b?.brand, supplierId: b && SUPPLIERS.find((s) => s.name === b.supplier).id, objective: { conquest: 'conquista', lapsed: 'reativacao' }[f.behavior] });
              }}><Rocket size={14} /> {L('Activate in campaign', 'Ativar em campanha')}</button>
            </div>
          </div>

          <div className="grid g2">
            <Card title={L('Segment mix', 'Composição por segmento')}>
              {res.perSeg.length === 0 ? <div className="empty">{L('Select at least one segment', 'Selecione ao menos um segmento')}</div> : (
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={res.perSeg} layout="vertical" margin={{ right: 30 }}>
                    <XAxis type="number" tickFormatter={fmtNum} fontSize={11} stroke="#8592ad" />
                    <YAxis type="category" dataKey="short" width={100} fontSize={12} stroke="#4a5876" />
                    <Tooltip formatter={(v) => [fmtNum(v, false), L('Customers', 'Clientes')]} {...tooltipStyle} />
                    <Bar dataKey="size" radius={[0, 6, 6, 0]} animationDuration={500}>
                      {res.perSeg.map((s) => <Cell key={s.id} fill={s.color} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </Card>
            <Card title={L('Reach by channel', 'Alcance por canal')} hint={L('Opt-in / match rate per channel', 'Taxa de opt-in / match de cada canal')}>
              <div className="col" style={{ gap: 12 }}>
                {res.channels.map((c) => (
                  <div key={c.id} style={{ opacity: c.on ? 1 : 0.4 }}>
                    <div className="row between small">
                      <span className="row" style={{ gap: 6 }}><c.icon size={14} /> {c.name}</span>
                      <b>{fmtNum(c.reach)}</b>
                    </div>
                    <div className="progress" style={{ marginTop: 6 }}><div style={{ width: `${c.rate * 100}%`, background: c.on ? 'var(--orange)' : '#c3cbdb' }} /></div>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          <div className="grid g2">
            <Card title={L('Distribution by region', 'Distribuição por região')}>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={res.perReg}>
                  <XAxis dataKey="name" fontSize={10} stroke="#4a5876" interval={0} angle={-20} textAnchor="end" height={45} />
                  <YAxis tickFormatter={fmtNum} fontSize={11} stroke="#8592ad" />
                  <Tooltip formatter={(v) => [fmtNum(v, false), L('Customers', 'Clientes')]} {...tooltipStyle} />
                  <Bar dataKey="size" fill="#0b3d91" radius={[6, 6, 0, 0]} animationDuration={500} />
                </BarChart>
              </ResponsiveContainer>
            </Card>
            <Card title={L('Saved audiences', 'Audiências salvas')} right={<Users size={16} color="#8592ad" />}>
              <div className="col" style={{ gap: 8 }}>
                {saved.map((s, i) => (
                  <div key={i} className="row small" style={{ padding: '8px 10px', background: 'var(--blue-50)', borderRadius: 10 }}>
                    <div style={{ flex: 1 }}>
                      <div className="bold">{s.name}</div>
                      <div className="muted">{L(`${fmtNum(s.size)} customers · ${s.created}`, `${fmtNum(s.size)} clientes · ${s.created}`)}</div>
                    </div>
                    <button className="icon-btn" onClick={() => setSaved((x) => x.filter((_, j) => j !== i))}><Trash2 size={14} /></button>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      </div>
    </>
  );
}
