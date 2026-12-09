# Custom Game Assets Drop-In Folder

Drop free CC0 / indie sprites and audio files here to override the built-in retro pixel Canvas art and Web Audio synth sounds.

## 1. Custom SFX (`/public/assets/sfx/`)
Drop `.mp3` or `.wav` files (e.g., from Mixkit or Kenney Interface Sounds) into `/public/assets/sfx/` and map them in `manifest.json`:

```json
{
  "stamp": "stamp.mp3",
  "paper": "paper.mp3",
  "jump": "jump.mp3",
  "collect": "collect.mp3",
  "error": "error.mp3",
  "win": "win.mp3"
}
```

## 2. Custom Audit Run Sprites (`/public/assets/audit-run/`)
Drop `.png` sprites (e.g., from Kenney Pixel Platformer or itch.io) into `/public/assets/audit-run/` and map them in `manifest.json`:

```json
{
  "playerRun": "player-run.png",
  "playerDuck": "player-duck.png",
  "bribe": "bribe.png",
  "tender": "tender.png",
  "shady": "shady.png",
  "truth": "truth.png",
  "star": "star.png"
}
```

Any omitted key automatically uses the built-in Canvas pixel art or Web Audio synth fallback!
