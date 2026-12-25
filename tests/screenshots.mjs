// Regenerates the screenshots in docs/img/ from the real page (iPhone-sized, 2x).
//   npm run shots      (CHROME_PATH works as in smoke.mjs)
import { chromium } from "playwright";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const out = f => path.join(root, "docs", "img", f);
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
await page.goto(pathToFileURL(path.join(root, "index.html")).href);
await page.evaluate(() => localStorage.clear());
await page.reload();
const D = async (...vs) => { for (const v of vs) await page.click(`#padArea [data-p="${v}"]`); };

await page.fill('[data-team="0"]', "Brænde-Bent");
await page.fill('[data-player="0:0"]', "Mathias"); await page.fill('[data-player="0:1"]', "Anne Sofie");
await page.fill('[data-team="1"]', "Øksen");
await page.fill('[data-player="1:0"]', "Erik"); await page.fill('[data-player="1:1"]', "Karen");
await page.screenshot({ path: out("setup.png") });

await page.click("#startBtn");
await D(45, 15, 0); await D(15, 0, 0); await D(30, 0, 0); await D(0, 0, 0);   // round 15
await D(32, 16);                                                               // 2 darts into round 16
await page.screenshot({ path: out("game.png") });
await D(0); await D(16, 0, 0); await D(0, 0, 0);
await D(0, 0, 0);                                                              // Øksen misses all of 16: halved
await page.waitForTimeout(1100);                                               // mid-animation
await page.screenshot({ path: out("chop.png") });
await page.waitForTimeout(1600);
for (let i = 0; i < 4; i++) await D(40, 0, 0);                                 // into the double round
await page.screenshot({ path: out("double.png") });

// play the rest out quickly to reach the end screen
const step = async () => {
  const keys = await page.locator("#padArea button").all();
  if (!keys.length) return false;
  const t = page.locator('#padArea [data-t="41"]');
  if (await t.count()) await t.click(); else await keys[keys.length > 2 ? 1 : 0].click();
  return true;
};
while (await page.isVisible("#game")) await step();
await page.screenshot({ path: out("end.png"), fullPage: true });
await browser.close();
console.log("wrote docs/img/{setup,game,chop,double,end}.png");
