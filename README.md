# Gachapon

A gacha pull simulator that runs in the browser. Send a friend the link and they can play on an iPhone,
Android, or PC. On iPhone, open it in Safari and tap **Share → Add to Home Screen** to make it look and
feel like an app. Progress is saved on each person's own device.

## Features

- Single and ×10 pulls with 5★ / 4★ / 3★ rates
- Pity: soft pity from pull 74, guaranteed 5★ by 90, guaranteed 4★ every 10
- 50/50 on the featured 5★ (lose it and the next 5★ is guaranteed featured)
- Pull animation: a capsule drops, wobbles, shifts color to tease rarity, and bursts open
- Each result slides and fades in with its artwork, then a results grid
- Results fly into the Collection tab; new items are highlighted
- Daily currency claim, pull history, reset

## Adding your artwork

1. Put image files in `art/` (PNG/JPG/WEBP; portrait 3:4, e.g. 900×1200, looks best).
2. Edit `banner.js`: set each item's `image` to `"art/your-file.png"`, rename items, change rarities,
   and set `featured: true` on the rate-up 5★.
3. Items with no image get a placeholder card.

## Running locally

Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
```

then visit http://localhost:8000.

## Sharing with GitHub Pages

Push this repo to GitHub, then in the repo's **Settings → Pages** choose "Deploy from a branch",
branch `main`, folder `/ (root)`. The site appears at `https://<username>.github.io/gachapon/`.
