// Mechanical checks for one draft. Usage: check-page.mjs <draft.md> <research-log.md>
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { REGION_PHRASES } from './headline.mjs';

const [draft, log] = process.argv.slice(2);
if (!draft || !log) { console.error('Usage: check-page.mjs <draft.md> <research-log.md>'); process.exit(2); }

// Words that count: body text without front matter, tables, headings or the closing notes.
const body = (file) => readFileSync(file, 'utf8')
  .replace(/^---\n[\s\S]*?\n---\n/, '')
  .split(/^## (?:Trailer specifications|Before publishing)/m)[0]
  .split('\n').filter((l) => !l.startsWith('|') && !l.startsWith('#')).join(' ')
  .replace(/\]\([^)]*\)/g, ']');
const words = (t) => t.toLowerCase().match(/[a-z0-9$,.'-]*[a-z0-9]/g) ?? [];
const grams = (w) => new Set(w.slice(0, -4).map((_, i) => w.slice(i, i + 5).join(' ')));

const problems = [];
const text = readFileSync(draft, 'utf8');
const mine = words(body(draft));
if (mine.length < 900) problems.push(`only ${mine.length} body words (minimum 900)`);
if ((text.match(/^# /gm) ?? []).length !== 1) problems.push('needs exactly one H1');
if (!/^status: draft$/m.test(text)) problems.push('front matter must say status: draft');
const facts = existsSync(log) ? readFileSync(log, 'utf8') : '';
if (!/^VERDICT: BUILD\s*$/m.test(facts)) problems.push('research log has no VERDICT: BUILD');
for (const line of facts.split('\n').filter((l) => l.startsWith('- ['))) {
  if (!/https?:\/\//.test(line)) problems.push(`fact without a source: ${line.slice(0, 60)}`);
}

// H1 and opening description (the team's rules: place first, region last, 30+ characters, 150-200-word description, all unique).
const introOf = (t) => (t.replace(/^---\n[\s\S]*?\n---\n/, '').split(/^# .*$/m)[1] ?? '').trim().split(/\n\s*\n/)[0];
const front = (t, k) => new RegExp(`^${k}: (.*)$`, 'm').exec(t)?.[1]?.trim() ?? '';
const h1 = (/^# (.*)$/m.exec(text) ?? [])[1] ?? '';
const place = front(text, 'place');
const regionPhrases = Object.values(REGION_PHRASES).flat();
if (h1.length < 30) problems.push(`H1 is ${h1.length} characters (minimum 30)`);
if (!place || !h1.startsWith(place)) problems.push('H1 must start with the place name (front matter needs place:)');
if (!regionPhrases.some((r) => h1.endsWith(r))) problems.push('H1 must end with a region phrase from headline.mjs');
if ([4, 5].includes(Number(front(text, 'category'))) && !/\b(VIP|Luxury)\b/.test(h1)) problems.push('combination and shower H1s must carry VIP or Luxury');
const intro = introOf(text);
const introWords = words(intro);
if (introWords.length < 150 || introWords.length > 200) problems.push(`opening description is ${introWords.length} words (150-200)`);

// Phone, 24/7 and price lines (the description must carry them).
const inputs = existsSync('site-inputs.md') ? readFileSync('site-inputs.md', 'utf8') : '';
const phone = /^Phone:\s+(\+?[\d() -]{10,})\s*$/m.exec(inputs)?.[1]?.trim();
if (phone && !intro.includes(phone)) problems.push(`opening description must show the phone number ${phone}`);
if (/^Phone answered 24\/7:\s+yes/mi.test(inputs) && !/24\/7/.test(intro)) problems.push('opening description must say 24/7 call or emergency (phone is answered 24/7)');
if (!/\$\d|Request a quote/.test(text.split('## Trailer specifications')[0])) problems.push('page must show a price range (start and end) or "Request a quote"');

// Google Business Profile: only owner-listed profiles, matched by state and place from src/data/gbp.json.
const slug = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const parts = resolve(draft).split(/[\\/]/);
const placeSlug = (parts.at(-1) ?? '').replace(/\.md$/, '');
const stateSlug = parts.at(-3) ?? '';
const gbpFile = resolve('src', 'data', 'gbp.json');
const profiles = existsSync(gbpFile) ? (JSON.parse(readFileSync(gbpFile, 'utf8')).profiles ?? []) : [];
const match = profiles.find((g) => slug(g.state ?? '') === stateSlug && slug(g.place ?? '') === placeSlug && g.verifiedByOwner === true);
const gbpUrl = front(text, 'gbp');
const mapsHost = /^https:\/\/(www\.google\.com\/maps|maps\.app\.goo\.gl|g\.page|g\.co\/kgs|maps\.google\.com)/;
if (match && gbpUrl !== match.mapsUrl) problems.push('a verified Google Business Profile exists for this place in src/data/gbp.json: add gbp: <mapsUrl> to the front matter and the "Find us on Google" section');
if (!match && gbpUrl) problems.push('gbp: is set but src/data/gbp.json has no owner-verified profile for this place');
if (gbpUrl && !mapsHost.test(gbpUrl)) problems.push('gbp: must be a Google Maps or Google Business Profile link');
if (!gbpUrl && /Find us on Google/i.test(text)) problems.push('"Find us on Google" section without a verified profile');
if (/\b\d(\.\d)?\s*(stars?|★)|\b\d[\d,]*\+?\s+(google\s+)?reviews?\b/i.test(text)) problems.push('no star ratings or review counts (they cannot be verified here)');

// Overlap with every other draft, as a share of this page's 5-word phrases.
const root = resolve('content', 'drafts', 'service-area');
const others = existsSync(root)
  ? readdirSync(root, { recursive: true }).filter((f) => f.endsWith('.md')).map((f) => join(root, f)).filter((f) => f !== resolve(draft))
  : [];
const own = grams(mine);
let worst = 0;
for (const other of others) {
  const theirs = grams(words(body(other)));
  const share = [...own].filter((g) => theirs.has(g)).length / (own.size || 1);
  worst = Math.max(worst, share);
  if (share > 0.3) problems.push(`${Math.round(share * 100)}% overlap with ${other}`);
  const otherText = readFileSync(other, 'utf8');
  if (h1 && h1 === (/^# (.*)$/m.exec(otherText) ?? [])[1]) problems.push(`same H1 as ${other}`);
  const otherIntro = introOf(otherText);
  const a = grams(introWords), b = grams(words(otherIntro));
  const introShare = [...a].filter((g) => b.has(g)).length / (a.size || 1);
  if (introShare > 0.2) problems.push(`${Math.round(introShare * 100)}% of the opening description repeats ${other}`);
}

console.log(`body words: ${mine.length}; highest overlap: ${Math.round(worst * 100)}% of ${others.length} other draft(s)`);
for (const p of problems) console.log(`FAIL: ${p}`);
process.exit(problems.length ? 1 : 0);
