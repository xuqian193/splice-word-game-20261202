// SPLICE word data: 23 hand-curated portmanteau pairs.
// Each pair welds prefix(word A) + suffix(word B) into the target.
// cutA / cutB are the winning cut points: a.slice(0, cutA) + b.slice(b.length - cutB) === target.
// alsoReal lists other real words the same two words can weld into, with the cuts that make them.
export const WORD_PAIRS = [
  // ---- Easy ----
  {
    a: 'SMOKE', b: 'FOG', target: 'SMOG', tier: 'easy',
    clue: 'smoky fog',
    cutA: 3, cutB: 1,
    alsoReal: [{ word: 'SOG', cutA: 1, cutB: 2 }],
  },
  {
    a: 'BREAKFAST', b: 'LUNCH', target: 'BRUNCH', tier: 'easy',
    clue: 'a late-morning meal',
    cutA: 2, cutB: 4,
    alsoReal: [{ word: 'BUNCH', cutA: 1, cutB: 4 }, { word: 'BREACH', cutA: 4, cutB: 2 }],
  },
  {
    a: 'MOTOR', b: 'HOTEL', target: 'MOTEL', tier: 'easy',
    clue: 'a hotel for motorists',
    cutA: 2, cutB: 3,
    alsoReal: [{ word: 'MOL', cutA: 2, cutB: 1 }],
  },
  {
    a: 'SPOON', b: 'FORK', target: 'SPORK', tier: 'easy',
    clue: 'a spoon that is also a fork',
    cutA: 2, cutB: 3,
    alsoReal: [{ word: 'SPOOK', cutA: 4, cutB: 1 }],
  },
  {
    a: 'FAN', b: 'MAGAZINE', target: 'FANZINE', tier: 'easy',
    clue: 'a magazine made by fans',
    cutA: 3, cutB: 4,
    alsoReal: [{ word: 'FINE', cutA: 1, cutB: 3 }, { word: 'FAE', cutA: 2, cutB: 1 }, { word: 'FANE', cutA: 3, cutB: 1 }],
  },
  // ---- Medium ----
  {
    a: 'CHILL', b: 'RELAX', target: 'CHILLAX', tier: 'medium',
    clue: 'to relax completely',
    cutA: 5, cutB: 2,
    alsoReal: [{ word: 'CHILAX', cutA: 4, cutB: 2 }],
  },
  {
    a: 'STAY', b: 'VACATION', target: 'STAYCATION', tier: 'medium',
    clue: 'a holiday at home',
    cutA: 4, cutB: 6,
    alsoReal: [{ word: 'STATION', cutA: 3, cutB: 4 }, { word: 'SON', cutA: 1, cutB: 2 }, { word: 'STAN', cutA: 3, cutB: 1 }],
  },
  {
    a: 'BROTHER', b: 'ROMANCE', target: 'BROMANCE', tier: 'medium',
    clue: 'a close bond between men, no romance involved',
    cutA: 3, cutB: 5,
    alsoReal: [{ word: 'BE', cutA: 1, cutB: 1 }],
  },
  {
    a: 'VIDEO', b: 'BLOG', target: 'VLOG', tier: 'medium',
    clue: 'a video journal',
    cutA: 1, cutB: 3,
    alsoReal: [{ word: 'VOG', cutA: 1, cutB: 2 }, { word: 'VIG', cutA: 2, cutB: 1 }],
  },
  {
    a: 'CAMERA', b: 'RECORDER', target: 'CAMCORDER', tier: 'medium',
    clue: 'a camera that records video',
    cutA: 3, cutB: 6,
    alsoReal: [{ word: 'CORDER', cutA: 1, cutB: 5 }, { word: 'CAR', cutA: 2, cutB: 1 }, { word: 'CARDER', cutA: 2, cutB: 4 }],
  },
  {
    a: 'GUESS', b: 'ESTIMATE', target: 'GUESSTIMATE', tier: 'medium',
    clue: 'a rough guess',
    cutA: 5, cutB: 6,
    alsoReal: [{ word: 'GATE', cutA: 1, cutB: 3 }, { word: 'GUESTIMATE', cutA: 4, cutB: 6 }],
  },
  {
    a: 'NET', b: 'CITIZEN', target: 'NETIZEN', tier: 'medium',
    clue: 'a citizen of the internet',
    cutA: 3, cutB: 4,
    alsoReal: [],
  },
  {
    a: 'EMOTION', b: 'ICON', target: 'EMOTICON', tier: 'medium',
    clue: 'a little face made of typed characters',
    cutA: 4, cutB: 4,
    alsoReal: [{ word: 'EMOTION', cutA: 5, cutB: 2 }, { word: 'EON', cutA: 1, cutB: 2 }, { word: 'EN', cutA: 1, cutB: 1 }],
  },
  // ---- Hard ----
  {
    a: 'MOCK', b: 'DOCUMENTARY', target: 'MOCKUMENTARY', tier: 'hard',
    clue: 'a fake documentary',
    cutA: 4, cutB: 8,
    // MOMENTARY is MO + MENTARY: DOCUMENTARY cutB 7, not 8 (8 gives MOUMENTARY).
    alsoReal: [{ word: 'MY', cutA: 1, cutB: 1 }, { word: 'MOMENTARY', cutA: 2, cutB: 7 }],
  },
  {
    a: 'GLAMOUR', b: 'CAMPING', target: 'GLAMPING', tier: 'hard',
    clue: 'camping in luxury',
    cutA: 4, cutB: 4,
    alsoReal: [],
  },
  {
    a: 'EDUCATION', b: 'ENTERTAINMENT', target: 'EDUTAINMENT', tier: 'hard',
    clue: 'learning as fun',
    cutA: 3, cutB: 8,
    alsoReal: [{ word: 'ENTERTAINMENT', cutA: 1, cutB: 12 }],
  },
  {
    a: 'DOCUMENTARY', b: 'DRAMA', target: 'DOCUDRAMA', tier: 'hard',
    clue: 'a drama of true events',
    cutA: 4, cutB: 5,
    alsoReal: [{ word: 'DA', cutA: 1, cutB: 1 }, { word: 'DRAMA', cutA: 1, cutB: 4 }],
  },
  {
    a: 'INFORMATION', b: 'COMMERCIAL', target: 'INFOMERCIAL', tier: 'hard',
    clue: 'an advert that teaches',
    cutA: 4, cutB: 7,
    alsoReal: [{ word: 'INFORMAL', cutA: 6, cutB: 2 }, { word: 'INFORMATIONAL', cutA: 11, cutB: 2 }],
  },
  {
    a: 'TELEVISION', b: 'EVANGELIST', target: 'TELEVANGELIST', tier: 'hard',
    clue: 'a preacher on TV',
    cutA: 5, cutB: 8,
    alsoReal: [{ word: 'TEST', cutA: 2, cutB: 2 }, { word: 'TELEVISIT', cutA: 8, cutB: 1 }],
  },
  {
    a: 'ANIMATION', b: 'ELECTRONICS', target: 'ANIMATRONICS', tier: 'hard',
    clue: 'figures that move by machine',
    cutA: 6, cutB: 6,
    // ANIONICS is ANI + ONICS: ELECTRONICS cutB 5, not 6 (6 gives ANIRONICS).
    alsoReal: [
      { word: 'AS', cutA: 1, cutB: 1 },
      { word: 'ANIONICS', cutA: 3, cutB: 5 },
      { word: 'ANIMAS', cutA: 5, cutB: 1 },
      { word: 'ANIMATICS', cutA: 6, cutB: 3 },
      { word: 'ANIMATIONS', cutA: 9, cutB: 1 },
    ],
  },
  {
    a: 'HANGOVER', b: 'ANXIETY', target: 'HANGXIETY', tier: 'hard',
    clue: 'dread the morning after',
    cutA: 4, cutB: 5,
    alsoReal: [{ word: 'HAY', cutA: 2, cutB: 1 }],
  },
  {
    a: 'BRITAIN', b: 'EXIT', target: 'BREXIT', tier: 'hard',
    clue: 'Britain leaves the EU',
    cutA: 2, cutB: 4,
    alsoReal: [{ word: 'BIT', cutA: 1, cutB: 2 }, { word: 'BRIT', cutA: 2, cutB: 2 }, { word: 'BRITT', cutA: 4, cutB: 1 }],
  },
  {
    a: 'SPANISH', b: 'ENGLISH', target: 'SPANGLISH', tier: 'hard',
    clue: 'Spanish mixed with English',
    cutA: 4, cutB: 5,
    alsoReal: [{ word: 'SH', cutA: 1, cutB: 1 }, { word: 'SPLISH', cutA: 2, cutB: 4 }, { word: 'SPANISH', cutA: 4, cutB: 3 }],
  },
];
