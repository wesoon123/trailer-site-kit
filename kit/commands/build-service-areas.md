---
description: Pick the states with the most need for a trailer type, then draft service area pages there with research, writer and checker subagents
argument-hint: <trailer> [how many pages, default 30] [state-slug to override the ranking]
---

Build drafts for: $ARGUMENTS
Trailer is one of: kitchen, dishwashing, laundry, shower, restroom, combination, refrigeration, sleeper, mancamp.
Do not ask for specs. Read `site-inputs.md`; where a detail is missing, leave it out or write "Request a quote", and list it at the end.

R=.agents/skills/state-trailer-service-area-builder/scripts/rank-states.mjs
Q=.agents/skills/state-trailer-service-area-builder/scripts/queue.mjs

0. Check prices first. Read `Snapshot date:` in `.agents/skills/state-trailer-pricing-builder/references/pricing-source.md`. If it is older than 30 days, or the user attached a newer price sheet export, run the `/price-trailer` steps from `state-trailer-pricing-builder` (pull the sheet, fall back to the snapshot, rewrite the snapshot and `src/data/pricing.json`). Say which source was used and the date. Pages may show a rate only if `pricing.json` has it; Pricelist figures are per rental period for their column (3+ months: per month), worded as the pricing skill says. A missing rate shows "Request a quote". Never copy figures from an attached export into a page, and never publish its Government, GSA, markup or cost columns.
1. Rank. If a state was named, use it and skip to step 2. Otherwise run the `demand-ranker` subagent, then show the top 5 with their reasons and the Census division of each. Work down that order. Re-run the ranker if `src/data/demand/demand.json` is older than 90 days.
2. Seed list. If `references/seeds/<state>.csv` does not exist, build it from the official municipal list (or Wikipedia's "List of municipalities in <State>" as a fallback) in the form `name|type|county|population`, with the source in a first comment line. Then `node $Q init <state>` and `node $Q next <state> <count>`. This lists places under 50,000 people that are still planned.
3. For each place, one at a time:
   a. Run the `service-area-researcher` subagent.
   b. On VERDICT SKIP: `node $Q mark <state> <place> skipped` and go to the next PLACE. A thin place never ends the state.
   c. Otherwise run `service-area-writer`, then `service-area-checker`.
   d. On FAIL, give the writer the problem list once. If it fails again, mark `failed`. On PASS, mark `draft`.
4. When the state has no planned places left, go to the next state in the ranking. Stop when the requested count is reached.
5. Never publish, deploy or mark a page live. Report: the ranking used, drafts, skips with reasons, failures, and open questions.

Lead each page with what the ranked demand signal suggests for the trailer, but only through facts in the place's research log. A state's rank is never evidence about a place.
