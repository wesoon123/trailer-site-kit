import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { KIT_ROOT, createSite } from './helpers.mjs';

const script = join(KIT_ROOT, 'kit/skills/state-trailer-service-area-builder/scripts/queue.mjs');

test('queue skips places of 50,000 or more and places already handled', () => {
  const cwd = mkdtempSync(join(tmpdir(), 'queue-'));
  const run = (...args) => execFileSync('node', [script, ...args], { cwd, encoding: 'utf8' });
  run('init', 'wyoming');
  run('init', 'wyoming');
  const all = JSON.parse(readFileSync(join(cwd, 'src/data/service-areas/wyoming.json'), 'utf8')).places;
  assert.equal(all.length, 99);
  let open = JSON.parse(run('next', 'wyoming', '200'));
  assert.equal(open.length, 97);
  run('mark', 'wyoming', open[0].slug, 'skipped');
  open = JSON.parse(run('next', 'wyoming', '200'));
  assert.equal(open.length, 96);
});

test('ranker orders states by weighted, de-duplicated, dated demand', () => {
  const cwd = mkdtempSync(join(tmpdir(), 'rank-'));
  const iso = (y) => `${new Date().getFullYear() - y}-06-01T00:00:00.000Z`;
  const data = {
    declarations: [
      { state: 'FL', incidentType: 'Hurricane', disasterNumber: 1, declarationDate: iso(1) },
      { state: 'FL', incidentType: 'Hurricane', disasterNumber: 1, declarationDate: iso(1) },
      { state: 'IA', incidentType: 'Tornado', disasterNumber: 2, declarationDate: iso(5) },
      { state: 'TX', incidentType: 'Hurricane', disasterNumber: 3, declarationDate: iso(15) },
      { state: 'WY', incidentType: 'Biological', disasterNumber: 4, declarationDate: iso(1) },
    ],
    projects: [{ state: 'WY', name: 'Natrium', workers: 1600 }],
  };
  const f = join(cwd, 'd.json');
  writeFileSync(f, JSON.stringify(data));
  const rank = join(KIT_ROOT, 'kit/skills/state-trailer-service-area-builder/scripts/rank-states.mjs');
  const kitchen = execFileSync('node', [rank, 'kitchen', '5', f], { encoding: 'utf8' });
  assert.match(kitchen, /1\. FL .*6: 1 Hurricane/s);
  assert.match(kitchen, /2\. (IA|WY)/);
  assert.ok(!kitchen.includes('TX'));
  const camp = execFileSync('node', [rank, 'mancamp', '5', f], { encoding: 'utf8' });
  assert.match(camp, /1\. WY .*Natrium/);
});

test('build-service-areas checks prices before ranking', () => {
  const cmd = readFileSync(join(KIT_ROOT, 'kit/commands/build-service-areas.md'), 'utf8');
  assert.ok(cmd.indexOf('Check prices first') > 0 && cmd.indexOf('Check prices first') < cmd.indexOf('1. Rank.'));
  assert.match(cmd, /\/price-trailer/);
});

test('trailer focus is read from the domain, with the same family as the secondary', () => {
  const pick = (domain, extra = {}) => {
    const site = createSite({ domain, primary: undefined, ...extra });
    const m = site.read('site-inputs.md');
    return [m.match(/Primary rental service:\s+.*\(#(\d)\)/)[1], m.match(/Secondary rental service:\s+.*\(#(\d)\)/)[1]];
  };
  assert.deepEqual(pick('restroomtrailers.com'), ['6', '4']);
  assert.deepEqual(pick('kitchentrailerrentals.net'), ['1', '3']);
  assert.deepEqual(pick('showerrestroomcombo.com'), ['4', '5']);
  assert.deepEqual(pick('walkincoolerrental.com'), ['3', '1']);
  assert.deepEqual(pick('advtrailerrentals.com'), ['1', '3']);
  assert.deepEqual(pick('restroomtrailers.com', { primary: 7 }), ['7', '9']);
});

test('headlines start with the place, end with a region phrase and carry VIP or Luxury for combination and shower', async () => {
  const { headline, REGION_PHRASES } = await import(join(KIT_ROOT, 'kit/skills/state-trailer-service-area-builder/scripts/headline.mjs'));
  const ends = Object.values(REGION_PHRASES).flat();
  const seen = new Set();
  const tiers = new Set();
  for (let i = 0; i < 200; i += 1) {
    for (const category of [4, 5]) {
      const h = headline(`Place${i}`, category, 'Mountain', `place-${i}`);
      assert.ok(h.startsWith(`Place${i} `) && ends.some((e) => h.endsWith(e)) && h.length >= 30, h);
      assert.match(h, /\b(VIP|Luxury)\b/);
      tiers.add(h.match(/VIP|Luxury/)[0]);
      seen.add(h);
    }
  }
  assert.equal(seen.size, 400);
  assert.equal(tiers.size, 2);
});

test('basecamp tabs skill is shipped, wired and gated to primary #9', async () => {
  const { readFile } = await import('node:fs/promises');
  const skill = await readFile(new URL('../kit/skills/state-trailer-basecamp-tabs-builder/SKILL.md', import.meta.url), 'utf8');
  assert.match(skill, /primary service is \*\*#9/);
  assert.match(skill, /turnkey-workforce-housing/);
  assert.match(skill, /emergency-cad-site-planning/);
  assert.match(skill, /solar-farm-camps/);
  assert.match(skill, /never appears|never appear/i);
  const gen = await readFile(new URL('../bin/new-site.mjs', import.meta.url), 'utf8');
  assert.match(gen, /state-trailer-basecamp-tabs-builder/);
});

test('checker enforces Google Business Profile rules by state and place', () => {
  const checker = join(KIT_ROOT, 'kit/skills/state-trailer-service-area-builder/scripts/check-page.mjs');
  const cwd = mkdtempSync(join(tmpdir(), 'gbp-'));
  const { mkdirSync } = require_fs();
  mkdirSync(join(cwd, 'content/drafts/service-area/north-dakota/devils-lake'), { recursive: true });
  mkdirSync(join(cwd, 'src/data'), { recursive: true });
  const draftPath = join(cwd, 'content/drafts/service-area/north-dakota/devils-lake/minnewaukan.md');
  const logPath = join(cwd, 'log.md');
  writeFileSync(logPath, 'VERDICT: BUILD\n');
  const run = () => { try { return execFileSync('node', [checker, draftPath, logPath], { cwd, encoding: 'utf8' }); } catch (e) { return e.stdout; } };
  const draft = (extra, body = '') => `---\nplace: Minnewaukan\ncategory: 1\nstatus: draft\n${extra}---\n\n# Minnewaukan x\n\nIntro.\n${body}\n`;
  const maps = 'https://www.google.com/maps/place/Example';
  writeFileSync(join(cwd, 'src/data/gbp.json'), JSON.stringify({ profiles: [{ state: 'North Dakota', place: 'Minnewaukan', mapsUrl: maps, verifiedByOwner: true }] }));
  writeFileSync(draftPath, draft(''));
  assert.match(run(), /verified Google Business Profile exists/);
  writeFileSync(draftPath, draft(`gbp: ${maps}\n`));
  assert.doesNotMatch(run(), /Google Business Profile|gbp:/);
  writeFileSync(join(cwd, 'src/data/gbp.json'), JSON.stringify({ profiles: [] }));
  assert.match(run(), /no owner-verified profile/);
  writeFileSync(draftPath, draft('', '\n## Find us on Google\nx'));
  assert.match(run(), /without a verified profile/);
  writeFileSync(draftPath, draft('', 'Rated 4.9 stars with 120 reviews.'));
  assert.match(run(), /no star ratings/);
});
function require_fs() { return { mkdirSync: (...a) => mkdirSyncImpl(...a) }; }
import { mkdirSync as mkdirSyncImpl } from 'node:fs';

test('new sites get an empty gbp.json', () => {
  const site = createSite();
  assert.deepEqual(JSON.parse(site.read('src/data/gbp.json')).profiles, []);
});
