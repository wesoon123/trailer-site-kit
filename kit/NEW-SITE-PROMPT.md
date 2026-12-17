# New Trailer Rental Website: Master Prompt

Use this for every new site. It tells Claude or Codex what the site is, how it is built, how it looks, every page it needs, and the order to build them in.

**How to use**
1. Run `new-trailer-site create <folder>` from trailer-site-kit. It puts this file, the skills, `DESIGN.md`, and a filled-in `site-inputs.md` (Part A) in the new repo. Without the kit: put this file in the repo root as `NEW-SITE-PROMPT.md` and the skills in `.agents/skills/` (Codex) or add them to Claude.
2. Fill in Part A (or the `[FILL IN]` lines in `site-inputs.md`).
3. Run the phases in Part F in order, one phase per session, pasting each phase's prompt as written.

**Order of authority:** Part A facts → skill rules → Part C design. Never invent a fact that Part A or the equipment directory does not give. Ask for it or mark it missing.

---

## Part A: Site inputs (fill for every new site)

```
Brand:
Production domain:
Preview URL:
Site scope:                  national (USA map + every state) | state (one state only)
Home state / abbreviation:   (the state the homepage and Equipment pages focus on)
Verified dispatch locations:
Phone:                       (default +1 (800) 443-5212)
Phone answered 24/7:       yes | no  (controls any call-hours label; kit default yes)
Email:
Form endpoint:               (URL of the approved quote-form destination, or none; no form renders without a Form endpoint)
Primary rental service:      (Super 9 category name and #)
Secondary rental service:    (Super 9 category name and #)
Keyword split:               primary / secondary / other   (default 70 / 15 / 15)
Units we rent and where:     (per category: unit names, states where confirmed)
Extra rates:                 (anything not in the equipment directory)
Delivery rates:              (starting delivery price by trailer length, or none; feeds the calculator)
Man camp package price:      (e.g. $200–$350 per person; state the billing period, or write "unconfirmed"; unconfirmed prices are never published)
Homepage map:                USA incident map | state map
Focus states:                (up to 6 states to highlight on the USA map; the rest stay gray)
State build order:           (national sites; default: focus states first, then by demand)
Repository:
Real photo folder:
Brand colors / logo:         (optional; otherwise Part C defaults)
Team example pages:
Second brain vault:          (folder path or repo URL of the knowledge vault, or none)
```

### Example: temp123-prompt

```
Brand:                       [BRAND NAME]
Production domain:           https://[DOMAIN]/
Preview URL:                 https://[PREVIEW].vercel.app/
Site scope:                  national
Home state / abbreviation:   Florida / FL
Verified dispatch locations: [CITY, ST]
Phone:                       [PHONE]
Phone answered 24/7:         [yes or no]
Email:                       [EMAIL]
Form endpoint:               [URL or none]
Primary rental service:      Laundry / Mobile Laundry / Portable Laundry (#7)
Secondary rental service:    Commercial Dishwashing (#2)
Keyword split:               60 / 30 / 10
Units we rent and where:     [laundry and dishwashing units confirmed for Florida]
Extra rates:                 [laundry rates, if any]
Delivery rates:              [by trailer length, or none]
Man camp package price:      [price and billing period, or unconfirmed]
Homepage map:                USA incident map
Focus states:                Florida, Texas, Utah, Wyoming
State build order:           Florida first, then [next states]
Repository:                  [GITHUB REPO URL]
Real photo folder:           [PATH]
Brand colors / logo:         Part C defaults
Team example pages:          [LOUISVILLE PAGE URL]
Second brain vault:          [PATH OR REPO URL, or none]
```

---

## Part B: Tech stack

- Next.js (App Router) with TypeScript in strict mode. Use the version already in the repo; if starting fresh, use the latest stable.
- Follow the repo's existing folder structure, styling, and components. Don't add new frameworks or UI libraries.
- Every page is statically generated, so search engines get full HTML.
- SEO: `generateMetadata` for each page's title, description, and canonical; JSON-LD in a `<script type="application/ld+json">` tag; `app/sitemap.ts` (live pages only) and `app/robots.ts`.
- Service Area routes come from the data files with `generateStaticParams`: `src/data/us-states.json` and `src/data/service-areas/[state].json`.
- Maps: SVG generated at build time from Census boundary files; place and state lists rendered on the server; only click, hover, and select behavior runs on the client.
- Moved routes get permanent redirects in `next.config`.
- Images: `next/image` with width, height, and descriptive alt text.
- Fonts: Poppins and Inter through `next/font/google`.
- Forms: the contact form is the floating panel from `state-trailer-contact-form-builder`, posting to `/api/inquiry`. Secrets (`GLIDE_WEBHOOK_URL`, `GLIDE_WEBHOOK_TOKEN`) go only in env vars, set in Vercel for Production, Preview and Development whenever the repo is created and deployed; never commit them or put them in `site-inputs.md`. Otherwise: use a verified, approved submission destination with real validation and an end-to-end submission test. A static export cannot run a Next.js route handler or server action; use an approved external form endpoint or a separately supported backend. When neither exists, show a call-first inquiry checklist and request the missing destination. Never pretend a form works. Rule: no form renders without a Form endpoint in `site-inputs.md`; with the line blank or `none`, the quote drawer and the Contact Us form show the call-first prompt and the phone link instead.
- Client components (`'use client'`) only for the menu, maps, form, and carousel.
- Done means `next build`, `tsc --noEmit`, and lint all pass with no errors and no `any` types.

---

## Part C: Design

Save this part as `DESIGN.md` in the repo root if it is not there yet.


Read this file before building any page. It sets the look and feel for every site. The skill rules (homepage, Equipment, Service Area) always win when they conflict with this file.

**Inspiration:** a modern cleaning and restoration homepage (screenshot: `docs/design-inspiration.jpg`, if saved in the repo). Use its **layout patterns and visual rhythm only**. Do not copy its brand name, logo, logo motifs (the dot cluster beside buttons), vehicle wraps, photos, copy, stats, or reviews. If the client has their own brand colors or logo, swap the color tokens below and keep the same roles.

---

### 1. Design direction in one line
Clean, confident B2B service brand: deep navy and white sections that alternate, one bright aqua accent, a soft lime call-to-action color, big real equipment photos, curved wave dividers, and short, scannable copy blocks.

### 2. Design tokens

```css
:root {
  /* Brand roles (swap per client brand) */
  --color-navy-900: #0A172F;      /* deepest backgrounds, top bar, footer */
  --color-navy-800: #162745;      /* main dark sections, headings on light */
  --color-navy-700: #22375C;      /* chips on navy */
  --color-slate-600: #3C4F62;     /* body text on light backgrounds */
  --color-slate-300: #B8C4D6;     /* body text on navy */
  --color-accent: #13D6E0;        /* bright aqua: accents ON NAVY only, icon badges, lines */
  --color-accent-text: #0B8187;   /* aqua for accent TEXT on white (WCAG AA) */
  --color-accent-tint: #E6F6F7;   /* table group rows, light bands */
  --color-cta: #C7FD96;           /* lime pill buttons, always with navy text */
  --color-cta-hover: #B4F276;
  --color-white: #FFFFFF;
  --color-surface: #F7F7F8;       /* cards and alternate sections */
  --color-surface-2: #E9ECEC;     /* table stripes, source chips, research-slot tiles */
  --color-border: #DFDFE2;
  --color-call: #C62828;           /* persistent call action, white text (AA) */

  /* Type */
  --font-heading: "Poppins", system-ui, sans-serif;
  --font-body: "Inter", system-ui, sans-serif;

  /* Shape and depth */
  --radius-card: 16px;
  --radius-input: 12px;
  --radius-pill: 999px;
  --shadow-card: 0 8px 24px rgba(22, 39, 69, 0.08);
  --shadow-card-hover: 0 14px 32px rgba(22, 39, 69, 0.14);

  /* Layout */
  --container: 1200px;
  --gutter: 24px;                 /* 16px under 640px */
  --section-y: 80px;              /* 56px on mobile */
}
```

**Contrast rules (checked):**
| Pair | Ratio | Use |
|---|---|---|
| Navy `#162745` on white | 14.9:1 | Headings, body on light |
| Slate `#3C4F62` on white | 8.4:1 | Body text |
| Navy on lime `#C7FD96` | 12.7:1 | CTA button text |
| Aqua `#13D6E0` on navy | 8.3:1 | Accent words and icons on dark sections |
| Aqua `#13D6E0` on white | **1.8:1, fails** | Never use for text on white |
| Accent-text `#0B8187` on white | 4.7:1 | Accent words on light sections |

#### Typography scale
| Role | Font | Size (mobile → desktop) | Weight | Line height |
|---|---|---|---|---|
| H1 | Heading | `clamp(2.25rem, 4.5vw, 3.25rem)` | 700 | 1.1 |
| H2 | Heading | `clamp(1.75rem, 3vw, 2.25rem)` | 700 | 1.2 |
| H3 | Heading | 1.25–1.375rem | 700 | 1.3 |
| Eyebrow | Heading | 0.8125rem, uppercase, letter-spacing 0.12em | 600 | 1.4 |
| Body | Body | 1.0625rem | 400 | 1.65 |
| Small/caption | Body | 0.8125–0.875rem | 400–600 | 1.5 |

Paragraph max width: 72–75ch. Load fonts with `next/font/google` (no layout shift).

#### Breakpoints
Mobile < 640px · Tablet 640–1023px · Desktop ≥ 1024px. Design each separately; don't just shrink desktop.

### 3. Signature elements
1. **Wave dividers.** Curved SVG edges between navy and white sections. The hero bottom wave has a thin aqua stroke following the curve. Inline SVG, `aria-hidden="true"`, `preserveAspectRatio="none"`, 56–64px tall. One reusable `<WaveDivider position="top|bottom" from="" to="" stroke? />`.
2. **Two-tone headings.** One key phrase per heading in the accent color (aqua on navy, `--color-accent-text` on white). On location pages, the accent phrase is the place name.
3. **Eyebrow above every H2.** Short uppercase label in accent color ("EQUIPMENT IN HIALEAH", "LOCAL CONDITIONS").
4. **Lime pill CTAs.** Navy text, 48px min height, pill radius, a right arrow. Secondary CTA: white 2px outline pill (on navy) for the phone number. One primary CTA per section, max.
5. **Icon badges.** 56–64px aqua circles with a **navy** line icon (white icons on aqua fail contrast).
6. **Numbered timeline.** 52px navy circles with aqua numerals beside white cards; used for the 5 data points.
7. **Section rhythm.** Navy hero → white → light gray → white → light gray … → navy CTA band → navy-900 footer. Never two navy sections in a row.
8. **Card hover.** Surface card turns white, lifts (`--shadow-card-hover`), and shows an aqua bottom border. Respect `prefers-reduced-motion`.

### 4. Shared page chrome (every page)
- **Top bar, if useful:** show only a verified dispatch location or service fact; a location's presence in Part A does not imply a dispatch office. Phone and hours must match Part A.
- **Header:** brand mark, nav exactly **Home | Equipment | Pricing | Service Area | Use cases | About Us | Contact Us**, a visible `tel:` link, and a quote action only when it opens a working form. Use the site's brand system for its layout and active state. The mobile menu must be keyboard and touch accessible.
- **Breadcrumb** on every interior page, placed to fit the page composition.
- **Footer:** brand, verified contact details, and the same seven nav labels.

#### Sticky contact system (every page, built once in the shared layout)
Use the reference site's *contact coverage*: phone visible at entry, a clear quote path, and an action still reachable after scrolling. The exact rail, drawer, floating-pill, color, icon, and mobile-bar arrangement are not required. Compose an original design from this site's `DESIGN.md`, and avoid multiple fixed controls competing in one viewport.
- **Call:** show the verified number in the header and final CTA. Keep a `tel:` call action available when the header scrolls away. Label it "Call" or "Call about a rental" unless verified facts support more specific wording. Add "24/7" only when Part A says the phone is answered 24/7. Do not imply live staffing with a status dot, pulse, or glow.
- **Quote entry:** provide one consistent way to reach the quote form from the hero, final CTA, and a persistent launcher when the form works. This can be an inline section, anchored panel, or a user-opened dialog. A dialog needs a title, focus trap, Escape close, and focus return. Do not open it automatically.
- **Form:** ask for name, one usable reply method, location, equipment need, and requested dates or duration; make project details optional. Require both phone and email only if follow-up needs both. Use visible labels, useful input types, field errors, loading and success/failure states, and preserve entries on failure. Link a consent checkbox to a real Privacy Notice only when needed. Use only equipment options verified for the business. POST to the approved destination from Part B and test a real submission. If no destination exists, replace the form with a short call-first checklist; do not show inert fields or a fake success state.
- **Mobile:** provide one compact persistent action area, with a call button and a quote button only when the form works. Use safe-area padding, at least 44 px targets, and reserve space so it never covers page content or the footer. Show the phone number where space permits without making the action ambiguous.
- **Rules:** fixed controls stay above page content and below open dialogs, never cover navigation, text, form fields, or a cookie notice, and hide in print. Test keyboard, zoom, desktop, tablet, and mobile states. Use one verified number in every call link.

### 5. Homepage (homepage skill's 15 sections → pattern)

| # | Skill section | Pattern | Adaptation rules |
|---|---|---|---|
| 01 | Header and navigation | Shared chrome | Exact seven labels. |
| 02 | Hero | Full-bleed real photo, navy overlay on the left, eyebrow, H1 with accent phrase, short paragraph, CTA, aqua-stroke wave | Real primary trailer photo. H1 max 4 lines on desktop. |
| 03 | Quick rental inquiry | Form or call-first inquiry panel in an original placement | Ask only for details needed to follow up. Use a real destination; otherwise show a short checklist and call action. |
| 04 | Equipment showcase | Featured card + smaller cards | **Not equal cards.** Primary service gets the large navy featured card, secondary a light card, the rest small linked chips, following the keyword split. |
| 05 | Why choose us | Icon list + photo collage | Verified advantages only. |
| 06 | Testimonials | Review cards | Genuine attributed reviews only; otherwise omit. No autoplay. |
| 07 | Municipality applications | Scenario cards labeled with the place | Before/after slider only with real job photos. |
| 08 | Interactive map | Navy map block | Use the site's **homepage map** input: the USA incident map (section 6) on national sites, or the state map. |
| 09 | Pricing and availability | White rate table on light gray | "Request a quote" where no rate exists. |
| 10 | Industries and use cases | Icon cards | 4–6 cards. |
| 11 | Emergency support | Navy block: circular real photo with aqua ring, 3 icon features, CTA + phone | Badge text verified only. |
| 12 | How rental works | 4 steps on navy | Inquire, select, review site, confirm quote and delivery. |
| 13 | Technical planning guide | Light section | Checklist + spec table. |
| 14 | FAQs | `<details>` accordion, first open | |
| 15 | Final CTA and footer | Wave + navy CTA band, footer | Same seven labels. |

**Stats strip:** numbers only when verified. Otherwise factual tiles (for example "Daily, weekly and monthly rentals") or drop it.

### 6. Service Area pages (approved layouts)

#### USA map page `/service-area/` (national sites)
1. Shared chrome: header with nav (**Home | Equipment | Pricing | Service Area | Use cases | About Us | Contact Us**, current page indicated), verified phone link, and a quote button only when it opens a working form.
2. Hero (light `--color-surface` background, two columns): breadcrumb "Home › Service Area"; place-first H1 "United States [Primary Service] Service Areas"; a "DESCRIPTION · 2–3 SENTENCES" intro; dark "Get a Quote" and outlined "Call [Phone]" buttons. Right column: feature image, a real trailer photo (dashed placeholder until supplied).
3. **By Region and Featured State** (white): H2, short intro, then two pill rows. **Region:** All, West, Midwest, South, Northeast. **Featured:** the site's focus states (Part A "Focus states"), for example Florida, Texas, Utah, Wyoming.
   - **Left, map card:** eyebrow "STATE / REGION MAP · CLICKABLE", a "State" select at top right (also the mobile and keyboard path), the map, and a legend (In selected region, Other regions, Featured state, Selected).
   - **Right, details card** (outlined; bottom sheet on mobile): eyebrow "DETAILS · [REGION]", the state name, a short description, then four facts in a 2 × 2 grid: **Incorporated places** (Census data), **Hub cities** (places data), **Status** (Confirmed dispatch · [city] / Inquiry only), **Rates** (from the equipment directory, or "Request a quote"). Under them a dashed box with 1–2 researched incidents ("[Researched incident · date · source]"). Then **PAGES**: "[State] service area page →", up to four hub cities, "All [State] places, A–Z →" (link only pages that exist). Last, a dark "Get a quote for [State]" button.
4. **Incidents by State:** 3-column cards, each with the state name and 2 dated incidents. Crawlable plain-text list of every state's incidents, each state name linking to its page once live.
5. **How Delivery Works:** four step cards: 1 Tell us the site, 2 Pick the unit, 3 Site review, 4 Quote and delivery.
6. **Equipment We Rent:** the primary service as the largest card (photo, sizes, link), the secondary service as a card, and a dashed card of "Other Super 9" linked chips, following the keyword split.
7. **FAQs** (accordion, first open): Do you deliver to my state? How is delivery priced? How fast can you deliver? What does the site need?
8. Final CTA band: "Get a quote for your location", Get a Quote and Call [Phone]. Footer: brand, city, state, phone, and the nav links.

**Map behavior and styling (focus states):**
- **Every state starts gray** (`--color-surface-2`). Only the **focus states** are colored, each in the color of its Census division (palette below). Non-focus states stay gray, outlined, and still clickable (they show "Inquiry only" and a quote link).
- **Region pills** filter the map: states in the picked region get a slightly darker gray, other regions stay light, and focus states stay colored. **Featured pills** select a focus state directly. The selected state gets a dark navy fill with a white label; a dispatch state keeps a lime inner ring.
- **Census division colors** (from the approved reference map; use only for focus states): Pacific #FFB800, Mountain #FFA000, West North Central #3F7D3A, East North Central #1E5128, West South Central #4AAFF8, East South Central #0093F0, South Atlantic #1B3A6F, Mid-Atlantic #F26A0F, New England #F52027. Pills map to divisions: West = Pacific + Mountain, Midwest = East + West North Central, South = South Atlantic + East + West South Central, Northeast = New England + Mid-Atlantic.
- Never rely on color alone: every state has a text label or tooltip and a keyboard-focus ring. The live site uses the real Census outline (Albers USA with Alaska and Hawaii insets); a tile grid is acceptable only as a mockup.
- The data comes from `src/data/us-states.json`: each state has `region`, `division`, `focus` (true or false), `status`, and `incidents`.

#### State page `/service-area/[state]/`
Navy hero with place-first H1 → state map of every municipality (search, legend: hub / live page / planned; marker popup with name, legal type, county, one sourced fact, link) → regions and hub cities → the 5 data points, statewide (timeline) → statewide local knowledge → FAQs → trailer specifications → CTA band → crawlable municipality list → footer.

#### Hub city and place pages `/service-area/[state]/[city]/` and `/[state]/[city]/[place]/`
In this order:
1. Shared chrome; top bar names the place's county ("Miami dispatch · Serving Hialeah and Miami-Dade County").
2. **Navy hero:** breadcrumb (Home › Service Area › State › Hub › Place), eyebrow "[COUNTY] · [STATE]", H1 with the place first in aqua ("**Hialeah, FL** Mobile Laundry & Dishwashing Trailer Rentals"), 80–120-word intro, lime "Request a [Place] Quote →" + outline phone pill, real photo on the right, aqua-stroke wave.
3. **Facts strip:** four light tiles: legal type, county, population (with Census year), hub city with labeled straight-line distance.
4. **Equipment in [Place]:** primary service as a wide navy featured card (photo, text, size chips, rate or "Request a quote", "specs ↓" link), secondary service as a light card beside it, other Super 9 as linked chips below.
5. **Local conditions:** eyebrow "LOCAL CONDITIONS", H2 "What's Happening Around [Place] That Affects [Service] Rentals", then the numbered timeline 1–5 (emergencies, construction, renovation, routes, pricing). Each card: H3, 150–200-word paragraph, gray source chip. Pricing card holds a navy-header rate table.
6. **Local knowledge:** two bordered cards side by side: landmarks/hospitals/schools/venues, and industrial/specialized worksites.
7. **Site planning:** two white cards on light gray: delivery access, and climate/seasonal needs.
8. **Customer examples:** only when verified; otherwise the section is not rendered.
9. **Nearby:** pill links; the parent hub as a filled navy pill, siblings with their legal type ("Miami Lakes · town"), and "All of [State] →".
10. **FAQs:** 4–6 `<details>`, first open.
11. **Trailer specifications** (`id="specs"`): H2 "[Place] Trailer Specifications", one table with category group rows (`--color-accent-tint`), columns Unit / Key equipment / Rate, specs copied exactly from the directory; then a line linking other equipment.
12. **CTA band:** wave into navy, H2 "Get a [Place] [Service] Quote", lime CTA + outline phone.
13. Footer.

**Research slots** in drafts: dashed `--color-slate-300` boxes with bracketed text. They must be replaced with sourced facts or removed before a page goes live.

**Keyword highlighting** (lime background on keywords, underlined place names) is a review aid in mockups only. **Never style keywords differently on live pages.**

### 7. Interior pages (Equipment)
- **Page hero:** shorter than the homepage hero, breadcrumb above the H1, real photo on the right, wave bottom.
- **Spec lists and comparison tables:** white cards, striped rows, category group rows. On mobile, scroll horizontally inside the table only, with a sticky first column.
- **Long-form text:** 72–75ch max, H3 every 150–250 words, short facts in callout boxes with an icon badge.

#### 7b. Rental calculator and estimate modal
Page `/rental-calculator/`, built with `state-trailer-calculator-builder`. The structure follows common rental-calculator practice; the look is this kit's own.
1. Shared chrome and breadcrumb "Home › Rental calculator".
2. Hero (`--color-surface`): eyebrow "PROJECT PLANNING", H1 "[Brand] Rental and Delivery Calculator", 2-sentence intro, and a notice chip "Planning estimate, not a final quote" with one line saying dates do not change the estimate.
3. Two columns. **Left, form card** (white, rounded 24px, 1px border): eyebrow "STARTING ESTIMATE", H2 "Tell us what your site needs.", then: State and City side by side, ZIP (optional), Equipment type (full width), Trailer length and Number of people side by side, Rental start and end dates side by side, a lime `CtaButton` "Calculate Starting Estimate →", and the line "Starting estimate calculated. No contact information was sent." after a result. **Right, "Preliminary total" card** (`--color-accent-tint`, sticky on desktop): eyebrow, the total in 48px bold `--color-navy-800`, two rows (Equipment starting price, Starting delivery), the disclaimer, and a phone link "Call [phone] to request a quote". With no result yet it says "Choose your equipment".
4. **Optional exact quote** below the form: name, phone, email, industry, project details, honeypot, consent. Heading note: "Your estimate does not send your information."
5. **Published starting prices:** two tables (Equipment, then Trailer delivery when delivery rates exist) from `pricing.json`, in the focus order, with "Prices updated [date]".
6. FAQs, final CTA band, footer.

**Estimate modal (floating):** a navy pill fixed bottom left, "Calculate estimate" with a calculator icon, on every page except the calculator page. It opens a dialog with the same form and result card (stacked on mobile), the optional quote request, and "Open the full calculator →". On the homepage the hero's secondary button opens it too. It never opens automatically.

**Prices:** only from the price list (directory, Extra rates, Delivery rates), in the trailer-focus order, never hardcoded. No rate means "Request a quote". See the calculator skill for the full rules.

### 7c. Pricing page
Page `/pricing/`, built with `state-trailer-pricing-builder` from `src/data/pricing.json`. The look is this kit's own.
1. Shared chrome and breadcrumb "Home › Pricing".
2. Hero (`--color-surface`): eyebrow "PRICING", H1 "[Brand] Trailer Rental Pricing", two-sentence intro, and a notice chip "Rates depend on rental length and site".
3. One rate table card per category (white, rounded 24px, 1px border) in the focus order: columns for each rental-length column from the sheet, striped rows, "Request a quote" where no rate exists. On mobile, scroll horizontally inside the table only, with a sticky first column.
4. Add-on tables (water and waste service, delivery, kitchen, ramps, stairs, generators, turnkey per unit) in the same card style.
5. "Prices updated [date]", the disclaimer, a phone link and the quote path (form only when a Form endpoint is set), FAQs (3–4), CTA band.

### 8. Components to build once (Next.js + TypeScript)
`TopBar` (only for verified facts), `SiteHeader` (accessible mobile menu and phone), `StickyContact` (one responsive call and quote access pattern), `QuoteForm` (only with an approved destination), `EstimateForm` + `EstimateModal` (calculator), `Breadcrumbs`, `Hero`, `PageHero`, `PlaceHero`, `WaveDivider`, `SectionHeading` (eyebrow + two-tone heading), `CtaButton`, `IconBadge`, `FactsStrip`, `EquipmentFeature`, `EquipmentChips`, `RateTable`, `SpecTable`, `DataPointTimeline`, `InfoCardPair`, `NearbyPlaces`, `StepList`, `TestimonialCarousel` (renders nothing without real reviews), `UsIncidentMap` + `StatePanel` (client), `StateIncidentList` (server), `StateMap` (client), `PlaceList` (server), `FaqAccordion`, `CtaBand`, `SiteFooter`. Add a dialog component only if this site's chosen quote interaction needs one.

Only the menu, maps, forms, sticky contact, and carousel are client components. Everything else renders on the server.

### 9. Do / Don't

**Do**
- Use real, licensed photos of the actual trailers, with descriptive alt text.
- Keep one primary CTA per section and the verified phone number visible in the header or top bar, hero, and footer, plus the sticky contact system on every page.
- Make tap targets at least 44×44px and show visible focus states.
- Keep hero copy short; let tables and lists carry specs.

**Don't**
- Copy the inspiration's brand, logo motifs, vehicle wraps, photos, stats, or wording.
- Put aqua `#13D6E0` text on white.
- Style keywords differently on live pages.
- Use generic gradients, decorative glows, autoplay carousels, popups or drawers that open by themselves, or fake reviews.
- Build equal-weight card walls for all Super 9 items.
- Show a USA map on state, city, or place pages.

---

## Part D: Every page on the site

| Page | Route | How many | Built with |
|---|---|---|---|
| Homepage | `/` | 1 | `state-trailer-homepage-builder` |
| Equipment hub | `/equipment/` | 1 | `state-trailer-equipment-pages-builder` |
| Equipment categories | `/equipment/[category]/` | 1 per Super 9 category the brand rents | `state-trailer-equipment-pages-builder` |
| USA map (national sites) | `/service-area/` | 1 | `state-trailer-service-area-builder` |
| State pages | `/service-area/[state]/` | 51 on national sites (50 states + DC); 1 on state sites | `state-trailer-service-area-builder` |
| Hub cities | `/service-area/[state]/[city]/` | about 10–40 per state, each holding 10–20 places | `state-trailer-service-area-builder` |
| Place pages | `/service-area/[state]/[city]/[place]/` | every incorporated municipality, plus counties, countryside, and unincorporated areas with real demand | `state-trailer-service-area-builder` |
| Man camp service tabs (when the brand rents Super 9 #9) | `/equipment/remote-man-camps/` plus 3 separate pages | 1 hub + 3 | `state-trailer-basecamp-tabs-builder` (primary #9 only), hub by `state-trailer-equipment-pages-builder` |
| Rental calculator | `/rental-calculator/` | 1, plus the floating estimate modal on every page | `state-trailer-calculator-builder` |
| Pricing | `/pricing/` | 1 | `state-trailer-pricing-builder` |
| Contact Us | `/contact/` | 1: contact form (only with a Form endpoint) plus the 24/7 emergency call | Sticky contact system, DESIGN.md section 4 |
| Use cases, About Us | existing routes | 1 each | Not covered by the skills yet; link only if they exist |

- **Scale:** the U.S. has 19,489 municipal governments and 3,031 counties (U.S. Census Bureau, 2025). Florida alone has 411 municipalities (267 cities, 123 towns, 21 villages) in 67 counties.
- **Every place gets its own page,** nested under its nearest hub city. Hub cities are chosen by size and demand, not by the words city, town, or village.
- **Routes:** lowercase and hyphenated; add the county only when two places in a state share a name. Breadcrumbs mirror the route.
- **Navigation, every page:** **Home | Equipment | Pricing | Service Area | Use cases | About Us | Contact Us**, plus a verified phone link and a Request Quote button when it opens a working form.
- **Data files:** the Super 9 equipment directory and keyword matrix (inside the skills), `src/data/us-states.json` (USA map incidents), `src/data/service-areas/[state].json` (every place in the state), and a research log per location page. If Part A names a second brain vault, local facts come from it first and new research is written back to it.

### Details worth including (structure only, never the layout)
Reference for structure and details: https://temporary123.com/ . Use it to decide which parts a strong rental site has. Do **not** copy its layout, wording, photos, icons, or brand; build every part in this kit's own design (Part C) with original copy.
- **Hero:** a working contact action and an equipment-discovery action, a visible phone option (add "24/7" only if verified), primary equipment emphasis, a short planning/delivery explanation, and relevant category links. Compose these elements for the site's own design rather than reproducing the reference positions.
- **Find your facility:** the equipment grid with category filter chips and counts, and a "quick view" on each card.
- **Starting-estimate calculator** (only when rates are published in the directory): state, city, optional ZIP, equipment, trailer length, number of people, and dates, adding published starting equipment and delivery rates. State plainly that the estimate sends nothing. Add an exact-quote form only with an approved submission destination; use consent and bot protection where needed. No published rate means "Request a quote" by the working contact path.
- **Process:** three steps (tell us about the project, plan the setup, bring the details together) with a call line.
- **Industries:** construction and workforce, food service and hospitality, government and public services, emergency and disaster response, each linking to the matching Use cases content.
- **Service areas:** state select with the map (see the USA map page in Part C), plus browse-by-state lists.
- **FAQs:** quote information, combining equipment, utilities and site access, and urgent requirements.
- **Contact:** the sticky contact system from Part C section 4 on every page.

---

## Part E: Content rules for every page

The skills hold the full detail; these are the rules that never change.

1. **Real facts only.** No invented incidents, customers, projects, dispatch times, reviews, stats, photos, or prices. A missing fact stays a bracketed research slot in drafts and is removed or filled before a page goes live.
2. **Equipment and prices** come from the Super 9 directory and Part A. Publish only units confirmed for that state. No rate → "Request a quote". Values with known directory conflicts are not published.
3. **H1 and title: place first, then keyword.** "Hialeah, FL Mobile Laundry & Dishwashing Trailer Rentals".
4. **Keyword split** from Part A, measured by share of body words.
5. **Detail paragraphs:** 150–200 words, 1–3 equipment keywords, at least 1 place name.
6. **Location pages:** about 2,000–2,200 words of body text, and one place + equipment keyword combination per 50 words, written naturally. Never hidden, never in keyword lists.
7. **The 5 data points,** numbered and in order, on every location page: (1) past emergencies, (2) major construction, (3) major renovation, (4) emergency equipment routes, (5) local pricing.
8. **Local knowledge,** researched for every location page: landmarks and organizations; directions and site logistics; emergencies and breakdowns; named emergency-response projects; events, construction, and renovation; military, industrial, and specialized worksites; climate and seasonal needs; verified dispatch and equipment fit; real photos and customer evidence.
9. **USA map:** every state has its own 1–3 dated, sourced incidents. No two states share template text.
10. **Trailer specifications block** at the bottom of every location page.
11. **Quality gate:** a location page goes live only when data points 1–4 each have a sourced fact and at least three local-knowledge categories have real findings. Otherwise the place stays map-only, served by its hub page.
12. **No copy-paste pages:** no reused paragraphs across location pages except pricing, CTA, and specs; rewrite any page that shares more than about 30% of its 5-word phrases with another.
13. **Truthful modifiers:** "emergency", "24/7", "leasing", "ADA", "luxury", "VIP", and "deluxe" only when verified for the unit (see the keyword matrix, Tier modifiers).
14. **Kermit's 18-point audit** on every batch, as each skill describes.
15. **Estimates:** the calculator and modal show only published starting prices from the price list (directory, Extra rates, Delivery rates), in the trailer-focus order. A category with no listed rate shows "Request a quote". Never convert Daily, Weekly, and Monthly rates into each other, and never estimate a missing rate from another category. Every result says it is a planning estimate and sends nothing until a quote is requested.
16. **Man camp pages:** three separate service tabs (turnkey workforce housing, emergency CAD and site planning, solar farm camps), each with its own H1 and Request a Quote button. Publish no man camp price until the billing period is confirmed. CAD and planning copy never implies permit approval and says what may need engineering or agency review. Location pages need real local detail; a price change alone does not make a page unique. Builder notes marked private never appear on the site.
17. **New-site advertised starting offer:** For every new website, choose a distinct advertised starting amount about 1%-3% above or below the $4,995 baseline. The amounts $5,045, $5,095, and $5,144 are examples, not defaults. Tie the amount to the exact eligible trailer, rental period, and location. Before publishing, have Sales confirm the amount and all eligibility or expiry terms, verify that the unit can serve the stated area, and coordinate with the team to reserve the amount so another new site does not advertise the same starting price. Record the amount, unit, period, terms, and confirmations in `site-inputs.md`; if any are missing, hold the offer and flag the launch gap. A site-wide "starting at" claim must reflect the lowest eligible price; otherwise name the specific unit beside the offer. Keep the offer separate from published price-sheet list rates and calculator values. Leave existing websites unchanged unless the owner explicitly directs a change.

---

## Part F: Build order (copy-paste prompts)

In Codex, start each prompt with `$` and the skill name, as written. In Claude, replace the first line with "Use the [skill name] skill."

### Phase 0: Set up the project
```
Read NEW-SITE-PROMPT.md.
1. Set up (or check) the Next.js App Router + TypeScript project from Part B.
2. Save Part C as DESIGN.md and Part A as site-inputs.md in the repo root if they don't exist.
3. Build the design tokens and the shared components in DESIGN.md section 8. No pages yet.
4. List every Part A field that is still blank.
```

### Phase 1: Homepage
```
$state-trailer-homepage-builder
Use site-inputs.md and NEW-SITE-PROMPT.md (Parts B–E). Design: DESIGN.md.
If "Homepage map" in site-inputs.md is "USA incident map", build section 08 as the USA map from DESIGN.md section 6 (focus states colored by region, all other states gray) instead of a state map.
Add the sticky contact system (DESIGN.md section 4) to the shared layout so every page has its own branded call access. Use "Phone answered 24/7" from site-inputs.md for any hours label. Add a quote form only with an approved, tested submission destination; otherwise use the call-first inquiry prompt.
Build the homepage only.
```

### Phase 2: Equipment pages
```
$state-trailer-equipment-pages-builder
Use site-inputs.md and NEW-SITE-PROMPT.md (Parts B–E). Design: DESIGN.md.
Pages to build: Equipment hub + the primary and secondary category pages. If the brand rents Remote Man Camp, also build its three separate service tab pages (see the Man camp category section of the Equipment skill).
```
Repeat with `Pages to build: [category] category page` for each other category the brand rents.

### Phase 2b: Rental calculator
```
$state-trailer-calculator-builder
Use site-inputs.md and NEW-SITE-PROMPT.md (Parts B–E). Design: DESIGN.md section 7b.
Build /rental-calculator/, the floating estimate modal, and src/data/pricing.json from the price list in the Equipment skill's directory plus Extra rates and Delivery rates in site-inputs.md. Order equipment by the primary and secondary trailer focus.
```
To change prices later, update the directory or site-inputs.md and run the same skill with "Update prices only".

### Phase 2c: Pricing page
```
/price-trailer
Use site-inputs.md and NEW-SITE-PROMPT.md (Parts B–E). Design: DESIGN.md section 7c.
Refresh prices from the price sheet (or the saved snapshot), then build /pricing/ from src/data/pricing.json. Ask me about any open question the skill lists before wording a rate.
```
To refresh prices later, run `/price-trailer` again.

### Phase 3: USA map and state pages
```
$state-trailer-service-area-builder
Use site-inputs.md and NEW-SITE-PROMPT.md (Parts B–E). Design: DESIGN.md.
National sites: build /service-area/ exactly as the USA map page layout in DESIGN.md section 6 (hero, By Region and Featured State, Incidents by State, How Delivery Works, Equipment We Rent, FAQs, CTA). Highlight only the focus states from site-inputs.md; every other state stays gray. Research 1–3 real, dated incidents for every state into src/data/us-states.json, focus states first. Then build the state pages in batches of [10] states, registering every incorporated municipality for each state in src/data/service-areas/[state].json.
State sites: build the one state page and register every municipality in that state.
List the states still to do at the end.
```

### Phase 4: Hub cities and place pages, one state at a time (repeat)
```
$state-trailer-service-area-builder
Use site-inputs.md and NEW-SITE-PROMPT.md (Parts B–E). Design: DESIGN.md.
State: [STATE] ([ST]).
Pages to build: [hub city, or "choose the hub cities"] and its 10–20 place pages.
Hold back any page that fails the quality gate and list it with what research is missing.
```

### Phase 5: Check and hand off
```
Run Kermit's 18-point audit on the pages built this session: full audit on the USA map, state pages, hub cities, and 3 place pages per hub; batch metrics for the rest.
Run next build, tsc --noEmit, and lint.
List unverified claims, held-back pages, missing photos, and redirect changes.
```

---

## New-site checklist
- [ ] Part A filled in
- [ ] Skills in `.agents/skills/` (Codex) or added to Claude
- [ ] `NEW-SITE-PROMPT.md`, `DESIGN.md`, `site-inputs.md` in the repo root
- [ ] Phases 0–5 run in order (Phase 2b is the calculator, Phase 2c the pricing page)
- [ ] Preview shared with Kermit
