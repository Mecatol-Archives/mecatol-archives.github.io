# Mecatol Archives

An unofficial, non-commercial fan reference for Twilight Imperium 4: <https://mecatol-archives.github.io>

Every faction, category, card and rule is its own finished page. Search, homebrew, Compare factions, My table and the tier maker work on top of these pages and load `data.json` only when they are used. The battle calculator plays every fight many times in the browser; its rules are in `BTL` in `src/app.html`.

## What is where

| | |
|---|---|
| `src/app.html` | the whole program: look, search, homebrew, compare, tier maker, battle calculator |
| `src/ssg.js`, `src/head.js` | connect the finished pages to the program |
| `src/build.py`, `src/hook.js` | draw every page and write it into this folder |
| `src/slugs.json` | the address of each card, so that links keep working |
| `src/sw.js` | offline use |
| `src/single.py` | writes the version with everything in one page |
| `data.json` | all cards, factions and rules |
| `p/`, `ic/`, `img/`, `fonts/` | card pictures, icons, other pictures, fonts |
| `app.v….css`, `app.v….js`, `head.v….js` | built look and program of this version and the one before |
| all other folders | built pages, not edited by hand |

## Changing something

1. Edit the files in `src/` or `data.json`.
2. Raise the number in `src/version.json`.
3. Run `python3 src/build.py` (needs `pip install pillow playwright` and `playwright install chromium`).
4. Commit everything.

Credits and sources are at the bottom of every page.
