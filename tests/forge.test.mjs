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
  cutDirection,
  forgeFeedback,
  forgedWord,
  hintFor,
  letterFeedback,
  nextRank,
  pickRounds,
  rankFor,
  roundSecondsFor,
  scoreRound,
  shareGrid,
} from '../game/src/forge.js';

describe('word data', () => {
  it('has 35 hand-curated pairs across three tiers', () => {
    assert.equal(WORD_PAIRS.length, 35);
    const tiers = { easy: 0, medium: 0, hard: 0 };
    for (const pair of WORD_PAIRS) tiers[pair.tier] += 1;
    assert.deepEqual(tiers, { easy: 9, medium: 15, hard: 11 });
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
    assert.equal(total, 68, `expected 68 near-miss words, got ${total}`);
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
      MOTEL: [
        { word: 'MEL', cutA: 1, cutB: 2 },
        { word: 'MOL', cutA: 2, cutB: 1 },
      ],
      SPORK: [{ word: 'SPOOK', cutA: 4, cutB: 1 }],
      FANZINE: [
        { word: 'FINE', cutA: 1, cutB: 3 },
        { word: 'FAE', cutA: 2, cutB: 1 },
        { word: 'FANE', cutA: 3, cutB: 1 },
      ],
      EMAIL: [
        { word: 'EL', cutA: 1, cutB: 1 },
        { word: 'ELL', cutA: 2, cutB: 1 },
      ],
      BOATEL: [
        { word: 'BEL', cutA: 1, cutB: 2 },
        { word: 'BOL', cutA: 2, cutB: 1 },
        { word: 'BOTEL', cutA: 2, cutB: 3 },
      ],
      GINORMOUS: [{ word: 'GIANTS', cutA: 5, cutB: 1 }],
      LIGER: [],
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
      FRENEMY: [{ word: 'FRY', cutA: 2, cutB: 1 }],
      TRAVELOGUE: [
        { word: 'TE', cutA: 1, cutB: 1 },
        { word: 'TRUE', cutA: 2, cutB: 2 },
        { word: 'TRIALOGUE', cutA: 2, cutB: 7 },
        { word: 'TRAVE', cutA: 4, cutB: 1 },
      ],
      WEBCAST: [
        { word: 'WET', cutA: 2, cutB: 1 },
        { word: 'WEST', cutA: 2, cutB: 2 },
      ],
      BROGRAMMER: [{ word: 'BRR', cutA: 2, cutB: 1 }],
      MOCKUMENTARY: [
        { word: 'MY', cutA: 1, cutB: 1 },
        { word: 'MOMENTARY', cutA: 2, cutB: 7 },
      ],
      GLAMPING: [{ word: 'GLAMOURING', cutA: 7, cutB: 3 }],
      EDUTAINMENT: [{ word: 'ENTERTAINMENT', cutA: 1, cutB: 12 }],
      DOCUDRAMA: [
        { word: 'DA', cutA: 1, cutB: 1 },
        { word: 'DORAMA', cutA: 2, cutB: 4 },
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
        { word: 'ANIS', cutA: 3, cutB: 1 },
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
      AFFLUENZA: [],
      NETIQUETTE: [
        { word: 'NEE', cutA: 2, cutB: 1 },
        { word: 'NETE', cutA: 2, cutB: 2 },
      ],
      TELETHON: [
        { word: 'TON', cutA: 1, cutB: 2 },
        { word: 'THON', cutA: 1, cutB: 3 },
        { word: 'TEN', cutA: 2, cutB: 1 },
        { word: 'TELEVISION', cutA: 8, cutB: 2 },
      ],
      ZONKEY: [],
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
  it('100 base + 2 per second left + 5 per letter + growing first-try bonus + hidden-word bonus', () => {
    assert.equal(scoreRound(10, 4, true), 240);
    assert.equal(scoreRound(10, 4, false), 140);
    assert.equal(scoreRound(0, 4, false), 120);
    assert.equal(scoreRound(25, 9, true), 295);
    assert.equal(scoreRound(14, 4, true), 100 + 28 + 20 + 100);
    // The first-try bonus grows with the first-try welds already banked
    // this game (100 + 25 per earlier first-try weld), and it counts
    // first-try welds, not a consecutive streak: a miss mid-game costs
    // only that round's bonus, never the bonus later rounds had earned.
    assert.equal(scoreRound(10, 4, true, 0), 240);
    assert.equal(scoreRound(10, 4, true, 1), 265);
    assert.equal(scoreRound(10, 4, true, 2), 290);
    assert.equal(scoreRound(10, 4, true, 3), 315);
    // A hidden word found this round pays +10.
    assert.equal(scoreRound(10, 4, true, 0, 10), 250);
    // A slow first-try weld beats a fast second-try weld: accuracy first.
    assert.ok(scoreRound(5, 9, true) > scoreRound(23, 9, false));
  });

  it('hints are graded ranges, earned by failing, never the exact cut', () => {
    const pair = WORD_PAIRS[0]; // SMOG: SMOKE + FOG, cuts 3 and 1.
    assert.equal(hintFor(pair, 0), '');
    assert.equal(hintFor(pair, 1), '');
    assert.equal(hintFor(pair, 2), 'Hint: the A cut is between 2 and 4 letters of SMOKE.');
    assert.equal(hintFor(pair, 3), 'Hint: the B cut is between 1 and 2 letters of FOG.');
    assert.equal(
      hintFor(pair, 4),
      'Hint: the A cut is between 2 and 4 letters of SMOKE, and the B cut is between 1 and 2 letters of FOG.',
    );
    // No hint ever names the exact cut.
    for (const pair of WORD_PAIRS) {
      for (let fails = 2; fails <= 5; fails += 1) {
        const hint = hintFor(pair, fails);
        assert.ok(!hint.includes(`keep ${pair.cutA} letter`), `${pair.target}: hint must not give the A cut`);
      }
    }
  });

  it('failed-forge feedback names the forged word and the cut distance in total, never the answer', () => {
    const pair = WORD_PAIRS[0];
    const bad = checkForge(pair, 1, 1);
    assert.equal(bad.verdict, 'not-a-word');
    assert.match(forgeFeedback(bad, pair, 1), /"SG" is not a word/);
    assert.match(forgeFeedback(bad, pair, 1), /2 cuts away/);
    assert.ok(!forgeFeedback(bad, pair, 1).includes('too far'), 'feedback must not give per-side distances');
    const near = checkForge(pair, 1, 2);
    assert.equal(near.verdict, 'also-real');
    assert.match(forgeFeedback(near, pair, 1), /"SOG" is a real word/);
    assert.match(forgeFeedback(near, pair, 1), /3 cuts away/);
    // One cut away is the only exact distance, and it is exact by one step.
    const chillax = WORD_PAIRS.find((entry) => entry.target === 'CHILLAX');
    const oneAway = checkForge(chillax, 4, 2);
    assert.equal(oneAway.verdict, 'also-real');
    assert.match(forgeFeedback(oneAway, chillax, 1), /One cut away!/);
    // STATION is three cuts away from STAYCATION, not one.
    const staycation = WORD_PAIRS.find((entry) => entry.target === 'STAYCATION');
    assert.match(forgeFeedback(checkForge(staycation, 3, 4), staycation, 1), /3 cuts away/);
  });

  it('cut direction reports each side separately', () => {
    const pair = WORD_PAIRS[0];
    const off = cutDirection(checkForge(pair, 1, 2), pair);
    assert.equal(off.dA, -2);
    assert.equal(off.dB, 1);
    assert.equal(off.offBy, 3);
    const exact = cutDirection(checkForge(pair, 3, 1), pair);
    assert.equal(exact.offBy, 0);
  });
});

describe('letter feedback', () => {
  it('marks hits, near misses and misses like Wordle, anchored at both ends', () => {
    const smog = WORD_PAIRS[0]; // SMOKE + FOG, cuts 3 and 1.
    // SOG is S + OG: the S is the right start and the G is the right
    // ending by its own end's anchor, but the O overhangs the target's
    // one-letter suffix — it is in the word, just not at that spot.
    assert.deepEqual(
      letterFeedback('SOG', smog, 1, 2).map((tile) => tile.kind),
      ['hit', 'near', 'hit'],
    );
    assert.deepEqual(
      letterFeedback('XYZ', smog, 1, 1).map((tile) => tile.kind),
      ['miss', 'miss', 'miss'],
    );
    // STATION is STA + TION against STAYCATION (STAY + CATION): the
    // prefix is the right start and the suffix is the right ending, so
    // every letter is a hit — the word is one cut away, not misplaced.
    const staycation = WORD_PAIRS.find((entry) => entry.target === 'STAYCATION');
    assert.deepEqual(
      letterFeedback('STATION', staycation, 3, 4).map((tile) => tile.kind),
      ['hit', 'hit', 'hit', 'hit', 'hit', 'hit', 'hit'],
    );
  });

  it('credits a repeated letter only as many times as the target holds it', () => {
    const smog = WORD_PAIRS[0];
    // SMOOG is SMO + OG: the target holds one O, so the first O (in the
    // prefix, at its anchored spot) is a hit and the second O is a miss.
    assert.deepEqual(
      letterFeedback('SMOOG', smog, 3, 2).map((tile) => tile.kind),
      ['hit', 'hit', 'hit', 'miss', 'hit'],
    );
  });
});

describe('rank and share', () => {
  it('ranks a finished game by total score', () => {
    assert.equal(rankFor(1850), 'GRAND SPLICER');
    assert.equal(rankFor(1849), 'MASTER WELDER');
    assert.equal(rankFor(1600), 'MASTER WELDER');
    assert.equal(rankFor(1300), 'MASTER WELDER');
    assert.equal(rankFor(1000), 'JOURNEYMAN WELDER');
    assert.equal(rankFor(700), 'APPRENTICE WELDER');
    assert.equal(rankFor(0), 'NOVICE SPARK');
  });

  it('names the next rank and the points still needed', () => {
    assert.deepEqual(nextRank(1387), { name: 'GRAND SPLICER', points: 463 });
    assert.deepEqual(nextRank(0), { name: 'APPRENTICE WELDER', points: 700 });
    assert.equal(nextRank(1900), null);
  });

  it('builds a six-symbol share grid in the forge\'s own symbols', () => {
    const results = [
      { firstTry: true, timedOut: false },
      { firstTry: false, timedOut: false },
      { timedOut: true },
      { firstTry: true, timedOut: false },
      { firstTry: true, timedOut: false },
      { firstTry: false, timedOut: false },
    ];
    const share = shareGrid(results, 1312);
    assert.equal(share.row, '⚒️🔥💨⚒️⚒️🔥');
    assert.equal(
      share.text,
      'SPLICE — 1312 points · MASTER WELDER\n⚒️🔥💨⚒️⚒️🔥\nhttps://github.com/xuqian193/splice-word-game-20261202',
    );
  });

  it('gives the first round 40 seconds and the rest 25', () => {
    assert.equal(roundSecondsFor(0), 40);
    assert.equal(roundSecondsFor(1), 25);
    assert.equal(roundSecondsFor(5), 25);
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

  it('the first round is always the tutorial weld, SMOG', () => {
    for (const seed of [1, 7, 42, 20261202]) {
      const rounds = pickRounds(WORD_PAIRS, seed);
      assert.equal(rounds[0].target, 'SMOG', `seed ${seed}: round 1 must be SMOG`);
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
