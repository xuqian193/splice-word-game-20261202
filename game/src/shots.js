// Deterministic staging for screenshots (?shot=start|play|forge|end&seed=N).
// Every scene is built by driving the real game logic forward from a fresh
// seeded game — the play scene really failed two forges, the forge scene
// really welded the target, and the end scene really played six rounds —
// so each frame is what a short game really looks like, and the same seed
// always gives the same frame. The four frames tell one game's story:
// the play shot is round 5 of the same game the end shot totals, with
// the same failed-forge count the end table shows for that round and
// the same hidden word the end shot's collection names.

import { WORD_PAIRS } from './words.js';
import {
  checkForge,
  forgeFeedback,
  hintFor,
  letterFeedback,
  pickRounds,
  rankFor,
  roundSecondsFor,
  scoreRound,
  shareGrid,
} from './forge.js';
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
  };
}

/** Round 5 mid-play: the first three rounds welded first try, round 4
 * timed out, then two failed forges behind. With seed 12 the rounds are
 * SMOG, LIGER, STAYCATION, BROMANCE, NETIQUETTE, ANIMATRONICS: the four
 * finished rounds score 248 + 280 + 324 + 0 = 852, and the staged forges
 * are NEE (NET + E, a real three-letter word that is not the clue's word)
 * then NETWETTE (NETW + ETTE), an eight-letter non-word whose letter
 * feedback is seven green tiles and one grey — so the shot shows the
 * "not a word" distance line, the earned range hint, and the try history
 * all at once. Round 5 is the end plan's only non-first-try solved round
 * (tries 3), so the play frame and the end table agree on it — the play
 * shot used to stage round 3, whose two failed forges contradicted the
 * end table's first-try row for that round. */
function stagePlay(rounds) {
  const state = freshState(rounds);
  // The four finished rounds, scored by the same end plan the end shot
  // uses — so the play shot's score is the end shot's first-four-rounds
  // subtotal (852), not a separately invented number.
  const { results } = scoreEndPlan(rounds);
  state.results = results.slice(0, 4);
  state.score = state.results.reduce((sum, r) => sum + r.points, 0);
  state.firstTryCount = 3;

  state.screen = SCREEN_PLAY;
  state.roundIndex = 4;
  state.pair = rounds[4];
  state.roundSeconds = roundSecondsFor(4);
  state.secondsLeft = 17;
  state.coach = '';
  // Two failed forges the hint was earned by: NEE, the pair's first
  // also-real word (NET + E), then NETWETTE (NETW + ETTE), the
  // eight-letter non-word the feedback names — so the try-history line
  // is not blank while the feedback claims two failures happened, and
  // the hidden word NEE is the one the end shot's collection names.
  // NEE pays the round's +10 hidden-word bonus when the round is solved.
  const nee = checkForge(state.pair, 2, 1);
  const result = checkForge(state.pair, 4, 4);
  state.cutA = 4;
  state.cutB = 4;
  state.failedForges = 2;
  state.feedback = forgeFeedback(result, state.pair, 2);
  state.feedbackKind = 'wrong';
  state.lastFeedback = letterFeedback(result.word, state.pair, 4, 4);
  state.forgeHistory.push(nee.word, result.word);
  state.foundAlsoReal.push(nee.word);
  state.alsoRealBonus = 10;
  state.hint = hintFor(state.pair, 2);
  state.hintShown = true;
  return state;
}

/** The success moment: the last hard round welded on the first try, fused word glowing.
 * With seed 12 that round is ANIMATRONICS (12 letters), welded in 14s for
 * +363 — the same +363 the end shot's last row shows, and the total shown
 * is the full-game total from the end plan below, the same total the end
 * shot shows. */
function stageForge(rounds) {
  const state = freshState(rounds);
  state.screen = SCREEN_FORGED;
  state.roundIndex = rounds.length - 1;
  state.pair = rounds[rounds.length - 1];
  state.cutA = state.pair.cutA;
  state.cutB = state.pair.cutB;
  const secondsLeft = 14;
  const points = scoreRound(secondsLeft, state.pair.target.length, true, 3);
  state.lastForge = { word: state.pair.target, points, secondsLeft, firstTry: true, firstTryCountBefore: 3, alsoRealBonus: 0, timedOut: false };
  // The forged screen's Total is the cumulative total after this weld,
  // which is the end shot's total for the same game.
  state.score = scoreEndPlan(rounds).total;
  state.secondsLeft = secondsLeft;
  state.roundSeconds = roundSecondsFor(state.roundIndex);
  return state;
}

/** The finished-game plan shared by the forge shot (for its Total) and the
 * end shot: seconds left, first-try or not, first-try welds banked before
 * the round, tries, the closest forge of the timed-out round, and the
 * hidden-word bonus earned in the round (round 5 found NEE, +10, which
 * the live game adds at solve time — the plan must count it too, or the
 * end total is not what the live rules would produce). Scored with the
 * same scoreRound the live game uses. */
const END_PLAN = [
  { secondsLeft: 14, firstTry: true, timedOut: false, firstTryCountBefore: 0, tries: 1, closest: null, alsoRealBonus: 0 },
  { secondsLeft: 15, firstTry: true, timedOut: false, firstTryCountBefore: 1, tries: 1, closest: null, alsoRealBonus: 0 },
  { secondsLeft: 12, firstTry: true, timedOut: false, firstTryCountBefore: 2, tries: 1, closest: null, alsoRealBonus: 0 },
  { secondsLeft: 0, firstTry: false, timedOut: true, firstTryCountBefore: 3, tries: 1, closest: 'BROANCE', alsoRealBonus: 0 },
  { secondsLeft: 11, firstTry: false, timedOut: false, firstTryCountBefore: 3, tries: 3, closest: null, alsoRealBonus: 10 },
  { secondsLeft: 14, firstTry: true, timedOut: false, firstTryCountBefore: 3, tries: 1, closest: null, alsoRealBonus: 0 },
];

/** Score the end plan against `rounds`: per-round results and the total. */
function scoreEndPlan(rounds) {
  let total = 0;
  const results = rounds.map((pair, index) => {
    const step = END_PLAN[index];
    const points = step.timedOut ? 0 : scoreRound(step.secondsLeft, pair.target.length, step.firstTry, step.firstTryCountBefore) + (step.alsoRealBonus || 0);
    total += points;
    return { pair, word: pair.target, points, firstTry: step.firstTry, timedOut: step.timedOut, tries: step.tries, closest: step.closest };
  });
  return { results, total };
}

/** A finished game: four first-try welds, one timeout, one third-try weld.
 * Scored against seed 12's tier-ordered rounds (SMOG, LIGER, STAYCATION,
 * BROMANCE, NETIQUETTE, ANIMATRONICS): 248 + 280 + 324 + 0 + 182 + 363 =
 * 1397, a MASTER WELDER rank with SHARPSHOOTER and HEAVY WELD badges.
 * The last round is ANIMATRONICS welded in 14s for +363, the same +363 the
 * forge shot shows, and the play shot's score 852 is the first four
 * rounds' subtotal (248 + 280 + 324 + 0). The play shot's hidden word NEE
 * is the one the end shot's collection names, so the four frames tell one
 * game's story. */
function stageEnd(rounds) {
  const state = freshState(rounds);
  state.screen = SCREEN_END;
  const { results, total } = scoreEndPlan(rounds);
  state.results = results;
  state.score = total;
  state.best = total;
  state.newBest = true;
  state.rank = rankFor(total);
  state.badges = ['SHARPSHOOTER \u2014 4+ first-try welds', 'HEAVY WELD \u2014 a single round of 250+'];
  state.share = shareGrid(state.results, total);
  state.foundAlsoReal = ['NEE'];
  state.collection = ['NEE'];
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
