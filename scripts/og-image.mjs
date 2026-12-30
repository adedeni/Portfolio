// Generates public/og-image.png (1200×630, Blueprint theme, from scripts/og-template.html), favicon-32.png and apple-touch-icon.png
// by rendering HTML in a local Chrome. Run with `npm run og` after editing content.
// Needs Google Chrome installed (set CHROME_PATH to override).
import { chromium } from "playwright-core";
import { mkdtempSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const pub = resolve(root, "public");
const font = (p) => "file://" + resolve(root, "node_modules", p);
const executablePath =
  process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

// The share card lives in og-template.html: the name set huge, with the O and o drawn as
// detail callouts that frame real app screens (A: Bubu Browser, B: VTUNowNow).
const og = readFileSync(resolve(import.meta.dirname, "og-template.html"), "utf8").replaceAll("%ROOT%", root);

const dir = mkdtempSync(join(tmpdir(), "og-"));
writeFileSync(join(dir, "og.html"), og);
const svg = readFileSync(resolve(pub, "favicon.svg"), "utf8");
writeFileSync(join(dir, "icon.html"), `<!doctype html><style>*{margin:0}html,body{width:100vw;height:100vh}svg{display:block;width:100vw;height:100vh}</style>${svg}`);

const browser = await chromium.launch({ executablePath });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.goto("file://" + join(dir, "og.html"));
await page.waitForSelector("body[data-ready]"); // layout runs once the fonts have loaded
await page.waitForTimeout(300);
await page.screenshot({ path: resolve(pub, "og-image.png") });

for (const [size, name] of [[32, "favicon-32.png"], [180, "apple-touch-icon.png"]]) {
  await page.setViewportSize({ width: size, height: size });
  await page.goto("file://" + join(dir, "icon.html"));
  await page.screenshot({ path: resolve(pub, name) });
}
await browser.close();
console.log("Wrote og-image.png, favicon-32.png, apple-touch-icon.png");
