import { Database, BookOpenCheck, ShieldCheck, MessageSquareText, ExternalLink } from 'lucide-react';
import { Card } from '../components/ui';
import Genie from '../components/Genie';
import { useGenieMode } from '../genieMode';
import { L } from '../i18n';

const TABLES = () => [
  ['campanhas', L('One row per campaign: supplier, formats, audience, investment, lift and incremental sales', 'Uma linha por campanha: fornecedor, formatos, público, investimento, lift e venda incremental')],
  ['campanha_formato', L('Investment and incremental sales attributed to each media format', 'Investimento e venda incremental atribuídos a cada formato de mídia')],
  ['campanha_diaria', L('Average daily sales per test and control store', 'Venda média por loja teste e controle, dia a dia')],
  ['inventario_midia', L('Sold and total slots by format and week', 'Slots vendidos e totais por formato e semana')],
  ['acordos_trade', L('Trade budget contracted, executed and evidenced by supplier', 'Verba contratada, executada e comprovada por fornecedor')],
  ['auditoria_execucao', L('AI photo-audit results by store and action', 'Resultado da análise de fotos por loja e ação')],
  ['dim_fornecedor', L('Suppliers, brands and categories', 'Fornecedores, marcas e categorias')],
  ['dim_formato', L('Media formats and average CPM', 'Formatos de mídia e CPM médio')],
  ['dim_segmento', L('Final consumer, food service, reseller, business user', 'Consumidor final, transformador, revendedor, utilizador')],
  ['dim_loja', L('313 stores with region and size', '313 lojas com região e porte')],
];
const METRICS = () => [
  ['iROAS', L('incremental sales ÷ realized investment', 'venda incremental ÷ investimento realizado')],
  ['Lift', L('(test store sales − control store sales) ÷ control store sales', '(venda lojas teste − venda lojas controle) ÷ venda lojas controle')],
  [L('New buyer', 'Novo comprador'), L('identified customer with no purchase of the brand in the previous 180 days', 'cliente identificado sem compra da marca nos 180 dias anteriores')],
  [L('Occupancy', 'Ocupação'), L('slots sold ÷ total format slots in the week', 'slots vendidos ÷ slots totais do formato na semana')],
];

export default function GeniePage({ initial }) {
  const { available, host, spaceId } = useGenieMode();
  return (
    <div className="grid g-2-1" style={{ alignItems: 'start' }}>
      <div className="card" style={{ padding: 0, height: 'calc(100vh - 150px)', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <Genie key={initial || 'page'} initial={initial} />
      </div>
      <div className="col" style={{ gap: 20 }}>
        {available && host && (
          <a className="btn" style={{ justifyContent: 'center', textDecoration: 'none' }} href={`${host}/genie/rooms/${spaceId}`} target="_blank" rel="noreferrer">
            <ExternalLink size={15} /> {L('Open this Genie Agent in Genie', 'Abrir este Genie Agent no Genie')}
          </a>
        )}
        <Card title={L('Genie Agent tables', 'Tabelas do Genie Agent')} hint="field_toolbox_catalog.retail_media_trade" right={<Database size={16} color="#8592ad" />}>
          <div className="col" style={{ gap: 8 }}>
            {TABLES().map(([t, d]) => (
              <div key={t} className="small"><span className="source">{t}</span> <span className="muted">{d}</span></div>
            ))}
          </div>
        </Card>
        <Card title={L('Certified metrics', 'Métricas certificadas')} hint={L('The data team defines them once; Genie always uses the same formula', 'O time de dados define uma vez; o Genie usa sempre a mesma fórmula')} right={<BookOpenCheck size={16} color="#8592ad" />}>
          <div className="col" style={{ gap: 8 }}>
            {METRICS().map(([m, d]) => <div key={m} className="small"><b>{m}</b> <span className="muted">= {d}</span></div>)}
          </div>
        </Card>
        <Card title={L('Why you can trust it', 'Por que dá para confiar')} right={<ShieldCheck size={16} color="#8592ad" />}>
          <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13.5, lineHeight: 1.7, color: 'var(--ink-2)' }}>
            <li>{L('Every answer shows the ', 'Todo resultado mostra o ')}<b>{L('generated SQL', 'SQL gerado')}</b>{L(' and the tables used', ' e as tabelas usadas')}</li>
            <li><b>Unity Catalog</b>{L(' permissions also apply to Genie', ' permissões valem também para o Genie')}</li>
            <li>{L('Questions rated 👍/👎 become examples to improve the space', 'Perguntas com 👍/👎 viram exemplos para melhorar o espaço')}</li>
            <li>{L('Instructions define the business vocabulary (loyalty card, food service, shelf, promo island)', 'Instruções com o vocabulário do negócio (cartão fidelidade, food service, ponta, ilha)')}</li>
          </ul>
        </Card>
        <Card title={L('Where Genie shows up', 'Onde o Genie aparece')} right={<MessageSquareText size={16} color="#8592ad" />}>
          <div className="small muted" style={{ lineHeight: 1.6 }}>
            {L(
              'Embedded in this app, in Databricks One for business users, in Microsoft Teams, and via API for the supplier portal.',
              'Embutido neste app, no Databricks One para usuários de negócio, no Microsoft Teams e via API para o portal do fornecedor.',
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
