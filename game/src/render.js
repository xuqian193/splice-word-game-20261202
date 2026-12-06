// DOM rendering for SPLICE: title, play, forged and end screens.
// The renderer builds each screen's DOM once and hands live element
// references back, so the game loop can update the timer, tiles and
// feedback without rebuilding the page. Row tiles are updated in place
// (classes toggled, seam moved) so keyboard focus survives a cut move.

import { letterFeedback, nextRank } from './forge.js';
import { WORD_PAIRS } from './words.js';

// The whole bank's hidden-word count, for the collection line ("1/68").
// Computed from the data, not hardcoded, so adding a word updates it.
const ALSO_REAL_TOTAL = WORD_PAIRS.reduce((sum, pair) => sum + pair.alsoReal.length, 0);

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

/** A mute toggle that keeps every mute button on the page in sync. */
function muteButton(state) {
  const node = button('mute-btn', state.audio.muted ? 'Sound: off' : 'Sound: on');
  node.addEventListener('click', () => {
    const isMuted = state.audio.toggleMute();
    document.querySelectorAll('.mute-btn').forEach((b) => {
      b.textContent = isMuted ? 'Sound: off' : 'Sound: on';
    });
  });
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
 * A word row: label (A / B), letter tiles with the seam at the cut.
 * Clicking a tile sets that row's cut to just after the clicked letter
 * in word A; in word B the cut counts from the end, so clicking a tile
 * keeps from that letter to the end of the word.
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
    // Blur after a mouse click: a focused tile swallows Enter/Space
    // (the global handler defers to a focused button's native click),
    // so without this the player could not forge with Enter after
    // clicking a tile. Keyboard users who Tab to a tile still get the
    // tile's native click first; the next Enter forges.
    node.addEventListener('click', () => {
      onCut(row, row === 'a' ? index + 1 : letters.length - index);
      node.blur();
    });
    tiles.append(node);
  });
  wrap.append(tiles);
  return wrap;
}

/** Static example row for the title screen, with the seam drawn in.
 * Spans, not buttons: the example is a picture, not a control, and dead
 * tab stops on the title screen used to swallow Enter presses. */
function exampleRow(word, cut, row) {
  const wrap = el('div', 'example-row');
  const letters = word.split('');
  const keptCount = row === 'a' ? cut : letters.length - cut;
  letters.forEach((letter, index) => {
    if (index === keptCount && keptCount > 0 && keptCount < letters.length) wrap.append(seam());
    const node = el('span', `tile${row === 'a' ? index < cut : index >= letters.length - cut ? ' kept' : ' dropped'}`, letter);
    wrap.append(node);
  });
  return wrap;
}

/** The cut split of a forged word, as the player set it: "SMO + G". */
function cutSplit(pair, cutA, cutB) {
  return `${pair.a.slice(0, cutA)} + ${pair.b.slice(pair.b.length - cutB)}`;
}

// ---- Title screen ----

export function drawTitle(root, best, callbacks) {
  root.innerHTML = '';
  const screen = el('div', 'screen title-screen');

  const topbar = el('div', 'topbar');
  topbar.append(muteButton(callbacks.state));
  screen.append(topbar);

  screen.append(el('p', 'kicker', 'A WORD GAME \u00B7 35 BLENDS'));
  screen.append(el('h1', 'game-title', 'SPLICE'));
  screen.append(el('p', 'subtitle', 'Weld two words into one'));
  screen.append(el('p', 'pitch', 'Don\u2019t guess the word \u2014 cut it.'));

  const howto = el('div', 'howto');
  howto.append(el('h2', 'howto-title', 'How to play'));
  const example = el('div', 'example');
  example.append(exampleRow('SMOKE', 3, 'a'));
  example.append(el('span', 'example-plus', '+'));
  example.append(exampleRow('FOG', 1, 'b'));
  example.append(el('span', 'example-arrow', '\u2193 welds into \u2193'));
  example.append(el('span', 'example-word', 'SMOG'));
  example.append(el('p', 'example-clue', '\u201Csmoky fog\u201D \u2014 cut SMOKE after SMO, keep only the G of FOG.'));
  howto.append(example);
  const controls = el('ul', 'controls');
  controls.append(el('li', null, 'Click a letter to set the cut in that word.'));
  controls.append(el('li', null, '\u2190 \u2192 move the cut \u00B7 \u2191 \u2193 switch word \u00B7 Enter/Space forge \u00B7 R reset \u00B7 M mute \u00B7 ? help.'));
  controls.append(el('li', null, '6 rounds, 25 seconds each \u2014 first round 40s. First-try welds pay +100.'));
  howto.append(controls);
  screen.append(howto);

  screen.append(el('p', 'scoring-line', 'Score: 100 base + 2/second left + 5/letter + 100 first try + accuracy bonus.'));
  screen.append(el('p', 'teaser', '35 hand-checked blends \u2014 wrong cuts can still make real words, but only one fits the clue.'));
  screen.append(el('p', 'self-weld', 'SPLIT + SLICE = SPLICE \u2014 the game\u2019s own name is a weld.'));

  const start = button('big-btn start-btn', 'START FORGING');
  start.addEventListener('click', callbacks.onStart);
  screen.append(start);
  if (best > 0) screen.append(el('p', 'best-line', `Best: ${best}`));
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
  const streakEl = el('span', 'hud-streak', '');
  hud.append(streakEl);
  const roundEl = el('span', 'hud-round', `Round ${state.roundIndex + 1} / ${state.rounds.length}`);
  hud.append(roundEl);
  const helpBtn = button('help-btn', '?');
  helpBtn.setAttribute('aria-label', 'How to play');
  helpBtn.addEventListener('click', callbacks.onHelp);
  hud.append(helpBtn);
  hud.append(muteButton(state));
  screen.append(hud);

  const timer = el('div', 'timer');
  const timerFill = el('div', 'timer-fill');
  const timerText = el('span', 'timer-text', `${state.roundSeconds}s`);
  timer.append(timerFill, timerText);
  screen.append(timer);

  const clueCard = el('div', 'clue-card');
  clueCard.append(el('span', 'clue-label', 'WELD A WORD THAT MEANS'));
  clueCard.append(el('p', 'clue', `\u201C${state.pair.clue}\u201D`));
  clueCard.append(el('p', 'target-length', `Target: ${state.pair.target.length} letters`));
  screen.append(clueCard);

  const coachEl = el('p', 'coach', state.coach || '');
  screen.append(coachEl);

  const rowsWrap = el('div', 'rows');
  const longest = Math.max(state.pair.a.length, state.pair.b.length);
  const avail = Math.min(980, window.innerWidth - 40) - 90;
  const tileSize = Math.max(20, Math.min(52, Math.floor(avail / longest) - 5));
  rowsWrap.style.setProperty('--tile', `${tileSize}px`);
  const rowA = wordRow(state.pair.a, state.cutA, 'a', state.activeRow, callbacks.onCut);
  const rowB = wordRow(state.pair.b, state.cutB, 'b', state.activeRow, callbacks.onCut);
  rowsWrap.append(rowA, rowB);
  screen.append(rowsWrap);

  // The tile rows are the preview: the kept letters already glow there.
  // A separate preview line used to print the forged word outright, which
  // let a player solve rounds by scanning cuts instead of reading clues,
  // so the line is gone — the rows and the letter feedback carry it.
  const letterBox = el('div', 'letter-feedback');
  screen.append(letterBox);
  const legend = el('p', 'legend', 'Green = right letter, right spot \u00B7 Amber = in the word \u00B7 Grey = not in it');
  screen.append(legend);

  const actions = el('div', 'forge-actions');
  const skip = button('skip-btn', 'SKIP');
  skip.setAttribute('aria-label', 'Skip this round');
  skip.addEventListener('click', callbacks.onSkip);
  actions.append(skip);
  const forge = button('big-btn forge-btn', 'FORGE');
  forge.addEventListener('click', callbacks.onForge);
  actions.append(forge);
  screen.append(actions);

  const feedback = el('p', 'feedback');
  feedback.setAttribute('aria-live', 'polite');
  screen.append(feedback);
  const hint = el('p', 'hint');
  screen.append(hint);
  const history = el('p', 'history');
  screen.append(history);

  const helpOverlay = el('div', 'help-overlay hidden');
  const helpCard = el('div', 'help-card');
  helpCard.append(el('h2', 'howto-title', 'How to play'));
  helpCard.append(el('p', null, 'Cut two words and weld the pieces into one word that fits the clue.'));
  const helpExample = el('div', 'example');
  helpExample.append(exampleRow('SMOKE', 3, 'a'));
  helpExample.append(el('span', 'example-plus', '+'));
  helpExample.append(el('span', 'example-word', 'SMOG'));
  helpCard.append(helpExample);
  const helpControls = el('ul', 'controls');
  helpControls.append(el('li', null, 'Click a letter to set the cut. In word B, the cut counts from the end.'));
  helpControls.append(el('li', null, '\u2190 \u2192 move the cut \u00B7 \u2191 \u2193 switch word \u00B7 Enter/Space forges \u00B7 R resets the cuts \u00B7 M mutes \u00B7 ? opens this help.'));
  helpControls.append(el('li', null, 'After 2 failed forges you earn a hint. Wrong cuts can still make real words \u2014 but only one fits the clue.'));
  helpCard.append(helpControls);
  const resume = button('big-btn resume-btn', 'RESUME');
  resume.addEventListener('click', callbacks.onHelp);
  helpCard.append(resume);
  helpOverlay.append(helpCard);
  screen.append(helpOverlay);

  root.append(screen);
  const refs = {
    scoreEl,
    streakEl,
    roundEl,
    timerFill,
    timerText,
    feedback,
    hint,
    history,
    letterBox,
    coachEl,
    forgeButton: forge,
    rowsWrap,
    rowA,
    rowB,
    helpOverlay,
    _feedbackKey: null,
    _hintKey: null,
    _historyKey: null,
    _letterKey: null,
    _coachKey: null,
    _streakKey: null,
  };
  updatePlay(refs, state);
  return refs;
}

/**
 * Update the two tile rows in place: toggle kept/dropped classes and move
 * the seam, without destroying nodes, so keyboard focus survives a cut.
 */
export function rebuildRows(refs, state, onCut) {
  const rows = [
    { row: refs.rowA, word: state.pair.a, cut: state.cutA, rowId: 'a' },
    { row: refs.rowB, word: state.pair.b, cut: state.cutB, rowId: 'b' },
  ];
  for (const { row, word, cut, rowId } of rows) {
    if (!row) continue;
    row.classList.toggle('active', state.activeRow === rowId);
    const tilesWrap = row.querySelector('.tiles');
    const tiles = [...tilesWrap.querySelectorAll('.tile')];
    const keptCount = rowId === 'a' ? cut : word.length - cut;
    tiles.forEach((node, index) => {
      const kept = rowId === 'a' ? index < cut : index >= word.length - cut;
      node.classList.toggle('kept', kept);
      node.classList.toggle('dropped', !kept);
      node.classList.toggle('active-row', state.activeRow === rowId);
    });
    let s = tilesWrap.querySelector('.seam');
    if (keptCount > 0 && keptCount < word.length) {
      if (!s) {
        s = seam();
        tilesWrap.append(s);
      }
      const before = tiles[keptCount] ?? null;
      if (s.nextSibling !== before) tilesWrap.insertBefore(s, before);
    } else if (s) {
      s.remove();
    }
  }
}

/** Refresh the play screen's live parts. Only touched nodes are rewritten. */
export function updatePlay(refs, state) {
  if (refs.scoreEl.textContent !== String(state.score)) refs.scoreEl.textContent = String(state.score);
  const roundText = `Round ${state.roundIndex + 1} / ${state.rounds.length}`;
  if (refs.roundEl.textContent !== roundText) refs.roundEl.textContent = roundText;
  const streakText = state.firstTryCount >= 2 ? `FIRST-TRY \u00D7${state.firstTryCount}` : '';
  if (refs._streakKey !== streakText) {
    refs._streakKey = streakText;
    refs.streakEl.textContent = streakText;
  }
  // The display matches the scoring: whole seconds left, rounded down.
  const seconds = Math.max(0, Math.floor(state.secondsLeft));
  refs.timerText.textContent = `${seconds}s`;
  refs.timerFill.style.width = `${Math.max(0, Math.min(100, (state.secondsLeft / state.roundSeconds) * 100))}%`;
  refs.timerFill.classList.toggle('low', state.secondsLeft <= 5);
  const feedbackKey = `${state.feedbackKind}|${state.feedback}`;
  if (refs._feedbackKey !== feedbackKey) {
    refs._feedbackKey = feedbackKey;
    refs.feedback.textContent = state.feedback;
    refs.feedback.className = `feedback${state.feedbackKind ? ` ${state.feedbackKind}` : ''}`;
  }
  const hintText = state.hintShown ? state.hint : '';
  if (refs._hintKey !== hintText) {
    refs._hintKey = hintText;
    refs.hint.textContent = hintText;
  }
  if (refs._coachKey !== (state.coach || '')) {
    refs._coachKey = state.coach || '';
    refs.coachEl.textContent = state.coach || '';
  }
  const historyText = state.forgeHistory.length > 0 ? `Tried this round: ${state.forgeHistory.join(' \u00B7 ')}` : '';
  if (refs._historyKey !== historyText) {
    refs._historyKey = historyText;
    refs.history.textContent = historyText;
  }
  const letterKey = state.lastFeedback ? JSON.stringify(state.lastFeedback) : '';
  if (refs._letterKey !== letterKey) {
    refs._letterKey = letterKey;
    refs.letterBox.innerHTML = '';
    if (state.lastFeedback) {
      for (const { letter, kind } of state.lastFeedback) {
        refs.letterBox.append(el('span', `lf-tile lf-${kind}`, letter));
      }
    }
  }
}

// ---- Forged screen (success or timeout) ----

export function drawForged(root, state, callbacks) {
  root.innerHTML = '';
  const screen = el('div', `screen forged-screen${state.lastForge.timedOut ? ' timed-out' : ' success'}`);
  const topbar = el('div', 'topbar');
  topbar.append(muteButton(state));
  screen.append(topbar);
  const canvas = el('canvas', 'sparks');
  canvas.width = 860;
  canvas.height = 180;
  screen.append(canvas);

  screen.append(el('p', 'round-total', `Round ${state.roundIndex + 1} / ${state.rounds.length} \u00B7 Total ${state.score}`));

  if (state.lastForge.timedOut) {
    const skipped = state.lastForge.skipped;
    screen.append(el('p', 'kicker', skipped ? 'SKIPPED' : "TIME'S UP!"));
    screen.append(el('h2', 'fused', state.pair.target));
    screen.append(el('p', 'fused-sub', `${state.pair.a} + ${state.pair.b} \u2192 ${cutSplit(state.pair, state.pair.cutA, state.pair.cutB)} \u00B7 \u201C${state.pair.clue}\u201D`));
    screen.append(el('p', 'points', skipped ? `Skipped \u2014 the answer was ${state.pair.target}. +0 points.` : `Time's up \u2014 the answer was ${state.pair.target}. +0 points.`));
    if (state.closestForge) {
      screen.append(el('p', 'closest-try', `Closest try: ${state.closestForge.word} \u2014 ${state.closestForge.offBy === 1 ? 'one cut away' : `${state.closestForge.offBy} cuts away`}.`));
    }
  } else {
    screen.append(el('p', 'kicker', 'WELDED!'));
    screen.append(el('h2', 'fused fused-glow', state.lastForge.word));
    screen.append(el('p', 'fused-sub', `${state.pair.a} + ${state.pair.b} \u2192 ${cutSplit(state.pair, state.cutA, state.cutB)} \u00B7 \u201C${state.pair.clue}\u201D`));
    if (state.lastForge.firstTry) {
      screen.append(el('p', 'first-try-stamp', 'FIRST-TRY WELD'));
    }
    const firstTryBonus = state.lastForge.firstTry ? 100 + 25 * Math.max(0, state.lastForge.firstTryCountBefore) : 0;
    const parts = [
      '100 base',
      `${2 * Math.floor(state.lastForge.secondsLeft)} for time (${Math.floor(state.lastForge.secondsLeft)}s left)`,
      `${5 * state.pair.target.length} for length (${state.pair.target.length} letters)`,
      state.lastForge.firstTry ? `${firstTryBonus} first-try bonus` : '0 first-try bonus',
    ];
    if (state.lastForge.alsoRealBonus > 0) parts.push(`+${state.lastForge.alsoRealBonus} hidden words`);
    screen.append(el('p', 'points', `+${state.lastForge.points} points`));
    screen.append(el('p', 'points-breakdown', parts.join(' + ')));
  }
  // The hidden-word line never spoils the pair: it names only the words
  // this game has already found, and counts the ones still hiding.
  const foundHere = state.foundAlsoReal.filter((word) => state.pair.alsoReal.some((entry) => entry.word === word));
  const remaining = state.pair.alsoReal.length - foundHere.length;
  if (state.pair.alsoReal.length === 0) {
    screen.append(el('p', 'also-line', 'These two words hide no other real word \u2014 this weld is the only one.'));
  } else if (foundHere.length > 0) {
    screen.append(
      el(
        'p',
        'also-line',
        `Same two words also make: ${foundHere.join(', ')}${remaining > 0 ? ` \u2014 ${remaining} more hidden word${remaining === 1 ? '' : 's'} in this pair.` : ' \u2014 that\u2019s all of them.'}`,
      ),
    );
  } else {
    screen.append(el('p', 'also-line', `This pair hides ${state.pair.alsoReal.length} other real word${state.pair.alsoReal.length === 1 ? '' : 's'} \u2014 can you find ${state.pair.alsoReal.length === 1 ? 'it' : 'them'}?`));
  }
  const cutSpace = state.pair.a.length * state.pair.b.length;
  screen.append(
    el(
      'p',
      'weld-space',
      `${state.pair.a.length} \u00D7 ${state.pair.b.length} = ${cutSpace} possible cuts \u00B7 only ${state.pair.alsoReal.length + 1} real word${state.pair.alsoReal.length + 1 === 1 ? '' : 's'}.`,
    ),
  );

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

  screen.append(el('h2', 'end-title', 'Your welds'));
  screen.append(el('p', 'rank-title', state.rank));
  const next = nextRank(state.score);
  screen.append(el('p', 'next-rank', next ? `${next.points} points to ${next.name}` : 'Top rank \u2014 the anvil is yours.'));
  screen.append(el('p', 'total-score', `Total score: ${state.score}`));
  if (state.newBest) screen.append(el('p', 'new-best', 'NEW BEST!'));

  const share = state.share;
  const shareCard = el('div', 'share-card');
  shareCard.append(el('p', 'share-grid', share.row));
  shareCard.append(el('p', 'share-text', share.text.split('\n')[0]));
  const copyBtn = button('copy-btn', 'COPY RESULTS');
  copyBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(share.text);
      copyBtn.textContent = 'COPIED!';
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = share.text;
        document.body.append(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
        copyBtn.textContent = 'COPIED!';
      } catch {
        copyBtn.textContent = 'SELECT THE GRID TO COPY';
      }
    }
  });
  shareCard.append(copyBtn);
  screen.append(shareCard);
  screen.append(el('p', 'share-legend', '\u2692\uFE0F first try \u00B7 \u{1F525} solved later \u00B7 \u{1F4A8} timed out / skipped'));

  if (state.badges.length > 0) {
    screen.append(el('p', 'badges', state.badges.join('  \u00B7  ')));
  }
  if (state.foundAlsoReal.length > 0) {
    screen.append(
      el(
        'p',
        'collection',
        `Hidden words found this game: ${state.foundAlsoReal.join(', ')} (${state.foundAlsoReal.length}/${ALSO_REAL_TOTAL}) \u00B7 Lifetime: ${state.collection.length}/${ALSO_REAL_TOTAL}`,
      ),
    );
  }

  const best = state.results.reduce((top, result) => (result.points > (top?.points ?? -1) ? result : top), null);
  if (best && best.points > 0) {
    screen.append(el('p', 'best-splice', `Highest-scoring round: ${best.word} \u2014 +${best.points} points`));
  }

  const table = el('table', 'results-table');
  const head = el('tr', null);
  head.append(el('th', null, '#'), el('th', null, 'Clue'), el('th', null, 'Welded'), el('th', null, 'Tries'), el('th', null, 'Points'));
  table.append(head);
  state.results.forEach((result, index) => {
    const row = el('tr', result.timedOut ? 'failed-row' : null);
    if (best && result === best && result.points > 0) row.classList.add('best-row');
    const wordLabel = !result.timedOut ? result.word
      : result.skipped ? (result.closest ? `SKIPPED \u2014 closest ${result.closest}` : 'SKIPPED \u2014 no try')
      : (result.closest ? `TIME OUT \u2014 closest ${result.closest}` : 'TIME OUT \u2014 no try');
    row.append(
      el('td', null, String(index + 1)),
      el('td', 'result-clue', `\u201C${result.pair.clue}\u201D`),
      el('td', 'result-word', wordLabel),
      el('td', null, String(result.tries ?? '')),
      el('td', null, String(result.points)),
    );
    table.append(row);
  });
  screen.append(table);

  const endActions = el('div', 'end-actions');
  const again = button('big-btn again-btn', 'PLAY AGAIN');
  again.addEventListener('click', callbacks.onRestart);
  endActions.append(again);
  endActions.append(muteButton(state));
  screen.append(endActions);
  root.append(screen);
  return { againButton: again };
}

// ---- Spark burst ----

/** Deterministic spark positions: particle i flies at a golden-angle heading.
 * 120 particles, wider spread and bigger embers than before, with a few
 * white-hot cores — a weld flash, not dust. The canvas is 860x200 and the
 * burst is centred at y=100 with speeds capped so every particle stays
 * inside the canvas at the staged frame (t=0.45): no half-particle is
 * ever clipped into a straight line at the canvas edge, and the glow
 * (radius 200) reaches down onto the fused word below the canvas. */
function sparkAt(index, t) {
  const angle = index * 2.39996;
  const speed = 40 + (index % 6) * 32;
  const distance = speed * t * (1 + 0.4 * Math.sin(index * 1.7));
  return {
    x: 430 + Math.cos(angle) * distance,
    y: 100 + Math.sin(angle) * distance * 0.62,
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
  const glow = ctx.createRadialGradient(430, 100, 0, 430, 100, 200);
  glow.addColorStop(0, `rgba(255, 196, 80, ${0.7 * glowStrength})`);
  glow.addColorStop(0.45, `rgba(255, 106, 0, ${0.35 * glowStrength})`);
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
