import { useState } from 'react';
import {
  ShoppingCart, CreditCard, Smartphone, Monitor, Handshake, Camera, Workflow, Shield, Sparkles, AppWindow, BarChart3,
  Bot, Share2, Fingerprint, Cpu, ChevronRight, ArrowRight,
} from 'lucide-react';
import { Card } from '../components/ui';
import { L } from '../i18n';

const nodesOf = () => ({
  pdv: { col: 'src', icon: ShoppingCart, name: L('POS and ERP', 'PDV e ERP'), sub: L('Receipts, items, stores, prices', 'Cupons, itens, lojas, preços'), have: true, desc: L(
    'Sales by receipt, item, store and hour. It is the base for the lift measurement (test vs. control stores).',
    'Vendas por cupom, item, loja e hora. É a base da mensuração de lift (lojas teste vs. controle).',
  ) },
  passai: { col: 'src', icon: CreditCard, name: L('Lumiar Club card', 'Cartão Lumiar Club'), sub: L('Identified customers', 'Clientes identificados'), desc: L(
    'Identifies the customer (tax ID) and allows measuring new buyers, repeat purchase and audience by segment.',
    'Identifica o cliente (CPF/CNPJ) e permite medir novos compradores, recorrência e público por segmento.',
  ) },
  app: { col: 'src', icon: Smartphone, name: L('Meu Lumiar App', 'App Meu Lumiar'), sub: L('Offers, list, push', 'Ofertas, lista, push'), desc: L(
    'Digital media inventory (banners, push, offers) and browsing events for audiences.',
    'Inventário de mídia digital (banners, push, ofertas) e eventos de navegação para audiências.',
  ) },
  midia: { col: 'src', icon: Monitor, name: L('Media operations (Nexa Media)', 'Operação de mídia (Nexa Media)'), sub: L('Inventory, airing, proof of play', 'Inventário, veiculação, comprovação'), desc: L(
    'Available and sold slots, airing and proof of play from the Nexa Media operation. They arrive through Delta Sharing or Lakeflow Connect and feed occupancy, measurement and the planner. In the other direction, Nexa Media receives Lumiar sell-out and audiences without copying files.',
    'Slots disponíveis e vendidos, veiculação e comprovação vindos da operação da Nexa Media. Entram por Delta Sharing ou Lakeflow Connect e alimentam a ocupação, a mensuração e o planejador. No sentido contrário, a Nexa Media recebe sell-out e audiências do Lumiar sem cópia de arquivos.',
  ) },
  trade: { col: 'src', icon: Handshake, name: L('Trade agreements', 'Acordos de trade'), sub: L('Budgets and contracts', 'Verbas e contratos'), desc: L(
    'Contracts with suppliers: budget contracted, executed and evidenced.',
    'Contratos com a indústria: verba contratada, executada e comprovada.',
  ) },
  fotos: { col: 'src', icon: Camera, name: L('Promoter photos', 'Fotos dos promotores'), sub: L('In-store execution', 'Execução em loja'), desc: L(
    'Unstructured images stored in Unity Catalog Volumes and analyzed with vision models.',
    'Imagens não estruturadas guardadas em Volumes do Unity Catalog e analisadas com modelos de visão.',
  ) },

  lakeflow: { col: 'plat', icon: Workflow, name: 'Lakeflow Connect + Pipelines', sub: L('Ingestion and processing', 'Ingestão e tratamento'), have: true, desc: L(
    'Managed connectors (ERP, databases, SaaS) and declarative pipelines for the bronze, silver and gold layers. Already presented to Lumiar in the migration project.',
    'Conectores gerenciados (ERP, bancos, SaaS) e pipelines declarativos para as camadas bronze, prata e ouro. Já apresentado ao Lumiar no projeto da migração.',
  ) },
  uc: { col: 'plat', icon: Shield, name: 'Unity Catalog', sub: L('Governance, lineage, row filters', 'Governança, linhagem, row filters'), have: true, desc: L(
    'A single place for permissions. The row filter per supplier makes sure each supplier sees only its own data, in the portal and in Genie.',
    'Um único lugar para permissões. O row filter por fornecedor garante que cada indústria veja só os próprios dados no portal e no Genie.',
  ) },
  serving: { col: 'plat', icon: Cpu, name: 'Model Serving + MLflow', sub: L('Lift, MMM, propensity, vision', 'Lift, MMM, propensão, visão'), desc: L(
    'Measurement models (test vs. control), media mix, lookalike and photo analysis, served as endpoints.',
    'Modelos de mensuração (teste vs. controle), mix de mídia, lookalike e análise de fotos, servidos como endpoints.',
  ) },

  genie: { col: 'use', icon: Sparkles, name: 'Genie', sub: L('Natural-language questions', 'Perguntas em linguagem natural'), have: true, page: 'genie', desc: L(
    'Already in production at Lumiar for New Business and Market Intelligence. Here, a new Retail Media & Trade space.',
    'Já em produção no Lumiar para Novos Negócios e Inteligência de Mercado. Aqui, um espaço novo de Retail Media & Trade.',
  ) },
  apps: { col: 'use', icon: AppWindow, name: 'Databricks Apps', sub: L('This app (React)', 'Este app (React)'), page: 'overview', desc: L(
    'The app runs inside Databricks, with corporate sign-on (SSO) and Unity Catalog permissions. No separate infrastructure needed.',
    'O app roda dentro do Databricks, com login corporativo (SSO) e permissões do Unity Catalog. Não precisa de infraestrutura separada.',
  ) },
  agents: { col: 'use', icon: Bot, name: 'Agent Bricks', sub: L('Media planner', 'Planejador de mídia'), page: 'planner', desc: L(
    'Agent that uses Unity Catalog functions as tools (history, inventory, audience, optimization). Evaluated and traced with MLflow.',
    'Agente que usa funções do Unity Catalog como ferramentas (histórico, inventário, audiência, otimização). Avaliado e rastreado com MLflow.',
  ) },
  bi: { col: 'use', icon: BarChart3, name: 'Power BI + DBSQL', sub: L('Existing reports', 'Relatórios existentes'), have: true, desc: L(
    'The same gold data feeds Power BI through the SQL Warehouse, the same architecture as the MicroStrategy migration.',
    'Os mesmos dados ouro alimentam o Power BI pelo SQL Warehouse, a mesma arquitetura da migração do MicroStrategy.',
  ) },
  sharing: { col: 'use', icon: Share2, name: 'Delta Sharing', sub: L('Nexa Media and suppliers', 'Nexa Media e indústria'), page: 'supplier', desc: L(
    "Shares data with Nexa Media (the operator) and results with suppliers, without copying files or opening access to Lumiar's environment.",
    'Compartilha dados com a Nexa Media (operadora) e resultados com a indústria, sem copiar arquivos nem abrir acesso ao ambiente do Lumiar.',
  ) },
  clean: { col: 'use', icon: Fingerprint, name: 'Clean Rooms', sub: L('Supplier CRM × Lumiar', 'CRM indústria × Lumiar'), page: 'supplier', desc: L(
    'Matches customer bases without exposing personal data. Enables joint audiences and off-site campaigns with privacy (LGPD).',
    'Cruza bases de clientes sem expor dados pessoais. Viabiliza audiências conjuntas e off-site com privacidade (LGPD).',
  ) },
});

const phasesOf = () => [
  { n: L('Phase 1', 'Fase 1'), t: L('4–6 weeks', '4–6 semanas'), title: L('Retail Media and Trade Genie', 'Genie de Retail Media e Trade'), items: [
    L('Gold data model: campaigns, inventory, sales', 'Modelo de dados ouro: campanhas, inventário, vendas'),
    L('Genie space with certified metrics', 'Espaço Genie com métricas certificadas'),
    L('Reuses the Genie and DBSQL already contracted', 'Reaproveita o Genie e o DBSQL já contratados'),
  ] },
  { n: L('Phase 2', 'Fase 2'), t: L('6–8 weeks', '6–8 semanas'), title: L('Measurement app and supplier portal', 'App de mensuração e portal do fornecedor'), items: [
    L('Automated test vs. control lift', 'Lift teste vs. controle automatizado'),
    L('Databricks App with audience builder', 'Databricks App com construtor de audiências'),
    L('Delta Sharing and row filters per supplier', 'Delta Sharing e row filters por fornecedor'),
  ] },
  { n: L('Phase 3', 'Fase 3'), t: L('8–12 weeks', '8–12 semanas'), title: L('Agents, Clean Rooms and off-site', 'Agentes, Clean Rooms e off-site'), items: [
    L('Media planner agent (Agent Bricks)', 'Agente planejador de mídia (Agent Bricks)'),
    L('Clean Rooms with suppliers', 'Clean Rooms com a indústria'),
    L('Photo-based execution audit', 'Auditoria de execução por foto'),
  ] },
];

export default function Architecture({ go }) {
  const [sel, setSel] = useState('uc');
  const [showHave, setShowHave] = useState(true);
  const NODES = nodesOf();
  const PHASES = phasesOf();
  const n = NODES[sel];
  const col = (c) => Object.entries(NODES).filter(([, v]) => v.col === c);
  const Box = ([id, v]) => (
    <button key={id} className={`arch-box ${sel === id ? 'sel' : ''} ${showHave && v.have ? 'have' : ''}`} onClick={() => setSel(id)}>
      <v.icon size={18} color={showHave && v.have ? '#1f9d5c' : '#0b3d91'} />
      <span style={{ flex: 1 }}>{v.name}<small>{v.sub}</small></span>
    </button>
  );

  return (
    <>
      <Card
        tour="arquitetura"
        title={L('Reference architecture: Retail Media and Trade Marketing on Databricks', 'Arquitetura de referência: Retail Media e Trade Marketing no Databricks')}
        hint={L('Click the blocks for details', 'Clique nos blocos para ver os detalhes')}
        right={
          <label className="row small" style={{ cursor: 'pointer' }}>
            <input type="checkbox" checked={showHave} onChange={(e) => setShowHave(e.target.checked)} />
            <span>{L('Highlight what Lumiar', 'Destacar o que o Lumiar')} <b style={{ color: 'var(--green)' }}>{L('has already contracted', 'já tem contratado')}</b></span>
          </label>
        }
      >
        <div className="arch">
          <div className="arch-col"><h4>{L('Sources', 'Fontes')}</h4>{col('src').map(Box)}</div>
          <div className="arch-arrow"><ChevronRight /></div>
          <div className="arch-col">
            <h4>{L('Databricks platform', 'Plataforma Databricks')}</h4>
            {Box(['lakeflow', NODES.lakeflow])}
            <div className="lake">
              <div className="small bold muted">Lakehouse · retail_media_trade</div>
              <div className="medal">
                <div style={{ background: '#f3e2d3', color: '#8a5a2b' }}>Bronze</div>
                <div style={{ background: '#e8ecf2', color: '#5b6577' }}>Silver</div>
                <div style={{ background: '#fbefc8', color: '#8a6d00' }}>Gold</div>
              </div>
              <div className="small muted">campanhas · campanha_diaria · inventario_midia · acordos_trade · auditoria_execucao · audiencias</div>
            </div>
            {Box(['uc', NODES.uc])}
            {Box(['serving', NODES.serving])}
          </div>
          <div className="arch-arrow"><ChevronRight /></div>
          <div className="arch-col"><h4>{L('Consumption', 'Consumo')}</h4>{col('use').map(Box)}</div>
        </div>
      </Card>

      <div className="grid g-1-2">
        <Card title={n.name} hint={n.sub} right={n.have ? <span className="tag green">{L('Already contracted', 'Já contratado')}</span> : <span className="tag orange">{L('New', 'Novo')}</span>}>
          <div style={{ lineHeight: 1.6, fontSize: 14 }}>{n.desc}</div>
          {n.page && <button className="btn sm" style={{ marginTop: 14 }} onClick={() => go(n.page)}>{L('See in the demo', 'Ver na demo')} <ArrowRight size={14} /></button>}
        </Card>
        <Card tour="roadmap" title={L('Suggested roadmap', 'Roadmap sugerido')} hint={L('Starts with what is already contracted and delivers value in each phase', 'Começa pelo que já está contratado e entrega valor a cada fase')}>
          <div className="grid g3" style={{ gap: 14 }}>
            {PHASES.map((p, i) => (
              <div key={p.n} style={{ borderRadius: 12, padding: 14, background: i === 0 ? 'var(--green-100)' : '#f6f8fc', border: `1px solid ${i === 0 ? '#bfe6d0' : 'var(--line)'}` }}>
                <div className="row between"><span className="bold" style={{ color: i === 0 ? 'var(--green)' : 'var(--blue)' }}>{p.n}</span><span className="small muted">{p.t}</span></div>
                <div className="bold" style={{ marginTop: 6 }}>{p.title}</div>
                <ul style={{ margin: '8px 0 0', paddingLeft: 18, fontSize: 13, lineHeight: 1.6, color: 'var(--ink-2)' }}>
                  {p.items.map((it) => <li key={it}>{it}</li>)}
                </ul>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </>
  );
}
