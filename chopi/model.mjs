// Chopi formalization mechanism model.
// A MODEL with stated assumptions, not data from real users.
// Run: node model.mjs            -> prints summary, writes results.json
//
// Perceived net value of formalizing, per seller, per month (quetzales):
//   NV = beta * dProfit  -  Tax  -  Compliance  -  Risk
// dProfit = extra margin from channels that only open when formal.
// beta    = how much of the promised benefit the seller believes (trust).

import { writeFileSync } from "node:fs";

// ---------- Verified parameters (see SPEC.md, Sources) ----------
const TAX_RATE = 0.05;                 // SAT Pequeño Contribuyente: 5% of invoiced sales
const CEILING_YEAR = 465381.25;        // SAT 2025 ceiling (125 minimum wages, Decreto 31-2024)
const SELF_EMPLOYED_INCOME = 2877.40;  // INE ENEI 2022, avg monthly income, own-account worker

// ---------- Assumptions (labelled, varied in sensitivity) ----------
const BASE = {
  margin: 0.40,          // A1 seller's gross margin on sales
  salesSigma: 0.8,       // A2 lognormal spread of monthly sales
  hourValue: null,       // derived: seller income / 200 h per month
  // compliance without Chopi: hours per month + paid help (contador) per month
  complianceHours0: 6,   // A3
  contador0: 150,        // A4 Q/month
  risk0: 100,            // A5 perceived risk: fines, audits, lost flexibility (Q/month equivalent)
  beta0: 0.30,           // A6 belief in benefits without proof (GEM: 39.9% "see no benefit")
  localUplift0: 0.03,    // A7 extra local sales from being able to invoice (formal buyers)
  // with Chopi
  complianceHours1: 1,   // A8 FEL invoicing + filings automated
  contador1: 0,          // A9 bundled by the platform
  risk1: 30,             // A10 guided compliance lowers perceived risk
  beta1: 0.70,           // A11 belief when peer results from the network are visible
  onlineUplift: 0.10,    // A12 extra domestic sales from store + built-in marketing (all sellers)
  exportPremium: 2.0,    // A13 export price / local price for export-fit goods
  exportShare: 0.25,     // A14 export volume as share of current units, for export-fit goods
  channelFees: 0.08,     // A15 payment + marketplace fees on online sales
  chopiFee: 0.10,        // A16 Chopi success fee on online sales
  shipCost: 0.20,        // A17 consolidated shipping per unit, as share of local price
  networkN: 2000,        // A18 sellers on the network (drives pricing accuracy)
};

// product mix (A19): share of informal sellers, and export fit (0..1)
const TYPES = [
  { name: "handicrafts & textiles", share: 0.12, fit: 0.9 },
  { name: "coffee & packaged food", share: 0.08, fit: 0.7 },
  { name: "other goods (local only)", share: 0.80, fit: 0.0 },
];

// ---------- deterministic RNG ----------
function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
}
function normal(r) { return Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(2 * Math.PI * r()); }

function population(n, p, seed = 7) {
  const r = rng(seed);
  // calibrate median sales so mean income (margin * sales) ~= ENEI own-account income
  const meanSales = SELF_EMPLOYED_INCOME / p.margin;
  const mu = Math.log(meanSales) - p.salesSigma ** 2 / 2;
  const out = [];
  for (let i = 0; i < n; i++) {
    const u = r(); let acc = 0, t = TYPES[2];
    for (const ty of TYPES) { acc += ty.share; if (u < acc) { t = ty; break; } }
    const sales = Math.exp(mu + p.salesSigma * normal(r));
    // individual heterogeneity (A21): multipliers with mean ~1, so the base values stay the averages
    const lnm = (sd) => Math.exp(sd * normal(r) - sd * sd / 2);
    out.push({
      sales, type: t,
      marginK: 0.75 + 0.5 * r(),              // margin x [0.75, 1.25]
      fitK: t.fit > 0 ? 0.5 + r() : 0,        // export fit x [0.5, 1.5], capped at 1
      upliftK: lnm(0.8),                      // some sellers gain far more from a store than others
      betaD: 0.3 * (r() - 0.5),               // trust +/- 0.15
      riskK: 0.5 + r(),                       // perceived risk x [0.5, 1.5]
    });
  }
  return out;
}

// Pricing accuracy from the shared intelligence layer: error shrinks ~ 1/sqrt(sellers per category).
function pricingCapture(p, typeShare) {
  const nCat = Math.max(1, p.networkN * typeShare);
  const err = 0.5 / Math.sqrt(nCat);           // relative mispricing (A20)
  return Math.max(0, 1 - Math.min(1, err * 3)); // share of the premium actually captured
}

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

function seller(s, p, withChopi) {
  const margin = clamp(p.margin * (s.marginK ?? 1), 0.05, 0.9);
  const fit = Math.min(1, s.type.fit * (s.fitK ?? 1));
  const income = s.sales * margin;
  const hourValue = income / 200;
  const tax = TAX_RATE * s.sales; // conservative: all current sales become invoiced
  const localProfit = s.sales * p.localUplift0 * (s.upliftK ?? 1) * margin;
  if (!withChopi) {
    const risk = p.risk0 * (s.riskK ?? 1);
    const beta = clamp(p.beta0 + (s.betaD ?? 0), 0, 1);
    const dProfit = localProfit;
    const compliance = p.complianceHours0 * hourValue + p.contador0;
    const nv = beta * dProfit - tax - compliance - risk;
    const actual = dProfit - tax - compliance - risk;
    return { nv, actual, tax, compliance, dProfit, risk, beta };
  }
  const risk = p.risk1 * (s.riskK ?? 1);
  const beta = clamp(p.beta1 + (s.betaD ?? 0), 0, 1);
  // domestic online sales (all types)
  const onlineSales = s.sales * p.onlineUplift * (s.upliftK ?? 1);
  const onlineProfit = onlineSales * (margin - p.channelFees - p.chopiFee);
  // export sales (export-fit goods only), premium partly captured depending on network pricing accuracy
  const capture = pricingCapture(p, s.type.share);
  const units = s.sales * p.exportShare * fit;                 // in local-price units
  const premium = 1 + (p.exportPremium - 1) * capture;
  const unitCost = 1 - margin;
  const perUnit = premium * (1 - p.channelFees - p.chopiFee) - unitCost - p.shipCost;
  const exportProfit = units * Math.max(0, perUnit);
  const dProfit = localProfit + onlineProfit + exportProfit;
  const compliance = p.complianceHours1 * hourValue + p.contador1;
  const tax2 = tax + TAX_RATE * (onlineSales + units * premium); // new sales are taxed too
  const nv = beta * dProfit - tax2 - compliance - risk;
  const actual = dProfit - tax2 - compliance - risk;
  return { nv, actual, tax: tax2, compliance, dProfit, risk, beta };
}

function run(p, n = 20000) {
  const pop = population(n, p).filter(s => s.sales * 12 <= CEILING_YEAR);
  const res = { n: pop.length, overCeiling: n - pop.length, byType: {} };
  let w0 = 0, w1 = 0, a0 = 0, a1 = 0;
  const sum0 = { tax: 0, compliance: 0, dProfit: 0 }, sum1 = { tax: 0, compliance: 0, dProfit: 0 };
  for (const ty of TYPES) res.byType[ty.name] = { n: 0, pos0: 0, pos1: 0 };
  for (const s of pop) {
    const r0 = seller(s, p, false), r1 = seller(s, p, true);
    const bt = res.byType[s.type.name]; bt.n++;
    if (r0.nv > 0) { w0++; bt.pos0++; }
    if (r1.nv > 0) { w1++; bt.pos1++; }
    if (r0.actual > 0) a0++;
    if (r1.actual > 0) a1++;
    for (const k of Object.keys(sum0)) { sum0[k] += r0[k]; sum1[k] += r1[k]; }
  }
  const N = pop.length;
  res.perceivedPositive0 = w0 / N; res.perceivedPositive1 = w1 / N;
  res.actualPositive0 = a0 / N; res.actualPositive1 = a1 / N;
  res.median = { without: {}, with: {} };
  for (const k of Object.keys(sum0)) { res.median.without[k] = sum0[k] / N; res.median.with[k] = sum1[k] / N; }
  res.mean = res.median; delete res.median;
  for (const t of Object.values(res.byType)) { t.share0 = t.pos0 / t.n; t.share1 = t.pos1 / t.n; }
  return res;
}

// ---------- Base case ----------
const base = run(BASE);

// ---------- Typical seller (median sales, handicrafts) ----------
const medSales = Math.exp(Math.log(SELF_EMPLOYED_INCOME / BASE.margin) - BASE.salesSigma ** 2 / 2);
const typical = { sales: medSales, type: TYPES[0] };
const t0 = seller(typical, BASE, false), t1 = seller(typical, BASE, true);
const typicalOut = {
  monthlySales: medSales,
  without: { beliefBenefit: t0.beta * t0.dProfit, tax: -t0.tax, compliance: -t0.compliance, risk: -t0.risk, net: t0.nv },
  with: { beliefBenefit: t1.beta * t1.dProfit, tax: -t1.tax, compliance: -t1.compliance, risk: -t1.risk, net: t1.nv },
};

// ---------- Sensitivity: one assumption at a time, low / high ----------
const SENS = [
  ["exportPremium", 1.4, 3.0, "Export price vs local"],
  ["exportShare", 0.10, 0.40, "Export volume (share of units)"],
  ["beta1", 0.45, 0.90, "Trust with peer proof (beta)"],
  ["onlineUplift", 0.03, 0.20, "Domestic online uplift"],
  ["chopiFee", 0.20, 0.05, "Chopi fee"],
  ["shipCost", 0.35, 0.10, "Shipping per unit"],
  ["risk1", 80, 0, "Perceived risk with Chopi (Q)"],
  ["complianceHours1", 3, 0.5, "Compliance hours with Chopi"],
  ["margin", 0.30, 0.50, "Seller gross margin"],
];
const sensitivity = SENS.map(([k, lo, hi, label]) => ({
  key: k, label, lo, hi,
  atLo: run({ ...BASE, [k]: lo }, 8000).perceivedPositive1,
  atHi: run({ ...BASE, [k]: hi }, 8000).perceivedPositive1,
}));

// ---------- Lever decomposition: add Chopi levers one at a time ----------
const levers = [];
{
  const steps = [
    ["Compliance automated", { complianceHours1: BASE.complianceHours1, contador1: 0, risk1: BASE.risk0, beta1: BASE.beta0, onlineUplift: 0, exportShare: 0 }],
    ["+ Guided risk", { risk1: BASE.risk1, beta1: BASE.beta0, onlineUplift: 0, exportShare: 0 }],
    ["+ Store & marketing", { beta1: BASE.beta0, exportShare: 0 }],
    ["+ Export channel", { beta1: BASE.beta0 }],
    ["+ Peer proof (trust)", {}],
  ];
  for (const [label, over] of steps) { const r = run({ ...BASE, ...over }, 8000); levers.push({ label, share: r.perceivedPositive1, actual: r.actualPositive1 }); }
}

// ---------- Network effect: vary network size ----------
const network = [50, 200, 1000, 5000, 20000].map(N => {
  const r = run({ ...BASE, networkN: N }, 8000);
  return { N, share: r.perceivedPositive1, exportFitShare: r.byType["handicrafts & textiles"].share1, capture: pricingCapture({ networkN: N }, TYPES[0].share) };
});

// ---------- Joint scenarios ----------
const scenarios = {
  pessimistic: run({ ...BASE, exportPremium: 1.4, exportShare: 0.10, beta1: 0.45, chopiFee: 0.20, onlineUplift: 0.03, shipCost: 0.35, networkN: 200 }, 8000),
  optimistic: run({ ...BASE, exportPremium: 3.0, exportShare: 0.40, beta1: 0.90, chopiFee: 0.05, onlineUplift: 0.20, shipCost: 0.10, networkN: 20000 }, 8000),
};
const scen = Object.fromEntries(Object.entries(scenarios).map(([k, r]) => [k, { all: r.perceivedPositive1, exportFit: (r.byType["handicrafts & textiles"].pos1 + r.byType["coffee & packaged food"].pos1) / (r.byType["handicrafts & textiles"].n + r.byType["coffee & packaged food"].n), localOnly: r.byType["other goods (local only)"].share1, without: r.perceivedPositive0 }]));
const bt = base.byType;
const exportFitBase = (bt["handicrafts & textiles"].pos1 + bt["coffee & packaged food"].pos1) / (bt["handicrafts & textiles"].n + bt["coffee & packaged food"].n);

const out = { generated: "model run", assumptions: BASE, types: TYPES, verified: { TAX_RATE, CEILING_YEAR, SELF_EMPLOYED_INCOME }, base, exportFitBase, typical: typicalOut, sensitivity, levers, network, scenarios: scen };
console.log("Export-fit sellers positive with Chopi:", (100 * exportFitBase).toFixed(1) + "%");
console.log("Scenarios:", JSON.stringify(scen));
writeFileSync(new URL("./results.json", import.meta.url), JSON.stringify(out, null, 2));

const pct = x => (100 * x).toFixed(1) + "%";
const q = x => "Q" + Math.round(x).toLocaleString("en-US");
console.log("Sellers simulated (under ceiling):", base.n, "| over ceiling excluded:", base.overCeiling);
console.log("Perceived NV > 0  without Chopi:", pct(base.perceivedPositive0), " with Chopi:", pct(base.perceivedPositive1));
console.log("Actual    NV > 0  without Chopi:", pct(base.actualPositive0), " with Chopi:", pct(base.actualPositive1));
for (const [k, t] of Object.entries(base.byType)) console.log(`  ${k}: ${pct(t.share0)} -> ${pct(t.share1)} (n=${t.n})`);
console.log("Typical handicraft seller, sales/month", q(medSales));
console.log("  without:", Object.entries(typicalOut.without).map(([k, v]) => `${k} ${q(v)}`).join(", "));
console.log("  with:   ", Object.entries(typicalOut.with).map(([k, v]) => `${k} ${q(v)}`).join(", "));
console.log("Levers (perceived | actual):"); for (const l of levers) console.log("  ", l.label, pct(l.share), "|", pct(l.actual));
console.log("Sensitivity (share positive with Chopi):");
for (const s of sensitivity) console.log(`   ${s.label}: ${s.lo} -> ${pct(s.atLo)} | ${s.hi} -> ${pct(s.atHi)}`);
console.log("Network:"); for (const n of network) console.log(`   N=${n.N}: all ${pct(n.share)}, handicrafts ${pct(n.exportFitShare)}, premium captured ${pct(n.capture)}`);
