# Chopi: why formal becomes the advantage

Mechanism spec. This is the model used to measure the Chopi pilots with B2B farms in Guatemala.

## 1. The problem in one line

About 7 in 10 workers in Guatemala are informal (INE ENEI 2022: 71.1%; ENEIC second quarter 2025: 66.2%). For a seller in a market or a village, formalizing looks like one thing: a tax taken out of a small income. The benefits are invisible, so nobody chooses it.

Survey evidence fits this. In GEM Guatemala 2021-2022, the most cited reasons entrepreneurs gave for not formalizing were: they see no benefit (39.9%), operating formally is expensive (19.8%), they do not know how (16.8%). These three answers map onto three terms of the model below.

## 2. The mechanism as a model

For one seller, per month, in quetzales:

```
Perceived net value of formalizing
  NV = beta x dProfit  -  Tax  -  Compliance  -  Risk
```

| Term | Meaning | Without Chopi | What Chopi changes |
|---|---|---|---|
| dProfit | Extra margin from channels that only open once you are formal | Small: a few buyers who need an invoice | Online store with built-in marketing; export channel (international payments, consolidated shipping, translated listings) that requires a NIT/RTU |
| beta | How much of the promised benefit the seller believes (0 to 1) | Low: "I see no benefit" (GEM 39.9%) | Peer proof: the network shows real sales results of sellers like them |
| Tax | Pequeño Contribuyente: 5% of invoiced sales | 5% of current sales | Same rate. Chopi does not lower taxes; it raises what the tax buys access to. New sales are taxed too |
| Compliance | Time, paperwork, knowledge, paid help | Hours per month plus a contador | Invoicing (FEL) and monthly filings prepared automatically from store sales |
| Risk | Fear of fines, audits, losing flexibility | High, unknown rules | Guided compliance, reminders, clear status |

Formalizing flips when `NV > 0`. The point of Chopi is that it does not argue with sellers about taxes. It changes the other side of the equation: formal status becomes the key that unlocks channels a single informal seller cannot reach.

### Why one seller cannot do this alone

Each of these has a fixed cost that is too high for one seller with sales of a few thousand quetzales a month, and low per seller when shared across many:

- **Market intelligence**: what sells in which country, at what price.
- **Pricing**: knowing the export price instead of the price a middleman offers.
- **Translation and listings**: product photos, descriptions in English, sizes and materials.
- **Marketing**: ads and content for a store that nobody knows yet.
- **Consolidated shipping**: one export shipment for many sellers instead of one courier parcel each.
- **Payments**: international card and wallet payments go through providers that ask for a registered business. Shopify Payments is not offered in Guatemala, so stores rely on third-party providers, which verify the merchant.

Chopi's thesis is a centralization of intelligence: AI does these jobs once, for everyone, and each seller gets the result as a ready store.

## 3. Verified Guatemalan parameters

| Parameter | Value | Source |
|---|---|---|
| Informality, employed population | 71.1% (ENEI 2022); 66.2% (ENEIC Q2 2025) | INE, reported by OECD and USAC IIES; different surveys and methods, not a clean trend |
| Pequeño Contribuyente rate | 5% of invoiced amount; invoices give buyers no VAT credit | SAT via AGN (April 2025) |
| Pequeño Contribuyente ceiling | Q465,381.25 per year in 2025 (125 minimum wages, Decreto 31-2024; before: Q150,000) | SAT via AGN, Prensa Libre |
| 2026 ceiling | Reported as Q500,285 by a secondary source; not confirmed with SAT | Treat as unverified |
| Average monthly income, own-account worker | Q2,877.40 (ENEI 2022); non-agricultural own-account Q2,669.20 | INE via Prensa Libre, 25 Feb 2023 |
| To export | Exporter code from VUPE (SEADEX web); AGEXPORT lists commercial license (patente) and RTU among requirements | AGEXPORT / VUPE |
| US de minimis | Duty-free entry for parcels of US$800 or less suspended for all countries from 29 Aug 2025 (EO 14324); suspension continued in 2026 and upheld by the Court of International Trade on 13 Aug 2026; statute ends it for commercial shipments from 1 Jul 2027 | Federal Register, CBP, Troutman, Axios |
| Handmade sector exports | US$38,416,861 in Jan-Sep 2024 (sector Hecho a Mano) | AGEXPORT via AGN |
| Weaver price gap (testimony) | Weavers ask Q400-500 for a huipil; middlemen offer about Q100 | Trama Textiles leader quoted by EntreMundos (journalism, not a study) |
| Coffee price gap (specialty) | Guatemala Cup of Excellence 2025 lots: US$15.20 to US$143.10/lb; total US$656,953 for 23,972.6 lb (about US$27.40/lb, own calculation). ICE arabica (Sep 2025) settled at 301.85 US cents/lb on 14 Jul 2025 | Alliance for Coffee Excellence; StoneX. Top auction lots are not typical coffee; this shows the ceiling of the gap, not the average |

What the US rule change means for Chopi: since every commercial parcel to the US now needs a customs entry with duties, the cheap "informal parcel" route is gone. Documented, invoiced, consolidated shipments are now the realistic route, which is one more reason the export channel requires formal status. Duty rates change often; the model does not try to predict them and folds them into the shipping and fee assumptions.

Not verified, and therefore not used as facts: a single study of what share of the retail price weavers keep; courier rates for a consolidated shipment; how the 5% regime applies to export invoices (to confirm with SAT before launch).

## 4. The centralized intelligence layer

What is shared across sellers (anonymized and aggregated, never one seller's private data):

- **Demand signals**: searches, clicks, add-to-cart and sales by product category and destination market.
- **Price response (elasticity)**: how conversion changes with price, per category and market.
- **Best sellers by market**: which categories, colors, sizes and materials sell in each country.
- **Logistics data**: real shipping cost and time per route, returns, duty paid.

Predictive pieces:

| Piece | Inputs | Output |
|---|---|---|
| Price suggestion | Category, materials, hours of work, photos; network prices and conversion for similar items per market; shipping and fees | Suggested price per market, with a floor that covers cost and the seller's time |
| Export-fit score (0 to 1) | Category, weight and size, fragility, regulatory flags (for example food), demand signals for similar items abroad, the seller's capacity | Score plus the top markets; decides whether to open the export channel for that product |
| Peer proof | Results of sellers in the same category and region | "Sellers like you sold X in their first months": the input that raises beta |

## 5. Why it gets better with more sellers (network effect)

1. **Better prices**: price error falls roughly with the square root of sellers per category. In the model, mispricing is `0.5 / sqrt(sellers in category)`; with few sellers a seller captures less of the export premium.
2. **Cheaper shipping**: more sellers in a region fill consolidated shipments, so the shipping cost per unit falls.
3. **More trust**: more peer results make the benefit visible, which raises beta. This is the perception lever.
4. **Better export-fit scores**: more outcomes to learn from, so fewer products are sent to markets that do not want them.

Each new seller makes the store of the next seller better, which an individual seller could never buy.

## 6. Model and limits

`model.mjs` simulates 20,000 informal sellers (sales calibrated so average income matches the ENEI own-account figure), with three product groups, and compares NV without and with Chopi. Sellers above the Pequeño Contribuyente ceiling are excluded. All non-verified numbers are labelled A1 to A21 in the code and in RESULTS.md, and the main ones are varied in a sensitivity analysis.

Limits: the model is static (one month in steady state), does not model competition between sellers, does not model the general tax regime, and uses assumed product shares. It is a way to reason about the mechanism, not a forecast.
