// SPLICE — live headless-Chrome smoke test. Loads the real game
// (no ?shot=), starts it with Enter, forges a wrong word and then the
// right one, plays all six rounds through to the results screen, and
// restarts with Play Again. Asserts zero console errors throughout.
// Usage: node tests/smoke.mjs
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire('/home/hatch/workspace/makefun/tools/pwtest/');
const { chromium } = require('playwright-core');

const root = fileURLToPath(new URL('../', import.meta.url));
const gameDir = join(root, 'game');
const CDP_PORT = 9343;
const CHROME = '/opt/meta-chromium/chrome';
const DOMAINS_FILE = '/var/lib/hatch-browser/rootfs-base/usr/share/hatch/chromium/webgl-allowed-domains.txt';

async function waitForJson(url, tries = 40) {
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(2000) });
      if (res.ok) return true;
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  return false;
}

function check(name, ok, detail = '') {
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail ? '  (' + detail + ')' : ''));
  if (!ok) process.exitCode = 1;
}

async function main() {
  const sha = createHash('sha256').update(await readFile(DOMAINS_FILE)).digest('hex');
  const chrome = spawn(CHROME, [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--no-first-run',
    '--disable-extensions',
    '--allow-file-access-from-files',
    '--user-data-dir=/home/hatch/workspace/makefun/tools/chrome-profiles/splice',
    '--hatch-webgl-allowed-domains-file=' + DOMAINS_FILE,
    '--hatch-webgl-allowed-domains-sha256=' + sha,
    '--remote-debugging-port=' + CDP_PORT,
    '--remote-debugging-address=127.0.0.1',
    'about:blank',
  ], { stdio: 'ignore' });
  try {
    const up = await waitForJson('http://127.0.0.1:' + CDP_PORT + '/json/version');
    if (!up) throw new Error('Chrome did not come up on port ' + CDP_PORT);
    const browser = await chromium.connectOverCDP('http://127.0.0.1:' + CDP_PORT);
    const ctx = browser.contexts()[0] || (await browser.newContext());
    const page = ctx.pages()[0] || (await ctx.newPage());
    const errors = [];
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('file://' + gameDir + '/index.html', { waitUntil: 'load' });
    await page.waitForFunction(() => !!window.__splice, null, { timeout: 15000 });
    await page.waitForTimeout(500);

    const snap = () => page.evaluate(() => {
      const g = window.__splice;
      const s = g.state;
      return {
        screen: g.screen,
        score: s.score,
        round: s.roundIndex + 1,
        pair: s.pair ? { a: s.pair.a, b: s.pair.b, target: s.pair.target, clue: s.pair.clue } : null,
        cutA: s.cutA,
        cutB: s.cutB,
        feedback: s.feedback,
        results: s.results.map((r) => ({ word: r.word, points: r.points })),
      };
    });

    // Title screen: rules and the SMOKE+FOG example are on screen.
    let s = await snap();
    check('title screen shows', s.screen === 'title', s.screen);
    check('title shows SPLICE', await page.evaluate(() => document.querySelector('.game-title')?.textContent === 'SPLICE'));
    check('title shows the SMOG example', await page.evaluate(() => document.querySelector('.example-word')?.textContent === 'SMOG'));

    // Start with Enter (keyboard path), then check the play screen.
    await page.keyboard.press('Enter');
    await page.waitForTimeout(300);
    s = await snap();
    check('Enter starts round 1', s.screen === 'play' && s.round === 1, `${s.screen} round ${s.round}`);
    check('clue card shows the clue', await page.evaluate(() => document.querySelector('.clue')?.textContent.length > 2));
    check('FORGE button visible', await page.evaluate(() => !!document.querySelector('.forge-btn')));

    // Set the winning cuts by clicking tiles, forge, and land the weld.
    const setCuts = (cutA, cutB) => page.evaluate(([a, b]) => {
      const rows = document.querySelectorAll('.word-row');
      rows[0].querySelectorAll('.tile')[a - 1].click();
      const tilesB = rows[1].querySelectorAll('.tile');
      tilesB[tilesB.length - b].click();
    }, [cutA, cutB]);
    const forge = () => page.evaluate(() => document.querySelector('.forge-btn').click());
    const next = () => page.evaluate(() => document.querySelector('.next-btn').click());

    // Round 1: a wrong forge first (feedback must name it), then the weld.
    await setCuts(1, 1);
    await forge();
    await page.waitForTimeout(200);
    s = await snap();
    check('wrong forge stays on play screen', s.screen === 'play', s.screen);
    check('wrong forge feedback names the word', s.feedback.includes('is not a word'), s.feedback);
    await page.waitForTimeout(100);
    s = await snap();
    // Read the true cuts from the page state instead of guessing.
    const cuts = await page.evaluate(() => ({ cutA: window.__splice.state.pair.cutA, cutB: window.__splice.state.pair.cutB }));
    await setCuts(cuts.cutA, cuts.cutB);
    const preview = await page.evaluate(() => document.querySelector('.preview-word')?.textContent);
    s = await snap();
    check('preview shows the target before forging', preview === s.pair.target, preview);
    await forge();
    await page.waitForTimeout(300);
    s = await snap();
    check('correct forge shows the fused word', s.screen === 'forged', s.screen);
    check('fused word is the target', await page.evaluate(() => document.querySelector('.fused')?.textContent) === s.pair.target);
    check('round 1 scored points', s.score > 0 && s.results.length === 1, `score ${s.score}`);
    await next();
    await page.waitForTimeout(300);
    s = await snap();
    check('next round starts round 2', s.screen === 'play' && s.round === 2, `${s.screen} round ${s.round}`);

    // Rounds 2-6: forge each target on the first try.
    for (let round = 2; round <= 6; round += 1) {
      s = await snap();
      const targetCuts = await page.evaluate(() => ({ cutA: window.__splice.state.pair.cutA, cutB: window.__splice.state.pair.cutB }));
      await setCuts(targetCuts.cutA, targetCuts.cutB);
      await forge();
      await page.waitForTimeout(250);
      s = await snap();
      check(`round ${round} welded`, s.screen === 'forged', s.screen);
      await next();
      await page.waitForTimeout(250);
    }

    // End screen: total score, best splice, six results.
    s = await snap();
    check('end screen shows', s.screen === 'end', s.screen);
    check('six results recorded', s.results.length === 6, String(s.results.length));
    check('all six rounds welded', s.results.every((r) => r.word !== null));
    check('total score is the sum', s.score === s.results.reduce((sum, r) => sum + r.points, 0), `score ${s.score}`);
    check('end table has six rows', await page.evaluate(() => document.querySelectorAll('.results-table tr').length === 7));
    check('best splice shown', await page.evaluate(() => document.querySelector('.best-splice')?.textContent.startsWith('Best splice:')));

    // Play again restarts at round 1 with a zero score.
    await page.evaluate(() => document.querySelector('.again-btn').click());
    await page.waitForTimeout(300);
    s = await snap();
    check('play again restarts round 1', s.screen === 'play' && s.round === 1 && s.score === 0, `${s.screen} round ${s.round} score ${s.score}`);

    // Mute toggle works without errors.
    await page.evaluate(() => document.querySelector('.mute-btn').click());
    check('mute toggles', await page.evaluate(() => document.querySelector('.mute-btn')?.textContent === 'Sound: off'));

    check('zero console errors', errors.length === 0, errors.join(' | '));
    await browser.close();
  } finally {
    chrome.kill();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
