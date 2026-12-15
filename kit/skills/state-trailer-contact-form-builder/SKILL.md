---
name: state-trailer-contact-form-builder
description: Builds the floating contact form (Project coordination panel) used on every page and on /contact/, posting through a server route to the team's Glide webhook. Secrets live only in environment variables.
---

# Floating contact form

Replaces the quote drawer in DESIGN.md. One form component, used by the floating panel on every page and by the Contact Us page. Idea taken from the team's own Temporary123 site (a floating "Project coordination" panel); write original markup, wording and styling.

## Hard rules

- The webhook URL and token are **never** written to any file in the repo, to `site-inputs.md`, to client code, to a `NEXT_PUBLIC_*` variable, to logs or to commit messages. They exist only as server environment variables: `GLIDE_WEBHOOK_URL` and `GLIDE_WEBHOOK_TOKEN`.
- The browser posts to the site's own route `/api/inquiry`. Only that server route calls Glide, so the token never reaches a visitor.
- No form without a working route. If either variable is missing at build time, show the call-first prompt and the phone link (the existing "no Form endpoint" rule) and say so in the report.
- Never show "sent" unless Glide answered with a 2xx. On failure show the error message and the phone number.

## The panel

- A floating launcher fixed bottom-right above the emergency call pill (leave 16 px gaps, never cover it): label "Request availability". Opens a floating panel (not a full-page drawer): heading "Project coordination", a short line, a close button, a "Call now" button beside submit. Mobile: full-width bottom sheet. Dialog with focus trap, Esc closes, focus returns to the launcher. It never opens by itself.
- Fields, all required except where marked: Name, Phone, Email, Rental start date, Project location (city, state), What do you need (the Super 9 list this brand rents, plus "Several / help deciding"), Rental duration, Industry, Project details, consent checkbox (links the Privacy Notice), hidden honeypot "Company website" (optional, not sent).
- Real validation with inline messages, disabled submit while sending, one success state that repeats "or call [phone]".

## Payload sent to Glide

The route builds exactly this and posts it as JSON:

```json
{ "data": { "url": "<page the visitor was on>", "name": "", "email": "", "phone": "", "message": "", "service": "", "duration": "", "industry": "", "location": "", "startDate": "YYYY-MM-DD", "consent": true } }
```

Value slugs (labels shown to the visitor, slugs sent): see `references/form-values.md`. Phone digits only, as in the sample (`5551234567`). `url` is the page the form was opened on, so the team knows which landing page produced the lead.

## Reference route (Next.js App Router, `app/api/inquiry/route.ts`)

Copy this shape; do not add the URL or token as literals.

```ts
import { NextResponse } from 'next/server';

export const runtime = 'nodejs';
const SERVICES = new Set(['mobile-kitchen','dishwashing','refrigeration','shower-restroom-combination','shower','restroom','laundry','sleeper','remote-man-camp','temporary-facilities','several']);
const DURATIONS = new Set(['under-1-month','1-3-months','3-6-months','6-plus-months','not-sure']);
const INDUSTRIES = new Set(['construction','government','food-service','emergency','other']);

export async function POST(req: Request) {
  const url = process.env.GLIDE_WEBHOOK_URL;
  const token = process.env.GLIDE_WEBHOOK_TOKEN;
  if (!url || !token) return NextResponse.json({ ok: false, error: 'not-configured' }, { status: 503 });
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return NextResponse.json({ ok: false, error: 'bad-json' }, { status: 400 }); }
  if (b.companyWebsite) return NextResponse.json({ ok: true }); // honeypot: pretend success, send nothing
  const s = (v: unknown, n: number) => String(v ?? '').trim().slice(0, n);
  const phone = s(b.phone, 30).replace(/\D/g, '');
  const data = {
    url: s(b.url, 300), name: s(b.name, 120), email: s(b.email, 160), phone,
    message: s(b.message, 2000), service: s(b.service, 60), duration: s(b.duration, 40),
    industry: s(b.industry, 40), location: s(b.location, 160), startDate: s(b.startDate, 10), consent: b.consent === true,
  };
  const ok = data.name && /^\S+@\S+\.\S+$/.test(data.email) && phone.length >= 10 && data.message && data.location &&
    /^\d{4}-\d{2}-\d{2}$/.test(data.startDate) && data.consent && SERVICES.has(data.service) && DURATIONS.has(data.duration) && INDUSTRIES.has(data.industry);
  if (!ok) return NextResponse.json({ ok: false, error: 'invalid' }, { status: 422 });
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ data }), cache: 'no-store' });
  if (!r.ok) return NextResponse.json({ ok: false, error: 'upstream' }, { status: 502 });
  return NextResponse.json({ ok: true });
}
```

The token is sent as a Bearer header; if the first real test is rejected (401/403), check Glide's webhook settings for the header or field name it expects and change only that line.

## Environment variables and Vercel

Whenever you create the repo and deploy to Vercel, set both variables for Production, Preview and Development in the same step (the token never goes in the repo):

```
vercel env add GLIDE_WEBHOOK_URL production
vercel env add GLIDE_WEBHOOK_URL preview
vercel env add GLIDE_WEBHOOK_URL development
vercel env add GLIDE_WEBHOOK_TOKEN production   # repeat for preview and development
```

Read the values from the shell variables of the same names or from the site's `.env.local` (git-ignored, written by `new-trailer-site create` when those shell variables are set). Pipe the value in (`printf %s "$GLIDE_WEBHOOK_TOKEN" | vercel env add ...`), do not print it. Mark the token Sensitive. Redeploy after adding, because variables apply to new deployments only. The repo holds `.env.example` with the two names and empty values.

## Testing before you report done

1. With the variables unset: the form shows the call-first prompt and `/api/inquiry` returns 503.
2. Unit-test validation (bad email, short phone, bad slug, no consent: 422; honeypot: 200 with no upstream call).
3. One real test submission, clearly labelled (name "TEST - ignore", url of the preview) and only after telling the owner, because it creates a real lead in Glide. Report the status only.
4. Search the built output and the git history for the token and the webhook path: zero hits.
