# trailer-site-kit

One command to start a new trailer rental website repo with everything the team uses: the page-building skills, the master prompt, the design, the site's details, and the data skeletons for the USA map and service areas.

## Start a new site

```bash
npx github:wesoon123/trailer-site-kit create temp123-prompt --next
```

It asks for the site details (brand, domain, home state, services, keyword split, phone, and so on), then builds the folder. Already have the answers in a file?

```bash
npx github:wesoon123/trailer-site-kit create temp123-prompt --next --inputs examples/temp123-prompt.inputs.json
```

Without GitHub, from a local copy of this repo:

```bash
node trailer-site-kit/bin/new-site.mjs create temp123-prompt --next
```

| Flag | What it does |
|---|---|
| `--next` | Sets up a Next.js App Router + TypeScript project first (needs an empty or new folder) |
| `--inputs <file.json>` | Reads the site details from a file instead of asking (see `examples/temp123-prompt.inputs.json`) |
| `--force` | Replaces an existing `site-inputs.md`, `DESIGN.md` and data skeletons |

Leave out `--next` to add the kit to a project that already exists.

### What lands in the new site

```
temp123-prompt/
├── .agents/skills/
│   ├── state-trailer-homepage-builder/
│   ├── state-trailer-equipment-pages-builder/
│   ├── state-trailer-service-area-builder/
│   ├── state-trailer-calculator-builder/
│   ├── state-trailer-pricing-builder/
│   ├── state-trailer-contact-form-builder/    floating form, /api/inquiry, Vercel env vars
│   └── state-trailer-basecamp-tabs-builder/   only used when the primary service is #9 man camp
├── .claude/commands/
│   └── price-trailer.md      the /price-trailer command
├── public/equipment/         the team's equipment photos, one folder per unit (WebP)
├── NEW-SITE-PROMPT.md        master prompt: rules, page map, build phases
├── DESIGN.md                 visual direction and approved page layouts
├── site-inputs.md            this site's details (Part A of the master prompt)
├── AGENTS.md                 tells Codex to read the kit files first (kit block added to any existing file)
├── CLAUDE.md                 points Claude to AGENTS.md
└── src/data/
    ├── us-states.json        USA map: 50 states + DC, incidents to research (national sites)
    ├── service-areas/
    │   └── florida.json      home state's place manifest, to fill
    └── research/README.md    how research logs are kept
```

It also makes the first git commit on `main` (unless the folder is already a git repo).

### Then build the site
1. Open the folder in Codex (or Claude).
2. Fill any `[FILL IN]` lines in `site-inputs.md`.
3. Paste the Phase 0 prompt from `NEW-SITE-PROMPT.md` (Part F), then run Phases 1–5 in order.

## Rental calculator

Every site gets `/rental-calculator/` and a floating "Calculate estimate" modal. Starting prices come only from the price list: the Super 9 equipment directory plus the Extra rates and Delivery rates in `site-inputs.md`, ordered by your primary and secondary trailer focus, and written to `src/data/pricing.json`. A category with no listed rate shows "Request a quote". To change prices, update the directory or `site-inputs.md` and run the calculator skill with "Update prices only".

## Pricing page and `/price-trailer`

Every site gets `/pricing/`, built by `state-trailer-pricing-builder` from `src/data/pricing.json`. Run `/price-trailer` in Claude to refresh prices: it reads the public tabs of the team's price sheet, falls back to the saved snapshot (`references/pricing-source.md`) if the sheet cannot be read ("sheet unreachable, used snapshot dated ..."), rewrites the snapshot, rebuilds `pricing.json`, and updates the page. Only the published tabs go on the page: Tier 1 Pricelist rates, add-ons and turnkey unit rates. Government, GSA, Canada, tiers, markups and internal estimating tabs never publish, and the Basecamp price is held until the team confirms it.

## Directory listings and `/directories-trailer-kit`

`/directories-trailer-kit` runs `state-trailer-directories-builder`: it reads `site-inputs.md` and the saved directory checks, optionally re-checks the add-business pages read-only in the browser, and writes `directories/worklist.md` with the site's details ready to paste. It never submits a form or creates an account. The saved checks (`references/directory-checks.md`) cover 20 directories: none lists with no account, no email and no CAPTCHA, and listing by email alone does not exist, so the team submits each listing by hand.

## Sticky contact (every page)

The default phone is +1 (800) 443-5212 and the 24/7 label is on by default. The quote form (drawer and Contact Us page) shows only when `Form endpoint:` in `site-inputs.md` holds a URL; otherwise visitors see the call-first prompt. New sites get a sticky contact system: a header phone button, a left "Need a rental? Contact now" rail that opens a quote drawer, a glowing emergency call button at the bottom right, and a mobile bottom bar. The generator asks whether the phone is answered 24/7; the button says "Emergency call · 24/7" only if you answer yes. Details are in `kit/DESIGN.md` section 4.

## USA map: focus states

## Trailer focus is automatic

You don't type the keyword split. The generator reads the domain (then the brand) for a trailer word: `restroom...` is Restroom, `...kitchen...` is Mobile Kitchen, `...cooler...` is Refrigerated, `lavatory` counts as Restroom. That category gets 70%. The other 30% goes to its family, nearest first: kitchen, dishwashing and refrigeration are one family; shower, restroom, combination, laundry, sleeper and man camp are the other, with shower, restroom and combination kept together. If the name has no trailer word, it defaults to Mobile Kitchen and says so in `site-inputs.md` under `Focus source:`. Type `primary` or `secondary` only to override.

The generator asks which states to focus on (up to 6, default: the home state). On the `/service-area/` USA map only those states are highlighted, each in its Census division color; every other state stays gray. Region pills (West, Midwest, South, Northeast) and Featured pills (the focus states) filter the map. The layout is in `kit/DESIGN.md` section 6, and the data is `src/data/us-states.json` (each state has `region`, `division` and `focus`).

## Second brain (optional)

Give the generator the path or repo URL of your knowledge vault (for example `service-area-second-brain`, https://github.com/wesoon123/service-area-second-brain) and the site's rules tell Claude to read `places/<state>/<place>.md` before researching a place, and to write new sourced facts back. Leave it blank for `none`. Existing sites get the rule with `sync`, then add the `Second brain vault:` line to `site-inputs.md`.

## Update an existing site to the latest kit

```bash
npx github:wesoon123/trailer-site-kit sync ../temp123-prompt
```

Replaces the skills, `NEW-SITE-PROMPT.md` and the kit block in `AGENTS.md` with the kit's versions. It never touches `site-inputs.md` or `src/data`, and keeps a customized `DESIGN.md` unless you add `--design`.

## Changing the kit

Edit the files in `kit/`, then commit and push. Every worker's next `create` uses the new version, and `sync` brings existing sites up to date.

```
kit/
├── skills/            the skills (each folder = one skill)
├── NEW-SITE-PROMPT.md
└── DESIGN.md
```

- **Equipment photos:** `kit/assets/equipment/<unit>/*.webp`, made from the team's photo folders with `npm install` then `npm run build:assets -- "<photo folder>"`. Unit-to-folder names are in `scripts/equipment-slugs.json`.
- **Equipment, specs and prices:** `kit/skills/*/references/super-9-equipment-directory.md`. The Equipment and Service Area skills each hold a copy; update both together.
- **Keyword lists:** `kit/skills/state-trailer-service-area-builder/references/super-9-keyword-matrix.md`.
- **Version:** bump `version` in `package.json` when you change the kit, so commits show which kit a site started from.

Requires Node 18.17 or newer and git.

## Contact form secrets

The floating contact form posts to the site's own `/api/inquiry`, which forwards to your Glide webhook. Export `GLIDE_WEBHOOK_URL` and `GLIDE_WEBHOOK_TOKEN` in your shell before `new-trailer-site create`; they are written only to the site's git-ignored `.env.local` and `.env.example` holds names only. The agent then sets both in Vercel (Production, Preview, Development) when it deploys. Never paste the token into this repo, `site-inputs.md` or a chat that gets committed.

## Updating equipment photos

Photos stay on your PC and ship inside each site (`public/equipment/<unit>/`); no cloud storage is needed. Put the unit folders in one folder, with a `Layout` subfolder for the layout drawings, then run the converter from this repo on that PC:

```
npm install
node scripts/build-equipment-assets.mjs "C:\Users\dev01\Downloads\Equipments-20261130T192320Z-1-001\Equipments"
```

(Or set `EQUIPMENT_PHOTOS_DIR` to that folder and run it without an argument.) For each unit it writes the pictures as WebP plus `gallery.json`, the display order: the **featured** picture first (name that file with `featured` in it, for example `featured-exterior-with-inset.png`), the other photos next, layouts last. A layout file is matched to a unit when its name contains the unit's folder slug (for example `20ft-shower-container-5-stalls-layout.png`); anything else can be mapped in `scripts/layout-map.json` as `{ "file name": "unit-slug" }`. The converter then prints the units without a featured picture, units with fewer than 4 pictures, and layout files it could not match. Run `new-trailer-site sync` afterwards so existing sites get the new pictures.
