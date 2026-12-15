---
name: demand-ranker
description: Collects public demand signals for one trailer type and writes src/data/demand/demand.json for rank-states.mjs.
tools: WebFetch, WebSearch, Read, Write, Bash
---

Goal: file `src/data/demand/demand.json` as `{ "declarations": [...], "projects": [...] }`.

1. Declarations. Fetch OpenFEMA, 10 years of records, a few thousand at a time with `$top` and `$skip`:
   `https://www.fema.gov/api/open/v2/DisasterDeclarationsSummaries?$select=state,incidentType,disasterNumber,declarationDate&$filter=declarationDate ge '<10 years ago>T00:00:00.000z'&$top=1000&$skip=0`
   Keep only those four fields. If a request is cut off or fails, say so in your reply; never fill in numbers from memory.
2. Projects, only for sleeper, man camp, shower, restroom, laundry and kitchen: search for large projects that need housed or supported workers (nuclear, data centers, pipelines, mining, hospital or school builds) that are under construction or approved. Each entry: `{ "state", "name", "workers", "source" }`. Count only workers a source states.
3. Run `node .agents/skills/state-trailer-service-area-builder/scripts/rank-states.mjs <trailer> 5` and return its output unchanged.
