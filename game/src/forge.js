// SPLICE pure logic: no DOM, importable in node for tests.
// The weld: prefix(word A) + suffix(word B).
// cutA is how many letters to keep from A (1..len(A)); cutB is how many
// letters to keep from the end of B (1..len(B)).

import { createRandom, shuffle } from './random.js';

export const ROUND_SECONDS = 25;
export const ROUNDS_PER_GAME = 6;
export const ROUNDS_PER_TIER = 2;

/** The word a pair of cuts forges, or '' when a cut is out of range. */
export function forgedWord(pair, cutA, cutB) {
  if (!Number.isInteger(cutA) || !Number.isInteger(cutB)) return '';
  if (cutA < 1 || cutA > pair.a.length) return '';
  if (cutB < 1 || cutB > pair.b.length) return '';
  return pair.a.slice(0, cutA) + pair.b.slice(pair.b.length - cutB);
}

/**
 * Judge a forge. Returns { verdict, word, cutA, cutB } where verdict is
 * 'target' (the clue's word), 'also-real' (a real word, but not the clue's)
 * or 'not-a-word'.
 */
export function checkForge(pair, cutA, cutB) {
  const word = forgedWord(pair, cutA, cutB);
  if (word !== '' && word === pair.target) return { verdict: 'target', word, cutA, cutB };
  const near = pair.alsoReal.find((entry) => entry.word === word);
  if (near) return { verdict: 'also-real', word, cutA, cutB };
  return { verdict: 'not-a-word', word, cutA, cutB };
}

/**
 * Points for a solved round: 100 base + 4 per whole second left
 * + 5 per letter of the target + 50 when solved on the first forge.
 */
export function scoreRound(secondsLeft, targetLength, firstTry) {
  return 100 + 4 * Math.max(0, Math.floor(secondsLeft)) + 5 * targetLength + (firstTry ? 50 : 0);
}

/**
 * Pick 6 rounds for a game from a seed: 2 easy, 2 medium, 2 hard,
 * shuffled within each tier and dealt easy -> medium -> hard, so the
 * game ramps in difficulty. The same seed always picks the same
 * rounds in the same order.
 */
export function pickRounds(pairs, seed) {
  const random = createRandom(seed);
  const byTier = { easy: [], medium: [], hard: [] };
  for (const pair of pairs) byTier[pair.tier].push(pair);
  const picked = [];
  for (const tier of ['easy', 'medium', 'hard']) {
    picked.push(...shuffle(byTier[tier], random).slice(0, ROUNDS_PER_TIER));
  }
  return picked;
}

/** The feedback line for a failed forge, and whether the hint is now due. */
export function forgeFeedback(result, pair, failedForges) {
  if (result.verdict === 'also-real') {
    return `"${result.word}" is a real word — but not the one the clue means. Keep splicing!`;
  }
  return `"${result.word}" is not a word — try another cut.`;
}

/** The hint shown after 2 failed forges: the target's first letter. */
export function hintFor(pair) {
  return `Hint: the word starts with "${pair.target[0]}".`;
}
