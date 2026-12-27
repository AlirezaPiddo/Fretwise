# Fretwise Guitar Studio

[Open the live studio](https://alirezapiddo.github.io/Fretwise/) · [Illustrated learning guide](https://alirezapiddo.github.io/Fretwise/about.html)

An offline-friendly guitar learning app for exploring chord shapes, mapping scales and practicing chord changes. Built with plain HTML, CSS and JavaScript.

![Chord diagram reading guide](docs/chord-guide.svg)

## Open the app

Open [index.html](index.html) in a modern browser after downloading the repository. No installation or build step is required. Audio starts when you press a playback button.

## Explore the studio

### Chord library

Browse 300 root and chord-type combinations across 12 chromatic roots and 25 chord qualities. Select a position, hear the chord, read the suggested fingering and save favorites locally. Generated shapes are compact voicings in standard E A D G B E tuning.

### Scales and harmony

![C major fretboard guide](docs/scale-guide.svg)

Select a root and scale to see its notes across the first 12 frets. Seven-note scales include harmonized triads. Compatible chord colors are also listed.

### Progression studio and practice

![Four-chord practice guide](docs/progression-guide.svg)

Transpose seven progression patterns, explore related song recommendations and open the practice room. Set the tempo and start the loop to follow the highlighted bars. Song suggestions describe similar harmonic patterns and may differ from recordings in key, voicing or arrangement.

## Project files

- `index.html` — app entry point
- `style.css` — responsive styling
- `app.js` — chord generation, scale maps, practice controls and Web Audio playback
- `about.html` — illustrated introduction and learning guide
- `docs/` — original SVG teaching illustrations

## Development

Edit the three app files and reload the page. For a local web server, run `python -m http.server 8000` from the repository folder and visit `http://localhost:8000`.

For a public website, GitHub Pages can serve the repository's `main` branch from its root directory.

## Notes

The app uses synthesized chord tones for ear training. Fingering suggestions are starting points and may need adjustment to fit your hand. Favorites are saved in the browser's local storage.
