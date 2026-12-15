---
name: state-trailer-basecamp-tabs-builder
description: Builds the three separate man camp service tabs (Turnkey Workforce Housing, Emergency CAD & Site Planning, Solar Farm Camps) for sites whose primary service is Remote Man Camp / Basecamp (Super 9 #9) only. Never runs for other sites.
---

# Basecamp tabs builder (Super 9 #9 only)

## When this skill runs

Run it only when `site-inputs.md` shows the primary service is **#9 Remote Man Camp / Basecamp**. If the primary is anything else (including a kitchen, restroom or laundry site that only lists basecamp as a secondary), do nothing and do not mention these tabs anywhere on the site.

Source of truth: `super-9-equipment-directory.md` section 9 (inclusions, CAD services, conflict C6) and the owner's man camp brief. Never invent a claim that is not in one of them.

## What gets built

Three separate crawlable pages under the man camp category, joined by a tab bar at the top of each page. The tab bar is page-level, not main navigation: the seven nav labels stay exactly `Home | Equipment | Pricing | Service Area | Use cases | About Us | Contact Us`. Use the repo's route convention; fallback routes:

| Tab | Fallback route | H1 |
|---|---|---|
| Turnkey Workforce Housing | `/equipment/remote-man-camps/turnkey-workforce-housing/` | own H1, place first, region last, VIP/Luxury allowed |
| Emergency CAD & Site Planning | `/equipment/remote-man-camps/emergency-cad-site-planning/` | own H1 |
| Emergency Temporary Remote Solar Farm Camps and Workforce Housing | `/equipment/remote-man-camps/solar-farm-camps/` | the solar farm H1 belongs to this tab only |

Each tab: its own title, meta description, H1, copy and one "Request a Quote" button. Do not copy paragraphs between tabs; the three pages must not compete for the same query. The hub page links to all three with different anchors, and each tab links back to the hub.

### Tab 1: Turnkey Workforce Housing
For emergency response crews and construction workers (data centers, mining, solar). Covers showers, restrooms, sleeping, laundry, kitchen and dining, a recreation area, and delivery, setup and removal coordination.
Owner claim "three meals per person per day" and the recreation area: use them only if `site-inputs.md` marks them confirmed. If not confirmed, write "meal service and recreation areas arranged on request" and list the question in the build report.

### Tab 2: Emergency CAD & Site Planning Services
Site plans, plot plans, kitchen permit plans, plumbing plans, electrical plans, site grading plans, fencing and security plans for workforce housing, data center camps and solar camps.
Required on the page, in plain words: some work may need engineering, review by a licensed professional, or approval by the local agency, and drafting never guarantees permit approval. Do not use "guaranteed", "approved in X days" or "stamped" unless the owner confirms a licensed partner.

### Tab 3: Solar Farm Camps and Workforce Housing
Complete temporary camps for construction crews at remote solar sites. Explain that the arrangement depends on workforce size, project duration, site access, water supply, power and wastewater. Same inclusions and price rules as tab 1.

## Pricing rule (all tabs)

The directory's package figure is flagged unconfirmed (conflict C6) and the price sheet's Basecamp tab lists different per-person-per-day figures. Until the owner resolves the billing period and inclusions in `pricing-source.md`, every tab shows "Request a Quote" and no figure. Never show both ranges. Location price adjustments (1 to 5 percent) are allowed only where supported by actual service costs and approved pricing; a price change alone never makes a page unique.

## Location pages

When a service-area page is for a man camp site, link to the matching tab and add real local detail (the project type present in that county, sourced). Do not clone the same tab text with only the place name changed. The checker fails a page whose body overlaps another draft by more than 30 percent.

## Builder notes stay private

Anything the owner marked "not for public display" or "builder note" never appears in page text, alt text, comments, hidden text, schema or the sitemap.

## Request a Quote button

Opens the form only when `site-inputs.md` has a Form endpoint; otherwise it is a call-first button with the phone number. Quote fields: location, workforce size, project type (data center, mining, solar, emergency response), start date, duration, and whether power, water and wastewater exist on site.

## Self-check before finishing

- Primary service is #9, otherwise nothing was built.
- Three routes exist, each with one H1, unique title and description, quote button, tab bar.
- Solar H1 appears only on tab 3.
- No price figure, no "guaranteed permit" language, no builder note text.
- Unconfirmed claims are either confirmed in site-inputs or reworded and listed in the report.
