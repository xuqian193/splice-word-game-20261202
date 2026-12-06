// SPLICE boot and screen state machine: title -> play -> forged -> end.
// The game loop is a requestAnimationFrame clock that only runs the
// round timer while the play screen is up. The timer is a real wall
// clock: each frame subtracts the actual elapsed seconds, so a busy
// tab, a hidden tab or a slow machine cannot stretch a round.
//
// ?seed=N pins the staged ?shot= scenes. It does not fix the live rounds:
// startGame re-picks with a fresh random seed when you press Start.
// ?shot=start|play|forge|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.

import { WORD_PAIRS } from './words.js';
import {
  ROUND_SECONDS,
  checkForge,
  cutDirection,
  forgeFeedback,
  hintFor,
  letterFeedback,
  pickRounds,
  rankFor,
  roundSecondsFor,
  scoreRound,
  shareGrid,
} from './forge.js';
import { createAudio } from './audio.js';
import { ACTION_CONFIRM, ACTION_HELP, ACTION_MOVE, ACTION_MUTE, ACTION_RESET, ACTION_SWITCH_ROW, createInput } from './input.js';
import {
  SCREEN_END,
  SCREEN_FORGED,
  SCREEN_PLAY,
  SCREEN_TITLE,
  burstSparks,
  drawEnd,
  drawForged,
  drawPlay,
  drawTitle,
  rebuildRows,
  updatePlay,
} from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const root = document.getElementById('app');
const status = document.getElementById('status');
const audio = createAudio();

// Double-forging guard: a second FORGE within 200ms of the first is
// ignored, so a double Enter or a double click cannot weld two rounds.
const DOUBLE_FORGE_GUARD_MS = 200;
let lastForgeAt = 0;

// Input lock: for 350ms after a round starts, a forge lands, or a round
// times out, Confirm (Enter / Space / click) is ignored. A double Enter
// or a double-click on FORGE used to land on the next screen's button at
// almost the same spot and blind-forge the fresh round with the default
// cuts; the lock covers every screen transition, so the second press can
// only land after the player has seen the new screen. 350ms is longer
// than a real double-press (50–150ms) and longer than the ~250ms a
// scripted double-press takes to arrive, so the lock holds in both.
const INPUT_LOCK_MS = 350;
let inputLockedUntil = 0;

function lockInput() {
  inputLockedUntil = Date.now() + INPUT_LOCK_MS;
}

function inputLocked() {
  return Date.now() < inputLockedUntil;
}

/** The whole game in one object, so shots and the live game share a shape. */
function newGame(rounds) {
  const state = {
    screen: SCREEN_TITLE,
    rounds,
    roundIndex: 0,
    pair: rounds[0],
    cutA: 1,
    cutB: 1,
    activeRow: 'a',
    failedForges: 0,
    secondsLeft: roundSecondsFor(0),
    roundSeconds: roundSecondsFor(0),
    score: 0,
    firstTryCount: 0,
    alsoRealBonus: 0,
    closestForge: null,
    forgeHistory: [],
    best: 0,
    newBest: false,
    feedback: '',
    feedbackKind: '',
    hint: '',
    hintShown: false,
    lastFeedback: null,
    coach: 'First weld: cut SMOKE after SMO and keep the G of FOG.',
    lastForge: null,
    results: [],
    rank: '',
    badges: [],
    share: { row: '', text: '' },
    foundAlsoReal: [],
    collection: [],
    paused: false,
    audio,
  };
  try {
    state.best = Number(localStorage.getItem('splice-best') ?? 0) || 0;
  } catch {
    state.best = 0;
  }
  try {
    const saved = JSON.parse(localStorage.getItem('splice-collection') ?? '[]');
    if (Array.isArray(saved)) state.collection = saved.filter((word) => typeof word === 'string');
  } catch {
    state.collection = [];
  }
  return state;
}

function defaultCut(word) {
  return Math.max(1, Math.floor(word.length / 2));
}

function announce(message) {
  status.textContent = message;
}

function runShot(name) {
  const state = stageShot(name, seed);
  state.audio = audio;
  let painted = 0;
  function paint() {
    if (state.screen === SCREEN_PLAY) {
      drawPlay(root, state, { onCut() {}, onForge() {}, onHelp() {} });
    } else if (state.screen === SCREEN_FORGED) {
      const refs = drawForged(root, state, { onNext() {} });
      burstSparks(refs.canvas, false);
    } else if (state.screen === SCREEN_END) {
      drawEnd(root, state, { onRestart() {} });
    } else {
      drawTitle(root, state.best, { state, onStart() {} });
    }
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
  return state;
}

function runGame() {
  const state = newGame(pickRounds(WORD_PAIRS, seed));
  let refs = null;
  let last = performance.now();

  function setCut(row, cut) {
    if (row === 'a') state.cutA = Math.max(1, Math.min(state.pair.a.length, cut));
    else state.cutB = Math.max(1, Math.min(state.pair.b.length, cut));
    state.activeRow = row;
    // Moving a cut invalidates the last forge's feedback: the letter
    // tiles and the verdict described the old cuts, not these. The hint
    // stays — it was earned, and it is about the target, not the cuts.
    state.feedback = '';
    state.feedbackKind = '';
    state.lastFeedback = null;
    audio.tick();
    rebuildRows(refs, state, onCut);
    updatePlay(refs, state);
  }

  function resetCuts() {
    state.cutA = defaultCut(state.pair.a);
    state.cutB = defaultCut(state.pair.b);
    state.feedback = '';
    state.feedbackKind = '';
    state.lastFeedback = null;
    audio.tick();
    rebuildRows(refs, state, onCut);
    updatePlay(refs, state);
    announce('Cuts reset.');
  }

  function onCut(row, cut) {
    setCut(row, cut);
  }

  function toggleHelp() {
    if (!refs || state.screen !== SCREEN_PLAY) return;
    state.paused = !state.paused;
    refs.helpOverlay.classList.toggle('hidden', !state.paused);
    announce(state.paused ? 'Help open. Game paused.' : 'Help closed. Game resumed.');
  }

  function playCallbacks() {
    return {
      onCut,
      onForge: forge,
      onHelp: toggleHelp,
      onSkip: () => timeOut(true),
    };
  }

  function startRound(index) {
    state.roundIndex = index;
    state.pair = state.rounds[index];
    state.cutA = defaultCut(state.pair.a);
    state.cutB = defaultCut(state.pair.b);
    state.activeRow = 'a';
    state.failedForges = 0;
    state.roundSeconds = roundSecondsFor(index);
    state.secondsLeft = state.roundSeconds;
    state.feedback = '';
    state.feedbackKind = '';
    state.hint = '';
    state.hintShown = false;
    state.lastFeedback = null;
    state.alsoRealBonus = 0;
    state.closestForge = null;
    state.forgeHistory = [];
    state.coach = index === 0 ? 'First weld: cut SMOKE after SMO and keep the G of FOG.' : '';
    state.lastForge = null;
    state.screen = SCREEN_PLAY;
    refs = drawPlay(root, state, playCallbacks());
    lockInput();
    announce(`Round ${index + 1} of ${state.rounds.length}. Weld a word that means: ${state.pair.clue}.`);
  }

  function startGame() {
    if (inputLocked()) return;
    const rounds = pickRounds(WORD_PAIRS, Math.floor(Math.random() * 4294967296));
    state.rounds = rounds;
    state.score = 0;
    state.firstTryCount = 0;
    state.results = [];
    state.foundAlsoReal = [];
    state.rank = '';
    state.badges = [];
    state.share = { row: '', text: '' };
    state.newBest = false;
    state.paused = false;
    audio.start();
    startRound(0);
  }

  function forge() {
    if (state.screen !== SCREEN_PLAY) return;
    if (state.paused) return;
    if (inputLocked()) return;
    const now = Date.now();
    if (now - lastForgeAt < DOUBLE_FORGE_GUARD_MS) return;
    lastForgeAt = now;
    audio.clang();
    const result = checkForge(state.pair, state.cutA, state.cutB);
    if (result.verdict === 'target') {
      const firstTry = state.failedForges === 0;
      const firstTryCountBefore = state.firstTryCount;
      if (firstTry) state.firstTryCount += 1;
      const points = scoreRound(state.secondsLeft, state.pair.target.length, firstTry, firstTryCountBefore, state.alsoRealBonus);
      state.score += points;
      state.lastForge = {
        word: result.word,
        points,
        secondsLeft: state.secondsLeft,
        firstTry,
        firstTryCountBefore,
        alsoRealBonus: state.alsoRealBonus,
        timedOut: false,
      };
      state.results.push({ pair: state.pair, word: result.word, points, firstTry, timedOut: false, tries: state.failedForges + 1, closest: null });
      state.screen = SCREEN_FORGED;
      audio.chime();
      const forgedRefs = drawForged(root, state, { onNext: nextRound });
      burstSparks(forgedRefs.canvas, true);
      lockInput();
      announce(`Welded ${result.word} for ${points} points.`);
      return;
    }
    state.failedForges += 1;
    const offBy = cutDirection(result, state.pair).offBy;
    if (!state.closestForge || offBy < state.closestForge.offBy) {
      state.closestForge = { word: result.word, offBy };
    }
    if (!state.forgeHistory.includes(result.word)) state.forgeHistory.push(result.word);
    if (result.verdict === 'also-real' && !state.foundAlsoReal.includes(result.word)) {
      state.foundAlsoReal.push(result.word);
      // Finding a hidden word pays: exploration is rewarded, not taxed.
      state.alsoRealBonus += 10;
      if (!state.collection.includes(result.word)) {
        state.collection.push(result.word);
        try {
          localStorage.setItem('splice-collection', JSON.stringify(state.collection));
        } catch {
          // The collection is a nicety; the game plays fine without storage.
        }
      }
    }
    state.lastFeedback = letterFeedback(result.word, state.pair, state.cutA, state.cutB);
    state.feedback = forgeFeedback(result, state.pair, state.failedForges);
    state.feedbackKind = result.verdict === 'also-real' ? 'near' : 'wrong';
    const hint = hintFor(state.pair, state.failedForges);
    state.hint = hint;
    state.hintShown = hint !== '';
    audio.buzz();
    updatePlay(refs, state);
    announce(state.feedback);
  }

  // A skipped round is a deliberate pass, not a timeout: it gets its
  // own wording on the forged and end screens (the share grid still
  // marks it as unsolved, the same as a timeout).
  function timeOut(skipped = false) {
    state.lastForge = { word: null, points: 0, secondsLeft: 0, firstTry: false, firstTryCountBefore: state.firstTryCount, alsoRealBonus: 0, timedOut: true, skipped };
    state.results.push({ pair: state.pair, word: state.pair.target, points: 0, firstTry: false, timedOut: true, skipped, tries: state.failedForges, closest: state.closestForge ? state.closestForge.word : null });
    state.screen = SCREEN_FORGED;
    audio.buzz();
    drawForged(root, state, { onNext: nextRound });
    lockInput();
    announce(skipped ? `Skipped. The answer was ${state.pair.target}.` : `Time's up. The answer was ${state.pair.target}.`);
  }

  function nextRound() {
    if (inputLocked()) return;
    if (state.roundIndex + 1 >= state.rounds.length) {
      state.screen = SCREEN_END;
      state.rank = rankFor(state.score);
      const results = state.results;
      state.badges = [];
      if (results.every((result) => result.firstTry)) state.badges.push('FLAWLESS \u2014 every weld first try');
      else if (results.filter((result) => result.firstTry).length >= 4) state.badges.push('SHARPSHOOTER \u2014 4+ first-try welds');
      if (results.some((result) => result.points >= 250)) state.badges.push('HEAVY WELD \u2014 a single round of 250+');
      if (state.foundAlsoReal.length >= 3) state.badges.push(`HIDDEN WORD HUNTER \u2014 ${state.foundAlsoReal.length} found`);
      if (results.some((result) => !result.timedOut && !result.firstTry && result.tries >= 4)) state.badges.push('COMEBACK \u2014 won a round after 3 failed forges');
      state.share = shareGrid(results, state.score);
      state.newBest = state.score > state.best;
      if (state.newBest) {
        state.best = state.score;
        try {
          localStorage.setItem('splice-best', String(state.best));
        } catch {
          // Best score is a nicety; the game plays fine without storage.
        }
      }
      drawEnd(root, state, { onRestart: startGame });
      audio.end();
      announce(`Forge complete. Total score ${state.score}.`);
      return;
    }
    startRound(state.roundIndex + 1);
  }

  function handleAction(action, delta) {
    if (action === ACTION_MUTE) {
      const isMuted = audio.toggleMute();
      document.querySelectorAll('.mute-btn').forEach((b) => {
        b.textContent = isMuted ? 'Sound: off' : 'Sound: on';
      });
      announce(isMuted ? 'Sound off.' : 'Sound on.');
      return;
    }
    if (action === ACTION_HELP) {
      toggleHelp();
      return;
    }
    if (state.screen === SCREEN_TITLE || state.screen === SCREEN_END) {
      if (action === ACTION_CONFIRM) startGame();
      return;
    }
    if (state.screen === SCREEN_FORGED) {
      if (action === ACTION_CONFIRM) nextRound();
      return;
    }
    if (state.paused) return;
    if (action === ACTION_RESET) {
      resetCuts();
    } else if (action === ACTION_MOVE) {
      const row = state.activeRow;
      const length = row === 'a' ? state.pair.a.length : state.pair.b.length;
      const current = row === 'a' ? state.cutA : state.cutB;
      // In word B the cut counts from the end, so pressing Right moves
      // the seam right and shrinks the kept tail: cutB goes down.
      const effectiveDelta = row === 'a' ? delta : -delta;
      setCut(row, Math.max(1, Math.min(length, current + effectiveDelta)));
    } else if (action === ACTION_SWITCH_ROW) {
      // Down moves to word B, Up moves back to word A — one direction each.
      const nextRow = delta > 0 ? 'b' : 'a';
      if (nextRow !== state.activeRow) {
        state.activeRow = nextRow;
        audio.tick();
        rebuildRows(refs, state, onCut);
        updatePlay(refs, state);
      }
    } else if (action === ACTION_CONFIRM) {
      forge();
    }
  }

  createInput(handleAction);
  drawTitle(root, state.best, { state, onStart: startGame });
  announce('SPLICE. Weld two words into one. Press Enter or click Start Forging.');

  function frame(now) {
    requestAnimationFrame(frame);
    // No clamp: the round ends after 25 real seconds, even if the tab
    // was hidden or the main thread was busy.
    const dt = (now - last) / 1000;
    last = now;
    if (state.screen === SCREEN_PLAY && refs && !state.paused) {
      state.secondsLeft -= dt;
      if (state.secondsLeft <= 0) {
        state.secondsLeft = 0;
        updatePlay(refs, state);
        timeOut();
      } else {
        updatePlay(refs, state);
      }
    }
  }
  requestAnimationFrame(frame);

  return state;
}

const liveState = shot ? runShot(shot) : runGame();

// Smoke tests and the screenshot driver read the live game through this.
window.__splice = {
  get screen() {
    return liveState.screen;
  },
  get state() {
    return liveState;
  },
};
