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
        failed: s.failedForges,
        pair: s.pair ? { a: s.pair.a, b: s.pair.b, target: s.pair.target, clue: s.pair.clue } : null,
        cutA: s.cutA,
        cutB: s.cutB,
        feedback: s.feedback,
        hint: s.hint,
        results: s.results.map((r) => ({ word: r.word, points: r.points })),
      };
    });

    // Title screen: rules and the SMOKE+FOG example are on screen.
    let s = await snap();
    check('title screen shows', s.screen === 'title', s.screen);
    check('title shows SPLICE', await page.evaluate(() => document.querySelector('.game-title')?.textContent === 'SPLICE'));
    check('title shows the SMOG example', await page.evaluate(() => document.querySelector('.example-word')?.textContent === 'SMOG'));
    check('title states the twist', await page.evaluate(() => document.querySelector('.pitch')?.textContent.includes('cut it')));

    // Start with Enter (keyboard path), then check the play screen.
    await page.keyboard.press('Enter');
    await page.waitForTimeout(300);
    s = await snap();
    check('Enter starts round 1', s.screen === 'play' && s.round === 1, `${s.screen} round ${s.round}`);
    check('clue card shows the clue', await page.evaluate(() => document.querySelector('.clue')?.textContent.length > 2));
    check('target length shown', await page.evaluate(() => document.querySelector('.target-length')?.textContent === 'Target: ' + window.__splice.state.pair.target.length + ' letters'));
    check('first round gives 40 seconds', await page.evaluate(() => {
      const n = parseInt(document.querySelector('.timer-text')?.textContent ?? '0', 10);
      return n >= 38 && n <= 40;
    }));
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

    // Round 1: a wrong forge first (feedback must name it), then a second
    // wrong forge (which earns the graded hint), then the weld.
    await setCuts(1, 1);
    await forge();
    await page.waitForTimeout(250);
    s = await snap();
    check('wrong forge stays on play screen', s.screen === 'play', s.screen);
    check('wrong forge feedback names the word', s.feedback.includes('is not a word'), s.feedback);
    check('letter feedback tiles appear', await page.evaluate(() => document.querySelectorAll('.lf-tile').length > 0));
    // There is no preview line any more: the tile rows are the preview,
    // and a line printing the forged word used to solve rounds for free.
    check('no preview line leaks the forged word', await page.evaluate(() => document.querySelector('.preview') === null));
    check('skip button is on the play screen', await page.evaluate(() => !!document.querySelector('.skip-btn')));
    check('feedback legend is always visible', await page.evaluate(() => !!document.querySelector('.legend')));
    await page.waitForTimeout(100);
    await forge();
    await page.waitForTimeout(250);
    s = await snap();
    check('hint appears after two failed forges', s.hint.startsWith('Hint:'), s.hint);
    check('hint gives a range, never the exact cut', await page.evaluate(() => {
      const hint = window.__splice.state.hint;
      const pair = window.__splice.state.pair;
      return hint.includes('between') && !hint.includes(`keep ${pair.cutA} letter`);
    }));
    check('try history lists the forged word', await page.evaluate(() => (document.querySelector('.history')?.textContent ?? '').length > 0));
    s = await snap();
    // Read the true cuts from the page state instead of guessing.
    const cuts = await page.evaluate(() => ({ cutA: window.__splice.state.pair.cutA, cutB: window.__splice.state.pair.cutB }));
    await setCuts(cuts.cutA, cuts.cutB);
    await forge();
    await page.waitForTimeout(400);
    s = await snap();
    check('correct forge shows the fused word', s.screen === 'forged', s.screen);
    check('fused word is the target', await page.evaluate(() => document.querySelector('.fused')?.textContent) === s.pair.target);
    check('round 1 scored points', s.score > 0 && s.results.length === 1, `score ${s.score}`);
    await next();
    await page.waitForTimeout(400);
    s = await snap();
    check('next round starts round 2', s.screen === 'play' && s.round === 2, `${s.screen} round ${s.round}`);

    // Rounds 2-6: forge each target on the first try. The waits are 400ms
    // because the 350ms input lock must have expired before the NEXT click
    // and before the next round's forge, or both are swallowed.
    for (let round = 2; round <= 6; round += 1) {
      s = await snap();
      const targetCuts = await page.evaluate(() => ({ cutA: window.__splice.state.pair.cutA, cutB: window.__splice.state.pair.cutB }));
      await setCuts(targetCuts.cutA, targetCuts.cutB);
      await forge();
      await page.waitForTimeout(400);
      s = await snap();
      check(`round ${round} welded`, s.screen === 'forged', s.screen);
      await next();
      await page.waitForTimeout(400);
    }

    // End screen: total score, best splice, six results.
    s = await snap();
    check('end screen shows', s.screen === 'end', s.screen);
    check('six results recorded', s.results.length === 6, String(s.results.length));
    check('all six rounds welded', s.results.every((r) => r.word !== null));
    check('total score is the sum', s.score === s.results.reduce((sum, r) => sum + r.points, 0), `score ${s.score}`);
    check('end table has six rows', await page.evaluate(() => document.querySelectorAll('.results-table tr').length === 7));
    check('best round shown', await page.evaluate(() => document.querySelector('.best-splice')?.textContent.startsWith('Highest-scoring round:')));
    check('share grid has six symbols', await page.evaluate(() => ((document.querySelector('.share-grid')?.textContent ?? '').match(/⚒️|🔥|💨/g) ?? []).length === 6));
    check('next rank is shown', await page.evaluate(() => (document.querySelector('.next-rank')?.textContent ?? '').length > 0));
    check('share legend is shown', await page.evaluate(() => (document.querySelector('.share-legend')?.textContent ?? '').length > 0));
    check('end table has a tries column', await page.evaluate(() => [...document.querySelectorAll('.results-table th')].some((th) => th.textContent === 'Tries')));
    check('rank title shown', await page.evaluate(() => document.querySelector('.rank-title')?.textContent.length > 0));

    // Play again restarts at round 1 with a zero score.
    await page.evaluate(() => document.querySelector('.again-btn').click());
    await page.waitForTimeout(300);
    s = await snap();
    check('play again restarts round 1', s.screen === 'play' && s.round === 1 && s.score === 0, `${s.screen} round ${s.round} score ${s.score}`);

    // Mute toggle works without errors.
    await page.evaluate(() => document.querySelector('.mute-btn').click());
    check('mute toggles', await page.evaluate(() => document.querySelector('.mute-btn')?.textContent === 'Sound: off'));

    // Timeout: a round that runs out of time ends with +0 and a TIME OUT row.
    // (secondsLeft is shortened through the page state so the test does
    // not wait out a real 25 seconds.)
    await page.evaluate(() => { window.__splice.state.secondsLeft = 0.5; });
    await page.waitForTimeout(1500);
    s = await snap();
    check('timeout ends the round on the forged screen', s.screen === 'forged' && s.round === 1, `${s.screen} round ${s.round}`);
    check('timeout scores +0', await page.evaluate(() => document.querySelector('.points')?.textContent.includes('+0 points')));

    // Double-Enter regression: two Enters 60ms apart from the forged
    // screen must advance exactly one round and never blind-forge the
    // fresh round with the default cuts.
    await page.keyboard.press('Enter');
    await page.waitForTimeout(60);
    await page.keyboard.press('Enter');
    await page.waitForTimeout(400);
    s = await snap();
    check('double Enter from forged screen: one round, no blind forge', s.screen === 'play' && s.round === 2 && s.failed === 0, `${s.screen} round ${s.round} failed ${s.failed}`);

    // Title double-Enter regression: same, from a fresh page load.
    await page.goto('file://' + gameDir + '/index.html', { waitUntil: 'load' });
    await page.waitForFunction(() => !!window.__splice, null, { timeout: 15000 });
    await page.waitForTimeout(500);
    await page.keyboard.press('Enter');
    await page.waitForTimeout(60);
    await page.keyboard.press('Enter');
    await page.waitForTimeout(400);
    s = await snap();
    check('title double Enter: round 1 not blind-forged', s.screen === 'play' && s.round === 1 && s.failed === 0, `${s.screen} round ${s.round} failed ${s.failed}`);

    // Focused-button trap: Space or Enter on the focused mute button must
    // mute, not forge. (The global keydown used to swallow the key and
    // forge, costing the player a failed forge.)
    await page.evaluate(() => document.querySelector('.mute-btn').focus());
    await page.keyboard.press(' ');
    await page.waitForTimeout(200);
    s = await snap();
    check('Space on focused mute mutes, does not forge', s.failed === 0 && (await page.evaluate(() => document.querySelector('.mute-btn')?.textContent === 'Sound: off')), `failed ${s.failed}`);
    await page.keyboard.press('Enter');
    await page.waitForTimeout(200);
    s = await snap();
    check('Enter on focused mute unmutes, does not forge', s.failed === 0 && (await page.evaluate(() => document.querySelector('.mute-btn')?.textContent === 'Sound: on')), `failed ${s.failed}`);

    // Tile-focus trap (audit P1): a real mouse click on a tile used to
    // leave the tile focused, so the next Enter re-fired the tile's
    // click instead of forging. The tile blurs itself on click now, so
    // Enter after a real tile click must forge.
    const tileBox = await page.evaluate(() => {
      const t = document.querySelectorAll('.word-row')[0].querySelectorAll('.tile')[2];
      const r = t.getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    });
    await page.mouse.click(tileBox.x, tileBox.y);
    await page.waitForTimeout(150);
    await page.evaluate(() => {
      const g = window.__splice; g.state.cutA = g.state.pair.cutA; g.state.cutB = g.state.pair.cutB;
    });
    await page.keyboard.press('Enter');
    await page.waitForTimeout(400);
    s = await snap();
    check('Enter after a real tile click forges', s.screen === 'forged', `${s.screen} round ${s.round} failed ${s.failed}`);

    // Narrow-screen regression (audit 4, item 4): the end table's
    // min-content once overflowed a 360px phone, and the comment in
    // style.css demands the 320px measurement stay in the regression.
    // All four staged screens must have no horizontal scrollbar at
    // 320x568 and 360x800.
    for (const [w, h] of [[320, 568], [360, 800]]) {
      await page.setViewportSize({ width: w, height: h });
      for (const shot of ['start', 'play', 'forge', 'end']) {
        await page.goto(`file://${gameDir}/index.html?shot=${shot}&seed=12`, { waitUntil: 'load' });
        await page.waitForTimeout(250);
        const m = await page.evaluate(() => ({ docW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth }));
        check(`${w}x${h} ${shot} has no horizontal scrollbar`, m.docW <= m.clientW, `docW ${m.docW} clientW ${m.clientW}`);
      }
    }
    await page.setViewportSize({ width: 1280, height: 720 });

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
