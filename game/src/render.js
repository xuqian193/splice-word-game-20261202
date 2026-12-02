// DOM rendering for SPLICE: title, play, forged and end screens.
// The renderer builds each screen's DOM once and hands live element
// references back, so the game loop can update the timer, tiles and
// feedback without rebuilding the page.

import { forgedWord } from './forge.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_FORGED = 'forged';
export const SCREEN_END = 'end';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = text;
  return node;
}

function button(className, text) {
  const node = el('button', className, text);
  node.type = 'button';
  return node;
}

/** One letter tile. `kept` glows amber; `dropped` is dimmed. */
function tile(letter, kept, active) {
  const node = button(`tile${kept ? ' kept' : ' dropped'}${active ? ' active-row' : ''}`, letter);
  node.setAttribute('aria-label', `letter ${letter}`);
  return node;
}

/** The glowing cut seam drawn between the kept and dropped letters. */
function seam() {
  const node = el('span', 'seam');
  node.setAttribute('aria-hidden', 'true');
  return node;
}

/**
 * A word row: label (A / B), letter tiles with the seam at the cut, and
 * the word's name under it. Clicking a tile sets that row's cut to just
 * after the clicked letter; for word B the cut counts from the end.
 */
function wordRow(word, cut, row, activeRow, onCut) {
  const wrap = el('div', `word-row${activeRow === row ? ' active' : ''}`);
  wrap.append(el('span', 'word-label', row === 'a' ? 'A' : 'B'));
  const tiles = el('div', 'tiles');
  const letters = word.split('');
  const keptCount = row === 'a' ? cut : letters.length - cut;
  letters.forEach((letter, index) => {
    const kept = row === 'a' ? index < cut : index >= letters.length - cut;
    if (index === keptCount && keptCount > 0 && keptCount < letters.length) tiles.append(seam());
    const node = tile(letter, kept, activeRow === row);
    node.addEventListener('click', () => onCut(row, row === 'a' ? index + 1 : letters.length - index));
    tiles.append(node);
  });
  wrap.append(tiles);
  wrap.append(el('span', 'word-name', word));
  return wrap;
}

/** Static example row for the title screen, with the seam drawn in. */
function exampleRow(word, cut, row) {
  const wrap = el('div', 'example-row');
  const letters = word.split('');
  const keptCount = row === 'a' ? cut : letters.length - cut;
  letters.forEach((letter, index) => {
    if (index === keptCount && keptCount > 0 && keptCount < letters.length) wrap.append(seam());
    wrap.append(tile(letter, row === 'a' ? index < cut : index >= letters.length - cut, false));
  });
  return wrap;
}

// ---- Title screen ----

export function drawTitle(root, best, callbacks) {
  root.innerHTML = '';
  const screen = el('div', 'screen title-screen');

  screen.append(el('p', 'kicker', 'A WORD GAME'));
  screen.append(el('h1', 'game-title', 'SPLICE'));
  screen.append(el('p', 'subtitle', 'Weld two words into one'));

  const howto = el('div', 'howto');
  howto.append(el('h2', 'howto-title', 'How to play'));
  const example = el('div', 'example');
  example.append(exampleRow('SMOKE', 3, 'a'));
  example.append(el('span', 'example-plus', '+'));
  example.append(exampleRow('FOG', 1, 'b'));
  example.append(el('span', 'example-arrow', '↓ weld ↓'));
  example.append(el('span', 'example-word', 'SMOG'));
  example.append(el('p', 'example-clue', '“smoky fog” — cut SMOKE after SMO, keep the G of FOG.'));
  howto.append(example);
  const controls = el('ul', 'controls');
  controls.append(el('li', null, 'Click a letter to set the cut in that word.'));
  controls.append(el('li', null, '← → move the cut · ↑ ↓ switch word · Enter forges.'));
  controls.append(el('li', null, '6 rounds, 25 seconds each. First-try welds pay +50.'));
  howto.append(controls);
  screen.append(howto);

  const start = button('big-btn start-btn', 'START FORGING');
  start.addEventListener('click', callbacks.onStart);
  screen.append(start);
  if (best > 0) screen.append(el('p', 'best-line', `Best score this visit: ${best}`));
  root.append(screen);
  return { startButton: start };
}

// ---- Play screen ----

export function drawPlay(root, state, callbacks) {
  root.innerHTML = '';
  const screen = el('div', 'screen play-screen');

  const hud = el('div', 'hud');
  hud.append(el('span', 'hud-score', 'Score '));
  const scoreEl = el('b', null, String(state.score));
  hud.lastChild.append(scoreEl);
  const roundEl = el('span', 'hud-round', `Round ${state.roundIndex + 1} / ${state.rounds.length}`);
  hud.append(roundEl);
  const mute = button('mute-btn', state.audio.muted ? 'Sound: off' : 'Sound: on');
  mute.addEventListener('click', () => {
    const isMuted = state.audio.toggleMute();
    mute.textContent = isMuted ? 'Sound: off' : 'Sound: on';
  });
  hud.append(mute);
  screen.append(hud);

  const timer = el('div', 'timer');
  const timerFill = el('div', 'timer-fill');
  const timerText = el('span', 'timer-text', '25s');
  timer.append(timerFill, timerText);
  screen.append(timer);

  const clueCard = el('div', 'clue-card');
  clueCard.append(el('span', 'clue-label', 'WELD A WORD THAT MEANS'));
  clueCard.append(el('p', 'clue', `“${state.pair.clue}”`));
  screen.append(clueCard);

  const rowsWrap = el('div', 'rows');
  const rowA = wordRow(state.pair.a, state.cutA, 'a', state.activeRow, callbacks.onCut);
  const rowB = wordRow(state.pair.b, state.cutB, 'b', state.activeRow, callbacks.onCut);
  rowsWrap.append(rowA, rowB);
  screen.append(rowsWrap);

  const preview = el('p', 'preview');
  screen.append(preview);

  const forge = button('big-btn forge-btn', 'FORGE');
  forge.addEventListener('click', callbacks.onForge);
  screen.append(forge);

  const feedback = el('p', 'feedback');
  feedback.setAttribute('aria-live', 'polite');
  screen.append(feedback);
  const hint = el('p', 'hint');
  screen.append(hint);

  root.append(screen);
  const refs = { scoreEl, roundEl, timerFill, timerText, feedback, hint, preview, forgeButton: forge, rowsWrap };
  rebuildRows(refs, state, callbacks.onCut);
  updatePlay(refs, state);
  return refs;
}

/** Rebuild the two tile rows so kept/dropped classes and seams follow the cuts. */
export function rebuildRows(refs, state, onCut) {
  const rows = refs.rowsWrap.querySelectorAll('.word-row');
  rows.forEach((row) => row.remove());
  const rowA = wordRow(state.pair.a, state.cutA, 'a', state.activeRow, onCut);
  const rowB = wordRow(state.pair.b, state.cutB, 'b', state.activeRow, onCut);
  refs.rowsWrap.append(rowA, rowB);
}

/** Refresh the play screen's live parts after a cut, tick or forge. */
export function updatePlay(refs, state) {
  refs.scoreEl.textContent = String(state.score);
  refs.roundEl.textContent = `Round ${state.roundIndex + 1} / ${state.rounds.length}`;
  const seconds = Math.max(0, Math.ceil(state.secondsLeft));
  refs.timerText.textContent = `${seconds}s`;
  refs.timerFill.style.width = `${Math.max(0, Math.min(100, (state.secondsLeft / 25) * 100))}%`;
  refs.timerFill.classList.toggle('low', state.secondsLeft <= 5);
  refs.feedback.textContent = state.feedback;
  refs.feedback.className = `feedback${state.feedbackKind ? ` ${state.feedbackKind}` : ''}`;
  refs.hint.textContent = state.hintShown ? state.hint : '';
  const word = forgedWord(state.pair, state.cutA, state.cutB);
  const keptA = state.pair.a.slice(0, state.cutA);
  const keptB = state.pair.b.slice(state.pair.b.length - state.cutB);
  refs.preview.innerHTML = '';
  refs.preview.append(document.createTextNode(`${keptA} + ${keptB} = `));
  refs.preview.append(el('b', 'preview-word', word));
}

// ---- Forged screen (success or timeout) ----

export function drawForged(root, state, callbacks) {
  root.innerHTML = '';
  const screen = el('div', `screen forged-screen${state.lastForge.timedOut ? ' timed-out' : ' success'}`);
  const canvas = el('canvas', 'sparks');
  canvas.width = 860;
  canvas.height = 300;
  screen.append(canvas);

  if (state.lastForge.timedOut) {
    screen.append(el('p', 'kicker', "TIME'S UP!"));
    screen.append(el('h2', 'fused', state.pair.target));
    screen.append(el('p', 'fused-sub', `${state.pair.a} + ${state.pair.b} · “${state.pair.clue}”`));
    screen.append(el('p', 'points', 'The answer was shown above — +0 points.'));
  } else {
    screen.append(el('p', 'kicker', 'WELDED!'));
    screen.append(el('h2', 'fused fused-glow', state.lastForge.word));
    screen.append(el('p', 'fused-sub', `${state.pair.a} + ${state.pair.b} · “${state.pair.clue}”`));
    const breakdown = `100 base + ${4 * Math.floor(state.lastForge.secondsLeft)} time + ${5 * state.pair.target.length} length${state.lastForge.firstTry ? ' + 50 first try' : ''}`;
    screen.append(el('p', 'points', `+${state.lastForge.points} points`));
    screen.append(el('p', 'points-breakdown', breakdown));
  }

  const next = button('big-btn next-btn', state.roundIndex + 1 >= state.rounds.length ? 'SEE RESULTS' : 'NEXT ROUND');
  next.addEventListener('click', callbacks.onNext);
  screen.append(next);
  root.append(screen);
  return { canvas, nextButton: next };
}

// ---- End screen ----

export function drawEnd(root, state, callbacks) {
  root.innerHTML = '';
  const screen = el('div', 'screen end-screen');
  screen.append(el('p', 'kicker', 'FORGE COMPLETE'));
  screen.append(el('h2', 'end-title', 'Your welds'));
  screen.append(el('p', 'total-score', `Total score: ${state.score}`));

  const best = state.results.reduce((top, result) => (result.points > (top?.points ?? -1) ? result : top), null);
  if (best && best.points > 0) {
    screen.append(el('p', 'best-splice', `Best splice: ${best.word} — +${best.points} points`));
  }

  const table = el('table', 'results-table');
  const head = el('tr', null);
  head.append(el('th', null, '#'), el('th', null, 'Clue'), el('th', null, 'Welded'), el('th', null, 'Points'));
  table.append(head);
  state.results.forEach((result, index) => {
    const row = el('tr', null);
    row.append(
      el('td', null, String(index + 1)),
      el('td', 'result-clue', `“${result.pair.clue}”`),
      el('td', 'result-word', result.word ?? `— (${result.pair.target})`),
      el('td', null, String(result.points)),
    );
    table.append(row);
  });
  screen.append(table);

  const again = button('big-btn again-btn', 'PLAY AGAIN');
  again.addEventListener('click', callbacks.onRestart);
  screen.append(again);
  if (state.best > 0) screen.append(el('p', 'best-line', `Best score this visit: ${state.best}`));
  root.append(screen);
  return { againButton: again };
}

// ---- Spark burst ----

/** Deterministic spark positions: particle i flies at a golden-angle heading.
 * 120 particles, wider spread and bigger embers than before, with a few
 * white-hot cores — a weld flash, not dust. */
function sparkAt(index, t) {
  const angle = index * 2.39996;
  const speed = 70 + (index % 6) * 42;
  const distance = speed * t * (1 + 0.4 * Math.sin(index * 1.7));
  return {
    x: 430 + Math.cos(angle) * distance,
    y: 130 + Math.sin(angle) * distance * 0.62,
    size: 3 + (index % 5) * 1.6,
    alpha: Math.max(0, 1 - t),
    hue: index % 8 === 0 ? '#fff3c4' : index % 3 === 0 ? '#ff6a00' : '#ffb020',
  };
}

export function drawSparkFrame(canvas, t) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  // Soft weld glow behind the fused word, brightest near the flash peak.
  const glowStrength = Math.max(0, 1 - t * 0.8);
  const glow = ctx.createRadialGradient(430, 130, 0, 430, 130, 280);
  glow.addColorStop(0, `rgba(255, 196, 80, ${0.85 * glowStrength})`);
  glow.addColorStop(0.45, `rgba(255, 106, 0, ${0.45 * glowStrength})`);
  glow.addColorStop(1, 'rgba(255, 106, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (let i = 0; i < 120; i += 1) {
    const spark = sparkAt(i, t);
    ctx.globalAlpha = spark.alpha;
    ctx.fillStyle = spark.hue;
    ctx.beginPath();
    ctx.arc(spark.x, spark.y, spark.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** Animated burst for live play; a still frame for staged screenshots. */
export function burstSparks(canvas, animate = true) {
  if (!animate) {
    drawSparkFrame(canvas, 0.45);
    return;
  }
  const start = performance.now();
  function frame(now) {
    const t = (now - start) / 1100;
    if (t >= 1) {
      drawSparkFrame(canvas, 1);
      return;
    }
    drawSparkFrame(canvas, t);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
