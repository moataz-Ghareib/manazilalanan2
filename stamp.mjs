// After the build: add a content hash to the CSS and JS links in every page (styles.css?v=1a2b3c4d),
// so browsers fetch the new files after each change instead of a copy cached for a week.
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";

const OUT = "site";
const FILES = ["assets/css/styles.css", "assets/js/main.js", "assets/js/data.js"];
const hash = Object.fromEntries(
  FILES.map((f) => [f, createHash("sha1").update(readFileSync(join(OUT, f))).digest("hex").slice(0, 8)]),
);

const imgCache = new Map();
const imgHash = (f) => {
  if (!imgCache.has(f)) {
    let v = "";
    try {
      v = createHash("sha1").update(readFileSync(join(OUT, f))).digest("hex").slice(0, 8);
    } catch {}
    imgCache.set(f, v);
  }
  return imgCache.get(f);
};

const pages = readdirSync(OUT, { recursive: true }).filter((f) => String(f).endsWith(".html"));
for (const page of pages) {
  const path = join(OUT, String(page));
  const html = readFileSync(path, "utf8");
  const out = html
    .replace(/(assets\/(?:css\/styles\.css|js\/main\.js|js\/data\.js))(\?v=[0-9a-f]+)?"/g, (_, f) => `${f}?v=${hash[f]}"`)
    // images too: a replaced photo or logo keeps its name, so phones would show the old copy for a week
    .replace(/(assets\/img\/[^"'\s?)]+\.(?:png|webp|jpe?g|svg))(\?v=[0-9a-f]+)?/g, (m, f) => {
      const v = imgHash(f);
      return v ? `${f}?v=${v}` : m;
    });
  if (out !== html) writeFileSync(path, out);
}
console.log(`stamped ${pages.length} pages`);
