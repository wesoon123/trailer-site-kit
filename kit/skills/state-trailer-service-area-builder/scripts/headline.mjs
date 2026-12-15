// Deterministic, varied H1 for one place. Usage: headline.mjs <place> <category 1-9> <division> <slug>
// Place first, then a shuffled modifier and product phrase, region phrase last.
import { fileURLToPath } from 'node:url';

export const REGION_PHRASES = {
  Pacific: ['across the Pacific states', 'throughout the western U.S.', 'along the Pacific coast'],
  Mountain: ['across the western U.S.', 'throughout the Mountain West', 'across the Rocky Mountain region'],
  'West North Central': ['across the northern Plains', 'throughout the Midwest', 'across the upper Midwest'],
  'East North Central': ['across the Great Lakes region', 'throughout the Midwest', 'across the upper Midwest'],
  'West South Central': ['across the south central U.S.', 'throughout the Southwest and Gulf region', 'across the Texas Gulf region'],
  'East South Central': ['across the Deep South', 'throughout the southeastern U.S.', 'across the Mid-South'],
  'South Atlantic': ['along the southeastern U.S.', 'across the South Atlantic states', 'throughout the Southeast'],
  'Mid-Atlantic': ['across the Mid-Atlantic', 'throughout the northeastern U.S.', 'across the Mid-Atlantic states'],
  'New England': ['across New England', 'throughout the northeastern U.S.', 'across the Northeast'],
};
const PRODUCT = {
  1: ['mobile kitchen trailer rentals', 'portable commercial kitchen rentals', 'temporary kitchen trailer rentals'],
  2: ['commercial dishwashing trailer rentals', 'mobile dish trailer rentals', 'portable dishwashing trailer rentals'],
  3: ['walk-in cooler and freezer trailer rentals', 'refrigerated trailer rentals', 'emergency refrigeration trailer rentals'],
  4: ['shower & restroom combination trailer rentals', 'ADA shower & restroom combination trailer rentals', 'shower and restroom combo trailer rentals'],
  5: ['shower trailer rentals', 'mobile shower trailer rentals', 'portable shower trailer rentals'],
  6: ['restroom trailer rentals', 'portable restroom trailer rentals', 'mobile bathroom trailer rentals'],
  7: ['mobile laundry trailer rentals', 'portable laundry trailer rentals', 'commercial laundry trailer rentals'],
  8: ['sleeper and bunk trailer rentals', 'portable bunkhouse trailer rentals', 'mobile sleeper trailer rentals'],
  9: ['remote man camp and basecamp rentals', 'workforce housing trailer rentals', 'basecamp shower, laundry and sleeper trailer rentals'],
};
// Tier words the owner asked to shuffle in. 'none' keeps some headlines plain.
const TIER = ['VIP', 'Luxury'];
const TIER_OR_PLAIN = ['VIP', 'Luxury', 'none'];

const hash = (s) => [...s].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
const pick = (list, seed) => list[seed % list.length];

export function headline(place, category, division, slug) {
  const h = hash(`${slug}|${category}`);
  const c = Number(category);
  const tier = c === 4 || c === 5 ? pick(TIER, h) : c === 8 ? pick(TIER_OR_PLAIN, h) : 'none';
  const product = pick(PRODUCT[category], h >>> 3);
  const region = pick(REGION_PHRASES[division], h >>> 7);
  return [place, tier === 'none' ? '' : tier, product, region].filter(Boolean).join(' ').replace(/^(.)/, (c) => c);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [place, category, division, slug] = process.argv.slice(2);
  if (!place || !PRODUCT[category] || !REGION_PHRASES[division]) {
    console.error('Usage: headline.mjs <place> <category 1-9> <division> <slug>');
    process.exit(2);
  }
  console.log(headline(place, category, division, slug));
}
