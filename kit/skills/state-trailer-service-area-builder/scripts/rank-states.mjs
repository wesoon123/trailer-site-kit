// Rank states by likely need for one trailer type.
// Usage: rank-states.mjs <trailer> [top=5] [file=src/data/demand/demand.json]
// The file holds { "declarations": [{state, incidentType, disasterNumber, declarationDate}],
//                  "projects": [{state, name, workers}] }   (see agents/demand-ranker.md)
import { readFileSync } from 'node:fs';

const DIVISIONS = {
  Pacific: 'AK CA HI OR WA', Mountain: 'AZ CO ID MT NM NV UT WY',
  'West North Central': 'IA KS MN MO ND NE SD', 'East North Central': 'IL IN MI OH WI',
  'West South Central': 'AR LA OK TX', 'East South Central': 'AL KY MS TN',
  'South Atlantic': 'DC DE FL GA MD NC SC VA WV', 'Mid-Atlantic': 'NJ NY PA',
  'New England': 'CT MA ME NH RI VT',
};
const divisionOf = (st) => Object.keys(DIVISIONS).find((d) => DIVISIONS[d].split(' ').includes(st)) ?? 'Unknown';

// Weight of each FEMA incident type for each trailer type. Anything not listed counts 0.
const SITE_LOSS = { Hurricane: 3, Flood: 2, Tornado: 3, Fire: 2, 'Severe Storm': 1, Earthquake: 2, 'Coastal Storm': 2, 'Dam/Levee Break': 2 };
const COLD_POWER = { Hurricane: 3, 'Severe Ice Storm': 3, Snowstorm: 2, 'Winter Storm': 2, Fire: 2, 'Severe Storm': 2, Flood: 1, Tornado: 1 };
const WEIGHTS = {
  kitchen: { events: SITE_LOSS, projects: 0.5 },
  dishwashing: { events: SITE_LOSS, projects: 0.5 },
  laundry: { events: SITE_LOSS, projects: 0.7 },
  shower: { events: SITE_LOSS, projects: 0.8 },
  restroom: { events: SITE_LOSS, projects: 0.8 },
  combination: { events: SITE_LOSS, projects: 0.8 },
  refrigeration: { events: COLD_POWER, projects: 0.1 },
  sleeper: { events: { Hurricane: 1, Fire: 1, Flood: 1 }, projects: 3 },
  mancamp: { events: { Hurricane: 1, Fire: 1, Flood: 1 }, projects: 3 },
};

const [trailer, top = '5', file = 'src/data/demand/demand.json'] = process.argv.slice(2);
if (!WEIGHTS[trailer]) { console.error(`Trailer must be one of: ${Object.keys(WEIGHTS).join(', ')}`); process.exit(2); }
const data = JSON.parse(readFileSync(file, 'utf8'));
const { events, projects: projectWeight } = WEIGHTS[trailer];
const now = new Date();
const years = (d) => (now - new Date(d)) / 31557600000;

// One disaster number counts once per state. Events in the last 3 years count double; older than 10 years, not at all.
const seen = new Set();
const score = {};
const add = (st) => (score[st] ??= { points: 0, events: {}, projects: [] });
for (const e of data.declarations ?? []) {
  const w = events[e.incidentType];
  const age = years(e.declarationDate);
  if (!w || !(age >= 0 && age <= 10)) continue;
  const key = `${e.state}|${e.disasterNumber ?? `${e.incidentType}${e.declarationDate}`}`;
  if (seen.has(key)) continue;
  seen.add(key);
  const s = add(e.state);
  s.points += w * (age <= 3 ? 2 : 1);
  s.events[e.incidentType] = (s.events[e.incidentType] ?? 0) + 1;
}
for (const p of data.projects ?? []) {
  const s = add(p.state);
  s.points += projectWeight * Math.min(10, (p.workers ?? 100) / 100);
  s.projects.push(p.name);
}

const ranked = Object.entries(score).sort((a, b) => b[1].points - a[1].points).slice(0, Number(top));
console.log(`Top ${ranked.length} states for ${trailer} trailers (declarations since ${now.getFullYear() - 10}, recent 3 years count double):`);
ranked.forEach(([st, s], i) => {
  const ev = Object.entries(s.events).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${n} ${k}`).join(', ');
  console.log(`${i + 1}. ${st} (${divisionOf(st)}) score ${s.points.toFixed(0)}: ${ev || 'no declarations'}${s.projects.length ? `; projects: ${s.projects.join(', ')}` : ''}`);
});
