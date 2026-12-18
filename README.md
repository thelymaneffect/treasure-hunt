# Lyman Learning: Treasure Hunt — History and Math Game

A free game for kids. Pick a place on the world map, use math to pay for the trip, hunt for the treasure, then read what really happened there. No ads, no accounts, and it plays offline.

## How it fits together

- `data/hunts.js` — the historical hunts: place, year, rhyme, opening story, and the real story
- `data/crystals.js` — every mineral, and the crystal hunts
- `data/photos.js` and `photos/` — the real photos, with captions and credits
- `js/main.js` — the screens, money, and the order things happen in
- `js/math.js` — the math boxes, number tiles and step-by-step hints
- `js/hide.js` — the 15 full hidden-picture scenes for I Spy, and how treasures are drawn into them
- `js/pile.js` and `data/chests.js` — the stuffed chest, crate and rock box pictures, and their rhymes
- `data/words.js` and `js/words.js` — hard words: how to say them, the blue links, and the voice
- `js/tap.js` — makes taps dependable on every tablet (Amazon Fire too)
- `js/hunt.js` — the hunts: I Spy, dig, trail, gold pan, geodes, crystal lab
- `js/art.js` — all the drawn objects and scenes
- `js/sound.js` — read-aloud and sound effects
- `js/config.js` — support links and the game-request form

## After changing anything

Change `VERSION` in `tools/make-offline-list.cjs`, then run:

    node tools/make-offline-list.cjs

Installed copies of the game only download updates when that version name changes.

Created by The Lyman Effect, LLC. Photos belong to their photographers; see "Photo credits" in the game.
