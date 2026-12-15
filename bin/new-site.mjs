#!/usr/bin/env node
// new-trailer-site: start or update a trailer rental website repo with the team kit
// (skills, master prompt, design, site inputs, data skeletons). No dependencies; Node 18.17+.

import { createInterface } from 'node:readline/promises';
import process from 'node:process';
import { cp, mkdir, readFile, writeFile, readdir, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const KIT = join(ROOT, 'kit');
const PKG = JSON.parse(await readFile(join(ROOT, 'package.json'), 'utf8'));

const SUPER9 = [
  'Mobile Commercial Kitchen / Portable Kitchen',
  'Commercial Dishwashing / Commercial Dishwashing Machine',
  'Refrigerated / Portable Refrigerated / Walk-in Cooler & Freezer',
  'Shower & Restroom Bathroom Combination',
  'Shower / Mobile Shower / Portable Shower',
  'Restroom Bathroom / Portable Restroom Bathroom',
  'Laundry / Mobile Laundry / Portable Laundry',
  'Sleeper / Bunkbed / Portable Sleeper',
  'Remote Man Camp Basecamp / Remote Workforce Housing',
];

const STATES = [
  ['AL', 'Alabama'], ['AK', 'Alaska'], ['AZ', 'Arizona'], ['AR', 'Arkansas'], ['CA', 'California'],
  ['CO', 'Colorado'], ['CT', 'Connecticut'], ['DE', 'Delaware'], ['DC', 'District of Columbia'], ['FL', 'Florida'],
  ['GA', 'Georgia'], ['HI', 'Hawaii'], ['ID', 'Idaho'], ['IL', 'Illinois'], ['IN', 'Indiana'],
  ['IA', 'Iowa'], ['KS', 'Kansas'], ['KY', 'Kentucky'], ['LA', 'Louisiana'], ['ME', 'Maine'],
  ['MD', 'Maryland'], ['MA', 'Massachusetts'], ['MI', 'Michigan'], ['MN', 'Minnesota'], ['MS', 'Mississippi'],
  ['MO', 'Missouri'], ['MT', 'Montana'], ['NE', 'Nebraska'], ['NV', 'Nevada'], ['NH', 'New Hampshire'],
  ['NJ', 'New Jersey'], ['NM', 'New Mexico'], ['NY', 'New York'], ['NC', 'North Carolina'], ['ND', 'North Dakota'],
  ['OH', 'Ohio'], ['OK', 'Oklahoma'], ['OR', 'Oregon'], ['PA', 'Pennsylvania'], ['RI', 'Rhode Island'],
  ['SC', 'South Carolina'], ['SD', 'South Dakota'], ['TN', 'Tennessee'], ['TX', 'Texas'], ['UT', 'Utah'],
  ['VT', 'Vermont'], ['VA', 'Virginia'], ['WA', 'Washington'], ['WV', 'West Virginia'], ['WI', 'Wisconsin'],
  ['WY', 'Wyoming'],
];

// The 9 U.S. Census divisions (colors sampled from the approved reference map) and the 4 regions the USA map pills use.
const DIVISIONS = {
  'Pacific': { region: 'West', color: '#FFB800', states: ['AK', 'CA', 'HI', 'OR', 'WA'] },
  'Mountain': { region: 'West', color: '#FFA000', states: ['AZ', 'CO', 'ID', 'MT', 'NM', 'NV', 'UT', 'WY'] },
  'West North Central': { region: 'Midwest', color: '#3F7D3A', states: ['IA', 'KS', 'MN', 'MO', 'ND', 'NE', 'SD'] },
  'East North Central': { region: 'Midwest', color: '#1E5128', states: ['IL', 'IN', 'MI', 'OH', 'WI'] },
  'West South Central': { region: 'South', color: '#4AAFF8', states: ['AR', 'LA', 'OK', 'TX'] },
  'East South Central': { region: 'South', color: '#0093F0', states: ['AL', 'KY', 'MS', 'TN'] },
  'South Atlantic': { region: 'South', color: '#1B3A6F', states: ['DC', 'DE', 'FL', 'GA', 'MD', 'NC', 'SC', 'VA', 'WV'] },
  'Mid-Atlantic': { region: 'Northeast', color: '#F26A0F', states: ['NJ', 'NY', 'PA'] },
  'New England': { region: 'Northeast', color: '#F52027', states: ['CT', 'MA', 'ME', 'NH', 'RI', 'VT'] },
};
const MAX_FOCUS = 6;

function divisionOf(abbr) {
  const name = Object.keys(DIVISIONS).find((d) => DIVISIONS[d].states.includes(abbr));
  return { division: name, region: DIVISIONS[name].region };
}

// "Florida, tx, UT" -> [['FL','Florida'], ['TX','Texas'], ['UT','Utah']]; null if any item is not a state
function parseFocus(value) {
  const items = String(value || '').split(/[,;]+/).map((x) => x.trim()).filter(Boolean);
  const found = items.map(findState);
  if (!items.length || found.some((s) => !s)) return null;
  return [...new Map(found.map((s) => [s[0], s])).values()];
}

// Which Super 9 category a domain or brand name is about, read from its keywords. First match wins; combination goes first.
const FOCUS_RULES = [
  [/showerrestroom|restroomshower|showerandrestroom|showercombo|combination|bathroomshower|showerbathroom/, 4],
  [/dishwash|warewash|dishmachine|dishtrailer|dish/, 2],
  [/refrigerat|cooler|freezer|reefer|coldstorage|walkin/, 3],
  [/kitchen|catering/, 1],
  [/laundry|laundromat|washer/, 7],
  [/sleeper|bunkhouse|bunkbed|bunk|dormitory/, 8],
  [/mancamp|basecamp|workforcehousing|workcamp|camp/, 9],
  [/restroom|bathroom|toilet|lavatory|portapotty|portaloo|latrine|sanitation|handwash/, 6],
  [/shower/, 5],
];
// For each category, the categories of the same family that fill the other 30%, nearest first
// (Kitchen family 1-3; Remote man camp family 4-9, with shower, restroom and combination kept next to each other).
const COMPANIONS = {
  1: [3, 2], 2: [1, 3], 3: [1, 2],
  4: [5, 6, 9, 7, 8], 5: [4, 6, 9, 7, 8], 6: [4, 5, 9, 7, 8],
  7: [9, 5, 4, 8, 6], 8: [9, 5, 7, 4, 6], 9: [8, 5, 7, 4, 6],
};
const DEFAULT_FOCUS = 1;

function inferFocus(domain, brand) {
  const hostOf = (d) => String(d || '').toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0].replace(/\.[a-z.]+$/, '');
  for (const text of [hostOf(domain), String(brand || '').toLowerCase()]) {
    const compact = text.replace(/[^a-z0-9]/g, '');
    for (const [pattern, n] of FOCUS_RULES) {
      const hit = pattern.exec(compact);
      if (hit) return { primary: n, secondary: COMPANIONS[n][0], reason: `"${hit[0]}" in "${text}"` };
    }
  }
  return { primary: DEFAULT_FOCUS, secondary: COMPANIONS[DEFAULT_FOCUS][0], reason: 'no trailer keyword in the domain or brand; default' };
}

const FILL = '[FILL IN]';

const USAGE = `new-trailer-site ${PKG.version}

Start a new trailer rental website repo, or update an existing one, with the team kit.

Usage:
  new-trailer-site create <folder> [--next] [--inputs <file.json>] [--force]
  new-trailer-site sync <folder> [--design]

create   Make <folder> (or add to an existing project) with:
           .agents/skills/        the page-building skills (homepage, equipment, service area, calculator, pricing, basecamp tabs)
           .claude/commands/      the /price-trailer command
           public/equipment/      the team's equipment photos (WebP)
           NEW-SITE-PROMPT.md     master prompt with the build phases
           DESIGN.md              visual direction
           AGENTS.md, CLAUDE.md   tell Codex and Claude to read the kit first
           site-inputs.md         this site's details (asked for, or read from --inputs)
           src/data/...           USA map and service-area data skeletons
         --next     also set up a Next.js App Router + TypeScript project first
         --inputs   read the site details from a JSON file instead of asking
         --force    overwrite an existing site-inputs.md, DESIGN.md and data skeletons

sync     Update an existing site to the latest kit: skills and NEW-SITE-PROMPT.md.
         Never touches site-inputs.md or src/data.
         --design   also replace DESIGN.md (otherwise a customized DESIGN.md is kept)

Examples:
  new-trailer-site create temp123-prompt --next
  new-trailer-site create temp123-prompt --next --inputs examples/temp123-prompt.inputs.json
  new-trailer-site sync ../temp123-prompt
`;

// ---------- helpers ----------

function fail(message) {
  console.error(`\nError: ${message}\n`);
  process.exit(1);
}

function parseArgs(argv) {
  const out = { _: [], flags: {} };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--inputs') {
      out.flags.inputs = argv[i + 1];
      i += 1;
    } else if (a.startsWith('--')) {
      out.flags[a.slice(2)] = true;
    } else if (a === '-h') {
      out.flags.help = true;
    } else {
      out._.push(a);
    }
  }
  return out;
}

function slugify(text) {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function findState(value) {
  const v = String(value || '').trim().toLowerCase();
  return STATES.find(([abbr, name]) => abbr.toLowerCase() === v || name.toLowerCase() === v) || null;
}

function superNumber(value) {
  const n = Number(String(value).trim().replace('#', ''));
  return Number.isInteger(n) && n >= 1 && n <= 9 ? n : null;
}

const FIELDS = [
  { key: 'brand', label: 'Brand name', required: true },
  { key: 'domain', label: 'Production domain (https://...)', required: true },
  { key: 'previewUrl', label: 'Preview URL' },
  {
    key: 'scope',
    label: 'Site scope: national or state',
    def: () => 'national',
    check: (v) => ['national', 'state'].includes(v.toLowerCase()) || 'Type national or state.',
  },
  {
    key: 'homeState',
    label: 'Home state (name or 2-letter code)',
    required: true,
    check: (v) => Boolean(findState(v)) || 'Not a U.S. state or DC.',
  },
  { key: 'dispatch', label: 'Verified dispatch locations (e.g. City, ST)' },
  { key: 'phone', label: 'Phone', def: () => '+1 (800) 443-5212' },
  {
    key: 'hours247',
    label: 'Is the phone answered 24/7? yes or no (controls the "Emergency call 24/7" button)',
    def: () => 'yes',
    check: (v) => ['yes', 'no'].includes(v.toLowerCase()) || 'Type yes or no.',
  },
  { key: 'email', label: 'Email' },
  { key: 'formEndpoint', label: 'Quote form endpoint URL (blank = no form, call-first only)' },
  {
    key: 'primary',
    label: 'Primary service, Super 9 number (blank = read it from the domain name)',
    check: (v) => v === '' || Boolean(superNumber(v)) || 'Type a number from 1 to 9, or leave blank.',
  },
  {
    key: 'secondary',
    label: 'Secondary service, Super 9 number (blank = chosen from the same family; none = no secondary)',
    check: (v) => v === '' || v === 'none' || Boolean(superNumber(v)) || 'Type a number from 1 to 9, none, or leave blank.',
  },
  { key: 'split', label: 'Keyword split primary / secondary / other', def: () => '70 / 15 / 15' },
  { key: 'units', label: 'Units you rent and where (blank to fill in later)' },
  { key: 'extraRates', label: 'Rates not in the equipment directory (blank for none)' },
  { key: 'manCampPrice', label: 'Man camp package price with billing period, or unconfirmed (blank = unconfirmed)' },
  { key: 'deliveryRates', label: 'Starting delivery price by trailer length, e.g. 20 ft $995, 40 ft $2,995 (blank for none)' },
  {
    key: 'homepageMap',
    label: 'Homepage map: USA incident map or state map',
    def: (a) => (a.scope === 'state' ? 'state map' : 'USA incident map'),
  },
  {
    key: 'focusStates',
    label: `Focus states to highlight on the USA map, up to ${MAX_FOCUS}, comma separated (the rest stay gray)`,
    def: (a) => (findState(a.homeState) ? findState(a.homeState)[1] : ''),
    check: (v) => {
      const list = parseFocus(v);
      if (!list) return 'Use state names or 2-letter codes, separated by commas.';
      return list.length <= MAX_FOCUS || `Pick ${MAX_FOCUS} states or fewer.`;
    },
    skip: (a) => a.scope === 'state',
  },
  {
    key: 'stateOrder',
    label: 'State build order',
    def: (a) => `${a.focusStates || findState(a.homeState)[1]} first, then by demand`,
    skip: (a) => a.scope === 'state',
  },
  { key: 'repository', label: 'Repository URL' },
  { key: 'photos', label: 'Real photo folder' },
  { key: 'brandColors', label: 'Brand colors / logo', def: () => 'Part C defaults' },
  { key: 'examplePages', label: 'Team example pages' },
  { key: 'vault', label: 'Second brain vault: folder path or repo URL (blank for none)' },
];

function normalize(raw) {
  const a = {};
  for (const f of FIELDS) {
    const v = raw[f.key];
    a[f.key] = v === undefined || v === null ? '' : String(v).trim();
  }
  a.scope = (a.scope || 'national').toLowerCase();
  if (a.hours247) a.hours247 = a.hours247.toLowerCase();
  const focus = parseFocus(a.focusStates);
  if (focus) a.focusStates = focus.map((s) => s[1]).join(', ');
  for (const f of FIELDS) {
    if (f.skip && f.skip(a)) continue;
    if (a[f.key] !== '' || !f.def) continue;
    if (f.key === 'stateOrder' && !findState(a.homeState)) continue;
    a[f.key] = f.def(a);
  }
  a.focusNote = '';
  if (!superNumber(a.primary)) {
    const f = inferFocus(a.domain, a.brand);
    a.primary = String(f.primary);
    if (!a.secondary) a.secondary = String(f.secondary);
    a.focusNote = `read from the name: ${f.reason}. Primary #${f.primary} gets 70%, the same family fills the other 30%. Change the two lines above to override.`;
  } else if (!a.secondary) {
    a.secondary = String(COMPANIONS[superNumber(a.primary)][0]);
    a.focusNote = `primary given; secondary #${a.secondary} chosen from the same family. Change it to override.`;
  }
  if (a.secondary === 'none') a.secondary = '';
  if (a.domain && !/^https?:\/\//i.test(a.domain)) a.domain = `https://${a.domain}`;
  if (a.previewUrl && !/^https?:\/\//i.test(a.previewUrl)) a.previewUrl = `https://${a.previewUrl}`;
  return a;
}

function validate(a) {
  const problems = [];
  for (const f of FIELDS) {
    if (f.skip && f.skip(a)) continue;
    const v = a[f.key];
    if (f.required && !v) {
      problems.push(`${f.key}: required`);
      continue;
    }
    if (f.check && v !== '') {
      const ok = f.check(v);
      if (ok !== true) problems.push(`${f.key}: ${ok}`);
    }
  }
  return problems;
}

async function askAll() {
  if (!process.stdin.isTTY) fail('No terminal to ask questions in. Pass --inputs <file.json> instead.');
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  console.log('\nSite details (press Enter to accept the value in brackets).');
  console.log('Super 9: ' + SUPER9.map((s, i) => `${i + 1} ${s.split(' / ')[0]}`).join(' · ') + '\n');
  const a = {};
  try {
    for (const f of FIELDS) {
      const partial = normalize(a);
      if (f.skip && f.skip(partial)) continue;
      const def = f.def ? f.def(partial) : '';
      for (;;) {
        let answer;
        try {
          answer = (await rl.question(`${f.label}${def ? ` [${def}]` : ''}: `)).trim();
        } catch {
          console.log('\nCancelled. Nothing was created.');
          process.exit(1);
        }
        const value = answer || def;
        if (f.required && !value) {
          console.log('  This one is required.');
          continue;
        }
        if (f.check && value !== '') {
          const ok = f.check(value);
          if (ok !== true) {
            console.log(`  ${ok}`);
            continue;
          }
        }
        a[f.key] = value;
        break;
      }
    }
  } finally {
    rl.close();
  }
  return normalize(a);
}

function siteInputsMarkdown(a) {
  const [abbr, stateName] = findState(a.homeState);
  const service = (v) => {
    const n = superNumber(v);
    return n ? `${SUPER9[n - 1]} (#${n})` : 'none';
  };
  const or = (v, fallback = FILL) => (v ? v : fallback);
  const rows = [
    ['Brand:', a.brand],
    ['Production domain:', a.domain],
    ['Preview URL:', or(a.previewUrl)],
    ['Site scope:', a.scope],
    ['Home state / abbreviation:', `${stateName} / ${abbr}`],
    ['Verified dispatch locations:', or(a.dispatch)],
    ['Phone:', or(a.phone)],
    ['Phone answered 24/7:', a.hours247 || 'yes'],
    ['Email:', or(a.email)],
    ['Form endpoint:', or(a.formEndpoint, hasGlide() ? '/api/inquiry (server route; secrets in env vars GLIDE_WEBHOOK_URL and GLIDE_WEBHOOK_TOKEN)' : 'none (no form; call-first)')],
    ['Primary rental service:', service(a.primary)],
    ['Secondary rental service:', service(a.secondary)],
    ['Focus source:', a.focusNote || 'typed in by the team'],
    ['Keyword split:', a.split],
    ['Units we rent and where:', or(a.units, `${FILL}: units confirmed per category, and the states they serve`)],
    ['Extra rates:', or(a.extraRates, 'none')],
    ['Man camp package price:', or(a.manCampPrice, 'unconfirmed (do not publish)')],
    ['Delivery rates:', or(a.deliveryRates, 'none (delivery quoted per job)')],
    ['Homepage map:', a.homepageMap],
    ['Focus states:', a.scope === 'state' ? 'n/a (state site)' : a.focusStates],
    ['State build order:', a.scope === 'state' ? 'n/a (state site)' : a.stateOrder],
    ['Repository:', or(a.repository)],
    ['Real photo folder:', or(a.photos)],
    ['Brand colors / logo:', a.brandColors],
    ['Team example pages:', or(a.examplePages)],
    ['Second brain vault:', or(a.vault, 'none')],
  ];
  const body = rows.map(([k, v]) => `${k.padEnd(29)}${v}`).join('\n');
  const today = new Date().toISOString().slice(0, 10);
  return `# Site inputs

Part A of NEW-SITE-PROMPT.md for this site. Written by new-trailer-site on ${today}; edit any line.
\`${FILL}\` means the build will stop and ask, or mark it missing.

\`\`\`
${body}
\`\`\`
`;
}

function usStatesSkeleton(a) {
  const home = findState(a.homeState)[0];
  const focus = new Set((parseFocus(a.focusStates) || [findState(a.homeState)]).map((s) => s[0]));
  return {
    about: 'USA map data. Only states with focus: true are colored on the map (in their division color); all others stay gray. Each state needs 1-3 real, dated, sourced incidents before launch, focus states first. Incident shape: { "title", "date", "summary", "equipmentNeed", "sourceUrl" }.',
    regions: ['West', 'Midwest', 'South', 'Northeast'],
    divisions: Object.fromEntries(Object.entries(DIVISIONS).map(([name, d]) => [name, { region: d.region, color: d.color }])),
    states: STATES.map(([abbr, name]) => ({
      abbr,
      name,
      slug: slugify(name),
      ...divisionOf(abbr),
      focus: focus.has(abbr),
      status: abbr === home && a.dispatch ? 'confirmed-dispatch' : 'inquiry',
      statePage: 'planned',
      incidents: [],
    })),
  };
}

function pricingSkeleton(a) {
  const rank = (n) => (n === superNumber(a.primary) ? 1 : n === superNumber(a.secondary) ? 2 : 3);
  return {
    updated: '',
    source: 'super-9-equipment-directory.md + site-inputs.md (Extra rates, Delivery rates) + state-trailer-pricing-builder/references/pricing-source.md',
    snapshot: { date: '', source: 'snapshot' },
    about: 'Filled by state-trailer-calculator-builder from the price list. starting is null when the directory lists no rate. Never hardcode prices elsewhere.',
    focus: [superNumber(a.primary), superNumber(a.secondary)].filter(Boolean),
    categories: SUPER9.map((label, i) => ({
      super9: i + 1,
      label,
      rented: null,
      focusRank: rank(i + 1),
      starting: null,
      lengths: [],
      statesConfirmed: [],
      variants: [],
      rates: [],
    })),
    addOns: [],
    delivery: [],
    notes: [],
  };
}

function stateManifestSkeleton(a) {
  const [abbr, name] = findState(a.homeState);
  return {
    state: name,
    abbr,
    sources: {
      municipalities: `${FILL}: the state's official municipal list (e.g. its league of cities directory)`,
      coordinates: 'U.S. Census Bureau Gazetteer place files',
    },
    totals: {},
    hubs: [],
    places: [],
  };
}

function hasGlide() {
  return Boolean(process.env.GLIDE_WEBHOOK_URL && process.env.GLIDE_WEBHOOK_TOKEN);
}

const AGENT_BLOCK = `<!-- BEGIN:trailer-site-kit -->
## Trailer rental site rules (trailer-site-kit)

Before any work in this repo, read:
1. \`site-inputs.md\`: this site's facts. Never invent a fact that it or the equipment directory does not give; ask or mark it missing.
2. \`NEW-SITE-PROMPT.md\`: the rules, every page on the site, and the build phases (Part F).
3. \`DESIGN.md\`: visual direction and the approved page layouts.
4. The second brain vault named in \`site-inputs.md\` (if not \`none\`): read its \`places/<state>/<place>.md\` note before researching a place, and write new sourced facts back to it.

Build pages only with the skills in \`.agents/skills/\`:
- Homepage: \`state-trailer-homepage-builder\`
- Equipment pages: \`state-trailer-equipment-pages-builder\`
- Service Area pages (USA map, states, hub cities, places): \`state-trailer-service-area-builder\`
- Rental calculator page and floating estimate modal: \`state-trailer-calculator-builder\`. Prices come only from the price list, never hardcoded.
- Pricing page and price refresh (\`/price-trailer\`): \`state-trailer-pricing-builder\`. Only the published sheet tabs, never internal figures.
- Man camp service tabs (only when the primary service is #9 Remote Man Camp / Basecamp): \`state-trailer-basecamp-tabs-builder\`. Three separate tabs, quote buttons, no unconfirmed prices.
- Floating contact form and \`/api/inquiry\`: \`state-trailer-contact-form-builder\`. Webhook URL and token only in env vars \`GLIDE_WEBHOOK_URL\` and \`GLIDE_WEBHOOK_TOKEN\`, also set in Vercel when deploying. Never in the repo.
- Google Business Profiles: \`src/data/gbp.json\` lists the owner's real profiles; a Service Area page shows a profile only when one is listed for that place.
- Free directory listings and the \`/directories-trailer-kit\` command: \`state-trailer-directories-builder\`. It reads and plans; the team submits each listing.

Navigation on every page: Home | Equipment | Pricing | Service Area | Use cases | About Us | Contact Us.

Kit files (skills, NEW-SITE-PROMPT.md, this block) are updated with \`new-trailer-site sync\`. Change site facts in \`site-inputs.md\`, not in the skills.
<!-- END:trailer-site-kit -->
`;

// Add or refresh the kit's block in AGENTS.md (read by Codex) without touching anything else in the file.
async function upsertAgentBlock(dir) {
  const file = join(dir, 'AGENTS.md');
  const current = existsSync(file) ? await readFile(file, 'utf8') : '';
  const pattern = /<!-- BEGIN:trailer-site-kit -->[\s\S]*?<!-- END:trailer-site-kit -->\n?/;
  const next = pattern.test(current)
    ? current.replace(pattern, AGENT_BLOCK)
    : `${current}${current && !current.endsWith('\n\n') ? (current.endsWith('\n') ? '\n' : '\n\n') : ''}${AGENT_BLOCK}`;
  if (next !== current) await writeFile(file, next);
}

async function writeIfMissing(file, content, force) {
  if (existsSync(file) && !force) return false;
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, content);
  return true;
}

async function copySkills(dir) {
  const target = join(dir, '.agents', 'skills');
  await mkdir(target, { recursive: true });
  const names = (await readdir(join(KIT, 'skills'), { withFileTypes: true }))
    .filter((d) => d.isDirectory())
    .map((d) => d.name);
  for (const name of names) {
    await rm(join(target, name), { recursive: true, force: true });
    await cp(join(KIT, 'skills', name), join(target, name), { recursive: true });
  }
  return names;
}

// A site's /price-trailer run rewrites its own snapshot; sync must not replace it with an older kit copy.
async function newerSiteSnapshot(dir, rel) {
  const date = (text) => /^Snapshot date: (\d{4}-\d{2}-\d{2})$/m.exec(text)?.[1] ?? '';
  const file = join(dir, rel);
  if (!existsSync(file)) return null;
  const site = await readFile(file, 'utf8');
  const kitFile = join(KIT, 'skills', 'state-trailer-pricing-builder', 'references', 'pricing-source.md');
  const kit = existsSync(kitFile) ? await readFile(kitFile, 'utf8') : '';
  return date(site) > date(kit) ? site : null;
}

async function copyCommandsAndAssets(dir) {
  const written = [];
  const commands = join(KIT, 'commands');
  if (existsSync(commands)) {
    const target = join(dir, '.claude', 'commands');
    await mkdir(target, { recursive: true });
    for (const f of await readdir(commands)) {
      await cp(join(commands, f), join(target, f));
      written.push(`.claude/commands/${f}`);
    }
  }
  const agents = join(KIT, 'agents');
  if (existsSync(agents)) {
    const target = join(dir, '.claude', 'agents');
    await mkdir(target, { recursive: true });
    for (const f of await readdir(agents)) {
      await cp(join(agents, f), join(target, f));
      written.push(`.claude/agents/${f}`);
    }
  }
  const assets = join(KIT, 'assets', 'equipment');
  if (existsSync(assets)) {
    await mkdir(join(dir, 'public'), { recursive: true });
    await cp(assets, join(dir, 'public', 'equipment'), { recursive: true });
    written.push('public/equipment/ (equipment photos)');
  }
  return written;
}

function run(cmd, args, cwd) {
  return spawnSync(cmd, args, { cwd, stdio: 'inherit', shell: process.platform === 'win32' });
}

function quiet(cmd, args, cwd) {
  return spawnSync(cmd, args, { cwd, encoding: 'utf8', shell: process.platform === 'win32' });
}

// ---------- commands ----------

async function create(target, flags) {
  if (!target) fail('Name the folder to create, e.g. new-trailer-site create temp123-prompt');
  const dir = resolve(target);
  const exists = existsSync(dir);
  const nonEmpty = exists && (await readdir(dir)).length > 0;

  let answers;
  if (flags.inputs) {
    const file = resolve(flags.inputs);
    if (!existsSync(file)) fail(`Inputs file not found: ${file}`);
    let raw;
    try {
      raw = JSON.parse(await readFile(file, 'utf8'));
    } catch (e) {
      fail(`Inputs file is not valid JSON: ${e.message}`);
    }
    answers = normalize(raw);
  } else {
    answers = await askAll();
  }
  const problems = validate(answers);
  if (problems.length) fail(`Some site details need fixing:\n  ${problems.join('\n  ')}`);

  if (flags.next) {
    if (nonEmpty) fail(`${dir} is not empty. Drop --next to add the kit to an existing project.`);
    console.log('\nSetting up Next.js (App Router + TypeScript)...\n');
    const r = run('npx', [
      '--yes', 'create-next-app@latest', dir,
      '--ts', '--app', '--eslint', '--src-dir', '--import-alias', '@/*',
      '--use-npm', '--no-tailwind', '--disable-git', '--yes',
    ], process.cwd());
    if (r.status !== 0) fail('create-next-app did not finish. Fix the error above, or run without --next.');
  }

  await mkdir(dir, { recursive: true });
  const force = Boolean(flags.force);
  const written = [];

  const skills = await copySkills(dir);
  written.push(...skills.map((s) => `.agents/skills/${s}/`));
  written.push(...(await copyCommandsAndAssets(dir)));

  await cp(join(KIT, 'NEW-SITE-PROMPT.md'), join(dir, 'NEW-SITE-PROMPT.md'));
  written.push('NEW-SITE-PROMPT.md');

  await upsertAgentBlock(dir);
  written.push('AGENTS.md (kit rules for Codex)');
  if (await writeIfMissing(join(dir, 'CLAUDE.md'), '@AGENTS.md\n', false)) {
    written.push('CLAUDE.md (points Claude to AGENTS.md)');
  }

  if (await writeIfMissing(join(dir, 'DESIGN.md'), await readFile(join(KIT, 'DESIGN.md'), 'utf8'), force)) {
    written.push('DESIGN.md');
  }
  if (await writeIfMissing(join(dir, 'site-inputs.md'), siteInputsMarkdown(answers), force)) {
    written.push('site-inputs.md');
  } else {
    console.log('Kept the existing site-inputs.md (use --force to replace it).');
  }

  const stateSlug = slugify(findState(answers.homeState)[1]);
  if (answers.scope === 'national') {
    if (await writeIfMissing(join(dir, 'src/data/us-states.json'), `${JSON.stringify(usStatesSkeleton(answers), null, 2)}\n`, force)) {
      written.push('src/data/us-states.json');
    }
  }
  if (await writeIfMissing(join(dir, `src/data/service-areas/${stateSlug}.json`), `${JSON.stringify(stateManifestSkeleton(answers), null, 2)}\n`, force)) {
    written.push(`src/data/service-areas/${stateSlug}.json`);
  }
  if (await writeIfMissing(join(dir, 'src/data/pricing.json'), `${JSON.stringify(pricingSkeleton(answers), null, 2)}\n`, force)) {
    written.push('src/data/pricing.json (calculator prices, filled in Phase 2b)');
  }
  if (await writeIfMissing(join(dir, 'src/data/gbp.json'), `${JSON.stringify({ _note: 'Owner-listed Google Business Profiles, one per service area place. The agent adds a profile to a page only when verifiedByOwner is true. Fields: state, place, name, mapsUrl, embedUrl (optional), addressPublic, verifiedByOwner.', profiles: [] }, null, 2)}\n`, force)) {
    written.push('src/data/gbp.json (Google Business Profiles per place, empty until you list them)');
  }
  if (await writeIfMissing(join(dir, 'src/data/research/README.md'), '# Research logs\n\nOne file per location page: `[state]/[city]/[place].md`, one line per fact: fact, category, source URL, publication date, access date. "None found" is a valid entry; invented facts are not.\n', force)) {
    written.push('src/data/research/README.md');
  }

  // contact form secrets: names only in .env.example; real values only in git-ignored .env.local
  if (await writeIfMissing(join(dir, '.env.example'), 'GLIDE_WEBHOOK_URL=\nGLIDE_WEBHOOK_TOKEN=\n', false)) {
    written.push('.env.example (names only, no values)');
  }
  const gi = join(dir, '.gitignore');
  const giText = existsSync(gi) ? await readFile(gi, 'utf8') : '';
  if (!/^\.env\*?\.local\s*$|^\.env\*\s*$/m.test(giText)) {
    await writeFile(gi, `${giText}${giText && !giText.endsWith('\n') ? '\n' : ''}.env.local\n.env*.local\n`);
    written.push('.gitignore (.env.local ignored)');
  }
  if (hasGlide() && (await writeIfMissing(join(dir, '.env.local'), `GLIDE_WEBHOOK_URL=${process.env.GLIDE_WEBHOOK_URL}\nGLIDE_WEBHOOK_TOKEN=${process.env.GLIDE_WEBHOOK_TOKEN}\n`, false))) {
    written.push('.env.local (from your shell variables; git-ignored, never commit)');
  }

  // git: start a repo and make the first commit unless the folder is already inside one
  const inRepo = quiet('git', ['rev-parse', '--is-inside-work-tree'], dir).status === 0;
  let gitNote;
  if (quiet('git', ['--version'], dir).status !== 0) {
    gitNote = 'git not found: skipped the first commit.';
  } else if (inRepo) {
    gitNote = 'Already a git repo: review the changes and commit them.';
  } else {
    quiet('git', ['init', '-b', 'main'], dir);
    quiet('git', ['add', '-A'], dir);
    const c = quiet('git', ['commit', '-m', `Start ${answers.brand} site from trailer-site-kit ${PKG.version}`], dir);
    gitNote = c.status === 0
      ? 'Made the first git commit on main.'
      : 'Started a git repo, but the commit failed (set git user.name and user.email, then commit).';
  }

  const blanks = (siteInputsMarkdown(answers).match(/\[FILL IN\]/g) || []).length;
  console.log(`\nDone: ${dir}\n`);
  for (const w of written) console.log(`  + ${w}`);
  console.log(`\n${gitNote}`);
  console.log(`
Next:
  1. Open ${dir} in Codex (or Claude).${blanks ? `\n  2. Fill the ${blanks} [FILL IN] line(s) in site-inputs.md.` : ''}
  ${blanks ? '3' : '2'}. Paste the Phase 0 prompt from NEW-SITE-PROMPT.md (Part F), then run Phases 1-5 in order.
`);
}

async function sync(target, flags) {
  if (!target) fail('Name the site folder to update, e.g. new-trailer-site sync ../temp123-prompt');
  const dir = resolve(target);
  if (!existsSync(dir)) fail(`Folder not found: ${dir}`);

  const snapshotRel = join('.agents', 'skills', 'state-trailer-pricing-builder', 'references', 'pricing-source.md');
  const keptSnapshot = await newerSiteSnapshot(dir, snapshotRel);
  const skills = await copySkills(dir);
  if (keptSnapshot) await writeFile(join(dir, snapshotRel), keptSnapshot);
  await cp(join(KIT, 'NEW-SITE-PROMPT.md'), join(dir, 'NEW-SITE-PROMPT.md'));
  console.log(`\nUpdated ${dir}`);
  await upsertAgentBlock(dir);
  for (const s of skills) console.log(`  ~ .agents/skills/${s}/`);
  for (const w of await copyCommandsAndAssets(dir)) console.log(`  ~ ${w}`);
  console.log('  ~ NEW-SITE-PROMPT.md');
  console.log('  ~ AGENTS.md (kit block only)');

  const kitDesign = await readFile(join(KIT, 'DESIGN.md'), 'utf8');
  const siteDesign = join(dir, 'DESIGN.md');
  if (!existsSync(siteDesign)) {
    await writeFile(siteDesign, kitDesign);
    console.log('  + DESIGN.md');
  } else if ((await readFile(siteDesign, 'utf8')) !== kitDesign) {
    if (flags.design) {
      await writeFile(siteDesign, kitDesign);
      console.log('  ~ DESIGN.md (replaced)');
    } else {
      console.log('  = DESIGN.md kept: it differs from the kit (maybe brand colors). Use --design to replace it.');
    }
  }
  console.log('\nsite-inputs.md and src/data were not touched. Review the changes and commit them.\n');
}

// ---------- main ----------

const { _, flags } = parseArgs(process.argv.slice(2));
if (flags.version) {
  console.log(PKG.version);
  process.exit(0);
}
const [command, target] = _;
if (flags.help || !command) {
  console.log(USAGE);
  process.exit(command || flags.help ? 0 : 1);
}
if (command === 'create') await create(target, flags);
else if (command === 'sync') await sync(target, flags);
else fail(`Unknown command "${command}".\n\n${USAGE}`);
