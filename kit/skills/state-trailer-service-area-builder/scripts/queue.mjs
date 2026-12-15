// Place queue kept in src/data/service-areas/<state>.json.
// Usage: queue.mjs init|next|mark <state> [count | place status]
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const LIMIT = 50000;
const [cmd, state, a, b] = process.argv.slice(2);
const die = (m) => { console.error(m); process.exit(1); };
if (!cmd || !/^[a-z-]+$/.test(state ?? '')) die('Usage: queue.mjs init|next|mark <state> [count | place status]');

const file = join('src', 'data', 'service-areas', `${state}.json`);
const load = () => (existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : { places: [] });
const save = (data) => { mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`); };
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const data = load();

if (cmd === 'init') {
  const seed = join(dirname(fileURLToPath(import.meta.url)), '..', 'references', 'seeds', `${state}.csv`);
  if (!existsSync(seed)) die(`No seed list for ${state}. Add references/seeds/${state}.csv (name|type|county|population) from an official source.`);
  const known = new Set(data.places.map((p) => p.slug));
  for (const line of readFileSync(seed, 'utf8').split(/\r?\n/)) {
    if (!line || line.startsWith('#')) continue;
    const [name, type, county, population] = line.split('|');
    if (known.has(slug(name))) continue;
    data.places.push({ name, slug: slug(name), type, county, population: Number(population), status: 'planned' });
  }
  save(data);
  console.log(`${data.places.length} places in ${file}`);
} else if (cmd === 'next') {
  const open = data.places
    .filter((p) => p.status === 'planned' && p.population < LIMIT)
    .sort((x, y) => y.population - x.population);
  console.log(JSON.stringify(open.slice(0, Number(a) || 30), null, 2));
} else if (cmd === 'mark') {
  if (!['planned', 'draft', 'skipped', 'failed', 'live'].includes(b)) die('Status must be planned, draft, skipped, failed or live.');
  const place = data.places.find((p) => p.slug === a);
  if (!place) die(`Unknown place: ${a}`);
  place.status = b;
  save(data);
  console.log(`${a}: ${b}`);
} else die(`Unknown command: ${cmd}`);
