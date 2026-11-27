# FactoryDesk ERP

Manufacturing ERP that works for any factory, built by **PokitBio** (pokitbio.com).

It ships with 5 **industry demo presets**. Each has its own sample materials, products, recipes, machines, suppliers and customers, plus 6 weeks of transactions:

| Preset key | Industry | Hold stage before sale |
|---|---|---|
| `food` (default) | Food – biscuits & snacks | QC & metal check |
| `plastics` | Plastic products – injection moulding | QC inspection |
| `garments` | Garments – stitching & export unit | Finishing & QC |
| `paints` | Paints & chemicals | Lab testing |
| `construction` | Concrete products – tuff tiles, pavers, kerbs | Curing |

The super admin can switch presets under Settings → Industry demo preset. You can also set `DEFAULT_PRESET` in Render to choose the one loaded on first start.

**Modules:** production batches with recipes (BOM) and automatic material deduction, a QC / hold stage (curing, lab testing, inspection), machines and maintenance, finished goods and raw material stock, purchases, stock adjustments, quotations, sales invoices, dispatch and delivery, customers and statements, customer care tickets, cash and bank, receivables aging, suppliers and payables, expenses, and HR (employees, attendance, leave, advances, payroll with piece-rate wages, payslips). Reports include P&L, production, sales, stock valuation and material usage.

## Stack
- Node.js + Express (`server.js`)
- Neon Postgres. All data is stored in table `app_state` as one JSONB document with version-checked saves, so two users can't overwrite each other's changes.
- Automatic backups go to `app_state_backup` (the last 30 are kept). Settings → Download backup exports JSON.
- Front end: plain HTML/JS in `public/`, no build step.

Sample data is loaded **only when the database is empty**. Restarts and redeploys never delete data. Only the super admin can use "Reset demo data", and a backup is taken first.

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
