// End-to-end smoke test for index.html. Drives the real page in headless Chromium.
//   npm install          (once, installs Playwright)
//   npx playwright install chromium   (once, if no browser is cached)
//   npm test
// Set CHROME_PATH to use a specific Chromium/headless-shell binary instead.
import { chromium } from "playwright";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";
import assert from "node:assert/strict";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const URL = pathToFileURL(path.join(root, "index.html")).href;
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
let failed = 0;

async function fresh() {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.goto(URL);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  return { page, errors };
}
const darts = page => async (...vs) => { for (const v of vs) await page.click(`#padArea [data-p="${v}"]`); };
const scores = page => page.locator("#rows .sc").allTextContents();

async function test(name, fn) {
  try { await fn(); console.log(`ok   ${name}`); }
  catch (e) { failed++; console.log(`FAIL ${name}\n     ${e.message.split("\n")[0]}`); }
}

await test("setup: starts with 2 teams of 2, caps at 4 teams and 4 players, floors at 2 and 1", async () => {
  const { page, errors } = await fresh();
  assert.equal(await page.locator("[data-team]").count(), 2);
  assert.equal(await page.locator("[data-rmteam]").count(), 0, "no remove-team button at 2 teams");
  await page.click("[data-addteam]"); await page.click("[data-addteam]");
  assert.equal(await page.locator("[data-team]").count(), 4);
  assert.equal(await page.locator("[data-addteam]").count(), 0, "add-team column gone at 4");
  for (let i = 0; i < 3; i++) await page.click('[data-addplayer="2"]');
  assert.equal(await page.locator('[data-player^="2:"]').count(), 4);
  assert.equal(await page.locator('[data-addplayer="2"]').count(), 0, "+ spiller gone at 4");
  await page.click('[data-rmplayer="0:1"]');
  assert.equal(await page.locator('[data-rmplayer^="0:"]').count(), 0, "no − at 1 player");
  await page.click('[data-rmteam="3"]'); await page.click('[data-rmteam="2"]');
  assert.equal(await page.locator("[data-team]").count(), 2);
  assert.deepEqual(errors, []);
});

await test("full game, 2 teams x 1 player, ends 363 vs 93", async () => {
  const { page, errors } = await fresh();
  await page.click('[data-rmplayer="0:1"]'); await page.click('[data-rmplayer="1:1"]');
  await page.click("#startBtn");
  const D = darts(page);
  await D(45, 15, 0); await D(15, 0, 0);       // 15:   60 / 15
  await D(32, 16, 0); await D(0, 0, 0);        // 16:  108 / 8   (halved, rounded up)
  await D(40, 0, 0);  await D(36, 10, 0);      // D:   148 / 54
  await D(0, 0, 0);   await D(51, 17, 0);      // 17:   74 / 122
  await D(18, 18, 18); await D(36, 0, 0);      // 18:  128 / 158
  await D(60, 0, 0);  await D(57, 0, 0);       // T:   188 / 215
  await D(19, 0, 0);  await D(38, 19, 0);      // 19:  207 / 272
  await D(20, 20, 0); await D(0, 0, 0);        // 20:  247 / 136
  await page.click('#padArea [data-t="41"]'); await D(0);   // 41: 288 / 68
  await D(50, 25, 0); await D(25, 0, 0);       // bull: 363 / 93
  assert.ok(await page.isVisible("#end"));
  assert.match(await page.textContent("#winner"), /Vinder\s*Hold 1\s*363 point/);
  assert.deepEqual(await page.locator("#finalRows .sc").allTextContents(), ["363", "93"]);
  assert.deepEqual(errors, []);
});

await test("halving rounds down when the toggle is off (15 -> 7)", async () => {
  const { page } = await fresh();
  await page.click('[data-rmplayer="0:1"]'); await page.click('[data-rmplayer="1:1"]');
  await page.uncheck("#roundUp"); await page.click("#startBtn");
  const D = darts(page);
  await D(15, 0, 0); await D(15, 0, 0);       // 15: 15 / 15
  await D(16, 0, 0); await D(0, 0, 0);        // 16: 31 / 7
  assert.deepEqual(await scores(page), ["31", "7"]);
});

await test("undo steps back one dart, also into the previous player's turn", async () => {
  const { page } = await fresh();
  await page.click("#startBtn");                // 2 teams x 2 players
  const D = darts(page);
  await D(15, 0, 30);                           // player 1 done
  assert.match(await page.textContent("#who"), /Spiller 2/);
  await page.click("#undoBtn");
  assert.match(await page.textContent("#who"), /Spiller 1\s*15 · –/);
  await page.click("#undoBtn");
  assert.match(await page.textContent("#who"), /Spiller 1\s*15$/);
});

await test("a game in progress survives a reload, mid-turn darts included", async () => {
  const { page, errors } = await fresh();
  await page.click("#startBtn");
  await darts(page)(15, 0, 0, 45);
  await page.reload();
  assert.ok(await page.isVisible("#game"));
  assert.match(await page.textContent("#who"), /Spiller 2\s*45/);
  assert.deepEqual(errors, []);
});

await browser.close();
console.log(failed ? `\n${failed} failed` : "\nall passed");
process.exit(failed ? 1 : 0);
