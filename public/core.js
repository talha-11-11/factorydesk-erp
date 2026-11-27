/* ===== FactoryDesk ERP — core data, actions, seed ===== */
const LS_KEY = 'factorydesk_erp_demo_v1';
let S = null;

/* ---------- helpers ---------- */
const pad = n => String(n).padStart(2, '0');
function isoDate(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
function todayISO() { return isoDate(new Date()); }
function addDays(iso, n) { const d = new Date(iso + 'T00:00:00'); d.setDate(d.getDate() + n); return isoDate(d); }
function daysBetween(a, b) { return Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 86400000); }
function monthOf(iso) { return iso.slice(0, 7); }
function r2(n) { return Math.round(n * 100) / 100; }
function rs(n) { n = Math.round(n || 0); return (n < 0 ? '-' : '') + 'Rs ' + Math.abs(n).toLocaleString('en-PK'); }
function num(n, d = 0) { return (+n || 0).toLocaleString('en-PK', { maximumFractionDigits: d, minimumFractionDigits: 0 }); }
function nextId(prefix) { S.seq[prefix] = (S.seq[prefix] || 1000) + 1; return prefix + '-' + S.seq[prefix]; }
const byId = (arr, id) => arr.find(x => x.id === id);
const mat = id => byId(S.materials, id) || { name: id, unit: '', stock: 0, avg: 0 };
const prod = id => byId(S.products, id);
const cust = id => byId(S.customers, id);
const supp = id => byId(S.suppliers, id);
const emp = id => byId(S.employees, id);
const acctName = id => (byId(S.accounts, id) || {}).name || id;

function txn(date, acct, dir, amt, cat, desc, ref) {
  if (!amt) return;
  S.txns.push({ id: nextId('TX'), date, acct, dir, amt: r2(amt), cat, desc, ref: ref || '' });
}
function acctBalance(id, upto) {
  let b = 0;
  for (const t of S.txns) if (t.acct === id && (!upto || t.date <= upto)) b += t.dir === 'in' ? t.amt : -t.amt;
  return b;
}

/* ---------- industry presets ----------
 * material: id, name, unit, avg (Rs/unit), reorder, open (opening stock), buy (reorder qty), sup (supplier id)
 * product:  id, name, unit (sale unit), su (stock unit), per (stock units per sale unit), labour (Rs per 1000 stock units),
 *           markup (price over cost), hold (days in QC / curing), batch [min,max] stock units, order [min,max] sale units, open (opening stock), min (min stock)
 * recipe:   material qty per 1000 stock units
 */
const PRESETS = {
  construction: {
    label: 'Concrete products – tuff tiles, pavers, kerbs',
    company: 'Al-Madina Tuff Tiles & Pavers', holdLabel: 'Curing', rejectLabel: 'Broken',
    materials: [
      ['CEM', 'Cement (OPC)', 'bag', 1450, 200, 900, 600, 'S01'], ['SND', 'Chenab Sand', 'cft', 62, 600, 2500, 2000, 'S02'],
      ['CRS', 'Crush / Bajri', 'cft', 112, 800, 3500, 2800, 'S03'], ['DST', 'Stone Dust', 'cft', 48, 300, 900, 800, 'S03'],
      ['PRD', 'Pigment – Red Oxide', 'kg', 580, 60, 150, 100, 'S04'], ['PYL', 'Pigment – Yellow Oxide', 'kg', 640, 40, 120, 80, 'S04'],
      ['PBK', 'Pigment – Black Oxide', 'kg', 690, 40, 120, 80, 'S04'], ['PLS', 'Plasticizer / Admixture', 'ltr', 450, 50, 180, 120, 'S04'],
      ['OIL', 'Mould Release Oil', 'ltr', 380, 30, 90, 60, 'S04'],
    ],
    products: [
      ['P1', 'Zig-Zag Tile 60mm – Grey', 'sq ft', 'pcs', 3.67, 1800, 0.3, 7, [3000, 5500], [400, 2600], 26000, 8000],
      ['P2', 'Zig-Zag Tile 60mm – Red', 'sq ft', 'pcs', 3.67, 1800, 0.32, 7, [3000, 5500], [400, 2000], 14000, 6000],
      ['P3', 'Hexagon Tile 60mm – Yellow', 'sq ft', 'pcs', 3.4, 1900, 0.32, 7, [3000, 5000], [400, 2000], 11000, 5000],
      ['P4', 'I-Shape Paver 80mm – Grey', 'sq ft', 'pcs', 3.9, 2100, 0.3, 7, [3000, 5000], [400, 2600], 12000, 5000],
      ['P5', 'Square Tile 8"×8" – Black', 'sq ft', 'pcs', 2.25, 1700, 0.35, 7, [2500, 4000], [300, 1500], 6000, 3000],
      ['P6', 'Kerb Stone 18"×12"×6"', 'pcs', 'pcs', 1, 9000, 1.2, 7, [180, 260], [40, 160], 900, 400],
    ],
    recipes: {
      P1: { CEM: 10, SND: 25, CRS: 35, DST: 8, PLS: 2, OIL: 1 }, P2: { CEM: 10, SND: 25, CRS: 35, DST: 8, PRD: 4, PLS: 2, OIL: 1 },
      P3: { CEM: 10.5, SND: 26, CRS: 36, DST: 8, PYL: 4, PLS: 2, OIL: 1 }, P4: { CEM: 13, SND: 32, CRS: 46, DST: 10, PLS: 2.5, OIL: 1.2 },
      P5: { CEM: 13, SND: 30, CRS: 40, DST: 10, PBK: 5, PLS: 2.5, OIL: 1.2 }, P6: { CEM: 72, SND: 160, CRS: 260, DST: 40, PLS: 12, OIL: 4 },
    },
    machines: [['Hydraulic Press HP-1', 'Hydraulic press', 6000], ['Vibro Table VT-1', 'Vibro table', 3500], ['Vibro Table VT-2', 'Vibro table', 3500], ['Pan Mixer PM-1', 'Mixer', 0]],
    maint: ['Hydraulic oil change & seal check', 'Vibration motor bearing replaced', 'Mixer blades & liner plates replaced', 'Mould cleaning & greasing', 'Changed mould to I-Shape 80mm'],
    suppliers: [['S01', 'Ali Traders – Cement Dealer', 'Cement'], ['S02', 'Chenab Sand Supply', 'Sand'], ['S03', 'Sargodha Crush Plant', 'Crush, stone dust'], ['S04', 'Lahore Chemicals & Pigments', 'Pigments, admixtures, oil']],
    customers: [['Al-Noor Builders', 'Builder'], ['Khan Construction Co.', 'Contractor'], ['Madina Town Housing Society', 'Housing society'], ['Haji Rafiq Contractor', 'Contractor'], ['Sohail & Sons Developers', 'Builder'], ['Tehsil Municipal Admin (TMA)', 'Government'], ['Ghulam Rasool (Chak 208)', 'Retail'], ['Walk-in Customer', 'Retail'], ['Green Valley Farmhouses', 'Builder']],
    sites: ['Block C road work', 'Main boulevard', 'Phase 2 streets', 'Farmhouse driveway', 'Mosque courtyard', 'Park walkways'],
    tickets: [['Damaged on delivery', 'Around 300 pcs found cracked on unloading at site.'], ['Quality / colour issue', 'Shade of red tiles lighter than previous lot.'], ['Late delivery', 'Truck arrived 1 day late; labour at site was idle.'], ['Quantity short', 'Site count shows ~150 pcs short.']],
  },
  food: {
    label: 'Food – biscuits & snacks',
    company: 'Crispy Bites Foods (Pvt) Ltd', holdLabel: 'QC & metal check', rejectLabel: 'Rejected',
    materials: [
      ['FLR', 'Wheat Flour (Maida)', 'kg', 128, 3000, 9000, 8000, 'S01'], ['SGR', 'Sugar', 'kg', 150, 1500, 4000, 4000, 'S01'],
      ['GHE', 'Vegetable Ghee / Shortening', 'kg', 520, 800, 2500, 2000, 'S02'], ['MLK', 'Milk Powder', 'kg', 1150, 150, 400, 300, 'S02'],
      ['COC', 'Cocoa Powder', 'kg', 1900, 80, 250, 200, 'S02'], ['SPC', 'Salt & Spices Mix', 'kg', 420, 150, 500, 400, 'S02'],
      ['FLV', 'Flavours & Leavening', 'kg', 2600, 40, 120, 100, 'S03'], ['FLM', 'Printed Wrapper Film', 'kg', 640, 400, 1200, 1000, 'S04'],
      ['CTN', 'Corrugated Cartons', 'pcs', 46, 3000, 9000, 8000, 'S04'],
    ],
    products: [
      ['P1', 'Milky Biscuits 50g', 'carton', 'packs', 24, 600, 0.22, 1, [18000, 30000], [80, 400], 120000, 50000],
      ['P2', 'Chocolate Cream Biscuits 60g', 'carton', 'packs', 24, 700, 0.25, 1, [15000, 25000], [60, 300], 90000, 40000],
      ['P3', 'Salted Crackers 40g', 'carton', 'packs', 36, 550, 0.22, 1, [18000, 28000], [50, 250], 100000, 40000],
      ['P4', 'Nimko Mix 100g', 'carton', 'packs', 24, 800, 0.28, 1, [8000, 14000], [40, 200], 50000, 20000],
      ['P5', 'Family Rusk 200g', 'carton', 'packs', 12, 900, 0.25, 1, [5000, 9000], [30, 150], 30000, 12000],
    ],
    recipes: {
      P1: { FLR: 30, SGR: 10, GHE: 7, MLK: 1, FLV: 0.2, FLM: 1.5, CTN: 41.7 }, P2: { FLR: 30, SGR: 14, GHE: 9, COC: 2.2, FLV: 0.3, FLM: 1.7, CTN: 41.7 },
      P3: { FLR: 28, GHE: 6, SPC: 1, FLV: 0.15, FLM: 1.3, CTN: 27.8 }, P4: { FLR: 45, GHE: 30, SPC: 8, FLM: 2.4, CTN: 41.7 },
      P5: { FLR: 130, SGR: 30, GHE: 18, MLK: 3, FLV: 0.4, FLM: 4, CTN: 83.3 },
    },
    machines: [['Dough Mixer DM-1', 'Mixer', 0], ['Tunnel Oven Line L-1', 'Baking line', 30000], ['Tunnel Oven Line L-2', 'Baking line', 25000], ['Flow-wrap Packing PK-1', 'Packing', 40000]],
    maint: ['Oven burner cleaning & gas valve check', 'Conveyor belt replaced on L-2', 'Mixer gearbox oil change', 'Packing jaw heater replaced', 'Product changeover & line sanitation'],
    suppliers: [['S01', 'Lyallpur Flour & Sugar Traders', 'Flour, sugar'], ['S02', 'Punjab Dairy & Edible Oils', 'Ghee, milk powder, cocoa, spices'], ['S03', 'FoodTech Ingredients', 'Flavours, leavening'], ['S04', 'PackPro Packaging', 'Wrapper film, cartons']],
    customers: [['Al-Rehman Distributors', 'Distributor'], ['City Cash & Carry', 'Wholesaler'], ['Faisal General Store Chain', 'Retail chain'], ['Jhang Bazaar Wholesale', 'Wholesaler'], ['Sargodha Distribution Co.', 'Distributor'], ['School Canteens Contract', 'Corporate'], ['Ghulam Rasool Kiryana', 'Retail'], ['Walk-in Customer', 'Retail'], ['Metro Mart Superstores', 'Retail chain']],
    sites: ['Main warehouse', 'D-Ground branch', 'Satiana Road outlet', 'Jhang depot', 'Head office'],
    tickets: [['Damaged on delivery', '12 cartons crushed in transit; packs broken.'], ['Quality / taste issue', 'Customer reports biscuits soft – possible moisture in one lot.'], ['Late delivery', 'Order reached 1 day late; shop ran out of stock.'], ['Quantity short', 'Distributor count shows 5 cartons short.']],
  },
  plastics: {
    label: 'Plastic products – injection moulding',
    company: 'Star Plast Industries', holdLabel: 'QC inspection', rejectLabel: 'Rejected',
    materials: [
      ['PP', 'PP Granules (Polypropylene)', 'kg', 395, 3000, 9000, 8000, 'S01'], ['HD', 'HDPE Granules', 'kg', 410, 2000, 6000, 5000, 'S01'],
      ['RG', 'Regrind (own scrap)', 'kg', 180, 500, 1500, 1000, 'S02'], ['MBR', 'Masterbatch – Red', 'kg', 950, 80, 250, 200, 'S03'],
      ['MBB', 'Masterbatch – Blue', 'kg', 980, 80, 250, 200, 'S03'], ['MBW', 'Masterbatch – White', 'kg', 870, 80, 250, 200, 'S03'],
      ['UV', 'UV Stabiliser', 'kg', 1600, 30, 90, 60, 'S03'], ['HND', 'Steel Bucket Handles', 'pcs', 14, 2000, 6000, 6000, 'S04'],
      ['PLB', 'Poly Bags & Labels', 'pcs', 4, 5000, 15000, 12000, 'S04'],
    ],
    products: [
      ['P1', 'Plastic Chair (armless)', 'pcs', 'pcs', 1, 9000, 0.25, 0, [600, 1000], [40, 250], 3000, 1200],
      ['P2', 'Bucket 20 Litre', 'pcs', 'pcs', 1, 5000, 0.28, 0, [1500, 2500], [60, 400], 6000, 2000],
      ['P3', 'Fruit Crate (heavy)', 'pcs', 'pcs', 1, 7000, 0.25, 0, [700, 1200], [50, 300], 2500, 1000],
      ['P4', 'Water Jug 3 Litre', 'dozen', 'pcs', 12, 2500, 0.3, 0, [2500, 4000], [10, 60], 8000, 3000],
      ['P5', 'Storage Box 50 Litre', 'pcs', 'pcs', 1, 8000, 0.3, 0, [500, 900], [30, 150], 1500, 600],
    ],
    recipes: {
      P1: { PP: 2450, RG: 150, MBW: 40, UV: 6, PLB: 1000 }, P2: { PP: 900, RG: 80, MBB: 18, HND: 1000, PLB: 1000 },
      P3: { HD: 1650, RG: 120, MBB: 30, UV: 5 }, P4: { PP: 210, MBR: 4, PLB: 1000 }, P5: { PP: 1550, RG: 90, MBW: 25, PLB: 1000 },
    },
    machines: [['Injection Moulding IM-1 (450T)', 'Injection moulding', 1000], ['Injection Moulding IM-2 (300T)', 'Injection moulding', 2500], ['Injection Moulding IM-3 (250T)', 'Injection moulding', 4000], ['Grinder & Chiller', 'Auxiliary', 0]],
    maint: ['Hydraulic oil & filter change on IM-1', 'Heater band replaced on barrel zone 3', 'Chiller gas refill', 'Mould cleaning & ejector pin greasing', 'Mould changed to chair die'],
    suppliers: [['S01', 'Karachi Polymer Traders', 'PP & HDPE granules'], ['S02', 'Local Scrap Recyclers', 'Regrind'], ['S03', 'ColorMix Masterbatch', 'Masterbatch, additives'], ['S04', 'Faisalabad Hardware & Packaging', 'Handles, poly bags, labels']],
    customers: [['Al-Hamd Crockery Wholesale', 'Wholesaler'], ['Khan Plastic House', 'Retail'], ['Sabzi Mandi Traders Union', 'Wholesaler'], ['Marquee & Events Co.', 'Corporate'], ['Sargodha Distribution Co.', 'Distributor'], ['Govt. Schools Supply', 'Government'], ['Ghulam Rasool Store', 'Retail'], ['Walk-in Customer', 'Retail'], ['Home Needs Superstore', 'Retail chain']],
    sites: ['Main shop', 'Mandi warehouse', 'Event venue', 'Depot', 'School district office'],
    tickets: [['Damaged on delivery', '18 chairs cracked during loading.'], ['Quality / colour issue', 'Bucket colour lighter than sample.'], ['Late delivery', 'Delivery delayed by one day.'], ['Quantity short', 'Two dozen jugs short in delivery.']],
  },
  garments: {
    label: 'Garments – stitching & export unit',
    company: 'Lyallpur Apparel Works', holdLabel: 'Finishing & QC', rejectLabel: 'Rejected',
    materials: [
      ['FAB', 'Cotton Fabric (shirting)', 'meter', 520, 3000, 9000, 8000, 'S01'], ['JRS', 'Jersey Knit Fabric', 'kg', 1250, 600, 1800, 1500, 'S01'],
      ['DNM', 'Twill / Chino Fabric', 'meter', 680, 2000, 6000, 5000, 'S01'], ['THR', 'Sewing Thread', 'cone', 260, 300, 900, 800, 'S02'],
      ['BTN', 'Buttons', 'gross', 180, 150, 450, 400, 'S02'], ['ZIP', 'Zippers', 'pcs', 22, 1500, 4500, 4000, 'S02'],
      ['INT', 'Interlining', 'meter', 140, 800, 2400, 2000, 'S02'], ['LBL', 'Labels & Hang Tags', 'pcs', 6, 8000, 24000, 20000, 'S03'],
      ['PKG', 'Poly Bags & Cartons', 'set', 12, 8000, 24000, 20000, 'S03'],
    ],
    products: [
      ['P1', "Men's Formal Shirt", 'dozen', 'pcs', 12, 85000, 0.3, 2, [600, 1100], [10, 80], 3000, 1200],
      ['P2', 'Polo T-Shirt', 'dozen', 'pcs', 12, 60000, 0.3, 2, [800, 1400], [10, 100], 4000, 1500],
      ['P3', 'Chino Trousers', 'dozen', 'pcs', 12, 95000, 0.3, 2, [500, 900], [8, 60], 2500, 1000],
      ['P4', 'Kids Tracksuit', 'dozen', 'pcs', 12, 110000, 0.32, 2, [400, 700], [5, 40], 1500, 600],
    ],
    recipes: {
      P1: { FAB: 1650, THR: 12, BTN: 70, INT: 250, LBL: 2000, PKG: 1000 }, P2: { JRS: 280, THR: 9, BTN: 21, LBL: 2000, PKG: 1000 },
      P3: { DNM: 1300, THR: 14, BTN: 7, ZIP: 1000, LBL: 2000, PKG: 1000 }, P4: { JRS: 520, THR: 16, ZIP: 2000, LBL: 2000, PKG: 1000 },
    },
    machines: [['Cutting Section CT-1', 'Cutting', 2000], ['Stitching Line A', 'Stitching line', 1200], ['Stitching Line B', 'Stitching line', 1000], ['Press & Packing', 'Finishing', 0]],
    maint: ['Overlock machines servicing (line A)', 'Steam boiler descaling', 'Cutting machine blade replaced', 'Needle & hook replacement round', 'Line changeover to polo shirts'],
    suppliers: [['S01', 'Faisalabad Textile Mills Outlet', 'Fabrics'], ['S02', 'Lahore Trims & Accessories', 'Thread, buttons, zippers, interlining'], ['S03', 'PrintPak Labels & Packaging', 'Labels, tags, poly bags, cartons'], ['S04', 'General Store Supplies', 'Misc. consumables']],
    customers: [['Bareeze Style Retail (local)', 'Retail chain'], ['Anarkali Wholesale Cloth House', 'Wholesaler'], ['UK Buying House – Northline', 'Export buyer'], ['School Uniform Contract', 'Corporate'], ['Sargodha Distribution Co.', 'Distributor'], ['Police Uniform Tender', 'Government'], ['Ghulam Rasool Garments', 'Retail'], ['Walk-in Customer', 'Retail'], ['Online Store – StyleHub', 'Retail chain']],
    sites: ['Main warehouse', 'Export consignment', 'Liberty outlet', 'School office', 'Online fulfilment'],
    tickets: [['Damaged on delivery', 'One carton wet; 24 shirts stained.'], ['Quality / size issue', 'Size L chest measurement smaller than spec.'], ['Late delivery', 'Shipment one day late for buyer inspection.'], ['Quantity short', 'Two dozen polo shirts short against packing list.']],
  },
  paints: {
    label: 'Paints & chemicals',
    company: 'ColorKing Paints & Coatings', holdLabel: 'Lab testing', rejectLabel: 'Off-spec',
    materials: [
      ['TIO', 'Titanium Dioxide (TiO2)', 'kg', 920, 1500, 4500, 4000, 'S01'], ['CAL', 'Calcium Carbonate', 'kg', 42, 6000, 18000, 15000, 'S02'],
      ['EMU', 'Acrylic Emulsion / Binder', 'kg', 460, 3000, 9000, 8000, 'S01'], ['ALK', 'Alkyd Resin', 'kg', 640, 1200, 3600, 3000, 'S01'],
      ['SOL', 'Mineral Turpentine (solvent)', 'ltr', 330, 1500, 4500, 4000, 'S03'], ['PIG', 'Colour Pigments', 'kg', 1450, 200, 600, 500, 'S01'],
      ['ADD', 'Additives (dispersant, thickener)', 'kg', 850, 150, 450, 400, 'S03'], ['TNG', 'Tins – 1 Gallon', 'pcs', 185, 3000, 9000, 8000, 'S04'],
      ['TNL', 'Tins – 1 Litre', 'pcs', 72, 3000, 9000, 8000, 'S04'],
    ],
    products: [
      ['P1', 'Plastic Emulsion White – 1 Gallon', 'tin', 'tins', 1, 6000, 0.3, 2, [700, 1300], [30, 200], 3000, 1200],
      ['P2', 'Weather Coat Exterior – 1 Gallon', 'tin', 'tins', 1, 6500, 0.33, 2, [500, 900], [20, 120], 2000, 800],
      ['P3', 'Gloss Enamel – 1 Litre', 'carton', 'tins', 12, 3500, 0.3, 2, [1500, 2500], [5, 40], 4800, 1800],
      ['P4', 'Distemper – 1 Gallon', 'tin', 'tins', 1, 5000, 0.28, 2, [800, 1400], [40, 250], 3500, 1400],
    ],
    recipes: {
      P1: { TIO: 600, CAL: 1500, EMU: 1100, ADD: 60, TNG: 1000 }, P2: { TIO: 750, CAL: 1100, EMU: 1500, PIG: 40, ADD: 70, TNG: 1000 },
      P3: { TIO: 180, ALK: 450, SOL: 250, PIG: 25, ADD: 12, TNL: 1000 }, P4: { TIO: 150, CAL: 3200, EMU: 350, ADD: 40, TNG: 1000 },
    },
    machines: [['High-speed Disperser D-1', 'Disperser', 1500], ['High-speed Disperser D-2', 'Disperser', 1200], ['Bead Mill BM-1', 'Mill', 2500], ['Filling & Sealing Line F-1', 'Filling', 0]],
    maint: ['Disperser blade & seal replaced', 'Bead mill media top-up', 'Filling nozzle calibration', 'Tank cleaning between colours', 'Changeover to weather coat'],
    suppliers: [['S01', 'Karachi Chemical Importers', 'TiO2, resins, emulsion, pigments'], ['S02', 'Punjab Minerals', 'Calcium carbonate'], ['S03', 'ChemSol Traders', 'Solvents, additives'], ['S04', 'MetalPack Tins', 'Tins & lids']],
    customers: [['Al-Noor Paint House', 'Dealer'], ['Khan Hardware Store', 'Retail'], ['Madina Builders', 'Contractor'], ['Haji Rafiq Paint Contractor', 'Contractor'], ['Sargodha Distribution Co.', 'Distributor'], ['Housing Authority Project', 'Government'], ['Ghulam Rasool Hardware', 'Retail'], ['Walk-in Customer', 'Retail'], ['DIY Home Centre', 'Retail chain']],
    sites: ['Shop', 'Project site – Block A', 'Warehouse', 'Housing scheme', 'Dealer depot'],
    tickets: [['Damaged on delivery', '8 tins dented and leaking on arrival.'], ['Quality / shade issue', 'Shade does not match the shade card.'], ['Late delivery', 'Delivery reached a day late; painters were idle.'], ['Quantity short', '1 carton enamel short against invoice.']],
  },
};

/* ---------- base master data ---------- */
function roundRate(v) { return v < 50 ? Math.round(v * 2) / 2 : v < 500 ? Math.round(v) : v < 5000 ? Math.round(v / 5) * 5 : Math.round(v / 10) * 10; }
function baseState(presetKey) {
  const P = PRESETS[presetKey] || PRESETS.food;
  const st = {
    seq: {},
    preset: PRESETS[presetKey] ? presetKey : 'food',
    settings: { company: P.company, address: 'Plot 14, Sargodha Road Industrial Area, Faisalabad', phone: '0300-1234567', ntn: '1234567-8', holdLabel: P.holdLabel, rejectLabel: P.rejectLabel, industry: P.label },
    accounts: [{ id: 'CASH', name: 'Cash in Hand' }, { id: 'MZN', name: 'Meezan Bank' }, { id: 'JZC', name: 'JazzCash' }],
    materials: P.materials.map(m => ({ id: m[0], name: m[1], unit: m[2], stock: 0, reorder: m[4], avg: m[3], base: m[3], open: m[5], buy: m[6], sup: m[7] })),
    products: P.products.map(p => ({ id: p[0], name: p[1], unit: p[2], su: p[3], pcsPerUnit: p[4], labour: p[5], markup: p[6], holdDays: p[7], batch: p[8], order: p[9], open: p[10], minStock: p[11], rate: 0, curing: 0, ready: 0, avgCost: 0 })),
    recipes: JSON.parse(JSON.stringify(P.recipes)),
    machines: P.machines.map((m, i) => ({ id: 'M' + (i + 1), name: m[0], type: m[1], capacity: m[2], status: 'Running', lastService: '' })),
    vehicles: ['Loader Truck LES-4521', 'Mazda FDA-2231', 'Suzuki Pickup FSD-887', 'Customer own vehicle'],
    departments: ['Production', 'Stores', 'Warehouse & Dispatch', 'Maintenance', 'Quality Control', 'Admin', 'Accounts', 'Sales', 'Security'],
    employees: [
      { id: 'E01', name: 'Kamran Saeed', dept: 'Production', role: 'Production Manager', pay: 'Monthly', salary: 75000, join: '2022-03-01', phone: '0301-5550101', status: 'Active' },
      { id: 'E02', name: 'Bilal Ahmed', dept: 'Accounts', role: 'Accountant', pay: 'Monthly', salary: 50000, join: '2023-01-15', phone: '0302-5550102', status: 'Active' },
      { id: 'E03', name: 'Sana Riaz', dept: 'Sales', role: 'Sales & Customer Care', pay: 'Monthly', salary: 42000, join: '2024-06-01', phone: '0303-5550103', status: 'Active' },
      { id: 'E04', name: 'Asif Mehmood', dept: 'Production', role: 'Machine Operator', pay: 'Piece-rate', salary: 0, join: '2021-09-10', phone: '0304-5550104', status: 'Active' },
      { id: 'E05', name: 'Riaz Hussain', dept: 'Production', role: 'Production Worker', pay: 'Piece-rate', salary: 0, join: '2022-02-01', phone: '0305-5550105', status: 'Active' },
      { id: 'E06', name: 'Naveed Akhtar', dept: 'Production', role: 'Production Worker', pay: 'Piece-rate', salary: 0, join: '2023-04-12', phone: '0306-5550106', status: 'Active' },
      { id: 'E07', name: 'Shahid Iqbal', dept: 'Production', role: 'Production Worker', pay: 'Piece-rate', salary: 0, join: '2023-08-20', phone: '0307-5550107', status: 'Active' },
      { id: 'E08', name: 'Imran Ali', dept: 'Production', role: 'Production Worker', pay: 'Piece-rate', salary: 0, join: '2024-01-05', phone: '0308-5550108', status: 'Active' },
      { id: 'E09', name: 'Ayesha Noor', dept: 'Quality Control', role: 'QC Inspector', pay: 'Monthly', salary: 45000, join: '2023-05-01', phone: '0309-5550109', status: 'Active' },
      { id: 'E10', name: 'Javed Iqbal', dept: 'Stores', role: 'Store Keeper', pay: 'Monthly', salary: 36000, join: '2022-11-01', phone: '0310-5550110', status: 'Active' },
      { id: 'E11', name: 'Zafar Khan', dept: 'Warehouse & Dispatch', role: 'Loader', pay: 'Daily', salary: 1500, join: '2024-03-15', phone: '0311-5550111', status: 'Active' },
      { id: 'E12', name: 'Ghaffar Ahmed', dept: 'Warehouse & Dispatch', role: 'Driver', pay: 'Monthly', salary: 35000, join: '2021-05-01', phone: '0312-5550112', status: 'Active' },
      { id: 'E13', name: 'Muhammad Akram', dept: 'Maintenance', role: 'Mechanic / Electrician', pay: 'Monthly', salary: 42000, join: '2022-07-01', phone: '0313-5550113', status: 'Active' },
      { id: 'E14', name: 'Sher Ali', dept: 'Security', role: 'Security Guard', pay: 'Monthly', salary: 32000, join: '2020-01-01', phone: '0314-5550114', status: 'Active' },
    ],
    customers: P.customers.map((c, i) => ({ id: 'C' + pad(i + 1), name: c[0], type: c[1], phone: c[0] === 'Walk-in Customer' ? '-' : '0321-70001' + pad(i + 1), city: ['Faisalabad', 'Jhang', 'Faisalabad', 'Chiniot', 'Sargodha', 'Samundri', 'Faisalabad', 'Faisalabad', 'Toba Tek Singh'][i % 9], limit: ['Retail'].includes(c[1]) ? (c[0] === 'Walk-in Customer' ? 0 : 150000) : [1500000, 800000, 2500000, 600000, 1200000, 3000000][i % 6], opening: 0 })),
    suppliers: P.suppliers.map((s, i) => ({ id: s[0], name: s[1], items: s[2], phone: '0333-80001' + pad(i + 1), city: s[1].split(' ')[0], opening: 0 })),
    batches: [], invoices: [], quotes: [], receipts: [], creditNotes: [], purchases: [], supPayments: [],
    expenses: [], txns: [], tickets: [], maint: [], adjustments: [],
    attendance: {}, leaves: [], advances: [], payroll: [],
  };
  return st;
}
function stdCost(p) { const rec = S.recipes[p.id] || {}; let c = 0; for (const k in rec) c += rec[k] * mat(k).avg; return (c + p.labour) / 1000; }

/* ---------- actions ---------- */
function addPurchase({ date, supplierId, matId, qty, rate, paid = 0, acct = 'CASH', note = '' }) {
  qty = +qty; rate = +rate; paid = +paid;
  if (!qty || qty <= 0) return 'Quantity required';
  const m = mat(matId); if (!m) return 'Select material';
  const amount = r2(qty * rate);
  m.avg = (m.stock * m.avg + amount) / (m.stock + qty);
  m.stock += qty;
  const p = { id: nextId('PUR'), date, supplierId, matId, qty, rate, amount, note };
  S.purchases.push(p);
  if (paid > 0) paySupplier({ date, supplierId, amount: Math.min(paid, amount), acct, ref: p.id, note: 'Paid against ' + p.id });
  return p;
}
function paySupplier({ date, supplierId, amount, acct = 'CASH', ref = '', note = '' }) {
  amount = +amount; if (!amount) return 'Amount required';
  const sp = { id: nextId('SPY'), date, supplierId, amount, acct, ref, note };
  S.supPayments.push(sp);
  txn(date, acct, 'out', amount, 'Supplier payment', 'Paid ' + supp(supplierId).name, sp.id);
  return sp;
}
function supplierBalance(id) {
  const s = supp(id); let b = s.opening || 0;
  S.purchases.forEach(p => { if (p.supplierId === id) b += p.amount; });
  S.supPayments.forEach(p => { if (p.supplierId === id) b -= p.amount; });
  return b;
}
function materialNeed(productId, pcs) {
  const rec = S.recipes[productId] || {}; const need = {};
  for (const k in rec) need[k] = r2(rec[k] * pcs / 1000);
  return need;
}
function addBatch({ date, productId, machineId, shift = 'Day', qty, broken = 0, workers = [], note = '' }) {
  qty = +qty; broken = +broken;
  const p = prod(productId); if (!p) return 'Select product';
  if (!qty || qty <= 0) return 'Produced quantity required';
  if (broken < 0 || broken >= qty) return 'Broken pieces must be less than produced';
  const need = materialNeed(productId, qty);
  for (const k in need) if (mat(k).stock < need[k]) return 'Not enough ' + mat(k).name + ' (need ' + num(need[k], 1) + ' ' + mat(k).unit + ', have ' + num(mat(k).stock, 1) + ')';
  let matCost = 0;
  for (const k in need) { mat(k).stock = r2(mat(k).stock - need[k]); matCost += need[k] * mat(k).avg; }
  const labour = r2(p.labour * qty / 1000);
  const good = qty - broken;
  const cost = matCost + labour;
  const stockPcs = p.curing + p.ready;
  p.avgCost = (stockPcs * p.avgCost + cost) / (stockPcs + good);
  p.curing += good;
  const b = { id: nextId('BAT'), date, productId, machineId, shift, qty, broken, good, workers: workers.slice(), matCost: r2(matCost), labour, unitCost: r2(cost / good), readyOn: addDays(date, p.holdDays != null ? p.holdDays : 1), status: 'Curing', releasedOn: '', note, consumed: need };
  S.batches.push(b);
  return b;
}
function releaseBatch(id, date) {
  const b = byId(S.batches, id); if (!b || b.status !== 'Curing') return;
  const p = prod(b.productId); p.curing -= b.good; p.ready += b.good;
  b.status = 'Ready'; b.releasedOn = date || todayISO();
}
function releaseDue(date) { let n = 0; S.batches.forEach(b => { if (b.status === 'Curing' && b.readyOn <= date) { releaseBatch(b.id, date); n++; } }); return n; }

function lineCalc(items) {
  return items.map(i => { const p = prod(i.productId); const pcs = Math.round(i.qty * p.pcsPerUnit); return { ...i, qty: +i.qty, rate: +i.rate, pcs, amount: r2(i.qty * i.rate) }; });
}
function addInvoice({ date, customerId, items, transport = 0, discount = 0, paid = 0, acct = 'CASH', vehicle = '', site = '', quoteId = '' }) {
  if (!customerId) return 'Select customer';
  items = (items || []).filter(i => i.productId && +i.qty > 0);
  if (!items.length) return 'Add at least one item';
  const lines = lineCalc(items);
  const needPcs = {};
  lines.forEach(l => needPcs[l.productId] = (needPcs[l.productId] || 0) + l.pcs);
  for (const k in needPcs) if (prod(k).ready < needPcs[k]) return 'Not enough ready stock of ' + prod(k).name + ' (need ' + num(needPcs[k]) + ' pcs, ready ' + num(prod(k).ready) + ' pcs)';
  let cogs = 0;
  for (const k in needPcs) { prod(k).ready -= needPcs[k]; cogs += needPcs[k] * prod(k).avgCost; }
  const sub = lines.reduce((a, l) => a + l.amount, 0);
  const total = r2(sub + +transport - +discount);
  const inv = { id: nextId('INV'), date, customerId, lines, sub, transport: +transport, discount: +discount, total, cogs: r2(cogs), site, vehicle, dispatch: 'Pending', dispatchedOn: '', deliveredOn: '', quoteId };
  S.invoices.push(inv);
  if (+paid > 0) addReceipt({ date, customerId, amount: Math.min(+paid, total), acct, ref: inv.id, note: 'Paid at sale' });
  return inv;
}
function setDispatch(id, status, date, vehicle) {
  const inv = byId(S.invoices, id); if (!inv) return;
  inv.dispatch = status; if (vehicle) inv.vehicle = vehicle;
  if (status === 'Dispatched') inv.dispatchedOn = date; if (status === 'Delivered') { inv.deliveredOn = date; if (!inv.dispatchedOn) inv.dispatchedOn = date; }
}
function addReceipt({ date, customerId, amount, acct = 'CASH', ref = '', note = '' }) {
  amount = +amount; if (!amount || amount <= 0) return 'Amount required';
  const r = { id: nextId('RCP'), date, customerId, amount, acct, ref, note };
  S.receipts.push(r);
  txn(date, acct, 'in', amount, 'Sales receipt', 'Received from ' + cust(customerId).name, r.id);
  return r;
}
function addCreditNote({ date, customerId, amount, reason, ticketId = '' }) {
  const c = { id: nextId('CN'), date, customerId, amount: +amount, reason, ticketId };
  S.creditNotes.push(c); return c;
}
function customerBalance(id, upto) {
  const c = cust(id); let b = c.opening || 0;
  S.invoices.forEach(i => { if (i.customerId === id && (!upto || i.date <= upto)) b += i.total; });
  S.receipts.forEach(r => { if (r.customerId === id && (!upto || r.date <= upto)) b -= r.amount; });
  S.creditNotes.forEach(r => { if (r.customerId === id && (!upto || r.date <= upto)) b -= r.amount; });
  return b;
}
/* FIFO allocation of credits to invoices → outstanding per invoice */
function invoiceOutstanding() {
  const out = {};
  S.customers.forEach(c => {
    let credit = S.receipts.filter(r => r.customerId === c.id).reduce((a, r) => a + r.amount, 0)
      + S.creditNotes.filter(r => r.customerId === c.id).reduce((a, r) => a + r.amount, 0) - (c.opening || 0);
    S.invoices.filter(i => i.customerId === c.id).sort((a, b) => a.date < b.date ? -1 : 1).forEach(i => {
      const used = Math.max(0, Math.min(credit, i.total)); credit -= used; out[i.id] = r2(i.total - used);
    });
  });
  return out;
}
function invStatus(inv, outMap) { const o = outMap[inv.id]; if (o <= 0.5) return 'Paid'; if (o < inv.total) return 'Partial'; return 'Unpaid'; }

function addQuote({ date, customerId, items, transport = 0, discount = 0, validDays = 15, site = '' }) {
  if (!customerId) return 'Select customer';
  items = (items || []).filter(i => i.productId && +i.qty > 0);
  if (!items.length) return 'Add at least one item';
  const lines = lineCalc(items); const sub = lines.reduce((a, l) => a + l.amount, 0);
  const q = { id: nextId('QT'), date, customerId, lines, sub, transport: +transport, discount: +discount, total: r2(sub + +transport - +discount), validTill: addDays(date, +validDays), status: 'Sent', site };
  S.quotes.push(q); return q;
}
function addExpense({ date, cat, amount, acct = 'CASH', desc = '' }) {
  amount = +amount; if (!amount) return 'Amount required';
  const e = { id: nextId('EXP'), date, cat, amount, acct, desc };
  S.expenses.push(e); txn(date, acct, 'out', amount, 'Expense: ' + cat, desc || cat, e.id); return e;
}
function addTransfer({ date, from, to, amount, desc = '' }) {
  amount = +amount; if (!amount || from === to) return 'Check accounts and amount';
  const id = nextId('TRF');
  txn(date, from, 'out', amount, 'Transfer', desc || ('To ' + acctName(to)), id);
  txn(date, to, 'in', amount, 'Transfer', desc || ('From ' + acctName(from)), id);
}
function addAdjustment({ date, kind, itemType, itemId, qty, reason }) {
  qty = +qty; if (!qty) return 'Quantity required';
  // kind: 'Damage / scrap' (minus) | 'Count correction +' | 'Count correction -'
  const sign = kind === 'Count correction +' ? 1 : -1;
  if (itemType === 'product') { const p = prod(itemId); if (sign < 0 && p.ready < qty) return 'Only ' + num(p.ready) + ' pcs ready'; p.ready += sign * qty; }
  else { const m = mat(itemId); if (sign < 0 && m.stock < qty) return 'Only ' + num(m.stock) + ' in stock'; m.stock = r2(m.stock + sign * qty); }
  const a = { id: nextId('ADJ'), date, kind, itemType, itemId, qty: sign * qty, reason };
  S.adjustments.push(a); return a;
}
function addMaint({ date, machineId, type, desc, cost = 0, acct = 'CASH', downtime = 0 }) {
  const m = byId(S.machines, machineId);
  const r = { id: nextId('MNT'), date, machineId, type, desc, cost: +cost, downtime: +downtime };
  S.maint.push(r); m.lastService = date;
  if (+cost > 0) addExpense({ date, cat: 'Machine maintenance', amount: +cost, acct, desc: m.name + ': ' + desc });
  return r;
}
function addTicket({ date, customerId, invoiceId = '', type, priority = 'Normal', desc, assigned = 'E03' }) {
  const t = { id: nextId('TKT'), date, customerId, invoiceId, type, priority, desc, assigned, status: 'Open', log: [{ date, text: 'Ticket opened' }], resolution: '', closedOn: '' };
  S.tickets.push(t); return t;
}
function resolveTicket(id, { date, action, amount = 0, productId = '', pcs = 0, note = '' }) {
  const t = byId(S.tickets, id); if (!t) return;
  if (action === 'Credit note') { if (!+amount) return 'Amount required'; addCreditNote({ date, customerId: t.customerId, amount, reason: t.type + ' – ' + t.id, ticketId: t.id }); }
  if (action === 'Replacement') { const p = prod(productId); if (!p) return 'Select product'; if (p.ready < +pcs) return 'Not enough ready stock'; p.ready -= +pcs; S.adjustments.push({ id: nextId('ADJ'), date, kind: 'Replacement', itemType: 'product', itemId: productId, qty: -pcs, reason: 'Replacement for ' + t.id }); }
  t.status = 'Resolved'; t.closedOn = date; t.resolution = action + (note ? ' – ' + note : '');
  t.log.push({ date, text: 'Resolved: ' + t.resolution });
}

/* ---------- HR ---------- */
function markAttendance(date, map) { S.attendance[date] = { ...(S.attendance[date] || {}), ...map }; }
function attSummary(empId, month) {
  const r = { P: 0, A: 0, L: 0, H: 0 };
  for (const d in S.attendance) if (d.startsWith(month)) { const v = S.attendance[d][empId]; if (v) r[v]++; }
  return r;
}
function addLeave({ empId, from, to, type, reason = '' }) {
  if (!empId || !from || !to || to < from) return 'Check dates';
  const l = { id: nextId('LV'), empId, from, to, days: daysBetween(from, to) + 1, type, reason, status: 'Pending' };
  S.leaves.push(l); return l;
}
function decideLeave(id, status) {
  const l = byId(S.leaves, id); if (!l) return; l.status = status;
  if (status === 'Approved') { for (let d = l.from; d <= l.to; d = addDays(d, 1)) markAttendance(d, { [l.empId]: 'L' }); }
}
function addAdvance({ date, empId, amount, installment, acct = 'CASH', note = '' }) {
  amount = +amount; installment = +installment || amount;
  if (!amount) return 'Amount required';
  const a = { id: nextId('ADV'), date, empId, amount, installment, recovered: 0, note };
  S.advances.push(a); txn(date, acct, 'out', amount, 'Staff advance', 'Advance to ' + emp(empId).name, a.id); return a;
}
function pieceEarnings(empId, month) {
  let e = 0, pcs = 0;
  S.batches.forEach(b => { if (b.date.startsWith(month) && b.workers.includes(empId)) { e += b.labour / b.workers.length; pcs += b.qty / b.workers.length; } });
  return { amount: r2(e), pcs: Math.round(pcs) };
}
function daysInMonth(month) { const [y, m] = month.split('-').map(Number); return new Date(y, m, 0).getDate(); }
function computePayroll(month) {
  return S.employees.filter(e => e.status === 'Active').map(e => {
    const att = attSummary(e.id, month); let basic = 0, piece = 0, absentDed = 0, note = '';
    if (e.pay === 'Monthly') { basic = e.salary; absentDed = r2(e.salary / 30 * (att.A + att.H * 0.5)); }
    else if (e.pay === 'Daily') { basic = r2(e.salary * (att.P + att.H * 0.5)); note = (att.P + att.H * 0.5) + ' days'; }
    else { const pe = pieceEarnings(e.id, month); piece = pe.amount; note = num(pe.pcs) + ' units'; }
    const gross = r2(basic + piece - absentDed);
    let advDed = 0;
    S.advances.filter(a => a.empId === e.id && a.recovered < a.amount).forEach(a => { advDed += Math.min(a.installment, a.amount - a.recovered); });
    advDed = Math.min(advDed, Math.max(0, gross));
    return { empId: e.id, pay: e.pay, att, basic, piece, absentDed, gross, advDed: r2(advDed), net: r2(gross - advDed), note };
  });
}
function postPayroll(month, date, acct = 'CASH') {
  if (S.payroll.find(p => p.month === month)) return 'Payroll for ' + month + ' already posted';
  const rows = computePayroll(month);
  rows.forEach(r => {
    let left = r.advDed;
    S.advances.filter(a => a.empId === r.empId && a.recovered < a.amount).forEach(a => { const d = Math.min(left, a.installment, a.amount - a.recovered); a.recovered += d; left -= d; });
  });
  const net = rows.reduce((a, r) => a + r.net, 0);
  const p = { id: nextId('PAY'), month, date, acct, rows, gross: r2(rows.reduce((a, r) => a + r.gross, 0)), piece: r2(rows.reduce((a, r) => a + r.piece, 0)), net: r2(net) };
  S.payroll.push(p);
  txn(date, acct, 'out', net, 'Salaries & wages', 'Payroll ' + month, p.id);
  return p;
}

/* ---------- reporting ---------- */
function pnl(from, to) {
  const inRange = d => d >= from && d <= to;
  const inv = S.invoices.filter(i => inRange(i.date));
  const sales = inv.reduce((a, i) => a + i.sub, 0);
  const transport = inv.reduce((a, i) => a + i.transport, 0);
  const discount = inv.reduce((a, i) => a + i.discount, 0);
  const cn = S.creditNotes.filter(c => inRange(c.date)).reduce((a, c) => a + c.amount, 0);
  const cogs = inv.reduce((a, i) => a + i.cogs, 0);
  const expByCat = {};
  S.expenses.filter(e => inRange(e.date)).forEach(e => expByCat[e.cat] = (expByCat[e.cat] || 0) + e.amount);
  // payroll excluding piece-rate (already in COGS through batch labour)
  const salaries = S.payroll.filter(p => inRange(p.date)).reduce((a, p) => a + (p.gross - p.piece), 0);
  if (salaries) expByCat['Salaries (monthly & daily staff)'] = salaries;
  const breakage = S.adjustments.filter(a => inRange(a.date) && a.itemType === 'product' && a.qty < 0).reduce((a, x) => a + (-x.qty) * prod(x.itemId).avgCost, 0);
  if (breakage) expByCat['Stock breakage & replacements'] = breakage;
  const opex = Object.values(expByCat).reduce((a, b) => a + b, 0);
  const revenue = sales + transport - discount - cn;
  return { sales, transport, discount, cn, revenue, cogs, gross: revenue - cogs, expByCat, opex, net: revenue - cogs - opex };
}

/* ---------- persistence ---------- */
function save() { try { localStorage.setItem(LS_KEY, JSON.stringify(S)); } catch (e) { } }
function load() { try { const t = localStorage.getItem(LS_KEY); if (t) { S = JSON.parse(t); return true; } } catch (e) { } return false; }

/* ---------- seed ---------- */
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function seed(presetKey) {
  S = baseState(presetKey || (S && S.preset) || 'food');
  const P = PRESETS[S.preset];
  const R = mulberry32(42 + Object.keys(PRESETS).indexOf(S.preset));
  const ri = (a, b) => Math.floor(a + R() * (b - a + 1));
  const pick = arr => arr[Math.floor(R() * arr.length)];
  const T = todayISO();
  const start = addDays(T, -40);
  const d0 = addDays(start, -1);

  S.products.forEach(p => { p.avgCost = r2(stdCost(p)); p.rate = roundRate(p.avgCost * p.pcsPerUnit * (1 + p.markup)); });
  const dailyVal = S.products.reduce((a, p) => a + (p.batch[0] + p.batch[1]) / 2 / p.pcsPerUnit * p.rate, 0) / S.products.length * 2.5;
  txn(d0, 'CASH', 'in', Math.max(850000, Math.round(dailyVal * 0.6 / 1e5) * 1e5), 'Opening balance', 'Opening cash');
  txn(d0, 'MZN', 'in', Math.max(6500000, Math.round(dailyVal * 12 / 1e5) * 1e5), 'Opening balance', 'Opening bank balance');
  txn(d0, 'JZC', 'in', 60000, 'Opening balance', 'Opening wallet');
  S.materials.forEach(m => m.stock = m.open);
  S.products.forEach(p => { p.avgCost = r2(stdCost(p)); p.ready = p.open; p.rate = roundRate(p.avgCost * p.pcsPerUnit * (1 + p.markup)); });
  S.customers[0].opening = 185000; S.customers[3].opening = 64000; S.customers[5].opening = 420000;
  S.suppliers[0].opening = 310000; S.suppliers[2].opening = 95000;

  const pieceTeam = ['E04', 'E05', 'E06', 'E07', 'E08'];
  const plan = []; S.products.forEach((p, i) => { plan.push(p.id); if (i < 2) plan.push(p.id); });
  const prodMachines = S.machines.filter(m => m.capacity).map(m => m.id);
  const big = ['Builder', 'Housing society', 'Government', 'Distributor', 'Retail chain', 'Export buyer', 'Dealer'];
  let pi = 0;

  for (let d = start; d <= T; d = addDays(d, 1)) {
    const dow = new Date(d + 'T00:00:00').getDay();
    const isFri = dow === 5, isOff = dow === 0, isToday = d === T;
    if (!isOff) { const map = {}; S.employees.forEach(e => { const x = R(); map[e.id] = x < 0.06 ? 'A' : (x < 0.09 ? 'H' : 'P'); }); markAttendance(d, map); }
    releaseDue(d);
    if (isOff) continue;

    S.materials.forEach(m => {
      if (m.stock < m.reorder * 1.3 && R() < 0.85) {
        const rate = r2(m.base * (0.97 + R() * 0.07)); const amt = m.buy * rate;
        addPurchase({ date: d, supplierId: m.sup, matId: m.id, qty: m.buy, rate, paid: R() < 0.5 ? Math.round(amt * pick([0.5, 1, 0.3]) / 1000) * 1000 : 0, acct: pick(['MZN', 'MZN', 'CASH']) });
      }
    });

    const nb = isFri ? 1 : ri(2, 3);
    for (let k = 0; k < nb; k++) {
      const pid = plan[pi++ % plan.length]; const p = prod(pid);
      const qty = Math.round(ri(p.batch[0], p.batch[1]) / 10) * 10;
      const broken = Math.round(qty * (0.006 + R() * 0.025));
      const team = pieceTeam.filter(() => R() > 0.25); if (team.length < 2) team.push('E04', 'E05');
      addBatch({ date: d, productId: pid, machineId: prodMachines[k % prodMachines.length], shift: k === 2 ? 'Night' : 'Day', qty, broken, workers: [...new Set(team)] });
    }
    if (isToday) releaseDue(d);

    // sales roughly follow production (value of goods made today)
    const madeVal = S.batches.filter(x => x.date === d).reduce((a, x) => { const p = prod(x.productId); return a + x.good / p.pcsPerUnit * p.rate; }, 0) || dailyVal;
    let target = madeVal * (0.8 + R() * 0.4);
    const ns = isFri ? 2 : ri(2, 4);
    for (let k = 0; k < ns; k++) {
      const c = pick(S.customers); const retail = c.type === 'Retail';
      const share = retail ? Math.min(target / ns, 60000 + R() * 120000) : target / (ns - k) * (0.7 + R() * 0.6);
      const nItems = ri(1, 2); const items = [];
      for (let j = 0; j < nItems; j++) {
        const w = S.products.map(x => Math.max(0, x.ready / x.pcsPerUnit * x.rate)); const tw = w.reduce((a, b) => a + b, 0); let rr = R() * tw, p = S.products[0];
        for (let z = 0; z < w.length; z++) { rr -= w[z]; if (rr <= 0) { p = S.products[z]; break; } }
        if (items.find(x => x.productId === p.id)) continue;
        const rate = retail ? roundRate(p.rate * 1.05) : roundRate(p.rate * pick([1, 1, 0.98, 0.97]));
        let qty = Math.round(share / nItems / rate);
        if (p.unit === 'sq ft') qty = Math.round(qty / 50) * 50;
        qty = Math.min(qty, Math.floor(p.ready / p.pcsPerUnit * 0.6)); if (qty < 1) continue;
        items.push({ productId: p.id, qty, rate });
      }
      if (!items.length) continue;
      const sub = items.reduce((a, i) => a + i.qty * i.rate, 0); target -= sub;
      const transport = retail ? 0 : pick([0, 3500, 5000, 8000, 12000]);
      const paidPct = retail ? 1 : pick([0, 0, 0.3, 0.5, 1]);
      const inv = addInvoice({ date: d, customerId: c.id, items, transport, discount: sub > 300000 ? Math.round(sub * 0.01 / 100) * 100 : 0, paid: paidPct === 1 ? 1e12 : Math.round(sub * paidPct / 1000) * 1000, acct: pick(['CASH', 'MZN', 'MZN', 'CASH']), vehicle: transport ? pick(S.vehicles.slice(0, 3)) : 'Customer own vehicle', site: retail ? '' : pick(P.sites) });
      if (typeof inv !== 'string') { const age = daysBetween(d, T); if (age > 2) setDispatch(inv.id, 'Delivered', addDays(d, ri(0, 2))); else if (age > 0 || R() < 0.4) setDispatch(inv.id, 'Dispatched', d); }
      if (target <= 0) break;
    }

    S.customers.filter(x => x.type !== 'Retail').forEach(c => { if (R() < 0.22) { const bal = customerBalance(c.id); if (bal > 20000) addReceipt({ date: d, customerId: c.id, amount: Math.round(bal * pick([0.4, 0.5, 0.6, 1]) / 1000) * 1000, acct: pick(['MZN', 'MZN', 'CASH']), note: pick(['Cheque', 'Online transfer', 'Cash']) }); } });
    S.suppliers.forEach(s => { if (R() < 0.3) { const bal = supplierBalance(s.id); if (bal > 50000) paySupplier({ date: d, supplierId: s.id, amount: Math.round(bal * pick([0.6, 0.7, 0.8]) / 1000) * 1000, acct: 'MZN', note: 'Online transfer' }); } });
    if (dow === 6 && acctBalance('CASH') > 1500000) addTransfer({ date: d, from: 'CASH', to: 'MZN', amount: Math.round((acctBalance('CASH') - 800000) / 1e4) * 1e4, desc: 'Weekly cash deposit to bank' });
    if (acctBalance('CASH') < 400000) addTransfer({ date: d, from: 'MZN', to: 'CASH', amount: 800000, desc: 'Cash withdrawn from bank' });
    addExpense({ date: d, cat: 'Diesel & fuel', amount: ri(4, 9) * 1000, acct: 'CASH', desc: 'Generator / vehicle diesel' });
    if (R() < 0.35) addExpense({ date: d, cat: 'Staff mess & tea', amount: ri(15, 30) * 100, acct: 'CASH', desc: 'Tea & lunch for staff' });
    if (d.endsWith('-05')) addExpense({ date: d, cat: 'Electricity (FESCO)', amount: ri(330, 410) * 1000, acct: 'MZN', desc: 'FESCO industrial bill' });
    if (d.endsWith('-01')) addExpense({ date: d, cat: 'Rent', amount: 150000, acct: 'MZN', desc: 'Factory building rent' });
    if (d.endsWith('-10')) addExpense({ date: d, cat: 'Mobile & internet', amount: 6500, acct: 'JZC', desc: 'PTCL + mobile packages' });
    if (R() < 0.08) addExpense({ date: d, cat: 'Vehicle repair', amount: ri(5, 25) * 1000, acct: 'CASH', desc: 'Delivery vehicle repair' });
    if (d.endsWith('-02')) { const prev = monthOf(addDays(d, -5)); if (prev >= monthOf(start)) postPayroll(prev, d, 'MZN'); }
  }
  const prevM = monthOf(addDays(T.slice(0, 8) + '01', -1));
  if (!S.payroll.find(p => p.month === prevM)) { const pd = T.slice(0, 8) + '02'; postPayroll(prevM, pd <= T ? pd : T, 'MZN'); }

  [[-33, 'M1', 'Preventive', 28000, 3], [-21, 'M2', 'Breakdown', 14500, 6], [-12, 'M4', 'Preventive', 36000, 4], [-4, 'M3', 'Preventive', 3500, 1], [-2, 'M1', 'Changeover', 0, 2]]
    .forEach((m, i) => addMaint({ date: addDays(T, m[0]), machineId: m[1], type: m[2], desc: P.maint[i], cost: m[3], downtime: m[4] }));

  addAdvance({ date: addDays(T, -26), empId: 'E05', amount: 30000, installment: 10000, acct: 'CASH', note: 'Family wedding' });
  addAdvance({ date: addDays(T, -15), empId: 'E12', amount: 15000, installment: 5000, acct: 'CASH', note: 'Medical' });
  addAdvance({ date: addDays(T, -6), empId: 'E11', amount: 8000, installment: 8000, acct: 'CASH', note: '' });
  const l1 = addLeave({ empId: 'E06', from: addDays(T, -18), to: addDays(T, -16), type: 'Casual', reason: 'Village visit' }); decideLeave(l1.id, 'Approved');
  const l2 = addLeave({ empId: 'E02', from: addDays(T, -9), to: addDays(T, -9), type: 'Sick', reason: 'Fever' }); decideLeave(l2.id, 'Approved');
  addLeave({ empId: 'E08', from: addDays(T, 3), to: addDays(T, 5), type: 'Annual', reason: 'Brother\'s wedding' });
  addLeave({ empId: 'E13', from: addDays(T, 1), to: addDays(T, 1), type: 'Casual', reason: 'Personal work' });

  const p0 = S.products[0], pl = S.products[S.products.length - 1];
  addAdjustment({ date: addDays(T, -14), kind: 'Damage / scrap', itemType: 'product', itemId: p0.id, qty: Math.round(p0.batch[0] * 0.05), reason: 'Damaged in warehouse handling' });
  addAdjustment({ date: addDays(T, -5), kind: 'Damage / scrap', itemType: 'product', itemId: pl.id, qty: Math.max(5, Math.round(pl.batch[0] * 0.03)), reason: 'Found damaged during stock count' });

  const invs = S.invoices.slice().reverse(); const tk = P.tickets;
  const tk1 = addTicket({ date: addDays(T, -11), customerId: invs[20].customerId, invoiceId: invs[20].id, type: tk[0][0], priority: 'High', desc: tk[0][1] });
  const rl = invs[20].lines[0]; resolveTicket(tk1.id, { date: addDays(T, -10), action: 'Replacement', productId: rl.productId, pcs: Math.max(1, Math.round(rl.pcs * 0.05)), note: 'Replaced with next trip' });
  const tk2 = addTicket({ date: addDays(T, -7), customerId: invs[12].customerId, invoiceId: invs[12].id, type: tk[1][0], priority: 'Normal', desc: tk[1][1] });
  resolveTicket(tk2.id, { date: addDays(T, -5), action: 'Credit note', amount: 12000, note: 'Agreed Rs 12,000 discount' });
  const t3 = addTicket({ date: addDays(T, -2), customerId: invs[4].customerId, invoiceId: invs[4].id, type: tk[2][0], priority: 'High', desc: tk[2][1] });
  addTicket({ date: addDays(T, -1), customerId: invs[2].customerId, invoiceId: invs[2].id, type: tk[3][0], priority: 'Normal', desc: tk[3][1] });
  addTicket({ date: T, customerId: S.customers[2].id, invoiceId: '', type: 'Payment / billing query', priority: 'Low', desc: 'Customer accounts asked for statement of account for last 2 months.' });
  t3.status = 'In progress'; t3.log.push({ date: addDays(T, -1), text: 'Called customer, apologised; offered free transport on next order' });

  const qp = S.products;
  addQuote({ date: addDays(T, -6), customerId: S.customers[8].id, items: [{ productId: qp[0].id, qty: qp[0].order[1] * 2, rate: roundRate(qp[0].rate * 0.97) }, { productId: qp[qp.length - 1].id, qty: qp[qp.length - 1].order[1], rate: roundRate(qp[qp.length - 1].rate * 0.97) }], transport: 25000, validDays: 15, site: P.sites[0] });
  addQuote({ date: addDays(T, -3), customerId: S.customers[5].id, items: [{ productId: qp[1].id, qty: qp[1].order[1] * 5, rate: roundRate(qp[1].rate * 0.95) }], transport: 60000, discount: 50000, validDays: 30, site: P.sites[1] + ' (tender)' });
  const q3 = addQuote({ date: addDays(T, -18), customerId: S.customers[1].id, items: [{ productId: qp[2].id, qty: qp[2].order[1], rate: qp[2].rate }], transport: 8000, validDays: 10, site: P.sites[2] }); q3.status = 'Expired';

  S.materials.forEach(m => { if (m.stock < m.reorder) addPurchase({ date: T, supplierId: m.sup, matId: m.id, qty: m.buy, rate: m.base, paid: 0 }); });
  releaseDue(T);
  save();
}

if (typeof module !== 'undefined') module.exports = { seed, get S() { return S; }, PRESETS, pnl, customerBalance, supplierBalance, computePayroll, acctBalance, invoiceOutstanding };
