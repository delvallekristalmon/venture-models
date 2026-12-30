# Venture models · iluu and Chopi

![Node](https://img.shields.io/badge/node-%E2%89%A518-339933?logo=node.js&logoColor=white)
![Dependencies](https://img.shields.io/badge/dependencies-0-blue)
![License](https://img.shields.io/badge/license-MIT-lightgrey)

The models behind two of my ventures. Both try to capture something a system usually loses: **why a team decided** (iluu) and **what makes going formal worth it for an informal seller** (Chopi). Each folder has a spec, the code and its results, and runs with one command.

| | Question | Code | Spec | Results |
|---|---|---|---|---|
| **iluu** | Can we keep the reasoning behind a small company's decisions, and answer "why?" with the source? | [`iluu/prototype`](iluu/prototype) | [SPEC](iluu/SPEC.md) | [RESULTS](iluu/RESULTS.md) |
| **Chopi** | When does formalizing pay for an informal seller in Guatemala, and what changes it? | [`chopi/model.mjs`](chopi/model.mjs) | [SPEC](chopi/SPEC.md) | [RESULTS](chopi/RESULTS.md) |

## iluu: decision memory

People leave and take the *why* with them. iluu reads the work channels a team opts into (WhatsApp, email, spreadsheets, voice notes), detects the moment a decision is made, extracts what was decided, why, the alternatives and who, links it to earlier decisions, scores how likely that knowledge is to be lost, and answers "why did we…?" quoting the original message.

```
consented sources → detect decision → extract record → link into a graph → risk of loss → answer "why?" with the source
```

- Rules first for precision, a local language model for the phrasings rules miss (SPEC §4).
- Every answer cites the message it came from.
- Evaluated on a dev set and a held-out set written afterwards, so tuning can't hide the misses. Both are reported.

Status: one running pilot. Live demo at [iluu.mx](https://iluu.mx).

## Chopi: why formal becomes the advantage

About 7 in 10 workers in Guatemala are informal (INE). For a seller, going formal looks like a 5% tax and nothing back. Chopi pools AI across many sellers (pricing, translation, marketing, consolidated shipping), so a tax ID unlocks an export store that no seller could pay for alone.

```
perceived net value of formalizing  NV = β·ΔProfit − Tax − Compliance − Risk
```

The model simulates 20,000 sellers with verified inputs (SAT rates and ceiling, INE income) and labelled assumptions, and finds where the sign of NV flips. Headline: formalizing pays off for about 9 in 10 sellers with exportable goods (handicrafts, textiles, coffee) once Chopi is in place, and for almost none without it. It is the model used to measure the Chopi pilots with B2B farms in Guatemala.

## Run it

Node.js 18 or later. No install, no dependencies, no network. Every run is seeded.

```
npm run iluu     # decision detection and "why?" answers → iluu/RESULTS.md
npm run chopi    # formalization model → chopi/results.json
```

## Related

- [MindVerse model](https://github.com/delvallekristalmon/mindverse-model) · knowledge tracing with voice, pupil and conversation signals, tested on two research benchmarks.

## Author

**Kristal Del Valle**, founder and CEO of iluu (with co-founder and CTO Roberto Arizpe) and co-founder of Chopi.

## License

[MIT](LICENSE)