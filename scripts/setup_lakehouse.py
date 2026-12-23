"""Cria o schema, sobe os JSON exportados para um Volume e cria as tabelas gold comentadas.

Uso: python3 scripts/setup_lakehouse.py --profile field-toolbox --export /tmp/rm_export \
       --schema field_toolbox_catalog.retail_media_trade --warehouse 9fc569e6e984dcde
"""
import argparse
import pathlib
import time

from databricks.sdk import WorkspaceClient
from databricks.sdk.service.catalog import VolumeType

TABLES = {
    "dim_fornecedor": ("Fornecedores (indústrias) que anunciam no Retail Media do Lumiar, com categoria e marcas.", {
        "id_fornecedor": "Chave do fornecedor", "nome_fornecedor": "Nome da indústria anunciante", "categoria": "Categoria principal do fornecedor",
        "marcas": "Marcas do fornecedor"}),
    "dim_segmento": ("Segmentos de cliente do modelo B2B2C do Lumiar.", {
        "id_segmento": "Chave do segmento: final, transformador, revendedor, utilizador", "segmento_cliente": "Nome do segmento",
        "ticket_medio": "Ticket médio por compra em reais", "participacao_base": "Participação do segmento na base identificada (0 a 1)"}),
    "dim_formato": ("Formatos de mídia vendidos no Retail Media.", {
        "id_formato": "Chave do formato: dooh (telas), ponta, ilha, tabloide, app, crm, radio, offsite", "nome_formato": "Nome do formato",
        "em_loja": "Verdadeiro se o formato é veiculado dentro da loja", "cpm_medio": "Custo médio por mil impressões em reais"}),
    "dim_loja": ("As 313 lojas do Lumiar com região e porte.", {
        "id_loja": "Chave da loja", "nome_loja": "Nome da loja", "id_regiao": "Chave da região", "regiao": "Região da loja",
        "porte": "Porte da loja", "area_vendas_m2": "Área de vendas em m2"}),
    "campanhas": ("Uma linha por campanha de Retail Media em 2026: fornecedor, formatos, público, investimento e resultado medido por lojas teste vs controle.", {
        "id_campanha": "Chave da campanha", "nome_campanha": "Nome da campanha (tema + marca)", "tema": "Tema sazonal: Black Friday, Natal, Copa 2026, Páscoa etc.",
        "id_fornecedor": "Chave do fornecedor", "fornecedor": "Nome do fornecedor anunciante", "marca": "Marca anunciada", "categoria": "Categoria do produto",
        "formatos": "Lista de ids de formato usados", "formatos_nomes": "Lista de nomes de formato usados", "id_segmento": "Chave do segmento-alvo",
        "segmento_cliente": "Segmento de cliente alvo", "regioes": "Regiões onde a campanha rodou", "nacional": "Verdadeiro se rodou nas 313 lojas",
        "qtd_lojas": "Número de lojas expostas", "data_inicio": "Data de início", "data_fim": "Data de fim", "dias": "Duração em dias",
        "status": "Ativa, Finalizada ou Planejada (em 13/11/2026)", "pct_executado": "Percentual do período já executado (0 a 1)",
        "investimento_planejado": "Investimento total contratado em reais", "investimento_realizado": "Investimento já veiculado em reais (receita de mídia do Lumiar)",
        "impressoes": "Impressões entregues", "alcance_clientes": "Clientes identificados únicos alcançados", "venda_base": "Venda esperada sem campanha (lojas controle) em reais",
        "venda_incremental": "Venda incremental atribuída à campanha em reais", "iroas": "Retorno incremental: venda_incremental / investimento_realizado",
        "lift_teste_controle": "Lift: (venda lojas teste - venda lojas controle) / venda lojas controle", "pct_novos_compradores": "Parcela de compradores sem compra da marca nos 180 dias anteriores",
        "efeito_halo": "Aumento de venda na categoria além da marca", "p_valor": "Significância estatística do lift"}),
    "campanha_formato": ("Investimento e venda incremental de cada campanha atribuídos por formato de mídia.", {
        "id_campanha": "Chave da campanha", "id_fornecedor": "Chave do fornecedor", "fornecedor": "Nome do fornecedor", "formato": "Id do formato",
        "nome_formato": "Nome do formato", "status": "Status da campanha", "investimento": "Investimento realizado atribuído ao formato em reais",
        "venda_incremental": "Venda incremental atribuída ao formato em reais"}),
    "campanha_diaria": ("Série diária por campanha: 28 dias antes e o período da campanha, com venda média por loja nas lojas teste e controle.", {
        "id_campanha": "Chave da campanha", "id_fornecedor": "Chave do fornecedor", "dia": "Data", "periodo": "pre_campanha ou campanha",
        "investimento_dia": "Investimento veiculado no dia em reais", "venda_media_loja_teste": "Venda média por loja exposta em reais",
        "venda_media_loja_controle": "Venda média por loja controle em reais"}),
    "inventario_midia": ("Ocupação do inventário de mídia por formato nas próximas 8 semanas.", {
        "semana": "Segunda-feira da semana", "formato": "Id do formato", "nome_formato": "Nome do formato", "slots_totais": "Slots disponíveis na semana",
        "slots_vendidos": "Slots já vendidos", "ocupacao": "slots_vendidos / slots_totais"}),
    "acordos_trade": ("Acordos comerciais de trade marketing por fornecedor em 2026.", {
        "ano": "Ano do acordo", "id_fornecedor": "Chave do fornecedor", "fornecedor": "Nome do fornecedor", "categoria": "Categoria",
        "verba_contratada": "Verba de trade contratada em reais", "verba_executada": "Verba já executada em ações em reais",
        "verba_comprovada": "Verba executada com evidência de execução em reais", "saldo_a_executar": "verba_contratada - verba_executada",
        "compliance_execucao": "Percentual de lojas executando conforme o acordo (0 a 1)", "qtd_acoes": "Número de ações de trade"}),
    "auditoria_execucao": ("Auditorias de execução em loja feitas por IA a partir de fotos dos promotores.", {
        "id_auditoria": "Chave da auditoria", "loja": "Loja auditada", "fornecedor": "Fornecedor", "marca": "Marca", "acao": "Tipo de ação de trade",
        "status_execucao": "Conforme, Parcial ou Não executado", "achado_ia": "Descrição gerada pela IA", "confianca": "Confiança do modelo (0 a 1)",
        "data_auditoria": "Data e hora da auditoria"}),
}

CASTS = {
    "data_inicio": "DATE", "data_fim": "DATE", "dia": "DATE", "semana": "DATE", "data_auditoria": "TIMESTAMP",
}


def run_sql(w, wh, stmt):
    r = w.statement_execution.execute_statement(statement=stmt, warehouse_id=wh, wait_timeout="50s")
    while r.status.state.value in ("PENDING", "RUNNING"):
        time.sleep(2)
        r = w.statement_execution.get_statement(r.statement_id)
    if r.status.state.value != "SUCCEEDED":
        raise RuntimeError(f"{r.status.error.message}\n{stmt[:300]}")
    return r


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--profile", required=True)
    ap.add_argument("--export", required=True)
    ap.add_argument("--schema", required=True)
    ap.add_argument("--warehouse", required=True)
    a = ap.parse_args()
    w = WorkspaceClient(profile=a.profile)
    cat, sch = a.schema.split(".")
    run_sql(w, a.warehouse, f"CREATE SCHEMA IF NOT EXISTS {a.schema} COMMENT 'Demo Retail Media & Trade Marketing (dados fictícios)'")
    try:
        w.volumes.create(catalog_name=cat, schema_name=sch, name="raw", volume_type=VolumeType.MANAGED)
    except Exception as e:
        if "already exists" not in str(e).lower():
            raise
    for f in sorted(pathlib.Path(a.export).glob("*.json")):
        with open(f, "rb") as fh:
            w.files.upload(f"/Volumes/{cat}/{sch}/raw/{f.name}", fh, overwrite=True)
    for t, (comment, cols) in TABLES.items():
        sel = ", ".join(f"CAST({c} AS {CASTS[c]}) AS {c}" if c in CASTS else c for c in cols)
        run_sql(w, a.warehouse, f"""CREATE OR REPLACE TABLE {a.schema}.{t} COMMENT '{comment}' AS
            SELECT {sel} FROM read_files('/Volumes/{cat}/{sch}/raw/{t}.json', format => 'json')""")
        for c, d in cols.items():
            run_sql(w, a.warehouse, f"ALTER TABLE {a.schema}.{t} ALTER COLUMN {c} COMMENT '{d.replace(chr(39), '')}'")
        n = run_sql(w, a.warehouse, f"SELECT COUNT(*) FROM {a.schema}.{t}").result.data_array[0][0]
        print(f"{t}: {n} linhas")


if __name__ == "__main__":
    main()
