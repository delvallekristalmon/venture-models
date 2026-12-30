// iluu prototype pipeline: detect decisions -> extract reasoning -> link graph -> risk -> answer "why?"
// Rules + lightweight scoring only. In the product the extraction step is an LLM that runs on the
// company's side (see SPEC.md §4); here deterministic rules stand in for it so results are reproducible.

export const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[¿¡]/g, '');
const has = (t, phrases) => phrases.filter(p => new RegExp(`(^|[^a-z0-9])${p.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}($|[^a-z0-9])`).test(t));

// ---------- company glossary (in the product: proposed by iluu, confirmed by an admin) ----------
// Order = priority when picking the topic of a decision (most specific first).
export const ENTITIES = [
  ['qc', ['control de calidad', 'prueba de espesor', 'espesor de pintura', 'paint thickness', 'quality control']],
  ['epp', ['epp', 'ppe', 'careta', 'equipo de proteccion']],
  ['riel', ['doble riel', 'riel', 'track']],
  ['gas_soldadura', ['mezcla 75/25', '75/25', 'co2 puro', 'pure co2']],
  ['microalambre', ['microalambre', 'mig wire', 'alambre mig']],
  ['embarque', ['embarque consolidado', 'consolidated', 'consolidated loads', 'cada quince dias', 'every other friday', 'se embarca']],
  ['facturacion', ['factura', 'facturas', 'timbran', 'timbre', 'invoice', 'invoices', 'factura']],
  ['junta', ['junta semanal', 'weekly meeting', 'junta']],
  ['tornilleria', ['tornilleria', 'bolts', 'tornillos']],
  ['plasma', ['plasma']],
  ['dobladora', ['dobladora', 'press brake']],
  ['cotizacion', ['cotizacion', 'cotizaciones', 'quote', 'quotes']],
  ['anticipo', ['anticipo', 'deposit']],
  ['credito', ['credito', 'de contado', 'cash-only', 'cash only']],
  ['sabado', ['turno el sabado', 'turno del sabado', 'sabado', 'saturday shift']],
  ['flete', ['flete', 'entregas', 'deliveries', 'camioneta', 'transportes saltillo express', 'own truck', 'deliver']],
  ['cli_lopez', ['herreria lopez']],
  ['cli_vazquez', ['constructora vazquez', 'vazquez']],
  ['cli_ridgeline', ['ridgeline']],
  ['galvanizado', ['galvanizado', 'galvanized', 'galvanizados']],
  ['pintura', ['pintura electrostatica', 'pintura', 'powder coat', 'paint', 'painted', 'pintamos', 'pintabamos']],
  ['lamina_c14', ['lamina calibre 14', 'lamina cal 14', 'laminas cal 14', 'laminas calibre 14', '14-gauge', 'calibre 14', 'cal 14', 'lamina 14']],
  ['ptr', ['ptr']],
  ['rejas', ['rejas', 'window guards']],
  ['porton', ['porton', 'portones', 'gate', 'gates', 'sliding gate', 'porton corredizo']],
];
export const PEOPLE_ALIASES = { ramiro: ['ramiro', 'don ramiro', 'patron'], lupita: ['lupita'], chuy: ['chuy'], marisol: ['marisol'], kevin: ['kevin'], tere: ['tere'], beto: ['beto'], ana: ['ana'] };

export function entitiesIn(text) {
  const t = norm(text);
  return ENTITIES.filter(([, forms]) => has(t, forms).length).map(([id]) => id);
}

// ---------- 1. decision detection ----------
const STRONG = ['decidimos', 'decidi', 'quedamos en que', 'vamos con', 'nos vamos con', 'a partir de', 'a partir del', 'de aqui en adelante', 'desde hoy',
  'queda asi', 'se queda', 'aprobado', 'autorizo', 'lo autorizo', 'cerramos con', 'confirmo que', 'como quedamos', 'se acaba',
  'we decided', 'decided to', "let's go with", 'going with', "we'll go with", 'approved by', 'from now on', 'switching to', 'confirmed:',
  'ya no', 'ahora se', 'ahora la', 'ahora todo', 'se agrega', 'obligatorio', 'en vez de', 'en lugar de', 'instead of', 'rather than'];
const MEDIUM = ['ya quedo', 'pasa al', 'pasa a', 'se mueve a', 'cambio de', 'cambio a', 'cambiamos a', 'le damos', 'se les pide', 'llevan'];
const WEAK = ['entonces', 'ok', 'va', 'listo', 'sale'];
const HEDGE = ['y si', 'que tal si', 'podriamos', 'deberiamos', 'what if', 'maybe', 'should we', 'todavia', 'aun no', 'not yet',
  'no hemos decidido', "haven't decided", 'propongo', 'a ver si', 'did we', 'not sure', 'thinking out loud', 'no se si', 'lo pensamos'];
const THIRD_PARTY = ['el cliente decidio', 'they decided', 'el cliente quiere'];
export const CAUSAL = ['porque', 'ya que', 'debido a', 'la razon', 'motivo', 'es que', 'because', 'since', 'due to', 'the reason', 'so that', 'so the', 'por eso', 'para que'];

export function decisionScore(m) {
  const t = norm(m.text);
  const f = {
    strong: has(t, STRONG).length ? 3 : 0,
    medium: has(t, MEDIUM).length ? 2 : 0,
    weak: has(t, WEAK).length ? 1 : 0,
    entity: entitiesIn(m.text).length ? 1 : 0,
    causal: has(t, CAUSAL).length ? 1 : 0,
    sheetEdit: m.source === 'sheet' && /cambio de|se agrega/.test(t) ? 1 : 0,
    question: /\?/.test(m.text) ? -3 : 0,
    hedge: has(t, HEDGE).length ? -3 : 0,
    thirdParty: has(t, THIRD_PARTY).length ? -3 : 0,
    // a message that opens with a reason is the 'why' of a decision, not the decision itself
    reasonFirst: /^(si,?\s*|va,?\s*|ok,?\s*)?(porque|ya que|es que|because|since)\b/.test(t) ? -3 : 0,
    // stock movements in a sheet are transactions, not decisions
    transaction: m.source === 'sheet' && /existencia|stock|salida a|entrada de/.test(t) ? -3 : 0,
  };
  const score = Object.values(f).reduce((a, b) => a + b, 0);
  return { score, f };
}
export const THRESHOLD = 4;
export const detect = msgs => msgs.filter(m => decisionScore(m).score >= THRESHOLD);

// ---------- 2. reasoning extraction -> decision record ----------
const clauseAfter = (text, cues) => {
  const t = norm(text);
  let best = -1;
  for (const c of cues) { const i = t.search(new RegExp(`(^|[^a-z])${c}([^a-z]|$)`)); if (i >= 0 && (best < 0 || i < best)) best = i; }
  return best < 0 ? null : text.slice(best).replace(/^[^A-Za-zÁÉÍÓÚáéíóúñÑ0-9]+/, '').trim();
};
const ALT_RE = /(?:en vez de|en lugar de|instead of|rather than|ya no de|ya no con|ya no le damos|ya no|no con|no por|y no a|no la mandamos)\s+([^,.;:]+)/g;
const CONS_RE = /(\d+(?:[.,]\d+)?\s*(?:%|dias|days|horas|hours|semanas|weeks|meses|months|micras|metros|am|pm|tramos)?|norma[^,.;]*|obligatori[oa]|minimo[^,.;]*|calibre \d+)/g;

export function extract(dm, all) {
  const idx = all.findIndex(m => m.id === dm.id);
  const t0 = new Date(dm.ts + ':00Z').getTime();
  const near = [];
  for (let j = Math.max(0, idx - 30); j < Math.min(all.length, idx + 30); j++) {
    const m = all[j];
    if (m.id === dm.id || m.channel !== dm.channel || m.channel === 'email' || m.channel === 'voice') continue;
    const dt = Math.abs(new Date(m.ts + ':00Z').getTime() - t0) / 36e5;
    if (dt <= 48) near.push({ m, dt, dist: Math.abs(j - idx) });
  }
  // the why: same message if it carries a causal cue, else the best nearby causal message in the thread
  let whyMsg = null, why = null;
  if (has(norm(dm.text), CAUSAL).length) { whyMsg = dm; why = clauseAfter(dm.text, CAUSAL); }
  else {
    const ents = new Set(entitiesIn(dm.text));
    let best = null;
    for (const { m, dt } of near) {
      if (!has(norm(m.text), CAUSAL).length) continue;
      if (new Date(m.ts + ':00Z').getTime() < t0 - 36e5) continue; // reasons come with or after the decision (1h grace)
      const overlap = entitiesIn(m.text).filter(e => ents.has(e)).length;
      const s = 3 + overlap + (/^(si,?\s*)?(porque|ya que|es que|because|since)|^(va|si|ok),?\s*porque/.test(norm(m.text)) ? 1 : 0) - dt / 12;
      if (!best || s > best.s) best = { m, s };
    }
    if (best) { whyMsg = best.m; why = clauseAfter(best.m.text, CAUSAL) || best.m.text; }
  }
  const pool = norm(dm.text + ' ' + (whyMsg && whyMsg !== dm ? whyMsg.text : ''));
  const causalCut = new RegExp('\\s(' + CAUSAL.join('|') + ')(\\s|$).*$');
  const alternatives = [dm.text, ...(whyMsg && whyMsg !== dm ? [whyMsg.text] : [])]
    .flatMap(t => [...norm(t).matchAll(ALT_RE)].map(x => x[1].replace(causalCut, '').split(/\s+/).slice(0, 5).join(' ').trim())).filter(Boolean);
  const constraints = [...new Set([...pool.matchAll(CONS_RE)].map(x => x[1].trim()).filter(x => x.length > 1))];
  // who decided: explicit approver beats author
  let who = dm.author;
  const ap = norm(dm.text).match(/(?:lo autorizo|approved by|autorizado por|lo aprobo)\s+([a-z ]+)/);
  if (ap) for (const [p, al] of Object.entries(PEOPLE_ALIASES)) if (al.some(a => ap[1].startsWith(a))) who = p;
  // topic: sheet row label first, then the highest-priority entity in the decision text
  const topicSrc = dm.cell ? entitiesIn(dm.cell) : [];
  // the decision clause is the text before the reason; the reason often names other topics
  const cut = norm(dm.text).search(new RegExp('(^|[^a-z])(' + CAUSAL.join('|') + ')([^a-z]|$)'));
  const clause = cut > 0 ? dm.text.slice(0, cut) : dm.text;
  const topic = topicSrc[0] || entitiesIn(clause)[0] || entitiesIn(dm.text)[0] || null;
  // observable knowers: people who took part in the thread around the decision, plus explicit recipients
  const knowers = new Set([dm.author, ...(dm.to || [])]);
  if (whyMsg) knowers.add(whyMsg.author);
  for (const { m, dist } of near) if (dist <= 4) knowers.add(m.author);
  return {
    id: 'R-' + dm.id, decisionMsg: dm.id, whyMsg: whyMsg ? whyMsg.id : null,
    what: dm.text, why, alternatives, constraints, who, when: dm.ts, source: dm.source, channel: dm.channel,
    topic, entities: [...new Set(entitiesIn(dm.text + ' ' + (whyMsg ? whyMsg.text : '')))], knowers: [...knowers],
    evidence: [dm.id, ...(whyMsg && whyMsg !== dm ? [whyMsg.id] : [])],
  };
}

// ---------- 3. decision graph ----------
export function link(records, all) {
  const byTime = [...records].sort((a, b) => (a.when < b.when ? -1 : 1));
  const lastByTopic = {};
  const edges = [];
  for (const r of byTime) {
    r.supersedes = null; r.supersededBy = null;
    if (r.topic && lastByTopic[r.topic]) { const old = lastByTopic[r.topic]; r.supersedes = old.id; old.supersededBy = r.id; edges.push({ type: 'supersedes', from: r.id, to: old.id }); }
    if (r.topic) lastByTopic[r.topic] = r;
    for (const e of r.entities) edges.push({ type: 'about', from: r.id, to: e });
  }
  // cause -> effect: a decision whose reason mentions the topic of an earlier, still-active decision
  for (const r of byTime) {
    if (!r.why) continue;
    const whyEnts = entitiesIn(r.why);
    for (const o of byTime) if (o.when < r.when && o.id !== r.id && o.topic && o.topic !== r.topic && whyEnts.includes(o.topic)) edges.push({ type: 'caused', from: o.id, to: r.id });
  }
  // reuse: later messages that mention the topic
  for (const r of records) r.refs = r.topic ? all.filter(m => m.ts > r.when && m.id !== r.decisionMsg && m.id !== r.whyMsg && entitiesIn(m.text).includes(r.topic)).length : 0;
  return edges;
}

// ---------- 4. risk-of-loss score ----------
export const RISK = { tau: 365, phi: 0.3, refsSat: 8, wImpact: 0.6, wReuse: 0.4, high: 25, medium: 10 };
const IMPACT_CUES = [[1.0, ['soldadura', 'norma', 'calidad', 'epp', 'ppe', 'seguridad', 'safety', 'porosidad', 'espesor', 'micras', 'salt-spray', 'deforma', 'pandea', 'sat']],
  [0.8, ['cliente', 'clientes', 'descuento', 'margen', 'anticipo', 'credito', 'contado', 'precio', 'factura', 'facturas']],
  [0.7, ['proveedor', 'entrega', 'entregas', 'lead time', 'taller', 'cotizaciones', 'deliver', 'flete']]];
export function impactOf(r) {
  const t = norm(r.what + ' ' + (r.why || ''));
  for (const [w, cues] of IMPACT_CUES) if (has(t, cues).length) return w;
  return 0.4;
}
export function docLevel(r, all) {
  let d = r.source === 'sheet' ? 1.0 : r.source === 'email' ? ((all.find(m => m.id === r.decisionMsg).to || []).length >= 3 ? 0.9 : 0.6) : r.source === 'voice' ? 0.0 : 0.4;
  // later durable write-up of the same topic (sheet or group email) counts as documentation
  if (r.topic && all.some(m => m.ts > r.when && (m.source === 'sheet' || (m.source === 'email' && (m.to || []).length >= 3)) && entitiesIn((m.cell || '') + ' ' + m.text).includes(r.topic))) d = Math.max(d, 0.9);
  return d;
}
export function riskScore(r, all, people, now) {
  const age = (new Date(now + ':00Z') - new Date(r.when + ':00Z')) / 864e5;
  const K = r.knowers.filter(p => people[p]);
  const pGone = K.reduce((a, p) => a * people[p].pObs, 1);
  const F = 1 - Math.exp(-age / RISK.tau);
  const pLost = 1 - (1 - pGone) * (1 - RISK.phi * F);
  const D = r.why ? docLevel(r, all) : 0; // no written reason anywhere: the "why" lives only in heads
  const I = impactOf(r);
  const U = Math.min(1, Math.log2(1 + r.refs) / Math.log2(1 + RISK.refsSat));
  const V = RISK.wImpact * I + RISK.wReuse * U;
  const R = 100 * (1 - D) * pLost * V;
  const band = R >= RISK.high ? 'high' : R >= RISK.medium ? 'medium' : 'low';
  return { R: +R.toFixed(1), band, k: K.length, pGone: +pGone.toFixed(3), F: +F.toFixed(2), pLost: +pLost.toFixed(3), D, I, U: +U.toFixed(2), ageDays: Math.round(age) };
}

// ---------- 5. answering "why?" with a citation ----------
const LEX = { sheet: 'lamina', '14-gauge': 'calibre 14', gauge: 'calibre', supplier: 'proveedor', gates: 'porton', gate: 'porton', portones: 'porton',
  weld: 'soldadura', welds: 'soldadura', sueldan: 'soldadura', paint: 'pintura', painting: 'pintura', painted: 'pintura', pintamos: 'pintura', pintabamos: 'pintura',
  margin: 'margen', deposit: 'anticipo', clients: 'clientes', new: 'nuevos', deliveries: 'entregas', deliver: 'entregas', truck: 'camioneta',
  galvanized: 'galvanizado', galvanizados: 'galvanizado', panels: 'paneles', press: 'dobladora', brake: 'dobladora', reorder: 'reorden', quotes: 'cotizaciones', valid: 'vigencia',
  days: 'dias', thin: 'delgada', invoice: 'factura', factura: 'factura', facturas: 'factura', saturday: 'sabado', shift: 'turno', ppe: 'epp', cutting: 'corte', cash: 'contado', credit: 'credito',
  bolts: 'tornilleria', box: 'caja', thickness: 'espesor', school: 'escuela', guards: 'rejas', window: 'rejas', continuous: 'corrida', shop: 'taller',
  mandatory: 'obligatorio', shipping: 'embarque', ship: 'embarque', embarca: 'embarque', measure: 'prueba', track: 'riel', double: 'doble', wire: 'microalambre',
  buy: 'compramos', comprabamos: 'compramos', sliding: 'corredizo', meeting: 'junta', monday: 'lunes', deposito: 'anticipo', pure: 'puro', every: 'cada', other: 'quince' };
const STOP = new Set('por que why do we the a an el la los las de del en y o is are our to with for and not de un una se lo le nos al es did use used now only get'.split(' '));
const tok = s => norm(s).replace(/[^a-z0-9/ -]/g, ' ').split(/\s+/).filter(Boolean).flatMap(w => (LEX[w] || w).split(' ')).map(w => w.replace(/(es|s)$/, '')).filter(w => w.length > 1 && !STOP.has(w));
const PAST = ['antes', 'al principio', 'used to', 'use to', 'originally', 'comprabamos', 'pintabamos', 'pediamos', 'se abrio'];

export function buildIndex(records, all) {
  const docs = records.map(r => {
    const whyText = r.whyMsg ? all.find(m => m.id === r.whyMsg).text : '';
    return { r, toks: tok(r.what + ' ' + whyText + ' ' + r.alternatives.join(' ') + ' ' + r.entities.join(' ').replace(/_/g, ' ')) };
  });
  const N = docs.length, df = {};
  docs.forEach(d => new Set(d.toks).forEach(w => (df[w] = (df[w] || 0) + 1)));
  const avg = docs.reduce((a, d) => a + d.toks.length, 0) / N;
  return { docs, df, N, avg };
}
export function answer(q, idx, all, people) {
  const qt = tok(q.text), qn = norm(q.text), qEnts = entitiesIn(q.text);
  const wantPast = has(qn, PAST).length > 0;
  const k1 = 1.2, b = 0.75;
  const scored = idx.docs.map(({ r, toks }) => {
    let s = 0;
    for (const w of new Set(qt)) {
      const tf = toks.filter(x => x === w).length; if (!tf) continue;
      const idf = Math.log(1 + (idx.N - idx.df[w] + 0.5) / (idx.df[w] + 0.5));
      s += idf * (tf * (k1 + 1)) / (tf + k1 * (1 - b + b * toks.length / idx.avg));
    }
    if (r.topic && qEnts.includes(r.topic)) s += 1.5;
    if (r.supersededBy) s += wantPast ? 1.5 : -1.5;
    return { r, s };
  }).sort((a, b) => b.s - a.s);
  const top = scored[0];
  if (!top || top.s <= 0) return { text: q.lang === 'es' ? 'No encontré esa decisión.' : 'No decision found.', cites: [] };
  const r = top.r, m = id => all.find(x => x.id === id);
  const cite = id => { const x = m(id); return `[${x.id} · ${x.source}${x.channel.startsWith('wa:') ? ' ' + x.channel.slice(3) : ''} · ${people[x.author].name} · ${x.ts.slice(0, 10)}]`; };
  const es = q.lang === 'es';
  let text;
  if (r.why) text = `${es ? 'Decidió' : 'Decided by'} ${people[r.who].name}, ${r.when.slice(0, 10)}. ${es ? 'Por qué' : 'Why'}: ${r.why} ${cite(r.whyMsg)}` +
      (r.alternatives.length ? ` ${es ? 'Descartado' : 'Ruled out'}: ${r.alternatives[0]}.` : '') +
      (r.supersededBy ? ` ${es ? 'Ojo: ya fue reemplazada por' : 'Note: later replaced by'} ${r.supersededBy}.` : '');
  else text = `${es ? 'La decisión está registrada' : 'The decision is on record'} ${cite(r.decisionMsg)}, ${es ? 'pero nadie escribió por qué. Lo saben' : 'but nobody wrote down why. Known by'}: ${r.knowers.map(p => people[p].name).join(', ')}. ${es ? 'Marcada para preguntar.' : 'Flagged to ask.'}`;
  return { text, record: r.id, cites: r.why ? [r.whyMsg] : [r.decisionMsg], noWhy: !r.why, score: +top.s.toFixed(2), runnerUp: scored[1] ? scored[1].r.id : null };
}
