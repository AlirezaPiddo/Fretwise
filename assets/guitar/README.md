# Guitar recordings

The bundled isolated notes are from FreePats, released under CC0 1.0 Universal. The original license texts are included in each bank folder.

## Classical acoustic

Spanish classical guitar, recorded with a microphone and processed for noise reduction by FreePats.

- [Source and credits](https://github.com/freepats/spanish-classical-guitar/tree/6f4eb1b092acc88f5448cea1a0001bd07b971af8)
- [FreePats instrument page](https://freepats.zenvoid.org/Guitar/acoustic-guitar.html)
- Local files are named by MIDI pitch. The app selects the closest recording and adjusts its playback rate.

## Electric high gain

FSBS distorted electric guitar, bridge pickup, variant 2. The source recordings were processed through an amplifier and effects rack. Fretwise adds a saturation, cabinet-style low-pass and compression stage.

- [Source and credits](https://github.com/freepats/electric-guitar-FSBS-dist2/tree/21261b8bcb02d1cbf52dc02f1b1636df52d4a947)
- [FreePats instrument page](https://freepats.zenvoid.org/ElectricGuitar/distorted-electric-guitar.html)

These are individual recorded notes, not a full physical guitar simulation. Pitch-shifting supplies notes between recordings. No GarageBand assets are bundled.

To restore the pinned files, run `tools/download-guitar-samples.ps1` from PowerShell with internet access. The script verifies each recording against the original Git blob hash.
