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

// A fake of worker/src/index.js, so tests never touch the network.
// api.games: id -> { key, game }; api.puts counts PUTs; api.down = true makes every request fail.
async function fakeApi(page) {
  const api = { games: new Map(), puts: 0, down: false };
  await page.route(/workers\.dev\/games/, async route => {
    const req = route.request(), cors = { "Access-Control-Allow-Origin": "*" };
    if (api.down) return route.abort();
    if (req.method() === "GET") return route.fulfill({ headers: cors, json: { games: [...api.games].map(([id, g]) =>
      ({ id, finishedAt: g.game.finishedAt, game: g.game })) } });
    if (req.method() === "PUT") {
      api.puts++;
      const id = req.url().split("/").pop(), body = req.postDataJSON(), had = api.games.get(id);
      if (had && had.key !== body.key) return route.fulfill({ status: 403, headers: cors, json: { error: "forbidden" } });
      api.games.set(id, body);
      return route.fulfill({ status: had ? 200 : 201, headers: cors, json: { ok: true } });
    }
    return route.fulfill({ status: 204, headers: { ...cors, "Access-Control-Allow-Methods": "GET, PUT", "Access-Control-Allow-Headers": "Content-Type" } });
  });
  return api;
}

async function fresh() {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.api = await fakeApi(page);
  await page.goto(URL);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  return { page, errors };
}
const darts = page => async (...vs) => { for (const v of vs) await page.click(`#padArea [data-p="${v}"]`); };
const scores = page => page.locator("#rows .sc").allTextContents();

// The worked example from docs/rules.md: 2 teams x 1 player, ends 363 vs 93.
async function playExample(page, names = []) {
  await page.click('[data-rmplayer="0:1"]'); await page.click('[data-rmplayer="1:1"]');
  for (const [i, n] of names.entries()) await page.fill(`[data-player="${i}:0"]`, n);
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
}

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
  await playExample(page);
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

await test("a finished game is saved once, and saved again with the same id after an undo", async () => {
  const { page, errors } = await fresh();
  await playExample(page, ["Bent", "Lotte"]);
  await page.waitForFunction(() => /Gemt i historikken/.test(document.getElementById("saveMsg").textContent));
  const api = page.api;
  assert.equal(api.games.size, 1);
  const [id, saved] = [...api.games][0];
  assert.equal(saved.game.turns.length, 20);
  assert.deepEqual(saved.game.teams.map(t => t.players[0]), ["Bent", "Lotte"]);
  await page.reload();                              // re-rendering the end screen must not send again
  await page.waitForTimeout(300);
  assert.equal(api.puts, 1);
  await page.click("#endUndo");                     // back into the last turn: 25 then a new last dart
  await darts(page)(50);
  await page.waitForFunction(() => /Gemt/.test(document.getElementById("saveMsg").textContent));
  await page.waitForTimeout(200);
  assert.equal(api.games.size, 1, "same game id, not a new row");
  assert.equal(api.puts, 2);
  assert.deepEqual(api.games.get(id).game.turns.at(-1), [25, 0, 50]);
  assert.deepEqual(errors, []);
});

await test("a game finished offline waits in the outbox and is sent on the next visit", async () => {
  const { page, errors } = await fresh();
  page.api.down = true;
  await playExample(page);
  await page.waitForFunction(() => /Ikke gemt endnu/.test(document.getElementById("saveMsg").textContent));
  assert.equal(page.api.games.size, 0);
  page.api.down = false;
  await page.reload();
  await page.waitForFunction(() => /Gemt i historikken/.test(document.getElementById("saveMsg").textContent));
  assert.equal(page.api.games.size, 1);
  assert.equal(await page.evaluate(() => localStorage.getItem("skovhugger.outbox")), "{}");
  assert.deepEqual(errors, []);
});

await test("history: game list, old game table, player board and player card", async () => {
  const { page, errors } = await fresh();
  await playExample(page, ["Bent", "Lotte"]);
  await page.click("#againBtn");                    // second game: same teams, new id
  const D = darts(page);
  for (let r = 0; r < 10; r++) {                    // Bent misses everything, Lotte hits once a round
    const pad = { 0: 15, 1: 16, 2: 40, 3: 17, 4: 18, 5: 60, 6: 19, 7: 20, 9: 25 };
    if (r === 8) { await D(0); await page.click('#padArea [data-t="41"]'); continue; }
    await D(0, 0, 0); await D(pad[r], 0, 0);
  }
  await page.waitForFunction(() => /Gemt/.test(document.getElementById("saveMsg").textContent));
  assert.equal(page.api.games.size, 2);

  await page.click("#endHistBtn");
  await page.waitForFunction(() => document.querySelectorAll("#histBody .g").length === 2);
  assert.match(await page.textContent("#histMeta"), /2 spil/);
  await page.click("#histBody .g >> nth=1");        // the older game: the worked example
  assert.ok(await page.isVisible("#hgame"));
  assert.match(await page.textContent("#hgBody .winner"), /Vinder\s*Hold 1\s*363 point/);
  await page.click('#hgBody [data-card="bent"]');
  assert.ok(await page.isVisible("#player"));
  assert.match(await page.textContent("#pBody"), /Bent/);
  assert.match(await page.locator("#pBody .side").innerText(), /2 spil · 1 sejr/);
  await page.click("#player [data-back]");
  await page.click("#hgame [data-back]");
  await page.click('#histTabs [data-tab="players"]');
  assert.equal(await page.textContent("#histTitle"), "Tavlen");
  assert.deepEqual(await page.locator("#histBody tr[data-card] td:first-child").allTextContents(), ["Lotte", "Bent"]);   // 1 win each; Lotte has the higher average
  await page.click("#history [data-back]");
  assert.ok(await page.isVisible("#end"));
  assert.deepEqual(errors, []);
});

await browser.close();
console.log(failed ? `\n${failed} failed` : "\nall passed");
process.exit(failed ? 1 : 0);
