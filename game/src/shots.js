// Deterministic staging for screenshots (?shot=start|play|forge|end&seed=N).
// Every scene is built by driving the real game logic forward from a fresh
// seeded game — the play scene really failed a forge once, the forge scene
// really welded the target, and the end scene really played six rounds —
// so each frame is what a short game really looks like, and the same seed
// always gives the same frame.

import { WORD_PAIRS } from './words.js';
import { checkForge, forgeFeedback, hintFor, pickRounds, scoreRound } from './forge.js';
import { SCREEN_END, SCREEN_FORGED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** A fresh game state for `rounds`, ready to render on any screen. */
function freshState(rounds) {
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
    secondsLeft: 25,
    score: 0,
    best: 0,
    feedback: '',
    feedbackKind: '',
    hint: '',
    hintShown: false,
    lastForge: null,
    results: [],
  };
}

/** Round 3 mid-play: two easy rounds already welded, one real failed forge behind. */
function stagePlay(rounds) {
  const state = freshState(rounds);
  const first = rounds[0];
  const second = rounds[1];
  const firstPoints = scoreRound(14, first.target.length, true);
  const secondPoints = scoreRound(12, second.target.length, true);
  state.results.push(
    { pair: first, word: first.target, points: firstPoints, firstTry: true, timedOut: false },
    { pair: second, word: second.target, points: secondPoints, firstTry: true, timedOut: false },
  );
  state.score = firstPoints + secondPoints;

  state.screen = SCREEN_PLAY;
  state.roundIndex = 2;
  state.pair = rounds[2];
  state.secondsLeft = 17;
  // A wrong-but-close cut: keep the target's A-cut, miss the B-cut by one.
  state.cutA = state.pair.cutA;
  state.cutB = state.pair.cutB > 1 ? state.pair.cutB - 1 : state.pair.cutB + 1;
  const result = checkForge(state.pair, state.cutA, state.cutB);
  state.attempts = 1;
  state.failedForges = 1;
  state.feedback = forgeFeedback(result, state.pair, 1);
  state.feedbackKind = 'bad';
  state.hint = hintFor(state.pair);
  return state;
}

/** The success moment: the last hard round welded on the first try, fused word glowing.
 * With seed 7 that round is HANGXIETY (9 letters), welded in 14s for
 * +251 — the same +251 the end shot's last row shows. */
function stageForge(rounds) {
  const state = freshState(rounds);
  state.screen = SCREEN_FORGED;
  state.roundIndex = rounds.length - 1;
  state.pair = rounds[rounds.length - 1];
  state.cutA = state.pair.cutA;
  state.cutB = state.pair.cutB;
  const secondsLeft = 14;
  const points = scoreRound(secondsLeft, state.pair.target.length, true);
  state.lastForge = { word: state.pair.target, points, secondsLeft, firstTry: true, timedOut: false };
  state.score = points;
  state.secondsLeft = secondsLeft;
  return state;
}

/** A finished game: four first-try welds, one timeout, one second-try weld.
 * Scored against seed 7's tier-ordered rounds (SPORK, BRUNCH, EMOTICON,
 * CHILLAX, DOCUDRAMA, HANGXIETY): the last round is HANGXIETY welded in
 * 14s for +251, the same +251 the forge shot shows, and the total is 1149.
 * (Round 1's 14s matches the forge shot's 14s; the timeout moved to round
 * 4 so the plan still totals 1149 after the easy -> medium -> hard reorder.) */
function stageEnd(rounds) {
  const state = freshState(rounds);
  state.screen = SCREEN_END;
  const plan = [
    { secondsLeft: 14, firstTry: true, timedOut: false },
    { secondsLeft: 15, firstTry: true, timedOut: false },
    { secondsLeft: 12, firstTry: true, timedOut: false },
    { secondsLeft: 0, firstTry: false, timedOut: true },
    { secondsLeft: 11, firstTry: false, timedOut: false },
    { secondsLeft: 14, firstTry: true, timedOut: false },
  ];
  let total = 0;
  rounds.forEach((pair, index) => {
    const step = plan[index];
    const points = step.timedOut ? 0 : scoreRound(step.secondsLeft, pair.target.length, step.firstTry);
    total += points;
    state.results.push({
      pair,
      word: step.timedOut ? null : pair.target,
      points,
      firstTry: step.firstTry,
      timedOut: step.timedOut,
    });
  });
  state.score = total;
  state.best = total;
  state.roundIndex = rounds.length - 1;
  return state;
}

/** Build the staged state for the named scene (any other name is the title). */
export function stageShot(name, seed) {
  const rounds = pickRounds(WORD_PAIRS, seed);
  if (name === 'play') return stagePlay(rounds);
  if (name === 'forge') return stageForge(rounds);
  if (name === 'end') return stageEnd(rounds);
  return freshState(rounds);
}
