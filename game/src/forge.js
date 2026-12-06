// SPLICE pure logic: no DOM, importable in node for tests.
// The weld: prefix(word A) + suffix(word B).
// cutA is how many letters to keep from A (1..len(A)); cutB is how many
// letters to keep from the end of B (1..len(B)).

import { createRandom, shuffle } from './random.js';

export const ROUND_SECONDS = 25;
export const FIRST_ROUND_SECONDS = 40;
export const ROUNDS_PER_GAME = 6;
export const ROUNDS_PER_TIER = 2;

/** Seconds for a round: the first (tutorial) round is unhurried. */
export function roundSecondsFor(roundIndex) {
  return roundIndex === 0 ? FIRST_ROUND_SECONDS : ROUND_SECONDS;
}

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
 * Points for a solved round: 100 base + 2 per whole second left
 * + 5 per letter of the target + a first-try bonus that grows with the
 * number of first-try welds already banked this game (100 + 25 per
 * earlier first-try weld) + any hidden-word bonus earned this round.
 * The bonus counts first-try welds, not a consecutive streak: a miss in
 * round 3 costs exactly what a miss in round 1 costs — the round's own
 * bonus — instead of wiping the bonus the later rounds had earned.
 * Time is worth less than accuracy on purpose: thinking 20 seconds and
 * welding first try must beat forging wrong once and finishing fast.
 */
export function scoreRound(secondsLeft, targetLength, firstTry, firstTryCountBefore = 0, alsoRealBonus = 0) {
  const firstTryBonus = firstTry ? 100 + 25 * Math.max(0, firstTryCountBefore) : 0;
  return (
    100 +
    2 * Math.max(0, Math.floor(secondsLeft)) +
    5 * targetLength +
    firstTryBonus +
    alsoRealBonus
  );
}

/**
 * Wordle-style letter feedback for a forged word against the target,
 * anchored at both ends the way a weld is: the kept prefix is judged
 * from the left, the kept suffix from the right. A suffix letter that
 * sits correctly at the end of the word is a hit even when the forged
 * word is shorter than the target — the old absolute-index version
 * called that letter amber, which told the player "wrong place" about
 * a letter that was exactly where it belonged.
 * Two passes so a repeated letter is only credited as many times as
 * the target holds it.
 */
export function letterFeedback(forged, pair, fCutA, fCutB) {
  const target = pair.target;
  const counts = {};
  for (const letter of target) counts[letter] = (counts[letter] ?? 0) + 1;
  const kinds = forged.split('').map(() => 'miss');
  // The target position each forged letter is anchored to, or -1 when the
  // forged piece overhangs the target's piece on that side. A kept
  // prefix is cutA letters long, a kept suffix is cutB letters long, so
  // the B side is anchored by distance from the end against cutB.
  const anchor = forged.split('').map((_, index) => {
    if (index < fCutA) {
      return index < pair.cutA ? index : -1;
    }
    const fromEnd = forged.length - 1 - index;
    return fromEnd < pair.cutB ? target.length - 1 - fromEnd : -1;
  });
  forged.split('').forEach((letter, index) => {
    if (anchor[index] >= 0 && target[anchor[index]] === letter) {
      kinds[index] = 'hit';
      counts[letter] -= 1;
    }
  });
  forged.split('').forEach((letter, index) => {
    if (kinds[index] !== 'hit' && (counts[letter] ?? 0) > 0) {
      kinds[index] = 'near';
      counts[letter] -= 1;
    }
  });
  return forged.split('').map((letter, index) => ({ letter, kind: kinds[index] }));
}

/**
 * Pick 6 rounds for a game from a seed: the first round is always SMOG,
 * the tutorial weld the title screen teaches; then 1 more easy, 2 medium,
 * 2 hard, shuffled within each tier and dealt easy -> medium -> hard, so
 * the game ramps in difficulty. The same seed always picks the same
 * rounds in the same order.
 */
export function pickRounds(pairs, seed) {
  const random = createRandom(seed);
  const byTier = { easy: [], medium: [], hard: [] };
  for (const pair of pairs) byTier[pair.tier].push(pair);
  const tutorial = byTier.easy.find((pair) => pair.target === 'SMOG');
  const easyPool = tutorial ? byTier.easy.filter((pair) => pair !== tutorial) : byTier.easy;
  const picked = [];
  if (tutorial) picked.push(tutorial);
  picked.push(...shuffle(easyPool, random).slice(0, ROUNDS_PER_TIER - (tutorial ? 1 : 0)));
  for (const tier of ['medium', 'hard']) {
    picked.push(...shuffle(byTier[tier], random).slice(0, ROUNDS_PER_TIER));
  }
  return picked;
}

/**
 * How far each cut is from the target's cuts. dA > 0 means the A seam
 * sits too far right; dB > 0 means the B seam sits too far left (B is
 * kept from the end, so a bigger cutB moves its seam left). The numbers
 * are used for the off-by total only — the exact per-side distances are
 * never shown to the player, because knowing both distances is the
 * answer: cutA - dA and cutB - dB are the target's cuts.
 */
export function cutDirection(result, pair) {
  const dA = result.cutA - pair.cutA;
  const dB = result.cutB - pair.cutB;
  return { dA, dB, offBy: Math.abs(dA) + Math.abs(dB) };
}

/**
 * The feedback line for a failed forge: the verdict, then how many cut
 * steps away the forge is in total — never the per-side distances, and
 * never the answer. "One cut away!" is the only case where the distance
 * is exact, and it is exact by one step, not by a cut point.
 */
export function forgeFeedback(result, pair, failedForges) {
  const direction = cutDirection(result, pair);
  const close = direction.offBy === 1 ? ' One cut away!' : ` ${direction.offBy} cuts away.`;
  if (result.verdict === 'also-real') {
    const tiny = result.word.length <= 3 ? ' Tiny, though — the clue wants something bigger.' : '';
    return `"${result.word}" is a real word — but not the clue's.${tiny}${close}`;
  }
  return `"${result.word}" is not a word.${close}`;
}

/**
 * Graded hints, earned by failing. A hint narrows the cut to a range,
 * never hands over the exact cut: the player still has to choose. The
 * first letter is never a hint: the target always starts with word A's
 * first letter, which is on screen. After 2 failed forges the player
 * learns the A cut's range; after 3, the B cut's range; after 4, both.
 */
export function hintFor(pair, failedForges) {
  if (failedForges < 2) return '';
  const aLo = Math.max(1, pair.cutA - 1);
  const aHi = Math.min(pair.a.length, pair.cutA + 1);
  const bLo = Math.max(1, pair.cutB - 1);
  const bHi = Math.min(pair.b.length, pair.cutB + 1);
  const aHint = `the A cut is between ${aLo} and ${aHi} letters of ${pair.a}`;
  const bHint = `the B cut is between ${bLo} and ${bHi} letters of ${pair.b}`;
  if (failedForges === 2) return `Hint: ${aHint}.`;
  if (failedForges === 3) return `Hint: ${bHint}.`;
  return `Hint: ${aHint}, and ${bHint}.`;
}

/** Rank title for a finished game, by total score. GRAND sits above any
 * all-first-try game played slowly: speed has to earn the top rank. */
export function rankFor(score) {
  if (score >= 1850) return 'GRAND SPLICER';
  if (score >= 1300) return 'MASTER WELDER';
  if (score >= 1000) return 'JOURNEYMAN WELDER';
  if (score >= 700) return 'APPRENTICE WELDER';
  return 'NOVICE SPARK';
}

const RANKS = [
  { score: 1850, name: 'GRAND SPLICER' },
  { score: 1300, name: 'MASTER WELDER' },
  { score: 1000, name: 'JOURNEYMAN WELDER' },
  { score: 700, name: 'APPRENTICE WELDER' },
  { score: 0, name: 'NOVICE SPARK' },
];

/** The next rank up from a score, with the points still needed — null at the top. */
export function nextRank(score) {
  const ascending = [...RANKS].reverse();
  for (const rank of ascending) {
    if (score < rank.score) return { name: rank.name, points: rank.score - score };
  }
  return null;
}

/**
 * The shareable result grid: one symbol per round — a hammer for a
 * first-try weld, a flame for a weld solved later, a gust for a round
 * that timed out — plus the total, the rank and the game's home. The
 * symbols are the forge's own, not Wordle's squares.
 */
export function shareGrid(results, score) {
  const row = results
    .map((result) => {
      if (result.timedOut) return '💨';
      return result.firstTry ? '⚒️' : '🔥';
    })
    .join('');
  return {
    row,
    text: `SPLICE — ${score} points · ${rankFor(score)}\n${row}\nhttps://github.com/xuqian193/splice-word-game-20261202`,
  };
}
