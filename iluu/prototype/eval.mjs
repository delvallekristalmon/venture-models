// Runs the iluu prototype on the SYNTHETIC corpus and measures it.
// node eval.mjs   -> prints metrics, writes results.json and ../RESULTS.md
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { buildCorpus } from './corpus.mjs';
import { buildHeldout } from './heldout.mjs';
import { detect, decisionScore, extract, link, riskScore, buildIndex, answer, RISK, THRESHOLD, norm } from './iluu.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const C = buildCorpus(7);
const { messages: all, gold, questions, people, now } = C;

// 1. detection
const detected = detect(all);
const predIds = new Set(detected.map(m => m.id));
const goldIds = new Set(gold.map(g => g.decisionMsg));
const tp = [...predIds].filter(x => goldIds.has(x)), fp = [...predIds].filter(x => !goldIds.has(x)), fn = [...goldIds].filter(x => !predIds.has(x));
const P = tp.length / predIds.size, Rc = tp.length / goldIds.size, F1 = 2 * P * Rc / (P + Rc);
const hardNeg = C.labelled.filter(m => m.role === 'neg');
const hardNegFP = hardNeg.filter(m => predIds.has(m.id)).length;

// 2. extraction
const records = detected.map(m => extract(m, all));
const edges = link(records, all);
const byDec = Object.fromEntries(records.map(r => [r.decisionMsg, r]));
let whyOk = 0, whyN = 0, altOk = 0, altN = 0, consOk = 0, consN = 0, whoOk = 0, topicN = 0;
const extractionRows = [];
for (const g of gold) {
  const r = byDec[g.decisionMsg]; if (!r) continue;
  whyN++; if ((r.whyMsg || null) === g.whyMsg) whyOk++;
  if (g.alt) { altN++; if (r.alternatives.some(a => a.includes(norm(g.alt)) || norm(g.alt).includes(a))) altOk++; }
  if (g.cons) { consN++; if (r.constraints.some(c => c.includes(norm(g.cons)) || norm(g.cons).includes(c))) consOk++; }
  if (r.who === g.who) whoOk++;
  extractionRows.push({ id: g.id, why: (r.whyMsg || null) === g.whyMsg, who: r.who === g.who, topic: r.topic });
}
// supersedes links, evaluated on decision ids
const rec2gold = Object.fromEntries(gold.filter(g => byDec[g.decisionMsg]).map(g => [byDec[g.decisionMsg].id, g.id]));
const predSup = edges.filter(e => e.type === 'supersedes').map(e => `${rec2gold[e.from]}>${rec2gold[e.to]}`);
const goldSup = gold.filter(g => g.supersedes).map(g => `${g.id}>${g.supersedes}`);
const supTP = predSup.filter(x => goldSup.includes(x)).length;
const supP = predSup.length ? supTP / predSup.length : 0, supR = supTP / goldSup.length;
const causal = edges.filter(e => e.type === 'caused').map(e => `${rec2gold[e.from]}->${rec2gold[e.to]}`);

// 3. answering "why?"
const idx = buildIndex(records, all);
const goldById = Object.fromEntries(gold.map(g => [g.id, g]));
const decLang = g => all.find(m => m.id === g.decisionMsg).lang;
const qa = questions.map(q => {
  const a = answer(q, idx, all, people);
  const ok = a.cites[0] === q.goldSource && (!q.expectNoWhy || a.noWhy);
  const g = goldById[q.gold];
  return { q: q.id, lang: q.lang, cross: q.lang !== decLang(g), detectedGold: !!byDec[g.decisionMsg], ok, cites: a.cites, gold: q.goldSource, answer: a.text, text: q.text };
});
const qaAcc = qa.filter(x => x.ok).length / qa.length;
const qaDet = qa.filter(x => x.detectedGold);
const qaAccDet = qaDet.filter(x => x.ok).length / qaDet.length;
const qaCross = qa.filter(x => x.cross), qaSame = qa.filter(x => !x.cross);

// 4. risk ranking vs hidden ground truth
const goldActive = gold.filter(g => !gold.some(h => h.supersedes === g.id));
const ageOf = ts => (new Date(now + ':00Z') - new Date(ts + ':00Z')) / 864e5;
const truth = g => {
  const pGone = g.knowersTrue.reduce((a, p) => a * people[p].pTrue, 1);
  const F = 1 - Math.exp(-ageOf(g.ts) / RISK.tau);
  const I = 0.6 * g.impact + 0.4 * Math.min(1, Math.log2(1 + g.refsTrue) / Math.log2(9));
  const noWhy = !g.whyMsg;
  return { I, F, pGone, E: I * (g.docTrue && !noWhy ? 0 : 1) * (1 - (1 - pGone) * (1 - RISK.phi * F)) };
};
const rows = goldActive.filter(g => byDec[g.decisionMsg]).map(g => {
  const r = byDec[g.decisionMsg];
  return { id: g.id, topic: g.topic, ...riskScore(r, all, people, now), knowers: r.knowers, truth: truth(g), g };
});
const rank = (arr) => { const s = arr.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]); const out = Array(arr.length); let i = 0; while (i < s.length) { let j = i; while (j + 1 < s.length && s[j + 1][0] === s[i][0]) j++; for (let k = i; k <= j; k++) out[s[k][1]] = (i + j) / 2 + 1; i = j + 1; } return out; };
const spearman = (a, b) => { const ra = rank(a), rb = rank(b), n = a.length, ma = (n + 1) / 2; let num = 0, da = 0, db = 0; for (let i = 0; i < n; i++) { num += (ra[i] - ma) * (rb[i] - ma); da += (ra[i] - ma) ** 2; db += (rb[i] - ma) ** 2; } return num / Math.sqrt(da * db); };
const E = rows.map(r => r.truth.E);
function rngf(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
// Monte Carlo: 10,000 simulated next-12-months. Who leaves, what gets forgotten, what is lost.
function captured(scoreArr, K = 5, sims = 10000) {
  const order = scoreArr.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]).slice(0, K).map(x => x[1]);
  const top = new Set(order), r = rngf(42);
  let lostTot = 0, lostTop = 0;
  for (let s = 0; s < sims; s++) {
    const gone = Object.fromEntries(Object.entries(people).map(([p, v]) => [p, r() < v.pTrue]));
    rows.forEach((row, i) => {
      const g = row.g; if (g.docTrue && g.whyMsg) return;
      const lost = g.knowersTrue.every(p => gone[p]) || r() < RISK.phi * row.truth.F;
      if (lost) { lostTot += row.truth.I; if (top.has(i)) lostTop += row.truth.I; }
    });
  }
  return lostTop / lostTot;
}
const iluuScore = rows.map(r => r.R);
const ageScore = rows.map(r => r.ageDays);
const busScore = rows.map(r => -r.k + r.ageDays / 1e4);
const r0 = rngf(9); const randomScores = Array.from({ length: 200 }, () => rows.map(() => r0()));
const baselines = {
  iluu: { rho: spearman(iluuScore, E), cap5: captured(iluuScore) },
  busFactorOnly: { rho: spearman(busScore, E), cap5: captured(busScore) },
  oldestFirst: { rho: spearman(ageScore, E), cap5: captured(ageScore) },
  random: { rho: randomScores.reduce((a, s) => a + spearman(s, E), 0) / randomScores.length, cap5: randomScores.slice(0, 40).reduce((a, s) => a + captured(s, 5, 1500), 0) / 40 },
};
const flags = [...rows].sort((a, b) => b.R - a.R);

// 5. HELD-OUT set: written after tuning, never tuned against
const HO = buildHeldout();
const hoDet = detect(HO.messages);
const hoPred = new Set(hoDet.map(m => m.id)), hoGold = new Set(HO.gold.map(g => g.decisionMsg));
const hoTP = [...hoPred].filter(x => hoGold.has(x)).length;
const hoP = hoPred.size ? hoTP / hoPred.size : 0, hoR = hoTP / hoGold.size, hoF1 = hoP + hoR ? 2 * hoP * hoR / (hoP + hoR) : 0;
const hoRec = hoDet.map(m => extract(m, HO.messages)); link(hoRec, HO.messages);
const hoByDec = Object.fromEntries(hoRec.map(r => [r.decisionMsg, r]));
const hoWhyN = HO.gold.filter(g => hoByDec[g.decisionMsg]).length;
const hoWhyOk = HO.gold.filter(g => hoByDec[g.decisionMsg] && hoByDec[g.decisionMsg].whyMsg === g.whyMsg).length;
const hoIdx = buildIndex(hoRec, HO.messages);
const hoQA = HO.questions.map(q => ({ q, a: answer(q, hoIdx, HO.messages, people) }));
const hoQAok = hoQA.filter(({ q, a }) => a.cites[0] === q.goldSource).length;
const heldout = { n: HO.messages.length, decisions: HO.gold.length, hardNegatives: HO.hardNegatives, precision: hoP, recall: hoR, f1: hoF1, tp: hoTP, predicted: hoPred.size,
  falsePositives: [...hoPred].filter(x => !hoGold.has(x)).map(id => HO.messages.find(m => m.id === id).text),
  misses: HO.gold.filter(g => !hoPred.has(g.decisionMsg)).map(g => g.id), whyAcc: hoWhyN ? hoWhyOk / hoWhyN : 0, whyN: hoWhyN, qaAcc: hoQAok / HO.questions.length, qaN: HO.questions.length };
// first run of the rules on the dev corpus, before any tuning (recorded by hand from that run)
const firstRun = { precision: 26 / 35, recall: 26 / 28, qaAcc: 24 / 28 };

const pct = x => (100 * x).toFixed(0) + '%';
const out = {
  label: 'SYNTHETIC DATA: invented workshop, invented people, invented messages',
  corpus: { messages: all.length, bySource: all.reduce((a, m) => ((a[m.source] = (a[m.source] || 0) + 1), a), {}), byLang: all.reduce((a, m) => ((a[m.lang] = (a[m.lang] || 0) + 1), a), {}), decisions: gold.length, hardNegatives: hardNeg.length, questions: questions.length },
  detection: { threshold: THRESHOLD, tp: tp.length, fp: fp.length, fn: fn.length, precision: P, recall: Rc, f1: F1, hardNegFP, hardNegN: hardNeg.length,
    falsePositives: fp.map(id => all.find(m => m.id === id).text), misses: fn.map(id => ({ id: gold.find(g => g.decisionMsg === id).id, text: all.find(m => m.id === id).text, score: decisionScore(all.find(m => m.id === id)).score })) },
  extraction: { whyAcc: whyOk / whyN, whyN, altRecall: altOk / altN, altN, consRecall: consOk / consN, consN, whoAcc: whoOk / whyN, supersedes: { precision: supP, recall: supR, predicted: predSup, gold: goldSup }, causalEdges: causal },
  qa: { accuracy: qaAcc, n: qa.length, accuracyOnDetected: qaAccDet, nDetected: qaDet.length, cross: { n: qaCross.length, acc: qaCross.filter(x => x.ok).length / qaCross.length }, same: { n: qaSame.length, acc: qaSame.filter(x => x.ok).length / qaSame.length }, wrong: qa.filter(x => !x.ok).map(x => ({ q: x.q, text: x.text, cited: x.cites[0], gold: x.gold, detectedGold: x.detectedGold })), examples: qa.filter(x => ['Q15', 'Q27', 'Q17', 'Q03', 'Q08'].includes(x.q)).map(x => ({ q: x.text, a: x.answer })) },
  heldout, firstRun,
  risk: { params: RISK, n: rows.length, baselines, top: flags.slice(0, 8).map(r => ({ id: r.id, topic: r.topic, R: r.R, band: r.band, k: r.k, knowers: r.knowers, D: r.D, pGone: r.pGone, truthE: +r.truth.E.toFixed(3) })), bands: flags.reduce((a, r) => ((a[r.band] = (a[r.band] || 0) + 1), a), {}) },
};
writeFileSync(join(here, 'results.json'), JSON.stringify(out, null, 2));

const b = out.risk.baselines;
const md = `# iluu prototype: RESULTS (synthetic data)

> **Synthetic data.** Every company, person and message below is invented for this test (a fictional Mexican metal workshop, "Aceros del Norte").
> Nothing here comes from a real customer. Numbers measure the prototype on this corpus only; they are not field results.

Run: \`node prototype/eval.mjs\` (Node 18+, no dependencies, no network, deterministic seed 7).

## Corpus
- ${out.corpus.messages} messages: ${Object.entries(out.corpus.bySource).map(([k, v]) => `${v} ${k}`).join(', ')}. Languages: ${Object.entries(out.corpus.byLang).map(([k, v]) => `${v} ${k}`).join(', ')}.
- ${gold.length} labelled decisions (5 later superseded, 1 with no stated reason), ${hardNeg.length} hard negatives (questions, proposals, hypotheticals, other people's choices, logistics that use decision words), the rest routine chatter.
- ${questions.length} "why?" questions, one per decision, worded differently from the source; ${qaCross.length} asked in the other language.

## Headline: fresh messages vs. the set the rules were tuned on
The rules were adjusted after a first run on the dev corpus. A **held-out set** (${heldout.n} messages, ${heldout.decisions} decisions, ${heldout.hardNegatives} hard negatives) was written afterwards with new phrasings and never tuned against.

| | dev, first run (before tuning) | dev, after tuning | **held-out (fresh)** |
|---|---|---|---|
| detection precision | ${pct(firstRun.precision)} | ${pct(P)} | **${pct(heldout.precision)}** (${heldout.tp}/${heldout.predicted}) |
| detection recall | ${pct(firstRun.recall)} | ${pct(Rc)} | **${pct(heldout.recall)}** (${heldout.tp}/${heldout.decisions}) |
| "why?" answered with the correct source | ${pct(firstRun.qaAcc)} | ${pct(qaAcc)} | **${pct(heldout.qaAcc)}** (n=${heldout.qaN}) |
| why → correct message, on detected | n/a | ${pct(whyOk / whyN)} | ${pct(heldout.whyAcc)} (n=${heldout.whyN}) |

Reading: rules are precise but brittle. On fresh wording they miss decisions phrased without a known cue ("acordamos", "final call", "ya se decidió", "agreed") or about topics outside the glossary, and miss reasons stated without a causal word. That gap is the job of the on-premise LLM extraction step in SPEC.md §4; rules stay as the high-precision first pass.
Held-out misses: ${heldout.misses.join(', ') || 'none'}. Held-out false positives: ${heldout.falsePositives.map(t => '"' + t + '"').join('; ') || 'none'}.

## 1. Decision detection (dev corpus, after tuning)
| metric | value |
|---|---|
| precision | **${pct(P)}** (${tp.length}/${predIds.size}) |
| recall | **${pct(Rc)}** (${tp.length}/${goldIds.size}) |
| F1 | ${F1.toFixed(2)} |
| hard negatives wrongly flagged | ${hardNegFP}/${hardNeg.length} |

False positives: ${fp.length ? fp.map(id => '"' + all.find(m => m.id === id).text + '"').join('; ') : 'none'}.
Misses: ${fn.length ? out.detection.misses.map(x => `${x.id} "${x.text}" (score ${x.score})`).join('; ') : 'none'}.

## 2. Reasoning extraction (on detected decisions)
| field | accuracy |
|---|---|
| why → correct source message | **${pct(whyOk / whyN)}** (${whyOk}/${whyN}) |
| who decided (approver over author) | ${pct(whoOk / whyN)} |
| alternatives ruled out (where one exists) | ${pct(altOk / altN)} (${altOk}/${altN}) |
| constraints (numbers, norms) | ${pct(consOk / consN)} (${consOk}/${consN}) |
| supersedes links | precision ${pct(supP)}, recall ${pct(supR)} |

## 3. Answering "why?" with a source
- **${pct(qaAcc)}** of all ${qa.length} questions cite the correct source message (${pct(qaAccDet)} of the ${qaDet.length} whose decision was detected).
- Same language ${pct(out.qa.same.acc)} (n=${qaSame.length}); cross-language ${pct(out.qa.cross.acc)} (n=${qaCross.length}).
- Wrong: ${out.qa.wrong.map(w => `${w.q} "${w.text}"${w.detectedGold ? '' : ' (decision never detected)'}`).join('; ') || 'none'}.

Example answers:
${out.qa.examples.map(e => `- **Q:** ${e.q}\n  **A:** ${e.a}`).join('\n')}

## 4. Risk-of-loss ranking
Ground truth is hidden from the pipeline: who really knows each decision (incl. people told in person), whether a durable write-up really exists (incl. paper binders), true reuse, and true departure odds (two people have undeclared risk). iluu only sees the messages and declared departures.
Monte Carlo: 10,000 simulated next-12-months; a decision is lost when every true knower leaves, or the reason is forgotten, and nothing durable records it.

| ranking | Spearman ρ vs expected loss | share of simulated lost value caught in top 5 |
|---|---|---|
| **iluu risk score** | **${b.iluu.rho.toFixed(2)}** | **${pct(b.iluu.cap5)}** |
| bus factor only | ${b.busFactorOnly.rho.toFixed(2)} | ${pct(b.busFactorOnly.cap5)} |
| oldest first | ${b.oldestFirst.rho.toFixed(2)} | ${pct(b.oldestFirst.cap5)} |
| random | ${b.random.rho.toFixed(2)} | ${pct(b.random.cap5)} |

Top flags (${out.risk.n} active decisions scored; bands: ${Object.entries(out.risk.bands).map(([k, v]) => `${v} ${k}`).join(', ')}):
| decision | topic | R | band | knowers seen | D | truth E |
|---|---|---|---|---|---|---|
${out.risk.top.map(t => `| ${t.id} | ${t.topic} | ${t.R} | ${t.band} | ${t.knowers.join(', ')} | ${t.D} | ${t.truthE} |`).join('\n')}

## Honest limits
- One author wrote both the corpus and the rules, so these numbers are an upper bound for rules on unseen companies. Real chats are messier (typos, audio errors, sarcasm, threads that span weeks).
- The ground-truth loss model shares the functional form of the score; the test measures how well *observable* signals (messages, declared departures) track hidden reality, not whether the formula itself is right.
- The on-premise LLM extraction step in SPEC.md is designed but not run here; rules stand in for it and no LLM numbers are claimed.
- Departure inputs are only what was declared (a planned retirement, contractor status). Nothing is inferred from anyone's messages.
`;
writeFileSync(join(here, '..', 'RESULTS.md'), md);
console.log(JSON.stringify({ detection: { P, Rc, F1, fp: out.detection.falsePositives, misses: out.detection.misses }, extraction: out.extraction, qa: { acc: qaAcc, accDet: qaAccDet, cross: out.qa.cross, wrong: out.qa.wrong }, risk: out.risk }, null, 1));
