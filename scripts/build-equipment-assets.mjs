// One-time (re-runnable) converter: team photo folders -> kit/assets/equipment/<slug>/*.webp
// Usage: node scripts/build-equipment-assets.mjs "<folder that holds the unit folders>"
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = process.env.EQUIPMENT_OUT ? resolve(process.env.EQUIPMENT_OUT) : join(ROOT, 'kit', 'assets', 'equipment');
const source = process.argv[2] || process.env.EQUIPMENT_PHOTOS_DIR;
if (!source) {
  console.error('Give the photo folder, e.g. node scripts/build-equipment-assets.mjs "C:/Downloads/Equipments"');
  process.exit(1);
}
const slugs = JSON.parse(await readFile(join(ROOT, 'scripts', 'equipment-slugs.json'), 'utf8'));

const clean = (file) =>
  file
    .slice(0, file.length - extname(file).length)
    .replace(/(^|[\/])Copy of\s+/gi, '$1')
    .replace(/\s*\(\d+\)\s*$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

async function listImages(dir) {
  const found = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) found.push(...(await listImages(p)));
    else if (/\.(png|jpe?g)$/i.test(e.name)) found.push(p);
  }
  return found.sort();
}

// Layout drawings live in <source>/Layout (one folder for all trailers). A layout belongs to a unit when its
// cleaned file name contains the unit's slug, or when scripts/layout-map.json maps the file name to a slug.
const layoutDir = join(source, 'Layout');
const layoutFiles = existsSync(layoutDir) ? await listImages(layoutDir) : [];
const layoutMap = existsSync(join(ROOT, 'scripts', 'layout-map.json'))
  ? JSON.parse(await readFile(join(ROOT, 'scripts', 'layout-map.json'), 'utf8'))
  : {};
const usedLayouts = new Set();
const isFeatured = (rel) => /(^|-)(featured|feature)(-|$)/.test(rel);
const manifests = {};

await rm(OUT, { recursive: true, force: true });
let count = 0;
for (const [folder, slug] of Object.entries(slugs)) {
  const root = join(source, folder);
  if (!existsSync(root)) { console.log(`Missing photo folder, skipped: ${folder}`); continue; }
  const hashes = new Set();
  const names = new Set();
  await mkdir(join(OUT, slug), { recursive: true });
  for (const file of await listImages(root)) {
    const hash = createHash('md5').update(await readFile(file)).digest('hex');
    if (hashes.has(hash)) continue; // same picture twice ("Copy of ...", "(1)"): keep one
    hashes.add(hash);
    // nested folders become a name prefix (Ramps/a.png -> ramps-a.webp); a different picture with the same name gets -2, -3
    const base = clean(relative(root, file));
    if (!base) continue;
    let name = base;
    for (let n = 2; names.has(name); n++) name = `${base}-${n}`;
    names.add(name);
    await sharp(file)
      .resize({ width: 1400, withoutEnlargement: true })
      .webp({ quality: 72 })
      .toFile(join(OUT, slug, `${name}.webp`));
    count++;
  }
  // layouts for this unit, if any (a unit with no layout simply has none: nothing is invented)
  for (const file of layoutFiles) {
    const base = clean(relative(layoutDir, file));
    const mapped = layoutMap[relative(layoutDir, file).replace(/\\/g, '/')] === slug;
    if (!mapped && !base.includes(slug)) continue;
    const hash = createHash('md5').update(await readFile(file)).digest('hex');
    if (hashes.has(hash)) continue;
    hashes.add(hash);
    let name = `layout-${base}`;
    for (let n = 2; names.has(name); n++) name = `layout-${base}-${n}`;
    names.add(name);
    await sharp(file).resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 78 }).toFile(join(OUT, slug, `${name}.webp`));
    usedLayouts.add(file);
    count++;
  }
  // gallery order: featured photo first (the interior-inset hero shot), then the other photos, layouts last
  const all = (await readdir(join(OUT, slug))).filter((f) => f.endsWith('.webp')).map((f) => f.slice(0, -5)).sort();
  const layouts = all.filter((n) => n.startsWith('layout-') || /(^|-)layout\d*(-|$)/.test(n));
  const featured = all.filter((n) => !layouts.includes(n) && isFeatured(n));
  const rest = all.filter((n) => !layouts.includes(n) && !featured.includes(n));
  manifests[slug] = { featured: featured[0] ? `${featured[0]}.webp` : null, images: [...featured, ...rest, ...layouts].map((n) => `${n}.webp`), layouts: layouts.map((n) => `${n}.webp`) };
  await writeFile(join(OUT, slug, 'gallery.json'), `${JSON.stringify(manifests[slug], null, 2)}\n`);
}
console.log(`Wrote ${count} images for ${Object.keys(slugs).length} units to ${OUT}`);

// report what needs a human: units without a featured photo, with fewer than 4 pictures, and unmatched layouts
const noFeatured = Object.entries(manifests).filter(([, m]) => !m.featured).map(([k]) => k);
const thin = Object.entries(manifests).filter(([, m]) => m.images.length < 4).map(([k, m]) => `${k} (${m.images.length})`);
const orphan = layoutFiles.filter((f) => !usedLayouts.has(f)).map((f) => relative(layoutDir, f));
console.log(`Units without a featured photo (name one file "featured-..." in that unit's folder): ${noFeatured.length ? noFeatured.join(', ') : 'none'}`);
console.log(`Units with fewer than 4 pictures: ${thin.length ? thin.join(', ') : 'none'}`);
console.log(`Layout files not matched to a unit (add them to scripts/layout-map.json): ${orphan.length ? orphan.join(', ') : 'none'}`);
