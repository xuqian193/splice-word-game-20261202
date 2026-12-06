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
| Click a letter | Set the cut in that word (just after the letter you click in word A; in word B the cut counts from the end) |
| ← / → | Move the cut in the active word (in word B, Right moves the seam right) |
| ↓ / ↑ | Switch the active word (Down to B, Up to A) |
| Enter / Space | Forge the welded word |
| R | Reset the cuts to the round's defaults |
| ? | Help overlay (pauses the round) |
| M | Mute / unmute |

6 rounds per game — the first round gives 40 seconds, the rest 25 each.
Run out of time and the answer is shown for 0 points. After 2 failed
forges a hint appears: the A cut within one letter; after 3, the B cut
instead; after 4, both ranges. The first round is always
SMOG, the weld the title screen teaches.

## Scoring

100 base + 2 per second left + 5 per letter of the target word + 100
for a first-try weld + 25 more for each first-try weld you have already
made this game (the accuracy bonus: a mid-game miss costs only that
round's bonus, not the whole streak). Time is worth less than accuracy
on purpose: thinking 20 seconds and welding first try beats forging
wrong once and finishing fast. Finding a hidden word pays +10. The
end screen shows your rank title, your total, a shareable six-symbol
grid, achievement badges, the hidden words you found, your
highest-scoring round, and every word you welded.

## The words

35 hand-curated pairs, 2 easy + 2 medium + 2 hard drawn per game,
dealt easy → medium → hard from a seeded shuffle, so the same seed
always deals the same six rounds:

- **Easy** — SMOKE+FOG→SMOG, BREAKFAST+LUNCH→BRUNCH,
  MOTOR+HOTEL→MOTEL, SPOON+FORK→SPORK, FAN+MAGAZINE→FANZINE,
  ELECTRONIC+MAIL→EMAIL, BOAT+HOTEL→BOATEL, GIANT+ENORMOUS→GINORMOUS,
  LION+TIGER→LIGER
- **Medium** — CHILL+RELAX→CHILLAX, STAY+VACATION→STAYCATION,
  BROTHER+ROMANCE→BROMANCE, VIDEO+BLOG→VLOG, CAMERA+RECORDER→CAMCORDER,
  GUESS+ESTIMATE→GUESSTIMATE, NET+CITIZEN→NETIZEN, EMOTION+ICON→EMOTICON,
  FRIEND+ENEMY→FRENEMY, TRAVEL+DIALOGUE→TRAVELOGUE, WEB+BROADCAST→WEBCAST,
  BRO+PROGRAMMER→BROGRAMMER, GLAMOUR+CAMPING→GLAMPING,
  BRITAIN+EXIT→BREXIT, SPANISH+ENGLISH→SPANGLISH
- **Hard** — MOCK+DOCUMENTARY→MOCKUMENTARY,
  EDUCATION+ENTERTAINMENT→EDUTAINMENT, DOCUMENTARY+DRAMA→DOCUDRAMA,
  INFORMATION+COMMERCIAL→INFOMERCIAL, TELEVISION+EVANGELIST→TELEVANGELIST,
  ANIMATION+ELECTRONICS→ANIMATRONICS, HANGOVER+ANXIETY→HANGXIETY,
  AFFLUENCE+INFLUENZA→AFFLUENZA, NETWORK+ETIQUETTE→NETIQUETTE,
  TELEVISION+MARATHON→TELETHON, ZEBRA+DONKEY→ZONKEY

Thirty-one pairs also hide 68 other real words you can weld by accident —
SOG, BUNCH, BREACH, MEL, MOL, SPOOK, FINE, FAE, FANE, EL, ELL, BEL, BOL,
BOTEL, GIANTS, CHILAX, STATION, SON, STAN, BE, VOG, VIG, CORDER, CAR, CARDER,
GATE, GUESTIMATE, EON, EN, EMOTION itself, FRY, TE, TRUE, TRIALOGUE, TRAVE, WET,
WEST, BRR, MY, MOMENTARY, GLAMOURING, ENTERTAINMENT itself, DA, DORAMA,
DRAMA itself, INFORMAL, INFORMATIONAL, TEST, TELEVISIT, AS, ANIS, ANIONICS,
ANIMAS, ANIMATICS, ANIMATIONS, HAY, NEE, NETE, TON, THON, TEN, TELEVISION
itself, BIT, BRIT, BRITT, SH, SPLISH and SPANISH itself — and the forge
calls those out as "real word, wrong meaning" instead of a plain miss.
Every failed forge also shows Wordle-style letter feedback (right
letter right place, right letter wrong place, not in the word) and
tells you how many cuts away you are in total.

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
tests and in the browser. `?seed=N` fixes the screenshot staging (the
`?shot=` scenes); a live game shuffles its rounds from a fresh random
seed each time. `?shot=start|play|forge|end&seed=N` stages a screenshot
scene.

Total repo size: 630,092 bytes.
