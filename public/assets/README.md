# GHOST AIM assets

All target silhouettes, crosshairs, trails, hit markers, broadcast panels, timing
rows, charts and transitions are original procedural Phaser Graphics artwork.
No team marks, copied game art, images, icons or external textures are used.

## Bundled font

- Barlow Condensed Bold, unmodified: `fonts/BarlowCondensed-Bold.ttf`.
- Copyright 2017 The Barlow Project Authors.
- SIL Open Font License 1.1; complete license: `fonts/OFL.txt`.
- Source: https://github.com/google/fonts/tree/main/ofl/barlowcondensed
- Loaded locally before Phaser starts; no runtime font CDN.

The font retains its OFL license. Original procedural artwork is covered by the
repository MIT license. The drill screen uses no audio files or sound packs.

The ghost trail is bounded at 30 samples and hit markers at 24. Arena geometry is
static; dynamic target/crosshair effects use a single Graphics object per frame.
