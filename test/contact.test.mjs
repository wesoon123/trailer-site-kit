import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { KIT_ROOT, createSite } from './helpers.mjs';

test('blank phone and 24/7 fall back to the kit defaults', () => {
  const site = createSite({ phone: '', hours247: '' });
  const inputs = site.read('site-inputs.md');
  assert.match(inputs, /Phone:\s+\+1 \(800\) 443-5212/);
  assert.match(inputs, /Phone answered 24\/7:\s+yes/);
});

test('a given phone beats the default', () => {
  const site = createSite({ phone: '+1 (555) 010-0000' });
  const inputs = site.read('site-inputs.md');
  assert.match(inputs, /Phone:\s+\+1 \(555\) 010-0000/);
  assert.ok(!inputs.includes('443-5212'));
});

test('an explicit 24/7 no is respected', () => {
  const site = createSite({ hours247: 'no' });
  assert.match(site.read('site-inputs.md'), /Phone answered 24\/7:\s+no/);
});

test('form endpoint defaults to none and accepts a URL', () => {
  assert.match(createSite().read('site-inputs.md'), /Form endpoint:\s+none/);
  const withUrl = createSite({ formEndpoint: 'https://forms.example/submit' });
  assert.match(withUrl.read('site-inputs.md'), /Form endpoint:\s+https:\/\/forms\.example\/submit/);
});

test('master prompt and design explain the endpoint rule', () => {
  const prompt = readFileSync(join(KIT_ROOT, 'kit/NEW-SITE-PROMPT.md'), 'utf8');
  const design = readFileSync(join(KIT_ROOT, 'kit/DESIGN.md'), 'utf8');
  assert.match(prompt, /^Form endpoint:/m);
  assert.ok(prompt.includes('no form renders without a Form endpoint'));
  assert.ok(design.includes('no form renders without a Form endpoint'));
});

test('glide secrets go to git-ignored .env.local only, never into tracked files', () => {
  const url = 'https://glide.example/hook/abc123';
  const token = 'tok-SECRET-xyz-987';
  process.env.GLIDE_WEBHOOK_URL = url;
  process.env.GLIDE_WEBHOOK_TOKEN = token;
  let site;
  try { site = createSite(); } finally { delete process.env.GLIDE_WEBHOOK_URL; delete process.env.GLIDE_WEBHOOK_TOKEN; }
  assert.ok(site.read('.env.local').includes(token));
  assert.ok(/^\.env\.local$/m.test(site.read('.gitignore')));
  assert.ok(!site.read('.env.example').includes(token));
  assert.match(site.read('.env.example'), /GLIDE_WEBHOOK_TOKEN=\n/);
  assert.match(site.read('site-inputs.md'), /Form endpoint:\s+\/api\/inquiry/);
  for (const f of ['site-inputs.md', 'AGENTS.md', 'NEW-SITE-PROMPT.md', 'DESIGN.md']) {
    assert.ok(!site.read(f).includes(token) && !site.read(f).includes(url), f);
  }
  const tracked = execFileSync('git', ['ls-files'], { cwd: site.dir, encoding: 'utf8' });
  assert.ok(!tracked.includes('.env.local'));
});

test('without glide variables there is no .env.local and the form stays call-first', () => {
  const site = createSite();
  assert.ok(!site.exists('.env.local'));
  assert.match(site.read('site-inputs.md'), /Form endpoint:\s+none/);
});

test('contact form skill ships and never contains a webhook literal', () => {
  const skill = readFileSync(join(KIT_ROOT, 'kit/skills/state-trailer-contact-form-builder/SKILL.md'), 'utf8');
  assert.match(skill, /GLIDE_WEBHOOK_TOKEN/);
  assert.ok(!/go\.glideapps\.com\/api\/container/.test(skill));
  assert.match(skill, /vercel env add/);
});

test('design asks for a larger emergency call bar and band, gated on 24/7', () => {
  const design = readFileSync(join(KIT_ROOT, 'kit/DESIGN.md'), 'utf8');
  assert.match(design, /Emergency call bar and call band/);
  assert.match(design, /Need a trailer now\? Call 24\/7/);
  assert.match(design, /only when Part A "Phone answered 24\/7" is yes/);
});
