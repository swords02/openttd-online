# Browser audio dependencies

The WASM-only `tinysf` driver uses OpenTTD's existing `MidiFile::LoadSong` for
SMF/MPS decoding, archive access, merged tracks and tempo timing. TinySoundFont
converts those channel events into stereo PCM through `MxSetMusicSource`.
SDL 2.28.4 (the Emscripten 3.1.57 port) sends the existing game mixer to Web Audio.
No MIDI hardware, FluidSynth service, threads or cross-origin isolation is used.

* TinySoundFont: MIT, commit `a3621a19c6504885cd9583e6e26c35bc954fc8ec`.
  Source and license: `src/3rdparty/tinysoundfont/`.
  <https://github.com/schellingb/TinySoundFont>
* TimGM6mb.sf2: GPL v2, Tim Brechbill / David Bolton. Full attribution in
  `TimGM6mb-COPYRIGHT`; GPL text is copied from OpenTTD's COPYING.md on build.
  Taken unchanged from Debian `timgm6mb-soundfont_1.3-5_all.deb`:
  <https://deb.debian.org/debian/pool/main/t/timgm6mb-soundfont/timgm6mb-soundfont_1.3-5_all.deb>
  SHA256: `c5378b62028c920cb11e4803327983fee2f2cdff5dc89c708e39da417e51c854`.
* OpenSFX 1.0.3 and OpenMSX 0.4.2: use supplied baseset archives unchanged.
  Their readmes, attribution and full license texts remain inside each tar.
  OpenSFX uses the licenses specified by its bundled readme (including CC BY-SA
  3.0); OpenMSX includes GPL v2. Do not strip the accompanying notices.

All three audio assets load from relative `audio/` URLs before base-set scanning.
OpenTTD does not discover music sets inside tar archives. The WASM startup path
uses its existing TarScanner/ExtractTar functions, just as the game's content
downloader does, to extract OpenMSX into the virtual baseset directory first.
Each optional download has a 20-second deadline. Failures release startup and
leave a visible status button. OpenTTD's existing auto-selection prefers the
complete non-fallback OpenSFX/OpenMSX sets on fresh profiles. Explicit stored
base sets, volume, playlists, play state and drivers remain under game control.
Fresh-profile game defaults are enabled: `music.playing = true`, music volume
and effects both at 75% (95/127, the nearest representable setting). Startup attempts to resume the output
automatically when browser policy permits. When a gesture is required, the
first click or keypress anywhere in the game unlocks it; no separate music
toggle or developer-tool step is needed. Existing deliberate mute/volume
preferences remain respected.
To undo an old explicitly saved null driver, remove `musicdriver = null` and/or
`sounddriver = null` from your exported configuration (or select a fresh profile).
Do not clear saved games to repair sound settings.

The website's separate HTML Jazz Jukebox was removed at the user's request after
native synthesis and sound output were verified. Its scripts, CSS, markup, MP3
requests and native/website coordination hooks are removed. OpenTTD's own music
window (also titled Jazz Jukebox) and all native controls remain available.

Click the audio button or interact with the page to resume the SDL AudioContext.
Returning to the tab attempts a resume; if the browser requires another gesture,
the button remains available. Native music follows the audio callback clock.

TinySoundFont supports General MIDI notes, instruments, percussion, controllers,
sustain, pitch bend and channel volume. Vendor SysEx, MIDI pressure, reverb and
chorus are not implemented by this adapter. Timbre differs from OS synthesizers.

Build from PowerShell using `./multiplayer/build.ps1 -Jobs 2`. Use `-DeployRoot`
only with an explicit local staging destination; replacements are backed up.
`os/emscripten/production.html` is the preserved production wrapper template;
the script emits its versioned copy as `build/index.html`.

References checked during implementation:
<https://emscripten.org/docs/porting/Audio.html>
<https://github.com/libsdl-org/SDL/blob/release-2.28.4/src/audio/emscripten/SDL_emscriptenaudio.c>
<https://developers.cloudflare.com/pages/platform/limits/> (25 MiB per file).

Publish the corresponding modified OpenTTD source and these notices alongside
binary distribution, following its GPL requirements. The full handoff source ZIP
provides the matching source and included dependencies; compiler caches are not
needed. No public deployment or dedicated-server change is part of this build.
