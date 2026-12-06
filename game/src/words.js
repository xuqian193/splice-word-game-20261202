// SPLICE word data: 35 hand-curated portmanteau pairs.
// Each pair welds prefix(word A) + suffix(word B) into the target.
// cutA / cutB are the winning cut points: a.slice(0, cutA) + b.slice(b.length - cutB) === target.
// alsoReal lists other real words the same two words can weld into, with the cuts that make them.
// Inclusion standard: a word is in if it is a real common English word
// attested in a standard dictionary (dictionaryapi.dev, Wiktionary, MW /
// Oxford) — obscure technical senses count (FAE, ANIONICS, ANIMAS, THON,
// MEL, TRAVE, ANIS, BOL, NETE are all in on that standard). Excluded:
// proper names (including taxonomic genus names — DAMA is the genus
// *Dama*, not a common noun), abbreviations, obsolete / dialectal forms,
// 2-3 letter fragments, and wordlist junk not in any dictionary.
// Grandfathered asymmetries, left as they are: BRITT in / MARY out,
// MOL in / ET out, FAE in / GING out, THON in / LIER out (LIER is a
// real word but is too easily misread as a misspelling of LIAR).
// Clue rule: a clue never reveals the cut point or the overlap, and a hard-tier
// clue names at most one of the two source words — the source words are on
// screen already, so naming them is not a leak, but naming both in a hard
// round hands over the target and leaves only the cut to find.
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
    clue: 'a place to sleep on a road trip',
    cutA: 2, cutB: 3,
    alsoReal: [{ word: 'MEL', cutA: 1, cutB: 2 }, { word: 'MOL', cutA: 2, cutB: 1 }],
  },
  {
    a: 'SPOON', b: 'FORK', target: 'SPORK', tier: 'easy',
    clue: 'one utensil that scoops and stabs',
    cutA: 2, cutB: 3,
    alsoReal: [{ word: 'SPOOK', cutA: 4, cutB: 1 }],
  },
  {
    a: 'FAN', b: 'MAGAZINE', target: 'FANZINE', tier: 'easy',
    clue: 'a homemade magazine for devotees',
    cutA: 3, cutB: 4,
    alsoReal: [{ word: 'FINE', cutA: 1, cutB: 3 }, { word: 'FAE', cutA: 2, cutB: 1 }, { word: 'FANE', cutA: 3, cutB: 1 }],
  },
  {
    a: 'ELECTRONIC', b: 'MAIL', target: 'EMAIL', tier: 'easy',
    clue: 'a message sent over the internet',
    cutA: 1, cutB: 4,
    alsoReal: [{ word: 'EL', cutA: 1, cutB: 1 }, { word: 'ELL', cutA: 2, cutB: 1 }],
  },
  {
    a: 'BOAT', b: 'HOTEL', target: 'BOATEL', tier: 'easy',
    clue: 'a hotel that floats',
    cutA: 3, cutB: 3,
    alsoReal: [{ word: 'BEL', cutA: 1, cutB: 2 }, { word: 'BOL', cutA: 2, cutB: 1 }, { word: 'BOTEL', cutA: 2, cutB: 3 }],
  },
  {
    a: 'GIANT', b: 'ENORMOUS', target: 'GINORMOUS', tier: 'easy',
    clue: 'really, really huge',
    cutA: 2, cutB: 7,
    alsoReal: [{ word: 'GIANTS', cutA: 5, cutB: 1 }],
  },
  {
    a: 'LION', b: 'TIGER', target: 'LIGER', tier: 'easy',
    clue: 'a lion-tiger hybrid',
    cutA: 2, cutB: 3,
    alsoReal: [],
  },
  // ---- Medium ----
  {
    a: 'CHILL', b: 'RELAX', target: 'CHILLAX', tier: 'medium',
    clue: 'chilled-out and relaxed',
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
    clue: 'a close, non-romantic friendship',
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
    clue: 'a handheld video camera',
    cutA: 3, cutB: 6,
    alsoReal: [{ word: 'CORDER', cutA: 1, cutB: 5 }, { word: 'CAR', cutA: 2, cutB: 1 }, { word: 'CARDER', cutA: 2, cutB: 4 }],
  },
  {
    a: 'GUESS', b: 'ESTIMATE', target: 'GUESSTIMATE', tier: 'medium',
    clue: 'an estimate that is really just a guess',
    cutA: 5, cutB: 6,
    alsoReal: [{ word: 'GATE', cutA: 1, cutB: 3 }, { word: 'GUESTIMATE', cutA: 4, cutB: 6 }],
  },
  {
    a: 'NET', b: 'CITIZEN', target: 'NETIZEN', tier: 'medium',
    clue: 'a regular of the online world',
    cutA: 3, cutB: 4,
    alsoReal: [],
  },
  {
    a: 'EMOTION', b: 'ICON', target: 'EMOTICON', tier: 'medium',
    clue: 'a face made from punctuation, like :-)',
    cutA: 4, cutB: 4,
    alsoReal: [{ word: 'EMOTION', cutA: 5, cutB: 2 }, { word: 'EON', cutA: 1, cutB: 2 }, { word: 'EN', cutA: 1, cutB: 1 }],
  },
  {
    a: 'FRIEND', b: 'ENEMY', target: 'FRENEMY', tier: 'medium',
    clue: 'a friend who acts like an enemy',
    cutA: 2, cutB: 5,
    alsoReal: [{ word: 'FRY', cutA: 2, cutB: 1 }],
  },
  {
    a: 'TRAVEL', b: 'DIALOGUE', target: 'TRAVELOGUE', tier: 'medium',
    clue: 'a film or book about a journey',
    cutA: 5, cutB: 5,
    alsoReal: [{ word: 'TE', cutA: 1, cutB: 1 }, { word: 'TRUE', cutA: 2, cutB: 2 }, { word: 'TRIALOGUE', cutA: 2, cutB: 7 }, { word: 'TRAVE', cutA: 4, cutB: 1 }],
  },
  {
    a: 'WEB', b: 'BROADCAST', target: 'WEBCAST', tier: 'medium',
    clue: 'a show broadcast over the internet',
    cutA: 3, cutB: 4,
    alsoReal: [{ word: 'WET', cutA: 2, cutB: 1 }, { word: 'WEST', cutA: 2, cutB: 2 }],
  },
  {
    a: 'BRO', b: 'PROGRAMMER', target: 'BROGRAMMER', tier: 'medium',
    clue: 'a programmer with bro culture',
    cutA: 3, cutB: 7,
    alsoReal: [{ word: 'BRR', cutA: 2, cutB: 1 }],
  },
  // ---- Hard ----
  {
    a: 'MOCK', b: 'DOCUMENTARY', target: 'MOCKUMENTARY', tier: 'hard',
    clue: 'a made-up story shot like a factual film',
    cutA: 4, cutB: 8,
    // MOMENTARY is MO + MENTARY: DOCUMENTARY cutB 7, not 8 (8 gives MOUMENTARY).
    alsoReal: [{ word: 'MY', cutA: 1, cutB: 1 }, { word: 'MOMENTARY', cutA: 2, cutB: 7 }],
  },
  {
    a: 'GLAMOUR', b: 'CAMPING', target: 'GLAMPING', tier: 'medium',
    clue: 'camping in luxury',
    cutA: 4, cutB: 4,
    alsoReal: [{ word: 'GLAMOURING', cutA: 7, cutB: 3 }],
  },
  {
    a: 'EDUCATION', b: 'ENTERTAINMENT', target: 'EDUTAINMENT', tier: 'hard',
    clue: 'learning that feels like play',
    cutA: 3, cutB: 8,
    alsoReal: [{ word: 'ENTERTAINMENT', cutA: 1, cutB: 12 }],
  },
  {
    a: 'DOCUMENTARY', b: 'DRAMA', target: 'DOCUDRAMA', tier: 'hard',
    clue: 'a drama of true events',
    cutA: 4, cutB: 5,
    alsoReal: [{ word: 'DA', cutA: 1, cutB: 1 }, { word: 'DORAMA', cutA: 2, cutB: 4 }, { word: 'DRAMA', cutA: 1, cutB: 4 }],
  },
  {
    a: 'INFORMATION', b: 'COMMERCIAL', target: 'INFOMERCIAL', tier: 'hard',
    clue: 'a long TV commercial that demonstrates a product',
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
    clue: 'lifelike figures moved by electronics',
    cutA: 6, cutB: 6,
    // ANIONICS is ANI + ONICS: ELECTRONICS cutB 5, not 6 (6 gives ANIRONICS).
    alsoReal: [
      { word: 'AS', cutA: 1, cutB: 1 },
      { word: 'ANIS', cutA: 3, cutB: 1 },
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
    a: 'BRITAIN', b: 'EXIT', target: 'BREXIT', tier: 'medium',
    clue: "Britain's exit from the EU",
    cutA: 2, cutB: 4,
    alsoReal: [{ word: 'BIT', cutA: 1, cutB: 2 }, { word: 'BRIT', cutA: 2, cutB: 2 }, { word: 'BRITT', cutA: 4, cutB: 1 }],
  },
  {
    a: 'SPANISH', b: 'ENGLISH', target: 'SPANGLISH', tier: 'medium',
    clue: 'two languages in one sentence',
    cutA: 4, cutB: 5,
    alsoReal: [{ word: 'SH', cutA: 1, cutB: 1 }, { word: 'SPLISH', cutA: 2, cutB: 4 }, { word: 'SPANISH', cutA: 4, cutB: 3 }],
  },
  {
    a: 'AFFLUENCE', b: 'INFLUENZA', target: 'AFFLUENZA', tier: 'hard',
    clue: 'unhappiness caused by wealth',
    cutA: 5, cutB: 4,
    alsoReal: [],
  },
  {
    a: 'NETWORK', b: 'ETIQUETTE', target: 'NETIQUETTE', tier: 'hard',
    clue: 'good manners online',
    cutA: 3, cutB: 7,
    alsoReal: [{ word: 'NEE', cutA: 2, cutB: 1 }, { word: 'NETE', cutA: 2, cutB: 2 }],
  },
  {
    a: 'TELEVISION', b: 'MARATHON', target: 'TELETHON', tier: 'hard',
    clue: 'a long TV fundraiser',
    cutA: 4, cutB: 4,
    alsoReal: [{ word: 'TON', cutA: 1, cutB: 2 }, { word: 'THON', cutA: 1, cutB: 3 }, { word: 'TEN', cutA: 2, cutB: 1 }, { word: 'TELEVISION', cutA: 8, cutB: 2 }],
  },
  {
    a: 'ZEBRA', b: 'DONKEY', target: 'ZONKEY', tier: 'hard',
    clue: 'a hybrid with stripes and very long ears',
    cutA: 1, cutB: 5,
    alsoReal: [],
  },
];
