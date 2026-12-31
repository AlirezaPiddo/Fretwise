# Fretwise Guitar Studio

**A browser-based guitar learning studio for chords, scales, progressions, tuning and ear training.**

[Open the live studio](https://alirezapiddo.github.io/Fretwise/) · [Illustrated learning guide](https://alirezapiddo.github.io/Fretwise/about.html) · [Source code](https://github.com/AlirezaPiddo/Fretwise)

Published on GitHub Pages. The deployment workflow runs on updates to `main`.

![Fretwise overview showing the three instrument sounds](docs/studio-update.svg)

## What's new

- **Guitar tuner** — use the microphone for live pitch and cents feedback, or play string references in the selected synth, acoustic or electric sound. Choose Standard, Drop D, D Standard, Open G, Drop C, Drop C# or Drop D#, and adjust A4 calibration. Microphone audio stays on the device.

- **Three instrument sounds** — choose a simple synth, sampled nylon-string classical guitar, or high-gain electric guitar. Use **Test** beside the Sound selector to audition each one.
- **World scales** — explore 12 studies covering Japanese, Ryukyuan, Chinese, Arabic, Indian, medieval European, flamenco and Javanese traditions. Each study includes artwork, a fretboard, listening, guitar harmonies and background links.
- **Settings** — choose a persistent app theme, master volume, mute, scale speed, repeat behavior, practice tempo and fretboard labels.
- **Scale playback** — listen up to the octave and back to the root. Repeating is enabled by default and can be turned off in Settings.

The sound selection applies throughout the studio, including chord auditions, world-scale playback, drones and practice loops. Guitar modes use recorded CC0 notes, pitch-shifted between sample positions. The electric mode adds saturation, a cabinet-style filter and compression.

## Explore the studio

### Guitar tuner

Open **Tuner**, choose a tuning, then select **Start microphone** and allow access. Pluck one string at a time. Automatic mode picks the nearest target string, or you can select a string manually. The animated needle shows cents relative to the selected target, with zero at the center. The last reading remains visible as the string fades. Reference tones work without microphone access. Microphone input requires HTTPS or localhost and stops when you leave the tuner.

### Chord library

![How to read a chord diagram](docs/chord-guide.svg)

Browse 300 root and chord-quality combinations with compact voicings, fingering suggestions, playback and saved favorites. Standard tuning is E A D G B E.

### World scales

![Illustrations for Japanese In, Maqam Rast and Medieval Dorian](docs/world-studies.svg)

Choose a study to explore its pitch map, source notes and optional guitar chord adaptations. Study artwork changes independently of the app theme.

### Scales and harmony

![C major fretboard guide](docs/scale-guide.svg)

Map scales across the fretboard and explore compatible chords. World studies include approximate microtonal bends where appropriate. Guitar harmonizations are optional adaptations, and traditional tuning and melodic practice can vary.

### Progressions and practice

![Four-chord practice guide](docs/progression-guide.svg)

Transpose seven patterns, explore related song suggestions and practice with a timed, highlighted chord loop. Song suggestions describe similar harmonic ideas and may differ from recordings in key or arrangement.

## Run locally

Install Node.js, then run from the project folder.

```sh
npm start
```

Open `http://127.0.0.1:8000/`. No dependency installation is needed. The app also runs on GitHub Pages.

Serve the files over HTTP to load the guitar recordings. Opening `index.html` directly may block sample loading. If recordings cannot load, the app displays a notice and falls back to synth.

Run the regression tests with `npm test`.

## Sound credits

The acoustic and electric recordings are from FreePats under CC0 1.0. See [sample sources and licenses](assets/guitar/README.md) for credits, pinned revisions and the sample download script. No GarageBand recordings are bundled.

## Project layout

- `index.html`, `app.js`, `style.css` — studio interface and core learning tools
- `world.js`, `world.css` — world-scale studies
- `instruments.js`, `instruments.css`, `assets/guitar/` — sample playback and instrument banks
- `tuner-core.js`, `tuner.js`, `tuner.css` — pitch detection, tuning presets and animated tuner
- `settings.js`, `settings.css` — persistent preferences
- `about.html`, `docs/` — illustrated guides
- `tools/`, `tests/` — local server, sample restoration and regression tests
