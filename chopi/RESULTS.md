# Chopi formalization model: results

**The measurement model behind the Chopi pilots.** Verified inputs: SAT 5% rate and 2025 ceiling (Q465,381.25), INE ENEI 2022 own-account income (Q2,877.40/month). Everything else is a labelled assumption (A1-A21 in `model.mjs`). Run with:

```
node chopi/model.mjs
```

Output also goes to `results.json`. Deterministic seed.

## Headline

| Group (share of simulated sellers) | Perceived NV > 0 without Chopi | With Chopi |
|---|---|---|
| All sellers (19,893 under the ceiling) | 0.0% | **21.6%** |
| Handicrafts and textiles (12%) | 0.0% | 94.3% |
| Coffee and packaged food (8%) | 0.0% | 83.6% |
| Export-fit sellers combined (20%) | 0.0% | **90.2%** |
| Other goods, local only (80%) | 0.0% | 3.8% |

Without Chopi, formalizing is negative for practically everyone: the 5% tax plus compliance and risk outweighs the small extra local sales. With Chopi, it flips for about 9 in 10 export-fit sellers and about 1 in 5 sellers overall.

The honest finding: **for sellers whose products cannot be exported, a store and marketing alone do not pay for a 5% tax on gross sales** (only 3.8% flip). The mechanism works where formality unlocks a channel with a much better price. That points Chopi to start with handicrafts, textiles and coffee.

## One typical handicraft seller (median sales, Q5,224/month)

| Term (Q/month) | Without Chopi | With Chopi |
|---|---|---|
| Believed benefit (beta x dProfit) | +19 | +750 |
| Tax (5%, incl. new sales) | -261 | -399 |
| Compliance (time + contador) | -213 | -10 |
| Risk | -100 | -30 |
| **Net, perceived** | **-555** | **+310** |

Chopi does not lower the tax. The tax goes up because sales go up. What changes is the benefit side and the cost of complying.

## Which lever does it (added one at a time, perceived | actual)

| Levers on | Perceived positive | Actually positive |
|---|---|---|
| Compliance automated | 0.0% | 0.4% |
| + Guided risk | 0.0% | 0.8% |
| + Store and marketing | 0.2% | 10.1% |
| + Export channel | 1.9% | 28.8% |
| + Peer proof (trust) | 21.7% | 28.8% |

Key result for the brief: after adding the export channel, formalizing already pays for 28.8% of sellers, but only 1.9% would *believe* it. The perception gap closes only with peer proof. That is the "why it becomes perceived as an advantage" part: the network makes the benefit visible.

## Sensitivity (share of all sellers positive with Chopi; base 21.6%)

| Assumption | Base | Low -> share | High -> share |
|---|---|---|---|
| A13 Export price vs local | 2.0x | 1.4x -> 8.1% | 3.0x -> 23.8% |
| A14 Export volume, share of units | 25% | 10% -> 9.0% | 40% -> 23.7% |
| A11 Trust with peer proof | 0.70 | 0.45 -> 9.0% | 0.90 -> 26.2% |
| A16 Chopi fee | 10% | 20% -> 13.4% | 5% -> 24.2% |
| A1 Seller gross margin | 40% | 30% -> 17.0% | 50% -> 26.4% |
| A12 Domestic online uplift | 10% | 3% -> 18.7% | 20% -> 27.8% |
| A17 Shipping per unit | 20% | 35% -> 18.7% | 10% -> 22.8% |
| A10 Perceived risk with Chopi | Q30 | Q80 -> 18.4% | Q0 -> 24.0% |
| A8 Compliance hours with Chopi | 1 h | 3 h -> 20.7% | 0.5 h -> 22.1% |

Most sensitive: export price, export volume and trust. Least: compliance hours (automating paperwork matters little on its own).

Joint scenarios: all pessimistic values together (1.4x price, 10% volume, trust 0.45, 20% fee, 3% uplift, 35% shipping, 200 sellers) gives **0.1%**, so the mechanism fails if the export channel is weak. All optimistic values gives 41.5% of all sellers and 100% of export-fit sellers.

## Network effect

| Sellers on the network | Share of export premium captured | All sellers positive | Handicraft sellers positive |
|---|---|---|---|
| 50 | 38.8% | 7.9% | 30.8% |
| 200 | 69.4% | 17.9% | 80.1% |
| 1,000 | 86.3% | 21.3% | 92.3% |
| 5,000 | 93.9% | 22.3% | 95.2% |
| 20,000 | 96.9% | 22.5% | 95.9% |

Only pricing accuracy is modelled as a network effect here; shipping consolidation and trust are held at their base values, so the real effect would be larger if those also improve with scale (not modelled).

## Assumptions (main)

A1 margin 40% (x0.75-1.25 per seller). A2 sales spread lognormal sigma 0.8, calibrated to ENEI income. A3-A4 compliance without Chopi 6 h/month + Q150 contador. A5 risk Q100. A6 trust 0.30 without proof. A7 local uplift from invoicing 3%. A8-A10 with Chopi: 1 h, no contador, risk Q30. A11 trust 0.70 with peer proof (+/-0.15 per seller). A12 online uplift 10% (lognormal per seller). A13 export price 2.0x local (informed by, not equal to, the Q100 vs Q400-500 huipil gap and specialty coffee prices). A14 export volume 25% of units x export fit. A15 fees 8%. A16 Chopi fee 10%. A17 shipping 20% of local price. A18 2,000 sellers. A19 product mix 12/8/80. A20 mispricing 0.5/sqrt(n). A21 per-seller variation. All current sales are assumed invoiced (conservative: maximum tax). Time is valued at income / 200 h.
