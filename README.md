# Monster Mau

A colourful 3D card game for small children, for one to four players on one tablet: four little monsters sit around a table in a crystal cave and try to get rid of their cards. Put down a card with the same colour or the same number as the one in the middle; whoever runs out of cards first wins.

**Play:** https://johnnyffm.github.io/monster-mau/

It can be installed as an app from the browser menu ("Install" / "Add to Home Screen") and then runs fullscreen and offline.

- Numbers 1 to 7 in four colours; every colour also has its own sign (heart, star, leaf, drop), so the colours can be told apart without seeing colour
- Two levels: **Numbers only** (numbers and rainbow cards) and **With action cards** (take two, miss a turn, the other way round)
- Every monster is a child, the computer, or not playing. Children's cards lie open in front of them, so two to four children can share one tablet without passing it around
- Cards that fit stand out, a card that does not fit is simply refused, and when nothing fits the pile to draw from lights up (the help can be switched off)
- The ring of arrows in the middle shows which way play goes and glows in the colour that is asked for
- English and German, with spoken lines, so no reading is needed

Settings for parents (hold the small gear on the title screen for three seconds): five or seven cards to start, how well the computer plays, seating, help, sound, music, voice, language.

## Development

- `src/` holds the game: `index.html`, `style.css` and the scripts, which are joined in file-name order.
- `node build.js` writes the installable version into `docs/`, which GitHub Pages serves, and raises the version number (`--keep` leaves it).
- `node test-rules.js` checks the rules without a browser and plays a few thousand computer games to the end.
- Spoken lines: `node voice-lines.js`, then `python make-voice.py` (needs `pip install edge-tts`), then build. The voices are trial voices and need replacing before any paid release.
- Icons: `node make-icons.js` photographs the game itself (`docs/index.html#icon`), then build again.
- `index.html#play` starts a game at once.

## Copyright

© 2026 JohnnyFFM. All rights reserved.

The source is public so the game can be hosted here. No licence is granted to copy, modify or redistribute the code, the name, the characters or the artwork.

Third-party: [three.js](https://threejs.org) r128 (MIT licence), bundled as `docs/three.min.js`. The music is our own and is synthesised in the browser.
