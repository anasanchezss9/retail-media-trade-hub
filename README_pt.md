# Retail Media & Trade Hub: Genie Agent para mídia e trade do varejo

Demo Databricks para o time de Retail Media e Trade Marketing de um varejista. Um **Genie Agent** responde perguntas de negócio em inglês ou português (com o SQL à vista), e um **Databricks App** traz oito telas: mensuração com lojas teste e controle, construtor de audiências, planejador de mídia com IA, auditoria de execução de trade, portal do fornecedor com governança e Clean Room.

Idioma: o padrão é **inglês**; use o seletor **EN | PT** no topo (`?lang=pt` também funciona). Versão principal em inglês: [README.md](README.md).

> Todos os dados são sintéticos. O varejista ("Lumiar"), as lojas e o parceiro são fictícios. Nomes de fornecedores e marcas são ilustrativos.

## O que mostra

| Tela | O que acontece |
|---|---|
| Visão geral | Receita de mídia, vendas incrementais, iROAS e ocupação do inventário, com filtros e insights de IA |
| Campanhas e mensuração | Lift de lojas teste vs. controle, com significância, e relatório para o fornecedor redigido pela IA |
| Audiências | Descreva o público em linguagem natural; filtros, tamanho e alcance se atualizam |
| Planejador com IA | Um agente (ferramentas sobre dados do Unity Catalog) monta o mix de mídia e a proposta |
| Trade Marketing | Verba contratada, executada e comprovada; auditoria de execução por foto; simulador de promoção |
| Genie | Genie Agent ao vivo com SQL, tabelas usadas, perguntas de continuação e feedback |
| Portal do fornecedor | O que a indústria vê, com governança por row filter do Unity Catalog; sobreposição no Clean Room |
| Arquitetura | Arquitetura de referência e roadmap em três fases |

O botão **Demo guiada** conduz a história passo a passo, com a fala de cada passo.

## Arquitetura

- **Frontend:** React, Vite, Recharts (`src/`).
- **Backend:** FastAPI no Databricks Apps (`app/app.py`). Serve o build e chama a Conversation API do Genie com o service principal do app. O idioma da interface vai junto com cada pergunta, então o Genie responde nele.
- **Genie Agent:** instruções, exemplos de SQL certificados e perguntas sugeridas em `scripts/create_genie.py`.
- **Dados:** tabelas do Unity Catalog (10 tabelas ouro) geradas por `src/data.js` com `scripts/export_data.mjs` e carregadas por `scripts/setup_lakehouse.py`. App e Genie leem a mesma fonte, então os números batem.
- **Modo offline:** `src/genie.js` responde as perguntas principais com os mesmos dados quando o Genie ao vivo não está disponível (em inglês e português).

## Como rodar

Os comandos são os mesmos do README principal (em inglês), na seção "Run it".

## Adaptar para outro varejista

O domínio está em três lugares: `src/data.js` (fornecedores, formatos, segmentos, lojas), `scripts/create_genie.py` (instruções, exemplos e perguntas do Genie) e os textos das telas em `src/`. A ponte com o Genie, o backend e o padrão de deploy não mudam. Mantenha os dados sincronizados: ao mudar `data.js`, mude `export_data.mjs` e as descrições de colunas em `setup_lakehouse.py` juntos.

## Limites

- Dados sintéticos. Os resultados não representam campanhas reais.
- O chat do Genie é ao vivo. Planejador, audiências, auditoria por foto, Clean Room e o bloqueio do portal são simulados para mostrar o desenho da solução.
- O app chama o Genie com o service principal. Não há acesso on-behalf-of-user nem row filter real por fornecedor nesta versão.
