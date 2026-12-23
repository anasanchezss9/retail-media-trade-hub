"""Cria (ou atualiza) o Genie Agent "Retail Media & Trade Marketing" sobre as tabelas gold.

Uso: python3 scripts/create_genie.py --profile field-toolbox --schema field_toolbox_catalog.retail_media_trade \
       --warehouse 9fc569e6e984dcde [--space-id <id para atualizar>]
"""
import argparse
import json

from databricks.sdk import WorkspaceClient

TITLE = "Lumiar · Retail Media & Trade Marketing"
DESCRIPTION = (
    "Ask in English or Portuguese about Retail Media campaigns (synthetic data): media revenue, incremental "
    "return (iROAS) by supplier, format and segment, inventory occupancy, trade budgets and in-store execution audits."
)

INSTRUCTIONS = """You are the Retail Media and Trade Marketing analyst for Lumiar Atacarejo, a cash-and-carry retailer. Answer in the language of the question (English or Portuguese); if the question is in English, answer in English. Keep the answer in business language. The underlying data is in Brazilian Portuguese (values, names, categories); keep those values as they are in the SQL.

Business context:
- Lumiar is a cash-and-carry chain with 313 stores. Customers fall into four segments: Consumidor final (final consumer), Transformador (food service: snack bars, restaurants, pizzerias), Revendedor (small grocers) and Utilizador (businesses, schools, churches).
- Retail Media is the sale of media space to suppliers (brands): in-store digital screens, shelf displays, promo islands, flyers, Meu Lumiar App, CRM/WhatsApp via Lumiar Club, Lumiar radio and off-site (Meta/Google).
- The reference date for the data is 13 Nov 2026. "This year" = 2026. "This month" = November 2026.

Definitions (always use these):
- Media revenue = SUM(investimento_realizado) in the campanhas table (what suppliers have already paid for media that ran).
- Incremental sales = SUM(venda_incremental).
- iROAS = SUM(venda_incremental) / SUM(investimento_realizado). Never average iROAS across campaigns.
- Lift = lift_teste_controle (exposed stores vs control stores).
- Planned campaigns have no results yet: exclude status = 'Planejada' from any result calculation.
- For results by media format use the campanha_formato table, which already holds the investment and incremental sales attributed to each format.
- Inventory occupancy = slots_vendidos / slots_totais in inventario_midia. Above 90% counts as "sold out".
- Trade budget balance = verba_contratada - verba_executada.

Formatting:
- Money in Brazilian reais (R$). Use "K", "M" and "B" for large values in English answers, "mil", "mi" and "bi" in Portuguese answers.
- iROAS with one decimal and "x" (e.g. 4.2x). Percentages with one decimal.
- For ranking questions, sort from highest to lowest and limit to 10 rows unless another number is asked.
- End with a short business recommendation when it makes sense."""

EXAMPLES = [
    ("Quais fornecedores mais investiram em retail media em 2026?", """SELECT fornecedor,
       SUM(investimento_realizado) AS receita_midia,
       SUM(venda_incremental) / NULLIF(SUM(investimento_realizado), 0) AS iroas
FROM {s}.campanhas
WHERE status <> 'Planejada' AND YEAR(data_inicio) = 2026
GROUP BY fornecedor
ORDER BY receita_midia DESC
LIMIT 10"""),
    ("Qual o ROAS incremental por formato de mídia?", """SELECT nome_formato,
       SUM(investimento) AS investimento,
       SUM(venda_incremental) AS venda_incremental,
       SUM(venda_incremental) / NULLIF(SUM(investimento), 0) AS iroas
FROM {s}.campanha_formato
WHERE status <> 'Planejada'
GROUP BY nome_formato
ORDER BY iroas DESC"""),
    ("Compare o desempenho por segmento de cliente", """SELECT segmento_cliente,
       COUNT(*) AS campanhas,
       SUM(investimento_realizado) AS receita_midia,
       SUM(venda_incremental) / NULLIF(SUM(investimento_realizado), 0) AS iroas
FROM {s}.campanhas
WHERE status <> 'Planejada'
GROUP BY segmento_cliente
ORDER BY iroas DESC"""),
    ("Qual a ocupação do inventário nas próximas semanas?", """SELECT semana, nome_formato, ocupacao
FROM {s}.inventario_midia
ORDER BY semana, nome_formato"""),
    ("Evolução mensal da receita de mídia", """SELECT date_trunc('month', dia) AS mes,
       SUM(investimento_dia) AS receita_midia
FROM {s}.campanha_diaria
WHERE periodo = 'campanha' AND dia <= DATE'2026-11-13'
GROUP BY 1
ORDER BY 1"""),
    ("Quais fornecedores de Bebidas ainda não anunciaram no App?", """SELECT f.nome_fornecedor,
       COALESCE(SUM(c.investimento_realizado), 0) AS investimento_outros_formatos
FROM {s}.dim_fornecedor f
LEFT JOIN {s}.campanhas c ON c.id_fornecedor = f.id_fornecedor
WHERE f.categoria = 'Bebidas'
GROUP BY f.nome_fornecedor
HAVING COUNT_IF(array_contains(c.formatos, 'app')) = 0"""),
    ("Qual a verba de trade ainda não executada por fornecedor?", """SELECT fornecedor, verba_contratada, verba_executada, saldo_a_executar, compliance_execucao
FROM {s}.acordos_trade
WHERE ano = 2026
ORDER BY saldo_a_executar DESC"""),
    ("Quais lojas tiveram execução de trade não conforme este mês?", """SELECT loja, fornecedor, acao, status_execucao, achado_ia, data_auditoria
FROM {s}.auditoria_execucao
WHERE status_execucao <> 'Conforme' AND data_auditoria >= DATE'2026-11-01'
ORDER BY data_auditoria DESC"""),
]

SAMPLE_QUESTIONS = [
    "Which suppliers invested the most in retail media in 2026?",
    "What is the incremental ROAS by media format?",
    "Which Beverages suppliers have not advertised on the App yet?",
    "What is the inventory occupancy for the next weeks?",
    "How much did the 2026 World Cup generate in incremental sales?",
    "Which stores had non-compliant trade execution this month?",
]

TABLES = ["acordos_trade", "auditoria_execucao", "campanha_diaria", "campanha_formato", "campanhas",
          "dim_formato", "dim_fornecedor", "dim_loja", "dim_segmento", "inventario_midia"]


def hid(prefix, i):
    return f"{prefix:08x}{i:024x}"


def build(schema):
    lines = lambda s: s.splitlines(keepends=True)
    return {
        "version": 2,
        "config": {"sample_questions": [{"id": hid(1, i + 1), "question": [q]} for i, q in enumerate(SAMPLE_QUESTIONS)]},
        "data_sources": {"tables": [{"identifier": f"{schema}.{t}"} for t in sorted(TABLES)]},
        "instructions": {
            "text_instructions": [{"id": hid(2, 1), "content": lines(INSTRUCTIONS)}],
            "example_question_sqls": [
                {"id": hid(3, i + 1), "question": [q], "sql": lines(sql.format(s=schema))} for i, (q, sql) in enumerate(EXAMPLES)
            ],
        },
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--profile", required=True)
    ap.add_argument("--schema", required=True)
    ap.add_argument("--warehouse", required=True)
    ap.add_argument("--space-id")
    a = ap.parse_args()
    w = WorkspaceClient(profile=a.profile)
    body = {"title": TITLE, "description": DESCRIPTION, "warehouse_id": a.warehouse, "serialized_space": json.dumps(build(a.schema))}
    if a.space_id:
        r = w.api_client.do("PATCH", f"/api/2.0/genie/spaces/{a.space_id}", body=body)
    else:
        r = w.api_client.do("POST", "/api/2.0/genie/spaces", body=body)
    print(json.dumps({k: r.get(k) for k in ("space_id", "title", "warehouse_id")}, ensure_ascii=False))


if __name__ == "__main__":
    main()
