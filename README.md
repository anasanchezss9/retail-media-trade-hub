# Retail Media & Trade Hub: Genie Agent for retail media and trade marketing

A Databricks demo for a retailer's Retail Media and Trade Marketing team. A **Genie Agent** answers business questions in English or Portuguese (with the SQL shown), and a **Databricks App** adds eight screens: measurement with test and control stores, an audience builder, an AI media planner, trade execution audits, a supplier portal with governance, and a Clean Room.

Language: **English is the default**; use the **EN | PT** switch in the header (`?lang=pt` also works). Portuguese version: [README_pt.md](README_pt.md).

> All data is synthetic. The retailer ("Lumiar"), its stores and its partner are fictional. Supplier and brand names are illustrative.

## What it shows

| Screen | What happens |
|---|---|
| Overview | Media revenue, incremental sales, iROAS and inventory occupancy, with filters and AI insights |
| Campaigns & measurement | Lift from test vs. control stores, with significance, and an AI-drafted supplier report |
| Audiences | Describe an audience in plain language; the filters, size and reach update |
| AI planner | An agent (tools over Unity Catalog data) builds a media mix and a proposal |
| Trade Marketing | Contracted, executed and proven trade budget; photo-based execution audit; promotion simulator |
| Genie | Live Genie Agent with SQL, tables used, follow-up questions and feedback |
| Supplier portal | What a supplier sees, governed by Unity Catalog row filters; Clean Room overlap |
| Architecture | Reference architecture and a three-phase roadmap |

The **Guided demo** button walks through the story step by step with talk-track text.

## Architecture

- **Frontend:** React, Vite, Recharts (`src/`).
- **Backend:** FastAPI on Databricks Apps (`app/app.py`). It serves the build and calls the Genie Conversation API with the app's service principal. The UI language is sent with each question so Genie answers in that language.
- **Genie Agent:** instructions, certified SQL examples and sample questions in `scripts/create_genie.py`.
- **Data:** Unity Catalog tables (10 gold tables) generated from `src/data.js` by `scripts/export_data.mjs` and loaded by `scripts/setup_lakehouse.py`. The app and Genie read the same source, so the numbers match.
- **Offline mode:** `src/genie.js` answers the main questions from the same data when the live Genie is unavailable (English and Portuguese).

## Run it

```bash
npm install

# 1. Data: export the synthetic data and create the schema, volume and tables
node scripts/export_data.mjs /tmp/rm_export
python3 scripts/setup_lakehouse.py --profile <PROFILE> --export /tmp/rm_export \
  --schema <CATALOG>.retail_media_trade --warehouse <WAREHOUSE_ID>

# 2. Genie Agent: prints the space_id
python3 scripts/create_genie.py --profile <PROFILE> --schema <CATALOG>.retail_media_trade --warehouse <WAREHOUSE_ID>

# 3. App: set the space_id in app/app.yaml (GENIE_SPACE_ID), build and deploy
npm run build:app
databricks workspace import-dir app /Workspace/Users/<you>/retail-media-trade-hub -p <PROFILE>
databricks apps deploy retail-media-trade-hub --source-code-path /Workspace/Users/<you>/retail-media-trade-hub -p <PROFILE>

# 4. Service principal permissions (deploy does not do this)
SP=$(databricks apps get retail-media-trade-hub -p <PROFILE> -o json | jq -r .service_principal_client_id)
databricks api patch /api/2.0/permissions/genie/<SPACE_ID> -p <PROFILE> \
  --json "{\"access_control_list\":[{\"service_principal_name\":\"$SP\",\"permission_level\":\"CAN_RUN\"}]}"
# SQL: GRANT USE CATALOG ON CATALOG <CATALOG> TO `<SP>`;
#      GRANT USE SCHEMA, SELECT ON SCHEMA <CATALOG>.retail_media_trade TO `<SP>`;

# Local development: API on 8010 and the Vite dev server with a proxy
npm run api      # in one terminal
npm run dev      # in another
```

## Adapting it to another retailer

The domain lives in three places: `src/data.js` (suppliers, formats, segments, stores), `scripts/create_genie.py` (Genie instructions, examples, questions) and the page texts in `src/`. The Genie bridge, the backend and the deploy pattern do not change. Keep the data in sync: if you change `data.js`, change `export_data.mjs` and the column descriptions in `setup_lakehouse.py` together.

## Limits

- Data is synthetic. Results do not represent real campaigns.
- The Genie chat is live. The planner, audiences, photo audit, Clean Room and portal blocking are simulated to show the design.
- The app calls Genie with its service principal. There is no on-behalf-of-user access or real row filter per supplier in this version.
