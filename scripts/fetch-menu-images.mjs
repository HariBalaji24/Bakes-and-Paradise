// Downloads example product photos from Wikimedia Commons (open licences) for the seeded menu.
//   node scripts/fetch-menu-images.mjs          (skips files that already exist)
//   node scripts/fetch-menu-images.mjs --force
// Output: public/images/menu/<slug>.webp (800x800) and public/images/menu/credits.json
// These are placeholders. CC BY / BY-SA photos need credit: see credits.json.
// Replace them with your own photos before launch.
import { mkdirSync, writeFileSync, existsSync, readFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";

const root = path.resolve(import.meta.dirname, "..");
const out = path.join(root, "public", "images", "menu");
mkdirSync(out, { recursive: true });
const force = process.argv.includes("--force");

// slug -> search queries, tried in order
const ITEMS = {
  "cat-birthday-cakes": ["birthday cake candles", "birthday cake"],
  "cat-brownies": ["chocolate brownies", "brownies"],
  "cat-tea-cakes": ["pound cake loaf", "loaf cake"],
  "cat-celebration-mini": ["cupcakes", "mini cakes"],
  "chocolate-cake": ["chocolate cake", "chocolate layer cake"],
  "classic-vanilla": ["vanilla cake", "white cream cake"],
  "black-forest": ["black forest cake", "black forest gateau"],
  "white-forest": ["white forest cake", "white chocolate cake"],
  butterscotch: ["butterscotch cake", "caramel cake"],
  "choco-truffle": ["chocolate truffle cake", "chocolate ganache cake"],
  "ferrero-rocher": ["ferrero rocher cake", "hazelnut chocolate cake"],
  "oreo-cookie-cream": ["oreo cake", "cookies and cream cake"],
  biscoff: ["biscoff cake", "speculoos cake"],
  "kitkat-cake": ["kitkat cake", "kit kat cake"],
  "choco-caramel": ["chocolate caramel cake", "salted caramel cake"],
  rasmalai: ["rasmalai cake", "rasmalai"],
  "gulab-jamun-cake": ["gulab jamun cake", "gulab jamun"],
  "coffee-cake": ["coffee cake mocha", "mocha cake"],
  "chocolate-overload": ["chocolate drip cake", "chocolate cake decorated"],
  "plum-cake": ["plum cake", "christmas fruit cake"],
  mango: ["mango cake", "mango mousse cake"],
  strawberry: ["strawberry cake", "strawberry cream cake"],
  blueberry: ["blueberry cake", "blueberry cheesecake"],
  pineapple: ["pineapple cake", "pineapple pastry"],
  "fudgy-chocolate-brownie": ["fudge brownie", "chocolate brownie"],
  "walnut-brownie": ["walnut brownie", "brownie nuts"],
  "double-chocolate-brownie": ["double chocolate brownie", "brownie chocolate chips"],
  "triple-chocolate-brownie": ["triple chocolate brownie", "brownie white chocolate"],
  "nutella-brownie": ["nutella brownie", "nutella"],
  "biscoff-brownie": ["biscoff brownie", "speculoos"],
  "ferrero-rocher-brownie": ["ferrero rocher", "hazelnut brownie"],
  "loaded-nuts-brownie": ["nut brownie", "brownies with nuts"],
  blondie: ["blondie bar", "blondies"],
  brookie: ["brookie", "brownie cookie"],
  "choco-blondie": ["chocolate dipped blondie", "chocolate dipped bar"],
  "pineapple-tea-cake": ["pineapple loaf cake", "pound cake"],
  "banana-cake": ["banana bread", "banana cake"],
  "tutti-frutti-cake": ["tutti frutti cake", "fruit loaf cake"],
  "chocolate-tea-cake": ["chocolate loaf cake", "chocolate pound cake"],
  "marble-cake": ["marble cake", "marmorkuchen"],
  "bento-cake": ["bento cake", "small decorated cake"],
  "jar-cakes": ["cake in a jar", "dessert jar"],
  "cake-pops": ["cake pops", "cake pop"],
  tiramisu: ["tiramisu", "tiramisu cup"],
};

const UA = { "User-Agent": "CakeStudioDev/1.0 (example image script)" };
const OPEN = /^(CC0|CC BY|CC BY-SA|Public domain|PD)/i;
const strip = (html = "") => html.replace(/<[^>]+>/g, "").trim();
// Better queries for items whose first pick didn't fit (checked by eye).
Object.assign(ITEMS, {
  "bento-cake": ["lunchbox cake", "small cream cake", "mini cake decorated"],
  "biscoff-brownie": ["caramel brownie", "brownie caramel"],
  "cake-pops": ["cake pop sticks", "cakepops"],
  "cat-tea-cakes": ["sliced pound cake", "loaf cake slices"],
  "choco-blondie": ["white chocolate blondie", "blondie brownie"],
  "classic-vanilla": ["vanilla cake slice", "white cream cake", "white birthday cake"],
  "double-chocolate-brownie": ["brownies chocolate chips", "brownie squares", "brownie"],
  "ferrero-rocher-brownie": ["hazelnut brownie", "brownie hazelnut"],
  "plum-cake": ["christmas fruit cake", "dundee cake"],
  "kitkat-cake": ["chocolate wafer cake", "chocolate fingers cake", "chocolate bar cake"],
});
const credits = existsSync(path.join(out, "credits.json")) ? JSON.parse(readFileSync(path.join(out, "credits.json"), "utf8")) : {};
const used = new Set(Object.values(credits).map((c) => c.source));

async function search(q) {
  const u =
    "https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=15" +
    `&gsrsearch=${encodeURIComponent(`${q} filetype:bitmap`)}&prop=imageinfo&iiprop=url|extmetadata|size|mime&iiurlwidth=1000`;
  let res;
  for (let attempt = 0; attempt < 5; attempt++) {
    res = await fetch(u, { headers: UA });
    if (res.status !== 429) break;
    const wait = Number(res.headers.get("retry-after")) * 1000 || 5000 * 2 ** attempt;
    await new Promise((r) => setTimeout(r, wait));
  }
  if (!res.ok) throw new Error(`search ${res.status}`);
  const pages = Object.values((await res.json()).query?.pages ?? {}).sort((a, b) => a.index - b.index);
  return pages.filter((p) => {
    const i = p.imageinfo?.[0];
    const lic = i?.extmetadata?.LicenseShortName?.value ?? "";
    if (/apple|salmon|telescope|ice cream/i.test(p.title)) return false; // known mismatches
    return i && /jpeg|png|webp/.test(i.mime) && i.width >= 700 && i.height >= 700 && OPEN.test(lic) && !used.has(i.descriptionurl);
  });
}

for (const [slug, queries] of Object.entries(ITEMS)) {
  const file = path.join(out, `${slug}.webp`);
  if (existsSync(file) && !force) { console.log(`skip ${slug}`); continue; }
  let pick;
  for (const q of queries) {
    try { [pick] = await search(q); } catch (e) { console.warn(`! ${slug}: ${e.message}`); }
    if (pick) break;
  }
  if (!pick) { console.warn(`! ${slug}: nothing suitable`); continue; }
  const info = pick.imageinfo[0];
  const img = await fetch(info.thumburl, { headers: UA });
  if (!img.ok) { console.warn(`! ${slug}: download ${img.status}`); continue; }
  await sharp(Buffer.from(await img.arrayBuffer()))
    .resize(800, 800, { fit: "cover", position: sharp.strategy.attention })
    .webp({ quality: 72 })
    .toFile(file);
  used.add(info.descriptionurl);
  const meta = info.extmetadata ?? {};
  credits[slug] = {
    title: pick.title.replace(/^File:/, ""),
    author: strip(meta.Artist?.value) || "Unknown",
    license: meta.LicenseShortName?.value,
    licenseUrl: meta.LicenseUrl?.value,
    source: info.descriptionurl,
  };
  console.log(`✓ ${slug} ← ${credits[slug].title} (${credits[slug].license})`);
  await new Promise((r) => setTimeout(r, 1500));
}

writeFileSync(path.join(out, "credits.json"), JSON.stringify(credits, null, 2));
