# iluu: algorithm specification v0.1

Status: one running pilot. Prototype results in `RESULTS.md`. Live demo: [iluu.mx](https://iluu.mx).

## 0. Problem

People leave and take the *why* with them. In a 2018 Panopto/YouGov survey of 1,001 US employees at organisations with 200+ staff, respondents estimated that **42%** of the knowledge they need to do their job is unique to them [P1]. That figure is self-reported and comes from larger US companies. We use it to frame the problem, not to size it for a small Mexican workshop.

Polanyi's line "we can know more than we can tell" [L1] is the hard part. Most of what a shop lead knows never gets written down. A lot of it does pass through work channels in small pieces, though: a WhatsApp reply, a comment on a spreadsheet cell, a voice note. Nonaka calls the conversion of tacit into explicit knowledge "externalisation" [L2, L3]. iluu tries to do that conversion automatically, but only for one thing: **decisions and the reasons behind them**. It does not try to capture "everything someone knows".

Design rationale research has tried to capture the *why* since IBIS (issues, positions, arguments) [L4] and QOC (questions, options, criteria) [L5]. Software architecture research has a name for the failure: **knowledge vaporisation**, which is what happens when decisions and their rationale are never recorded as first-class objects [L6]. These systems mostly failed because people had to fill them in by hand. iluu builds the rationale record from traces that people already leave while they work, and then asks them to confirm it.

## 1. Pipeline

```
consented sources ─► ingest & redact ─► detect decision events ─► extract decision record ─► link into decision graph ─► risk-of-loss ─► answer "why?" with citation
 (per-person,        (local, per          (rules pre-filter +       (local LLM, extractive,     (entities, supersedes,      (score + bands)   (retrieval over records,
  per-source)         connector)           local LLM classifier)     every field cites a span)   caused-by, about)                             answer quotes source)
```

### 1.1 Ingestion (consent first)
| connector | unit | what is kept | notes |
|---|---|---|---|
| WhatsApp (work groups the person opts in, Business account or user-initiated export) | message | text, author, timestamp, group id, reply-to | personal chats are excluded by default; allowlist per group |
| Email (work mailbox, OAuth scope read-only) | message | subject, body (signatures/quoted text stripped), from/to/cc, thread id | attachments: metadata only in v0 |
| Spreadsheets (shared sheets) | cell edit | sheet, row label, column, old → new value, cell comment, editor | row label gives the topic |
| Voice notes | transcript | local speech-to-text, speaker = sender | the audio is deleted after transcription unless the person keeps it |

Each item gets `{id, ts, source, channel, author, to[], text, lang, consent_scope}`. Before anything is stored, it passes redaction (§5).

### 1.2 Decision detection
**Definition.** A *decision event* is a message that **commits** an actor in the company to an option that changes future behaviour (a supplier, price, process, rule, spec or schedule) and has an identifiable decider.
These do **not** count: questions, proposals, hypotheticals, hedged statements, other people's choices (a client "decided"), status reports, stock movements, or meeting logistics.

**Features** (prototype weights; `iluu.mjs › decisionScore`):
| feature | weight | examples |
|---|---|---|
| strong commitment cue | +3 | decidimos, a partir de, desde hoy, ya no, en vez de, from now on, going with, approved by |
| medium cue | +2 | ya quedó, pasa al, le damos, llevan, cambió de |
| weak cue | +1 | entonces, ok, va, listo, sale |
| glossary entity present | +1 | lámina cal 14, dobladora, Ridgeline |
| causal cue present | +1 | porque, ya que, because, since |
| sheet edit of a value/rule column | +1 | margen 25% → 30% |
| question mark | −3 | |
| hedge | −3 | y si, podríamos, maybe, should we, todavía no |
| third-party choice | −3 | el cliente decidió, they decided |
| reason-first message | −3 | "porque …" opens the message (it is a *why*, not a decision) |
| stock movement in a sheet | −3 | existencia 34 → 28 |

Decision if score ≥ 4. **In production** this rule set is the cheap first pass. Messages scoring ≥ 1 within a thread window go to a local LLM classifier that returns `{is_decision, decider, confidence}`. Prior work treated decision detection in meetings as dialogue-act and topic-segment classification [L7], and we keep that framing.

### 1.3 Reasoning extraction: the decision record
```json
{
  "id": "R-M0109",
  "what": "a partir de febrero la lámina calibre 14 la traemos de Proveedora Regia",
  "why": "Monclova se tardó tres semanas en las últimas dos entregas y paramos el taller dos días",
  "alternatives": ["Monclova"],
  "constraints": ["72 horas"],
  "who": "ramiro",
  "when": "2026-01-20T07:50",
  "topic": "lamina_c14",
  "entities": ["lamina_c14", "flete"],
  "knowers": ["ramiro", "kevin"],
  "evidence": ["M0109"],
  "supersedes": "R-M0008",
  "status": "active | superseded | unconfirmed",
  "confirmed_by_decider": false
}
```
Rules for each field:
- **why**: the decision message itself if it has a causal cue. Otherwise, the best message in the same thread within 48 h, starting no more than 1 h before the decision. It must have a causal cue, and the score adds entity overlap, a reason-first opening and recency. If nothing qualifies, `why = null`. That is a finding in its own right: the decision is on record but its reason is not.
- **alternatives**: spans after *en vez de / en lugar de / instead of / rather than / ya no / no con / no por*.
- **constraints**: numbers with units (días, horas, %, micras, calibre), norms, "obligatorio".
- **who**: an explicit approver ("lo autorizó", "approved by") wins over the author.
- **topic**: the sheet row label first, then the highest-priority glossary entity in the decision clause (the text before the reason).
- **knowers**: author, explicit recipients, the author of the why, and anyone who posted within ±4 messages in the thread.

**LLM step (designed, not run in the prototype).** The model is an open-weight LLM running on the company's own machine. Nothing is sent to a third-party API. It gets the candidate window (decision ±8 messages) and must return the JSON above, where **every field carries the message id and character span it came from**. A validator drops any field whose span does not contain the claimed text. `unknown` is a valid answer. Rules fill fields when the LLM abstains. The decider gets a one-tap prompt: "¿Así fue? / Is this right?" Confirmed records get `confirmed_by_decider = true`.

Acceptance gates, measured with the same harness on held-out data:
- detection recall ≥ 0.80 at precision ≥ 0.85
- why-source accuracy ≥ 0.85
- "why?" answered with the correct source ≥ 0.80
- zero fields without a span

### 1.4 Decision graph
- Nodes are decisions, entities (materials, products, clients, suppliers, machines, processes) and people.
- Edges:
  - `about(decision → entity)`
  - `supersedes(new → old)` when a later decision has the same topic
  - `caused(earlier → later)` when the later decision's *why* names the topic of an earlier active decision
  - `knows(person → decision)`
- The newest decision on a topic is `active`. Older ones stay queryable as history ("why did we use to …?").

### 1.5 Retrieval and the answer to "why?"
- **Retrieval**: BM25 over each record's what + why + alternatives + entities.
- **Language**: a bilingual domain lexicon maps English and Spanish terms to one form, so "14-gauge sheet" matches "lámina calibre 14".
- **Ranking**: +1.5 when the question names the record's topic. Superseded records get +1.5 when the question asks about the past (antes, al principio, used to) and −1.5 otherwise. In production, a local embedding model replaces the lexicon.
- **Answer template**: "Decidió X, fecha. Por qué: … [message id · source · author · date]. Descartado: …". When the top record has no why, the answer says so, names who knows, and flags it.
- **Hard rule**: an answer that cannot cite a message is not given.

## 2. Risk-of-loss score

For each active decision *d*:

```
K      = observable knowers of d                    (k = |K| is the decision's bus factor)
p_i    = declared 12-month departure probability of person i
P_gone = Π_{i∈K} p_i                                (everyone who knows it leaves)
F      = 1 − exp(−age_days / τ)                     (reason fades with time, even if people stay)
P_lost = 1 − (1 − P_gone) · (1 − φ · F)
D      = documentation level ∈ [0,1]
I      = impact class ∈ {1.0 safety/quality/legal, 0.8 customer/price/billing, 0.7 supplier/delivery/process, 0.4 other}
U      = min(1, log2(1 + refs) / log2(1 + 8))       (reuse: later messages on the same topic)
V      = 0.6·I + 0.4·U
R(d)   = 100 · (1 − D) · P_lost · V
```

| parameter | value | meaning |
|---|---|---|
| τ | 365 days | time constant of forgetting a reason (design parameter, to be fitted on real data) |
| φ | 0.30 | maximum share of reasons forgotten while the knower stays (design parameter) |
| p_i | owner 0.05 · default 0.15 · external contractor 0.30 · declared departure inside horizon 0.90 | **only declared inputs** (§5). The defaults are placeholders the company sets, not cited turnover statistics |
| D | sheet 1.0 · email to ≥3 people 0.9 · 1:1 email 0.6 · group chat 0.4 · voice note / DM 0.0; a later durable write-up on the same topic raises it to 0.9; **no written why → D = 0** | |
| bands | **high ≥ 25** (ask the knower now: a 2-minute confirm or handover), **medium 10–25** (weekly digest), **low < 10** | |

**Why bus factor is not enough.** The truck factor is the smallest set of people whose departure would cripple a project [L8, L9]. Avelino et al. estimated it for 133 popular GitHub projects and found 65% had a truck factor ≤ 2 [L8]. iluu borrows the idea at the level of a single decision (*k* knowers). It then weights k by how likely those people are to leave, whether the reason is written anywhere durable, and how much the decision matters and gets reused. On the synthetic test, bus factor alone ranks expected loss at ρ = 0.32 and the full score at ρ = 0.73 (`RESULTS.md` §4).

**What a high score triggers.** Never anything aimed at the person. iluu asks the knower to confirm or expand the reason, drafts a handover note for them to approve, and shows the owner the list of decisions at risk.

## 3. Evaluation protocol (implemented in `prototype/eval.mjs`)
1. **Detection**: message-level precision, recall and F1 against gold decision messages, plus the hard-negative false-positive rate.
2. **Extraction**, on true positives: why-source accuracy, who accuracy, alternative recall, constraint recall, and supersedes precision and recall.
3. **Answering**: share of "why?" questions whose top cited message equals the gold reason message (for a decision with no reason: cites the decision and says no reason was recorded). Reported split into same-language and cross-language.
4. **Risk ranking**: hidden ground truth (true knowers, true documentation, true reuse, undeclared departure risk) → expected loss. Metrics: Spearman ρ, and the share of simulated lost value that falls in the top 5 flags (10,000 Monte Carlo years), against bus-factor-only, oldest-first and random baselines.
5. **Generalisation**: a held-out set written after tuning, never tuned against. The headline numbers come from this set.

## 4. Known gaps → next work
- Rules alone reach 36% recall on fresh wording (held-out), against 96% on the tuned set. The local LLM step (§1.3) exists to close that gap and is gated on the numbers above.
- The glossary is hand-seeded. Next step: iluu proposes entities, and an admin confirms them in one screen.
- Threads that span weeks, voice-transcription errors, and sarcasm are not modelled.
- The risk parameters (τ, φ, p defaults, weights) are design choices until they can be fitted on consented real data.

## 5. Privacy design
- **Consent is per person and per source**, and it can be revoked at any time. Revoking it deletes that person's captured items and the records that depend only on them. iluu runs in the background only where a person turned it on.
- **Scopes**: only work groups, mailboxes and sheets the person allowlists. Personal chats are excluded by default. No keystrokes, no screenshots, no location.
- **Data stays with the company**: processing (speech-to-text, LLM, index) runs on the company's own machine or tenant. Company data is never used to train third-party models.
- **Redaction before storage**: phone numbers, emails, bank/card/ID numbers, addresses, and health or family details are masked by pattern plus named-entity rules. Only decision-relevant spans are kept long-term. Raw messages expire after 90 days, and confirmed decision records remain.
- **The person sees what is captured**: each person gets a personal feed of every record that cites them, with *correct*, *make private* and *delete*. Nothing enters the shared graph until a 24-hour review window has passed or the person confirms it.
- **No people analytics**: iluu does not score productivity, sentiment or loyalty. Departure inputs are only what the person or the company explicitly declares (a planned retirement date, contractor status, a handover date). Nothing is inferred from messages.
- **Audit**: every query and answer is logged with its citations. The log is visible to the company admin and cannot be switched off by the operator.
- **Legal**: the design aims to fit Mexican personal-data law and the work-channel consent the employer holds. Formal legal review is pending.

## Sources (each verified by web search, Dec 2026)
- [P1] Panopto (with YouGov), *Workplace Knowledge and Productivity Report*, 2018. 1,001 US adults at organisations with ≥200 employees. 42% of job knowledge reported as unique to the individual. https://www.panopto.com/?p=2088 · coverage: https://www.hrdive.com/news/inefficient-knowledge-sharing-costs-large-us-businesses-47m-a-year/527892/
- [L1] M. Polanyi, *The Tacit Dimension*, 1966 ("we can know more than we can tell", p. 4).
- [L2] I. Nonaka, "A Dynamic Theory of Organizational Knowledge Creation," *Organization Science* 5(1):14–37, 1994. doi:10.1287/orsc.5.1.14
- [L3] I. Nonaka & H. Takeuchi, *The Knowledge-Creating Company*, Oxford University Press, 1995 (SECI model).
- [L4] W. Kunz & H. W. J. Rittel, "Issues as Elements of Information Systems," Working Paper 131, IURD, UC Berkeley, 1970. https://escholarship.org/uc/item/5cj786v8
- [L5] A. MacLean, R. Young, V. Bellotti, T. Moran, "Questions, Options, and Criteria: Elements of Design Space Analysis," *Human–Computer Interaction* 6(3–4):201–250, 1991. doi:10.1080/07370024.1991.9667168
- [L6] A. Jansen & J. Bosch, "Software Architecture as a Set of Architectural Design Decisions," WICSA 2005, pp. 109–120. doi:10.1109/WICSA.2005.61
- [L7] P.-Y. Hsueh & J. D. Moore, "What Decisions Have You Made?: Automatic Decision Detection in Meeting Conversations," NAACL-HLT 2007, pp. 25–32. https://aclanthology.org/N07-1004/
- [L8] G. Avelino, L. Passos, A. Hora, M. T. Valente, "A Novel Approach for Estimating Truck Factors," ICPC 2016. doi:10.1109/ICPC.2016.7503718 · arXiv:1604.06766
- [L9] V. Cosentino, J. L. Cánovas Izquierdo, J. Cabot, "Assessing the Bus Factor of Git Repositories," SANER 2015, pp. 499–503. doi:10.1109/SANER.2015.7081864
- [L10] P. Lewis et al., "Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks," NeurIPS 2020. arXiv:2005.11401 (pattern for answering from retrieved, citable sources).
