import { useEffect, useMemo, useState } from 'react';
import { LayoutDashboard, Megaphone, Users, Bot, Store, Sparkles, Building2, Layers, Route } from 'lucide-react';
import { ToastProvider, DatabricksLogo } from './components/ui';
import { GenieModeContext } from './genieMode';
import { liveConfig } from './genieLive';
import { getLang, setLang, L } from './i18n';
import Genie from './components/Genie';
import Overview from './pages/Overview';
import Campaigns from './pages/Campaigns';
import Audiences from './pages/Audiences';
import Planner from './pages/Planner';
import Trade from './pages/Trade';
import GeniePage from './pages/GeniePage';
import Supplier from './pages/Supplier';
import Architecture from './pages/Architecture';
import { gravarRoteiroNaUrl, lerRoteiroDaUrl, Roteiro } from './components/Roteiro';
import { PASSOS, localizarPasso } from './roteiro';

// Títulos e rótulos das abas, no idioma atual.
const pagesOf = () => ({
  overview: { label: L('Overview', 'Visão geral'), icon: LayoutDashboard, title: L('Retail Media · Overview', 'Retail Media · Visão geral'), sub: L('Media revenue, incremental return and inventory across the whole network', 'Receita de mídia, retorno incremental e inventário em toda a rede'), group: 'Retail Media' },
  campaigns: { label: L('Campaigns & measurement', 'Campanhas e mensuração'), icon: Megaphone, title: L('Campaigns & measurement', 'Campanhas e mensuração'), sub: L('Test vs. control store lift and the supplier report', 'Lift de lojas teste vs. controle e relatório para a indústria'), group: 'Retail Media' },
  audiences: { label: L('Audiences', 'Audiências'), icon: Users, title: L('Audience builder', 'Construtor de audiências'), sub: L('Audiences built from the identified base: Lumiar Club + Meu Lumiar', 'Públicos a partir da base identificada Lumiar Club + Meu Lumiar'), group: 'Retail Media' },
  planner: { label: L('AI planner', 'Planejador com IA'), icon: Bot, title: L('AI media planner', 'Planejador de mídia com IA'), sub: L('An agent builds the ideal mix from history, inventory and audience', 'Um agente monta o mix ideal com base em histórico, inventário e audiência'), group: 'Retail Media', badge: 'AI' },
  trade: { label: L('Trade Marketing', 'Trade Marketing'), icon: Store, title: 'Trade Marketing', sub: L('Budgets, in-store execution and promotion simulation', 'Verbas, execução em loja e simulação de promoções'), group: 'Trade' },
  genie: { label: 'Genie', icon: Sparkles, title: L('Genie · Retail Media & Trade', 'Genie · Retail Media e Trade'), sub: L('Ask in English or Portuguese, get the answer with the SQL', 'Pergunte em inglês ou português, receba a resposta com o SQL'), group: 'Self-service' },
  supplier: { label: L('Supplier portal', 'Portal do fornecedor'), icon: Building2, title: L('Supplier portal', 'Portal do fornecedor'), sub: L('What the supplier sees: its own brand data, governed', 'O que a indústria vê: dados da própria marca, com governança'), group: 'Self-service' },
  architecture: { label: L('Architecture', 'Arquitetura'), icon: Layers, title: L('How it works', 'Como funciona'), sub: L('Reference architecture on Databricks and a suggested roadmap', 'Arquitetura no Databricks e roadmap sugerido'), group: 'Platform' },
});

const groupLabel = (g) => ({ 'Retail Media': 'Retail Media', Trade: 'Trade', 'Self-service': 'Self-service', Platform: L('Platform', 'Plataforma') })[g] ?? g;

const INICIO = lerRoteiroDaUrl(PASSOS.length);

export default function App() {
  const [lang, setLangState] = useState(getLang);
  const [page, setPage] = useState(() => (INICIO.ativo ? PASSOS[INICIO.passo - 1].aba : 'overview'));
  const [roteiro, setRoteiro] = useState(INICIO.ativo);
  const [passo, setPasso] = useState(INICIO.passo);
  const [params, setParams] = useState(null);
  const [drawer, setDrawer] = useState(null);
  const [genieCfg, setGenieCfg] = useState({ available: false, spaceId: null, host: null });
  const [genieMode, setGenieMode] = useState(() => localStorage.getItem('genieMode') || 'live');

  // O idioma fica no módulo i18n (L() lê dele); aqui só avisamos o React para re-renderizar.
  const changeLang = (l) => { setLang(l); setLangState(l); };
  const PAGES = pagesOf();
  const passos = useMemo(() => PASSOS.map(localizarPasso), [lang]);

  useEffect(() => {
    liveConfig().then((c) => setGenieCfg({ available: Boolean(c.genie), spaceId: c.space_id, host: c.host }));
  }, []);
  useEffect(() => localStorage.setItem('genieMode', genieMode), [genieMode]);
  useEffect(() => { document.documentElement.lang = lang === 'pt' ? 'pt-BR' : 'en'; document.title = 'Lumiar Media · Retail Media & Trade Hub'; }, [lang]);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && setDrawer(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const go = (p, prm = null) => {
    setPage(p);
    setParams(prm);
    window.scrollTo({ top: 0 });
  };
  const openGenie = (q) => setDrawer({ q, k: Date.now() });
  useEffect(() => gravarRoteiroNaUrl(page, roteiro, passo), [page, roteiro, passo]);
  // O passo do Genie abre a gaveta com a pergunta, se quem apresenta ainda não abriu; ao sair
  // dele, fecha a gaveta que o roteiro abriu (a do clique no insight conta como do roteiro).
  const irParaPasso = (n) => {
    const p = PASSOS[n - 1];
    setPasso(n);
    if (p.aba !== page) go(p.aba);
    if (p.pergunta) { if (!drawer) openGenie(pickPt(p.pergunta)); }
    else if (drawer && PASSOS[passo - 1]?.pergunta) setDrawer(null);
  };

  const P = PAGES[page];
  const groups = [...new Set(Object.values(PAGES).map((p) => p.group))];
  const props = { go, openGenie, params };

  return (
    <GenieModeContext.Provider value={{ ...genieCfg, mode: genieMode, setMode: setGenieMode }}>
    <ToastProvider>
      <div className="app">
        <aside className="sidebar">
          <div className="brand">
            <div className="brand-mark">L</div>
            <div>
              <div className="brand-name">Lumiar <span style={{ color: 'var(--orange)' }}>Media</span></div>
              <div className="brand-sub">Retail Media & Trade Hub</div>
            </div>
          </div>
          {groups.map((g) => (
            <div key={g}>
              <div className="nav-section">{groupLabel(g)}</div>
              {Object.entries(PAGES).filter(([, p]) => p.group === g).map(([id, p]) => (
                <button key={id} className={`nav-item ${page === id ? 'active' : ''}`} onClick={() => go(id)}>
                  <p.icon size={17} /> {p.label}
                  {p.badge && <span className="badge-new">{p.badge}</span>}
                </button>
              ))}
            </div>
          ))}
          <div className="sidebar-foot">
            <div className="powered"><DatabricksLogo /> {L('Built with Databricks Apps', 'Feito com Databricks Apps')}</div>
            <div className="synthetic">{L('Demo with synthetic data · Nov 2026', 'Demo com dados fictícios · nov/2026')}</div>
          </div>
        </aside>

        <main className="main">
          <header className="topbar">
            <div>
              <h1>{P.title}</h1>
              <div className="subtitle">{P.sub}</div>
            </div>
            <div className="spacer" />
            <div className="lang-switch" role="group" aria-label={L('Language', 'Idioma')}>
              <button className={lang === 'en' ? 'sel' : ''} aria-pressed={lang === 'en'} onClick={() => changeLang('en')}>EN</button>
              <button className={lang === 'pt' ? 'sel' : ''} aria-pressed={lang === 'pt'} onClick={() => changeLang('pt')}>PT</button>
            </div>
            <button className={`btn btn-roteiro-claro ${roteiro ? 'sel' : ''}`} title={L('Guided demo: the app walks you through the presentation step by step (?roteiro=1)', 'Demo guiada: o app conduz a apresentação passo a passo (?roteiro=1)')}
              onClick={() => { if (roteiro) setRoteiro(false); else { irParaPasso(1); setRoteiro(true); } }}>
              <Route size={16} /> {L('Guided demo', 'Roteiro')}
            </button>
            {page !== 'genie' && page !== 'supplier' && (
              <button className="btn genie-btn" onClick={() => openGenie(null)}><Sparkles size={16} /> {L('Ask Genie', 'Pergunte ao Genie')}</button>
            )}
          </header>
          <div className="content" key={page}>
            {page === 'overview' && <Overview {...props} />}
            {page === 'campaigns' && <Campaigns {...props} />}
            {page === 'audiences' && <Audiences {...props} />}
            {page === 'planner' && <Planner {...props} />}
            {page === 'trade' && <Trade {...props} />}
            {page === 'genie' && <GeniePage initial={params?.q} />}
            {page === 'supplier' && <Supplier {...props} />}
            {page === 'architecture' && <Architecture {...props} />}
          </div>
        </main>

        {drawer && (
          <>
            <div className="genie-drawer-backdrop" onClick={() => setDrawer(null)} />
            <div className="genie-drawer" data-tour="genie-drawer">
              <Genie key={drawer.k} initial={drawer.q} onClose={() => setDrawer(null)} />
            </div>
          </>
        )}
        {roteiro && <Roteiro passos={passos} passo={passo} onPasso={irParaPasso} onSair={() => setRoteiro(false)} />}
      </div>
    </ToastProvider>
    </GenieModeContext.Provider>
  );
}

// O passo do roteiro guarda a pergunta em { en, pt }; a gaveta do Genie recebe a do idioma atual.
function pickPt(p) {
  return typeof p === 'object' ? (getLang() === 'pt' ? p.pt : p.en) : p;
}
