import { useEffect, useRef, useState } from 'react';
import { Sparkles, Send, Loader2, CheckCircle2, Code2, ThumbsUp, ThumbsDown, Copy, Database, Lightbulb, X, RotateCcw } from 'lucide-react';
import { askGenie, defaultSuggestions } from '../genie';
import { liveAsk, liveFeedback, STATUS_STEP } from '../genieLive';
import { useGenieMode } from '../genieMode';
import { L } from '../i18n';
import { GenieChart, Md } from './ui';

const steps = () => [
  L('Understanding the question', 'Entendendo a pergunta'),
  L('Finding tables in Unity Catalog', 'Buscando tabelas no Unity Catalog'),
  L('Generating SQL', 'Gerando SQL'),
  L('Running on the Serverless SQL Warehouse', 'Executando no SQL Warehouse Serverless'),
];
const KW = /\b(SELECT|FROM|WHERE|JOIN|LEFT|GROUP BY|ORDER BY|LIMIT|AS|SUM|COUNT|COUNT_IF|DISTINCT|AND|HAVING|USING|BETWEEN|INTERVAL|ALTER TABLE|SET ROW FILTER|ON|CREATE FUNCTION|RETURN|DESC|YEAR|CONCAT|ILIKE)\b/g;

// Valores de dados que aparecem em tabelas e etiquetas: mostrados no idioma da interface.
const VALUE_LABEL = {
  'Não': ['No', 'Não'], Sim: ['Yes', 'Sim'], 'Não executado': ['Not executed', 'Não executado'], Conforme: ['Compliant', 'Conforme'],
  Parcial: ['Partial', 'Parcial'], Ativa: ['Active', 'Ativa'], Finalizada: ['Ended', 'Finalizada'], Planejada: ['Planned', 'Planejada'],
};
const valueLabel = (v) => (VALUE_LABEL[v] ? L(VALUE_LABEL[v][0], VALUE_LABEL[v][1]) : v);

function Sql({ sql }) {
  const html = sql.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(KW, '<span class="kw">$1</span>');
  return <div className="sql" dangerouslySetInnerHTML={{ __html: html }} />;
}

function BotMessage({ m, onFollow, onFeedback }) {
  const [showSql, setShowSql] = useState(false);
  const [showTable, setShowTable] = useState(false);
  const STEPS = steps();
  if (m.status === 'error') {
    return (
      <div className="msg-bot">
        <div className="genie-avatar"><Sparkles size={16} /></div>
        <div className="bubble blocked">
          <div>{L("I couldn't reach Genie right now:", 'Não consegui falar com o Genie agora:')} <span className="muted">{m.error}</span></div>
          <button className="chip" style={{ marginTop: 8 }} onClick={() => onFollow(m.question, 'offline')}>{L('Answer with the offline data', 'Responder com os dados offline')}</button>
        </div>
      </div>
    );
  }
  if (m.status === 'thinking') {
    return (
      <div className="msg-bot">
        <div className="genie-avatar"><Sparkles size={16} /></div>
        <div className="bubble">
          <div className="steps">
            {STEPS.slice(0, m.step + 1).map((s, i) => (
              <div key={s} className={`step ${i < m.step ? 'done' : ''}`}>
                {i < m.step ? <CheckCircle2 size={15} /> : <Loader2 size={15} className="spin" />} {s}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }
  const r = m.res;
  return (
    <div className="msg-bot">
      <div className="genie-avatar"><Sparkles size={16} /></div>
      <div className={`bubble ${r.blocked ? 'blocked' : ''}`}>
        <div style={{ whiteSpace: 'pre-wrap' }}><Md text={r.text} /></div>
        {r.chart && <div style={{ marginTop: 12 }}><GenieChart chart={r.chart} /></div>}
        {r.table && r.tableCollapsed && (
          <button className="icon-btn" style={{ marginTop: 6 }} onClick={() => setShowTable(!showTable)}>
            <span className="small">{showTable ? L('Hide table', 'Ocultar tabela') : L(`Show table (${r.table.rows.length} rows)`, `Ver tabela (${r.table.rows.length} linhas)`)}</span>
          </button>
        )}
        {r.table && (!r.tableCollapsed || showTable) && (
          <div className="table-wrap" style={{ marginTop: 12, maxHeight: 260 }}>
            <table className="t">
              <thead><tr>{r.table.cols.map((c) => <th key={c}>{c}</th>)}</tr></thead>
              <tbody>
                {r.table.rows.map((row, i) => (
                  <tr key={i}>
                    {row.map((v, j) => (
                      <td key={j}>
                        {v === 'Não' || v === 'Não executado' ? <span className="tag red">{valueLabel(v)}</span>
                          : v === 'Sim' || v === 'Conforme' ? <span className="tag green">{valueLabel(v)}</span>
                            : v === 'Parcial' ? <span className="tag yellow">{valueLabel(v)}</span>
                              : v === 'Ativa' ? <span className="tag blue">{valueLabel(v)}</span> : v}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {r.tables?.length > 0 && (
          <div className="sources">
            <Database size={13} color="#8592ad" />
            {r.tables.map((t) => <span key={t} className="source">{t}</span>)}
            {r.rowsScanned && <span className="muted small">· {r.rowsScanned}</span>}
          </div>
        )}
        {showSql && r.sql && <Sql sql={r.sql} />}
        <div className="bubble-actions">
          {r.sql && (
            <button className={`icon-btn ${showSql ? 'on' : ''}`} onClick={() => setShowSql(!showSql)} title={L('Show generated SQL', 'Ver SQL gerado')}>
              <Code2 size={15} /> <span className="small" style={{ marginLeft: 4 }}>{showSql ? L('Hide SQL', 'Ocultar SQL') : L('Show SQL', 'Ver SQL')}</span>
            </button>
          )}
          <span style={{ flex: 1 }} />
          {r.sql && <button className="icon-btn" title={L('Copy SQL', 'Copiar SQL')} onClick={() => navigator.clipboard?.writeText(r.sql)}><Copy size={15} /></button>}
          <button className={`icon-btn ${m.fb === 'up' ? 'on' : ''}`} onClick={() => onFeedback('up')} title={L('Correct answer', 'Resposta correta')}><ThumbsUp size={15} /></button>
          <button className={`icon-btn ${m.fb === 'down' ? 'on' : ''}`} onClick={() => onFeedback('down')} title={L('Incorrect answer', 'Resposta incorreta')}><ThumbsDown size={15} /></button>
        </div>
        {r.followups?.length > 0 && (
          <div className="chips" style={{ marginTop: 10 }}>
            {r.followups.map((f) => (
              <button key={f} className="chip" onClick={() => onFollow(f)}><Lightbulb size={13} /> {f}</button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function Genie({ scopeSupplierId, scopeName, onClose, suggestions, title, initial }) {
  const [msgs, setMsgs] = useState([]);
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const bodyRef = useRef(null);
  const sentInitial = useRef(false);
  const STEPS = steps();
  const shownSuggestions = suggestions || defaultSuggestions();
  const shownTitle = title || L('Genie · Retail Media & Trade', 'Genie · Retail Media & Trade');

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: bodyRef.current.scrollHeight, behavior: 'smooth' });
  }, [msgs]);

  const { available, mode, setMode } = useGenieMode();
  const live = available && mode === 'live' && !scopeSupplierId;
  const convRef = useRef(null);

  const replaceLast = (fn) => setMsgs((m) => {
    const copy = [...m];
    copy[copy.length - 1] = fn(copy[copy.length - 1]);
    return copy;
  });

  const askLive = async (text) => {
    setMsgs((m) => [...m, { role: 'user', text }, { role: 'bot', status: 'thinking', step: 0 }]);
    try {
      const res = await liveAsk(text, convRef.current, (status) => {
        const step = STATUS_STEP[status];
        if (step !== undefined) replaceLast((last) => ({ ...last, step: Math.max(last.step, step) }));
      });
      convRef.current = res.conversationId;
      replaceLast(() => ({ role: 'bot', status: 'done', res }));
    } catch (e) {
      replaceLast(() => ({ role: 'bot', status: 'error', error: e.message, question: text }));
    }
    setBusy(false);
  };

  const ask = (text, forceMode) => {
    if (!text.trim() || busy) return;
    setBusy(true);
    setQ('');
    if (live && forceMode !== 'offline') {
      askLive(text);
      return;
    }
    if (forceMode === 'offline') setMsgs((m) => m.slice(0, -1));
    const res = askGenie(text, scopeSupplierId);
    setMsgs((m) => [...m, ...(forceMode === 'offline' ? [] : [{ role: 'user', text }]), { role: 'bot', status: 'thinking', step: 0 }]);
    STEPS.forEach((_, i) => {
      setTimeout(() => {
        setMsgs((m) => {
          const copy = [...m];
          const last = copy[copy.length - 1];
          copy[copy.length - 1] = i < STEPS.length - 1 ? { ...last, step: i + 1 } : { role: 'bot', status: 'done', res };
          return copy;
        });
        if (i === STEPS.length - 1) setBusy(false);
      }, 450 * (i + 1));
    });
  };

  useEffect(() => {
    if (initial && !sentInitial.current) {
      sentInitial.current = true;
      ask(initial);
    }
  }, [initial]);

  const feedback = (idx, fb) => {
    const r = msgs[idx]?.res;
    if (r?.live) liveFeedback(r.conversationId, r.messageId, fb);
    setMsgs((m) => m.map((x, i) => (i === idx ? { ...x, fb } : x)));
  };

  return (
    <>
      <div className="genie-head">
        <div className="genie-avatar"><Sparkles size={17} /></div>
        <div style={{ flex: 1 }}>
          <div className="bold">{shownTitle}</div>
          <div className="small muted">
            {scopeName
              ? L(`Scope: ${scopeName} · Unity Catalog row filter (simulated)`, `Escopo: ${scopeName} · row filter do Unity Catalog (simulado)`)
              : L('Genie Agent · retail_media_trade · 10 tables', 'Genie Agent · retail_media_trade · 10 tabelas')}
          </div>
        </div>
        {available && !scopeSupplierId && (
          <button
            className={`tag ${live ? 'green' : 'gray'}`}
            style={{ border: 0, cursor: 'pointer', padding: '4px 10px' }}
            title={L('Switch between live Genie and offline data', 'Alternar entre o Genie ao vivo e os dados offline')}
            onClick={() => setMode(live ? 'offline' : 'live')}
          >
            <span className="dot" style={{ background: live ? 'var(--green)' : '#8592ad' }} /> {live ? L('Live', 'Ao vivo') : L('Offline', 'Offline')}
          </button>
        )}
        {msgs.length > 0 && <button className="icon-btn" title={L('New conversation', 'Nova conversa')} onClick={() => { setMsgs([]); convRef.current = null; }}><RotateCcw size={17} /></button>}
        {onClose && <button className="icon-btn" onClick={onClose}><X size={18} /></button>}
      </div>
      <div className="genie-body" ref={bodyRef}>
        {msgs.length === 0 && (
          <div className="col" style={{ gap: 14 }}>
            <div className="msg-bot">
              <div className="genie-avatar"><Sparkles size={16} /></div>
              <div className="bubble">
                {L('Hi! I am the Genie for ', 'Olá! Sou o Genie de ')}<b>{scopeName || L('Retail Media & Trade Marketing', 'Retail Media & Trade Marketing')}</b>.{' '}
                {L(
                  'Ask me in English or Portuguese about campaigns, suppliers, media formats, audiences, inventory or in-store execution. I generate the SQL, run it on the lakehouse and explain the result.',
                  'Pergunte em português ou inglês sobre campanhas, fornecedores, formatos de mídia, públicos, inventário ou execução em loja. Eu gero o SQL, executo no lakehouse e explico o resultado.',
                )}
              </div>
            </div>
            <div className="small muted bold" style={{ paddingLeft: 44 }}>{L('Try asking:', 'Experimente perguntar:')}</div>
            <div className="suggestions" style={{ paddingLeft: 44 }}>
              {shownSuggestions.map((s) => (
                <button key={s} className="suggestion" onClick={() => ask(s)}><Sparkles size={14} color="#f58220" /> {s}</button>
              ))}
            </div>
          </div>
        )}
        {msgs.map((m, i) =>
          m.role === 'user'
            ? <div key={i} className="msg-user">{m.text}</div>
            : <BotMessage key={i} m={m} onFollow={ask} onFeedback={(fb) => feedback(i, fb)} />,
        )}
      </div>
      <form className="genie-input" onSubmit={(e) => { e.preventDefault(); ask(q); }}>
        <input className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder={L('Ask anything about the data...', 'Pergunte qualquer coisa sobre os dados...')} disabled={busy} />
        <button className="btn primary" disabled={busy || !q.trim()}><Send size={16} /></button>
      </form>
    </>
  );
}
