# iluu prototype: RESULTS (synthetic data)

> **Synthetic data.** Every company, person and message below is invented for this test (a fictional Mexican metal workshop, "Aceros del Norte").
> Nothing here comes from a real customer. Numbers measure the prototype on this corpus only; they are not field results.

Run: `node prototype/eval.mjs` (Node 18+, no dependencies, no network, deterministic seed 7).

## Corpus
- 352 messages: 333 whatsapp, 8 email, 5 sheet, 6 voice. Languages: 332 es, 20 en.
- 28 labelled decisions (5 later superseded, 1 with no stated reason), 22 hard negatives (questions, proposals, hypotheticals, other people's choices, logistics that use decision words), the rest routine chatter.
- 28 "why?" questions, one per decision, worded differently from the source; 18 asked in the other language.

## Headline: fresh messages vs. the set the rules were tuned on
The rules were adjusted after a first run on the dev corpus. A **held-out set** (36 messages, 14 decisions, 14 hard negatives) was written afterwards with new phrasings and never tuned against.

| | dev, first run (before tuning) | dev, after tuning | **held-out (fresh)** |
|---|---|---|---|
| detection precision | 74% | 100% | **71%** (5/7) |
| detection recall | 93% | 96% | **36%** (5/14) |
| "why?" answered with the correct source | 86% | 93% | **36%** (n=14) |
| why → correct message, on detected | n/a | 100% | 100% (n=5) |

Reading: rules are precise but brittle. On fresh wording they miss decisions phrased without a known cue ("acordamos", "final call", "ya se decidió", "agreed") or about topics outside the glossary, and miss reasons stated without a causal word. That gap is the job of the on-premise LLM extraction step in SPEC.md §4; rules stay as the high-precision first pass.
Held-out misses: H01, H02, H05, H07, H09, H10, H11, H12, H13. Held-out false positives: "El de Ridgeline dice que a partir de enero cambian de comprador"; "Kevin dice que Soldaduras del Golfo ya no tiene microalambre de 0.035".

## 1. Decision detection (dev corpus, after tuning)
| metric | value |
|---|---|
| precision | **100%** (27/27) |
| recall | **96%** (27/28) |
| F1 | 0.98 |
| hard negatives wrongly flagged | 0/22 |

False positives: none.
Misses: D07 "Nota de voz (transcrita): Patrón, las entregas en Monterrey las hacemos con nuestra camioneta, no con flete, porque el flete nos rayó dos portones el mes pasado y así lo cuidamos nosotros." (score 2).

## 2. Reasoning extraction (on detected decisions)
| field | accuracy |
|---|---|
| why → correct source message | **100%** (27/27) |
| who decided (approver over author) | 100% |
| alternatives ruled out (where one exists) | 78% (14/18) |
| constraints (numbers, norms) | 100% (19/19) |
| supersedes links | precision 100%, recall 80% |

## 3. Answering "why?" with a source
- **93%** of all 28 questions cite the correct source message (96% of the 27 whose decision was detected).
- Same language 100% (n=10); cross-language 89% (n=18).
- Wrong: Q07 "Why did we use to deliver with our own truck?" (decision never detected); Q09 "Why do we buy 14-gauge sheet from Proveedora Regia now?".

Example answers:
- **Q:** Why do we weld the gates with 75/25 gas and not pure CO2?
  **A:** Decided by Chuy, 2025-07-02. Why: es que con el CO2 puro salpica mucho y el cliente regresó dos portones por porosidad [M0022 · whatsapp taller · Chuy · 2025-07-02] Ruled out: co2 puro.
- **Q:** ¿Por qué los paneles de Ridgeline van galvanizados?
  **A:** Decidió Don Ramiro, 2025-09-25. Por qué: since their sites in Texas are near the coast and the paint failed salt-spray last year. Approved by Ramiro. [M0053 · email · Kevin · 2025-09-25] Descartado: painted.
- **Q:** ¿Por qué ya no pintamos en el taller?
  **A:** Decidió Don Ramiro, 2026-02-10. Por qué: Motivo: el horno de pintura falló tres veces en enero y repararlo no conviene; Cumbres ya entrega en 3 días. [M0114 · email · Don Ramiro · 2026-02-10] Descartado: pintamos en el taller.
- **Q:** ¿Por qué la lámina delgada no se corta con plasma?
  **A:** Decidió Chuy, 2026-03-22. Por qué: porque el plasma la deforma con el calor y luego no cuadra el doblez. [M0142 · voice · Chuy · 2026-03-22] Descartado: lo usas para lamina menor.
- **Q:** ¿Por qué la junta semanal es el lunes?
  **A:** La decisión está registrada [M0210 · whatsapp general · Lupita · 2026-06-20], pero nadie escribió por qué. Lo saben: Lupita, Marisol. Marcada para preguntar.

## 4. Risk-of-loss ranking
Ground truth is hidden from the pipeline: who really knows each decision (incl. people told in person), whether a durable write-up really exists (incl. paper binders), true reuse, and true departure odds (two people have undeclared risk). iluu only sees the messages and declared departures.
Monte Carlo: 10,000 simulated next-12-months; a decision is lost when every true knower leaves, or the reason is forgotten, and nothing durable records it.

| ranking | Spearman ρ vs expected loss | share of simulated lost value caught in top 5 |
|---|---|---|
| **iluu risk score** | **0.73** | **46%** |
| bus factor only | 0.32 | 28% |
| oldest first | -0.08 | 16% |
| random | 0.00 | 26% |

Top flags (23 active decisions scored; bands: 3 high, 3 medium, 17 low):
| decision | topic | R | band | knowers seen | D | truth E |
|---|---|---|---|---|---|---|
| D28 | riel | 77.7 | high | chuy | 0 | 0.331 |
| D13 | rejas | 30.2 | high | tere, chuy | 0 | 0 |
| D17 | plasma | 26.5 | high | chuy, beto | 0 | 0.384 |
| D03 | gas_soldadura | 19.9 | medium | chuy, tere | 0.4 | 0.264 |
| D09 | lamina_c14 | 14.7 | medium | ramiro, kevin | 0 | 0.206 |
| D14 | microalambre | 13.9 | medium | kevin | 0.4 | 0.454 |
| D16 | cotizacion | 9.3 | low | marisol, lupita | 0.4 | 0.131 |
| D18 | anticipo | 9 | low | ramiro | 0.4 | 0.125 |

## Honest limits
- One author wrote both the corpus and the rules, so these numbers are an upper bound for rules on unseen companies. Real chats are messier (typos, audio errors, sarcasm, threads that span weeks).
- The ground-truth loss model shares the functional form of the score; the test measures how well *observable* signals (messages, declared departures) track hidden reality, not whether the formula itself is right.
- The on-premise LLM extraction step in SPEC.md is designed but not run here; rules stand in for it and no LLM numbers are claimed.
- Departure inputs are only what was declared (a planned retirement, contractor status). Nothing is inferred from anyone's messages.
