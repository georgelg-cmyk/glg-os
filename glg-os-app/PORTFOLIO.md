# GLG Alpha Fund — Theoretical Portfolio

**Mandate:** Beat the S&P 500 (SPY) and Nasdaq-100 (QQQ) on a total-return basis,
using the strict screening framework (valuation gates, quality gates, hard
tripwires, regime awareness). Tracked live in the app's **Fund** tab.

- **Inception:** 2026-07-10 (entries and benchmark baselines lock at the first
  live mark after launch, so fund and benchmarks start from the same instant).
- **Structure:** 68% invested across 8 names, 32% cash reserve for alert-price
  buys. Cash is modelled at 0% (real T-bill carry ~4%/yr is deliberately not
  credited — a handicap in the benchmarks' favour).
- **Honesty clause:** this is a *theoretical* portfolio. No returns are
  guaranteed; most active portfolios lose to the index. The point is to test
  the process in public, with rules written before outcomes are known.

## Inception holdings (weights fixed at entry)

| # | Ticker | Weight | Thesis (one line) | Exit tripwire (any one → sell, no renegotiation) |
|---|--------|--------|-------------------|--------------------------------------------------|
| 1 | UBER | 12% | ~13x fwd EPS, +20% trips, ~$10B FCF; robotaxi fear vs. AV-aggregator hedge | Trip growth <12% YoY, or a major AV fleet goes exclusive/direct at scale |
| 2 | INTU | 12% | −66% from high on AI fear while raising guidance; 11.6x fwd for a monopoly | Second consumer guidance cut, or QuickBooks Online growth <12% |
| 3 | CRM  | 10% | Worst-in-Dow pricing implies perpetual decline vs Agentforce ARR +205% | cRPO growth <7%, rising dollar attrition, or Agentforce growth <100% while <$3B |
| 4 | ADBE | 10% | ~11% FCF yield; AI-first ARR tripled; $25B buyback | Organic ARR growth <9% for 2 qtrs, or no permanent CEO by Q4 2026 |
| 5 | AMZN | 8%  | AWS +28% (15-qtr high), record 13.1% op margin; 25x fwd | AWS growth <20%, or another capex raise with FCF still negative |
| 6 | BABA | 6%  | Cloud +40% external, AI revenue tripling, ~14x; China discount = why half-size | Cloud growth <25%, regulatory re-escalation |
| 7 | NVO  | 5%  | GLP-1 duopoly at 12x; Medicare obesity coverage began 1 Jul | 2027 guidance also negative, or obesity share loss accelerating vs LLY |
| 8 | BP   | 5%  | 5.3% growing dividend, balance-sheet repair, Shell-bid optionality | Dividend cut, or Brent <$55 for a quarter with buybacks still suspended |
| — | CASH | 32% | Reserve for alert triggers below | — |

## Buy alerts (deploy reserve ONLY at trigger; size noted)

| Ticker | Trigger | Size | Conditions beyond price |
|--------|---------|------|--------------------------|
| GOOGL | ≤$320 | 6% | — (earnings 22 Jul) |
| META  | ≤$560 | 6% | — |
| NVDA  | ≤$175 | 5% | No hyperscaler capex-plateau signal in the interim |
| SPOT  | ≤$440 | 4% | Or any price after NA Premium subs stabilize |
| DASH  | ≤$170 | 4% | — |
| SOFI  | ≤$14  | 3% | AND after 29-Jul print AND charge-offs <3% |
| LULU  | ≤$105 | 3% | AND consensus EPS estimates stop falling |
| PYPL  | ≤$42  | 3% | Branded checkout FXN growth still ≥0 |
| QCOM  | ≤$150 | 3% | — |
| AMD   | ≤$350 | 3% | — |
| PLTR  | ≤$105 | 3% | — |
| DUOL  | ≤$110 | 3% | Post early-Aug earnings only |

Reserve is 32%; alerts sum to more. First-triggered, first-bought; if several
trigger in one drawdown, priority = the strict board ranking at that time.

## Standing rules

1. **Tripwires are exits, not discussion points.** Any tripwire hit → position
   sold at next mark, logged below with the price and reason.
2. **No averaging down** into a name whose tripwire has fired.
3. **Position cap:** any holding >15% by drift is trimmed back to its target
   weight on the next weekly review.
4. **Earnings restraint:** no NEW position initiated within 3 days before that
   name's earnings date.
5. **Theme cap:** AI-cluster names (AMZN/BABA/CRM/ADBE/INTU count as
   half-exposure; NVDA/META/GOOGL/AMD full) may not exceed 50% of invested
   capital combined.
6. **Review cadence:** mark-to-market daily via the Fund tab (one tap);
   decision review weekly and at every earnings event in the calendar below.
7. **Benchmark honesty:** performance is measured against BOTH SPY and QQQ
   since the same inception instant. Underperform both for 6 consecutive
   months → the strategy, not the market, is declared wrong.

## Earnings calendar (Jul–Sep 2026)

- 22 Jul GOOGL · 28 Jul AZN + FOMC (28–29) · 29 Jul SOFI
- Late Jul: META, AMZN, PYPL, SPOT · Early Aug: UBER, DASH, AMD, DUOL, PLTR
- Late Aug: NVDA, CRM, INTU (FY-end) · Sept: ADBE, Dreamforce · Late Sept: MU FQ4

## Decision log

| Date (UK) | Action | Detail |
|-----------|--------|--------|
| 2026-07-10 | INCEPT | 8 holdings + 32% cash as above. Regime ~40–45/100 (CPI 4.2%, Fed on hold with hiking bias, index at records on AI capex). Deliberately underweight the crowded AI-momentum complex (no NVDA/AMD/MU at inception); overweight punished-quality software (INTU/CRM/ADBE = 32%). AZN ejected from alerts 9 Jul after second Phase 3 failure (Wainua). LULU/PYPL/META/NVDA demoted to alerts 6–10 Jul per strict gates. |
| 2026-07-17 | REVIEW — NO TRADES | Regime upgraded to ~50–55: June CPI fell 0.4% MoM (biggest drop in 6+ yrs), annual 3.5% vs 3.8% expected, core 2.6%; Sept hike odds 75%→63% (Warsh testimony constructive). TSMC beat (rev +36%, NI +77%) but RAISED capex to $60–64B — semis broke on it (MU plunged, AMD −5%, NVDA down): the no-NVDA/AMD/MU inception bet worked this week (Nasdaq −1.2% from baseline vs S&P −0.1%). GOOGL −4% on Gemini 3.5 Pro delay (~$355; alert ≤$320 intact, earnings 22 Jul, 3-day rule blocks pre-print entry). CRM top-3 S&P gainer Thu (+3.4%, $167). BABA biggest detractor (~$117, ~−13% vs reference entry) on China softness, since recovering +12% in 2 days on DOJ settlement + cloud catalysts — tripwire (cloud <25% / regulatory re-escalation) NOT hit, DOJ settlement is de-escalation → HOLD. No holding tripwires fired; cash reserve unchanged; AMD ≤$350 alert now within reach — watching, not anticipating. |
