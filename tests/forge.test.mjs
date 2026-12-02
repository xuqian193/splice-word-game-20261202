// SPLICE logic tests: every pair's stated cuts must weld its target,
// the forge verdicts must be right, scoring must be exact, and round
// picking must be 2/2/2 by tier, dealt easy -> medium -> hard, and
// deterministic per seed.
// Usage: node --test tests/forge.test.mjs
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { WORD_PAIRS } from '../game/src/words.js';
import {
  checkForge,
  forgeFeedback,
  forgedWord,
  hintFor,
  pickRounds,
  scoreRound,
} from '../game/src/forge.js';

describe('word data', () => {
  it('has 23 hand-curated pairs across three tiers', () => {
    assert.equal(WORD_PAIRS.length, 23);
    const tiers = { easy: 0, medium: 0, hard: 0 };
    for (const pair of WORD_PAIRS) tiers[pair.tier] += 1;
    assert.deepEqual(tiers, { easy: 5, medium: 8, hard: 10 });
  });

  it('every pair welds to its target at its stated cuts', () => {
    for (const pair of WORD_PAIRS) {
      assert.ok(pair.cutA >= 1 && pair.cutA <= pair.a.length, `${pair.target}: cutA in range`);
      assert.ok(pair.cutB >= 1 && pair.cutB <= pair.b.length, `${pair.target}: cutB in range`);
      assert.equal(pair.cutA + pair.cutB, pair.target.length, `${pair.target}: cut lengths add up`);
      assert.equal(forgedWord(pair, pair.cutA, pair.cutB), pair.target, `${pair.a}+${pair.b}`);
      assert.equal(checkForge(pair, pair.cutA, pair.cutB).verdict, 'target');
      assert.ok(pair.clue.length > 0, `${pair.target}: has a clue`);
    }
  });

  it('every alsoReal entry is a different real word its cuts produce', () => {
    let total = 0;
    for (const pair of WORD_PAIRS) {
      for (const entry of pair.alsoReal) {
        total += 1;
        assert.notEqual(entry.word, pair.target);
        assert.equal(forgedWord(pair, entry.cutA, entry.cutB), entry.word);
        assert.equal(checkForge(pair, entry.cutA, entry.cutB).verdict, 'also-real');
      }
    }
    assert.equal(total, 44, `expected 44 near-miss words, got ${total}`);
  });

  it('alsoReal is exactly the verified near-miss set, checked over all cut combos', () => {
    // Independent literal list of every real word reachable by a cut combo
    // that is not the target, verified word by word against dictionaries.
    // This expected set is hand-maintained from the full brute-force dump
    // of every cut combo for every pair (cutA 1..len(A) x cutB 1..len(B)):
    // re-dump and re-eyeball the whole list before changing it, because
    // a missing entry here passes the completeness test below while the
    // word is still wrongly judged "not a word" in the game.
    // (MOMENTARY is MO + MENTARY, cutB 7 — cutB 8 forges MOUMENTARY.
    // ANIONICS is ANI + ONICS, cutB 5 — cutB 6 forges ANIRONICS.)
    const expected = {
      SMOG: [{ word: 'SOG', cutA: 1, cutB: 2 }],
      BRUNCH: [
        { word: 'BUNCH', cutA: 1, cutB: 4 },
        { word: 'BREACH', cutA: 4, cutB: 2 },
      ],
      MOTEL: [{ word: 'MOL', cutA: 2, cutB: 1 }],
      SPORK: [{ word: 'SPOOK', cutA: 4, cutB: 1 }],
      FANZINE: [
        { word: 'FINE', cutA: 1, cutB: 3 },
        { word: 'FAE', cutA: 2, cutB: 1 },
        { word: 'FANE', cutA: 3, cutB: 1 },
      ],
      CHILLAX: [{ word: 'CHILAX', cutA: 4, cutB: 2 }],
      STAYCATION: [
        { word: 'STATION', cutA: 3, cutB: 4 },
        { word: 'SON', cutA: 1, cutB: 2 },
        { word: 'STAN', cutA: 3, cutB: 1 },
      ],
      BROMANCE: [{ word: 'BE', cutA: 1, cutB: 1 }],
      VLOG: [
        { word: 'VOG', cutA: 1, cutB: 2 },
        { word: 'VIG', cutA: 2, cutB: 1 },
      ],
      CAMCORDER: [
        { word: 'CORDER', cutA: 1, cutB: 5 },
        { word: 'CAR', cutA: 2, cutB: 1 },
        { word: 'CARDER', cutA: 2, cutB: 4 },
      ],
      GUESSTIMATE: [
        { word: 'GATE', cutA: 1, cutB: 3 },
        { word: 'GUESTIMATE', cutA: 4, cutB: 6 },
      ],
      EMOTICON: [
        { word: 'EMOTION', cutA: 5, cutB: 2 },
        { word: 'EON', cutA: 1, cutB: 2 },
        { word: 'EN', cutA: 1, cutB: 1 },
      ],
      MOCKUMENTARY: [
        { word: 'MY', cutA: 1, cutB: 1 },
        { word: 'MOMENTARY', cutA: 2, cutB: 7 },
      ],
      EDUTAINMENT: [{ word: 'ENTERTAINMENT', cutA: 1, cutB: 12 }],
      DOCUDRAMA: [
        { word: 'DA', cutA: 1, cutB: 1 },
        { word: 'DRAMA', cutA: 1, cutB: 4 },
      ],
      INFOMERCIAL: [
        { word: 'INFORMAL', cutA: 6, cutB: 2 },
        { word: 'INFORMATIONAL', cutA: 11, cutB: 2 },
      ],
      TELEVANGELIST: [
        { word: 'TEST', cutA: 2, cutB: 2 },
        { word: 'TELEVISIT', cutA: 8, cutB: 1 },
      ],
      ANIMATRONICS: [
        { word: 'AS', cutA: 1, cutB: 1 },
        { word: 'ANIONICS', cutA: 3, cutB: 5 },
        { word: 'ANIMAS', cutA: 5, cutB: 1 },
        { word: 'ANIMATICS', cutA: 6, cutB: 3 },
        { word: 'ANIMATIONS', cutA: 9, cutB: 1 },
      ],
      HANGXIETY: [{ word: 'HAY', cutA: 2, cutB: 1 }],
      BREXIT: [
        { word: 'BIT', cutA: 1, cutB: 2 },
        { word: 'BRIT', cutA: 2, cutB: 2 },
        { word: 'BRITT', cutA: 4, cutB: 1 },
      ],
      SPANGLISH: [
        { word: 'SH', cutA: 1, cutB: 1 },
        { word: 'SPLISH', cutA: 2, cutB: 4 },
        { word: 'SPANISH', cutA: 4, cutB: 3 },
      ],
    };
    for (const pair of WORD_PAIRS) {
      const want = expected[pair.target] ?? [];
      const key = (entry) => [entry.word, entry.cutA, entry.cutB];
      // The data must list exactly the verified set: no missing word, no extra.
      assert.deepEqual(
        pair.alsoReal.map(key).sort(),
        want.map(key).sort(),
        `${pair.target}: alsoReal must match the verified set`,
      );
      // Brute-force every cut combo: a reachable verified word must get
      // the "real word, wrong meaning" verdict, never "not a word".
      const wantWords = new Set(want.map((entry) => entry.word));
      for (let cutA = 1; cutA <= pair.a.length; cutA += 1) {
        for (let cutB = 1; cutB <= pair.b.length; cutB += 1) {
          const result = checkForge(pair, cutA, cutB);
          if (wantWords.has(result.word)) {
            assert.equal(result.verdict, 'also-real', `${pair.target}: ${result.word} must be also-real`);
          } else if (result.word === pair.target) {
            assert.equal(result.verdict, 'target', `${pair.target}: target must be target`);
          }
        }
      }
    }
  });

  it('at least one cut combo per pair is not a word', () => {
    for (const pair of WORD_PAIRS) {
      let found = false;
      for (let cutA = 1; cutA <= pair.a.length && !found; cutA += 1) {
        for (let cutB = 1; cutB <= pair.b.length; cutB += 1) {
          const result = checkForge(pair, cutA, cutB);
          if (result.verdict === 'not-a-word') {
            found = true;
            assert.ok(result.word.length > 0);
            break;
          }
        }
      }
      assert.ok(found, `${pair.target}: some combo must be a non-word`);
    }
  });

  it('out-of-range cuts forge nothing', () => {
    const pair = WORD_PAIRS[0];
    assert.equal(forgedWord(pair, 0, 1), '');
    assert.equal(forgedWord(pair, pair.a.length + 1, 1), '');
    assert.equal(forgedWord(pair, 1, 0), '');
    assert.equal(checkForge(pair, 0, 1).verdict, 'not-a-word');
  });
});

describe('scoring', () => {
  it('100 base + 4 per second left + 5 per letter + 50 first-try bonus', () => {
    assert.equal(scoreRound(10, 4, true), 210);
    assert.equal(scoreRound(10, 4, false), 160);
    assert.equal(scoreRound(0, 4, false), 120);
    assert.equal(scoreRound(25, 9, true), 295);
    assert.equal(scoreRound(14, 4, true), 100 + 56 + 20 + 50);
  });

  it('the hint names the target first letter', () => {
    assert.equal(hintFor(WORD_PAIRS[0]), 'Hint: the word starts with "S".');
  });

  it('failed-forge feedback names the forged word', () => {
    const pair = WORD_PAIRS[0];
    const bad = checkForge(pair, 1, 1);
    assert.equal(bad.verdict, 'not-a-word');
    assert.match(forgeFeedback(bad, pair, 1), /"SG" is not a word/);
    const near = checkForge(pair, 1, 2);
    assert.equal(near.verdict, 'also-real');
    assert.match(forgeFeedback(near, pair, 1), /"SOG" is a real word/);
  });
});

describe('round picking', () => {
  it('picks 6 rounds: 2 easy, 2 medium, 2 hard', () => {
    for (const seed of [1, 7, 42, 20261202]) {
      const rounds = pickRounds(WORD_PAIRS, seed);
      assert.equal(rounds.length, 6);
      const tiers = { easy: 0, medium: 0, hard: 0 };
      for (const pair of rounds) tiers[pair.tier] += 1;
      assert.deepEqual(tiers, { easy: 2, medium: 2, hard: 2 });
      assert.equal(new Set(rounds).size, 6, 'no pair twice in one game');
    }
  });

  it('deals rounds easy -> medium -> hard', () => {
    const order = { easy: 0, medium: 1, hard: 2 };
    for (const seed of [1, 7, 42, 20261202]) {
      const rounds = pickRounds(WORD_PAIRS, seed);
      const tiers = rounds.map((pair) => order[pair.tier]);
      assert.deepEqual(tiers, [0, 0, 1, 1, 2, 2], `seed ${seed}: tiers must run easy, easy, medium, medium, hard, hard`);
      for (let i = 1; i < tiers.length; i += 1) {
        assert.ok(tiers[i] >= tiers[i - 1], `seed ${seed}: tier order must not decrease`);
      }
    }
  });

  it('is deterministic per seed and varies across seeds', () => {
    const a = pickRounds(WORD_PAIRS, 7).map((pair) => pair.target);
    const b = pickRounds(WORD_PAIRS, 7).map((pair) => pair.target);
    const c = pickRounds(WORD_PAIRS, 8).map((pair) => pair.target);
    assert.deepEqual(a, b);
    assert.notDeepEqual(a, c);
  });
});
