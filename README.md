[![make.fun competition](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/xuqian193/splice-word-game-20261202/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/xuqian193/splice-word-game-20261202/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

# SPLICE — Weld two words into one

A word game made for the [make.fun](https://make.fun) competition
["Build a Word Game People Want to Play"](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01).
Each round gives you two source words and a clue — the meaning of a
hidden portmanteau. Set a cut point in each word and forge
prefix(word A) + suffix(word B). Weld the right word and it fuses with
a spark; weld a different real word and the forge tells you so; weld
nonsense and it tells you that too.

## How to play

| Input | Action |
| --- | --- |
| Click a letter | Set the cut in that word (just after the letter you click) |
| ← / → | Move the cut in the active word |
| ↑ / ↓ | Switch the active word (A / B) |
| Enter | Forge the welded word |
| M | Mute / unmute |

6 rounds per game, 25 seconds each. Run out of time and the answer is
shown for 0 points. After 2 failed forges a hint appears: the first
letter of the target word.

## Scoring

100 base + 4 per second left + 5 per letter of the target word + 50
for a first-try weld. The end screen shows your total, your best
splice, and every word you welded.

## The words

23 hand-curated pairs, 2 easy + 2 medium + 2 hard drawn per game,
dealt easy → medium → hard from a seeded shuffle, so the same seed
always deals the same six rounds:

- **Easy** — SMOKE+FOG→SMOG, BREAKFAST+LUNCH→BRUNCH,
  MOTOR+HOTEL→MOTEL, SPOON+FORK→SPORK, FAN+MAGAZINE→FANZINE
- **Medium** — CHILL+RELAX→CHILLAX, STAY+VACATION→STAYCATION,
  BROTHER+ROMANCE→BROMANCE, VIDEO+BLOG→VLOG, CAMERA+RECORDER→CAMCORDER,
  GUESS+ESTIMATE→GUESSTIMATE, NET+CITIZEN→NETIZEN, EMOTION+ICON→EMOTICON
- **Hard** — MOCK+DOCUMENTARY→MOCKUMENTARY, GLAMOUR+CAMPING→GLAMPING,
  EDUCATION+ENTERTAINMENT→EDUTAINMENT, DOCUMENTARY+DRAMA→DOCUDRAMA,
  INFORMATION+COMMERCIAL→INFOMERCIAL, TELEVISION+EVANGELIST→TELEVANGELIST,
  ANIMATION+ELECTRONICS→ANIMATRONICS, HANGOVER+ANXIETY→HANGXIETY,
  BRITAIN+EXIT→BREXIT, SPANISH+ENGLISH→SPANGLISH

Twenty-one pairs also hide another real word you can weld by accident —
SOG, BUNCH, BREACH, MOL, SPOOK, FINE, FAE, FANE, CHILAX, STATION, SON,
STAN, BE, VOG, VIG, CORDER, CAR, CARDER, GATE, GUESTIMATE, EON, EN,
EMOTION itself, MY, MOMENTARY, ENTERTAINMENT, DA, DRAMA, INFORMAL,
INFORMATIONAL, TEST, TELEVISIT, AS, ANIONICS, ANIMAS, ANIMATICS,
ANIMATIONS, HAY, BIT, BRIT, BRITT, SH, SPLISH and SPANISH — and the forge
calls those out as "real word, wrong meaning" instead of a plain miss.

## Run it

```sh
node serve.ts          # http://localhost:8080
node --test tests/forge.test.mjs
node tests/smoke.mjs   # live headless-Chrome play test
node shoot.mjs         # regenerate screenshots/ from shots.json
MAKEFUN_OUTPUT_DIR=out node main.ts
```

## How it is built

Plain HTML/CSS/JS, DOM-based, system fonts only, no network, no
images, no audio files — every sound is a WebAudio synth (click tick,
forge clang, success chime, fail buzz). The logic lives in
`game/src/forge.js` with no DOM in it, so the same code runs in node
tests and in the browser. `?seed=N` fixes the rounds;
`?shot=start|play|forge|end&seed=N` stages a screenshot scene.

Total repo size: 404,877 bytes.
