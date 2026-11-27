# FactoryDesk ERP

Manufacturing ERP that works for any factory, built by **PokitBio** (pokitbio.com).

It includes **14 industry demos**. Each one is a complete sample factory with its own materials, products, recipes, machines, suppliers, customers and 6 weeks of transactions.

Tuff tiles & pavers · Concrete blocks & bricks · Food (biscuits & snacks) · Mineral water & beverages · Edible oil & ghee · Flour mill · Plastic products · Garments · Textile weaving · Paints & chemicals · Soap & detergents · Furniture & woodwork · Steel & metal products · Corrugated packaging

**How the demo works:** the visitor picks their industry on the login screen, and can switch later from the top bar. **Every industry stores its data separately** (table `industry_state`), so a food prospect and a tiles prospect never see each other's entries. An industry's sample data is created the first time someone opens it.

**For a real client:** set `INDUSTRY_LOCK` to one key (e.g. `tufftiles`, `food`, `steel`). The picker and switcher disappear, and the client works in that one industry only.

Industry keys: `tufftiles, blocks, food, beverages, edibleoil, flourmill, plastics, garments, textile, paints, soap, furniture, steel, packaging`

**Modules:** production batches with recipes (BOM) and automatic material deduction, a QC / hold stage (curing, lab testing, inspection), machines and maintenance, finished goods and raw material stock, purchases, stock adjustments, quotations, sales invoices, dispatch and delivery, customers and statements, customer care tickets, cash and bank, receivables aging, suppliers and payables, expenses, and HR (employees, attendance, leave, advances, payroll with piece-rate wages, payslips). Reports include P&L, production, sales, stock valuation and material usage.

## Stack
- Node.js + Express (`server.js`)
- Neon Postgres. Each industry is one JSONB document in `industry_state`, saved with version checks so two users can't overwrite each other. Data from the older single-document table `app_state` is copied across automatically and never deleted.
- Automatic backups go to `app_state_backup` (the last 30 are kept). Settings → Download backup exports JSON.
- Front end: plain HTML/JS in `public/`, no build step.

Sample data is loaded **only when the database is empty**. Restarts and redeploys never delete data. Only the super admin can reset an industry back to sample data, and a backup is taken first. Other industries are not affected.

## Logins
| Role | Username env | Password env |
|---|---|---|
| Super admin (PokitBio) | `SUPER_USER` (default `pokitbio`) | `SUPER_PASS` |
| Client admin | `ADMIN_USER` (default `admin`) | `ADMIN_PASS` |

Set `SHOW_DEMO_LOGIN=true` to show the admin login on the sign-in page, which is handy for demos. Set it to `false` for a real client.

## Deploy
1. **Neon:** create a project, then copy the connection string (`postgresql://…?sslmode=require`).
2. **GitHub:** create a new repo (e.g. `factorydesk-erp`) and upload all files in this folder. Do not upload `node_modules`.
3. **Render:** New → Blueprint → pick the repo (it reads `render.yaml`). Fill in `DATABASE_URL`, `SUPER_PASS` and `ADMIN_PASS`, then Apply.
   Alternatively, use New → Web Service with build command `npm install`, start command `npm start`, and the same env vars, plus `TZ=Asia/Karachi` and a random `SESSION_SECRET`.
4. Open the URL. The first start creates the tables and loads sample data.

## Local
```
npm install
DATABASE_URL=postgresql://... npm start   # or leave DATABASE_URL empty for in-memory mode
```
