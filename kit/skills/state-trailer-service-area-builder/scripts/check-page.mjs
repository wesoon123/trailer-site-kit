// Mechanical checks for one draft. Usage: check-page.mjs <draft.md> <research-log.md>
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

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
}

console.log(`body words: ${mine.length}; highest overlap: ${Math.round(worst * 100)}% of ${others.length} other draft(s)`);
for (const p of problems) console.log(`FAIL: ${p}`);
process.exit(problems.length ? 1 : 0);
