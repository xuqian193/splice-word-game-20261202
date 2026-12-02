// SPLICE boot and screen state machine: title -> play -> forged -> end.
// The game loop is a requestAnimationFrame clock that only runs the
// 25-second round timer while the play screen is up.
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
  forgeFeedback,
  hintFor,
  pickRounds,
  scoreRound,
} from './forge.js';
import { createAudio } from './audio.js';
import { ACTION_CONFIRM, ACTION_MOVE, ACTION_MUTE, ACTION_SWITCH_ROW, createInput } from './input.js';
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

/** The whole game in one object, so shots and the live game share a shape. */
function newGame(rounds) {
  return {
    screen: SCREEN_TITLE,
    rounds,
    roundIndex: 0,
    pair: rounds[0],
    cutA: 1,
    cutB: 1,
    activeRow: 'a',
    attempts: 0,
    failedForges: 0,
    secondsLeft: ROUND_SECONDS,
    score: 0,
    best: 0,
    feedback: '',
    feedbackKind: '',
    hint: '',
    hintShown: false,
    lastForge: null,
    results: [],
    audio,
  };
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
      drawPlay(root, state, { onCut() {}, onForge() {} });
    } else if (state.screen === SCREEN_FORGED) {
      const refs = drawForged(root, state, { onNext() {} });
      burstSparks(refs.canvas, false);
    } else if (state.screen === SCREEN_END) {
      drawEnd(root, state, { onRestart() {} });
    } else {
      drawTitle(root, state.best, { onStart() {} });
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
    audio.tick();
    rebuildRows(refs, state, onCut);
    updatePlay(refs, state);
  }

  function onCut(row, cut) {
    setCut(row, cut);
  }

  function playCallbacks() {
    return {
      onCut,
      onForge: forge,
    };
  }

  function startRound(index) {
    state.roundIndex = index;
    state.pair = state.rounds[index];
    state.cutA = defaultCut(state.pair.a);
    state.cutB = defaultCut(state.pair.b);
    state.activeRow = 'a';
    state.attempts = 0;
    state.failedForges = 0;
    state.secondsLeft = ROUND_SECONDS;
    state.feedback = '';
    state.feedbackKind = '';
    state.hint = hintFor(state.pair);
    state.hintShown = false;
    state.lastForge = null;
    state.screen = SCREEN_PLAY;
    refs = drawPlay(root, state, playCallbacks());
    announce(`Round ${index + 1} of ${state.rounds.length}. Weld a word that means: ${state.pair.clue}.`);
  }

  function startGame() {
    const rounds = pickRounds(WORD_PAIRS, Math.floor(Math.random() * 4294967296));
    state.rounds = rounds;
    state.score = 0;
    state.results = [];
    startRound(0);
  }

  function forge() {
    if (state.screen !== SCREEN_PLAY) return;
    audio.clang();
    state.attempts += 1;
    const result = checkForge(state.pair, state.cutA, state.cutB);
    if (result.verdict === 'target') {
      const points = scoreRound(state.secondsLeft, state.pair.target.length, state.attempts === 1);
      state.score += points;
      state.lastForge = {
        word: result.word,
        points,
        secondsLeft: state.secondsLeft,
        firstTry: state.attempts === 1,
        timedOut: false,
      };
      state.results.push({ pair: state.pair, word: result.word, points, firstTry: state.attempts === 1, timedOut: false });
      state.screen = SCREEN_FORGED;
      audio.chime();
      const forgedRefs = drawForged(root, state, { onNext: nextRound });
      burstSparks(forgedRefs.canvas, true);
      announce(`Welded ${result.word} for ${points} points.`);
      return;
    }
    state.failedForges += 1;
    state.feedback = forgeFeedback(result, state.pair, state.failedForges);
    state.feedbackKind = 'bad';
    if (state.failedForges >= 2) state.hintShown = true;
    audio.buzz();
    updatePlay(refs, state);
    announce(state.feedback);
  }

  function timeOut() {
    state.lastForge = { word: null, points: 0, secondsLeft: 0, firstTry: false, timedOut: true };
    state.results.push({ pair: state.pair, word: null, points: 0, firstTry: false, timedOut: true });
    state.screen = SCREEN_FORGED;
    audio.buzz();
    drawForged(root, state, { onNext: nextRound });
    announce(`Time's up. The answer was ${state.pair.target}.`);
  }

  function nextRound() {
    if (state.roundIndex + 1 >= state.rounds.length) {
      state.screen = SCREEN_END;
      if (state.score > state.best) state.best = state.score;
      drawEnd(root, state, { onRestart: startGame });
      announce(`Forge complete. Total score ${state.score}.`);
      return;
    }
    startRound(state.roundIndex + 1);
  }

  function handleAction(action, delta) {
    if (action === ACTION_MUTE) {
      const isMuted = audio.toggleMute();
      const muteButton = document.querySelector('.mute-btn');
      if (muteButton) muteButton.textContent = isMuted ? 'Sound: off' : 'Sound: on';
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
    if (action === ACTION_MOVE) {
      const row = state.activeRow;
      const length = row === 'a' ? state.pair.a.length : state.pair.b.length;
      const current = row === 'a' ? state.cutA : state.cutB;
      setCut(row, Math.max(1, Math.min(length, current + delta)));
    } else if (action === ACTION_SWITCH_ROW) {
      state.activeRow = state.activeRow === 'a' ? 'b' : 'a';
      audio.tick();
      rebuildRows(refs, state, onCut);
      updatePlay(refs, state);
    } else if (action === ACTION_CONFIRM) {
      forge();
    }
  }

  createInput(handleAction);
  drawTitle(root, state.best, { onStart: startGame });
  announce('SPLICE. Weld two words into one. Press Enter or click Start Forging.');

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.25);
    last = now;
    if (state.screen === SCREEN_PLAY && refs) {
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
