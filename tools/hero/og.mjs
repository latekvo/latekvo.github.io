// Writes public/og.jpg (1200x630), the link preview: the hero in the dark
// scheme with the name alone, and no fade into the page.
//   node tools/hero/og.mjs URL   (URL: the built site, served)
// Needs Playwright, which isn't a dependency of the site: PLAYWRIGHT names
// its module path if it isn't resolvable from here, CHROMIUM a browser binary.
import path from "node:path";

const { chromium } = await import(process.env.PLAYWRIGHT ?? "playwright");
const out = path.resolve(import.meta.dirname, "../../public/og.jpg");
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
const page = await browser.newPage({
  viewport: { width: 1200, height: 630 },
  colorScheme: "dark",
});
await page.goto(process.argv[2], { waitUntil: "networkidle" });
// the plate fully faded in
await page.waitForFunction(
  () => getComputedStyle(document.querySelector(".plate img")).opacity === "1",
);
await page.addStyleTag({
  content:
    ".layer, .shade { visibility: hidden } .stage { --res: 0px !important }",
});
await page.screenshot({ path: out, type: "jpeg", quality: 85 });
await browser.close();
console.log(out);
