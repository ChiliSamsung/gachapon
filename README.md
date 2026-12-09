# Gachapon

A gacha pull simulator that runs in the browser. Send a friend the link and they can play on an iPhone,
Android, or PC. On iPhone, open it in Safari and tap **Share → Add to Home Screen** to make it look and
feel like an app. Progress is saved on each person's own device.

## Features

- ×1 and ×10 pulls with 5★ / 4★ / 3★ rates
- Pity: soft pity from pull 50 (the 5★ chance climbs faster and faster), guaranteed 5★ by 90, guaranteed 4★ every 10
- 50/50 on the featured 5★ (lose it and the next 5★ is guaranteed featured)
- Pull animation: blue sky opens, clouds spiral into a ring in the top left, and a star drops through it.
  Cut to the meteor streaking over the horizon, glowing brighter and shifting blue → purple → gold to
  tease the rarity. It plunges, then streaks down at the camera and fills the screen. The item appears as
  a glowing silhouette for 2 seconds, resolves into its art, stars burst around it, and the name and
  stars ding in on the middle left. All sound is synthesized (🔊 button mutes it).
  Tap during the meteor to jump straight to the final plunge (tap again to go right to the reveal),
  for ×1 and ×10 alike.
- ×10: one shooting-star animation coloured by the best item of the ten, then each item is revealed in
  turn (4★/5★ with a shorter silhouette, 3★ as a framed card) with a 1/10 counter. Tap once to finish a
  reveal, again for the next; **Skip all** jumps ahead, but every 4★/5★ not yet seen still gets the meteor's
  final plunge at the camera (purple, or purple → gold) and its reveal, one tap at a time, before the results grid.
- Main screen: a tappable stack of the rate-up 5★ cards (tap to swap). Each stays a mystery
  (silhouette, drifting smudges, "???") until pulled, then shows the full portrait
- Results fly into the Collection tab; new items are highlighted
- Debug menu: hold the banner title for 2 seconds to replay the pull for any item, or a sample ×10
  (nothing is spent or saved)
- Preview a rarity's animation without spending currency: open the page with `#test5`, `#test4`, `#test3`, or `#test10` for a sample ×10
- Tap the ✦ currency pill for +1000 any time; daily claim; reset (bottom of Collection)

## Adding your artwork

1. Put image files in `art/` (PNG or WEBP). Cut-outs on a transparent background look best: the reveal
   shows the art's outline as a glowing silhouette before it resolves.
2. Edit `banner.js`: set each item's `image` to `"art/your-file.webp"`, rename items, change rarities,
   and set `featured: true` on the rate-up 5★.
3. Edge-to-edge art (a texture, a scene with no transparent background) gets `fit: "cover"`: it fills a
   framed card cropped to the centre and skips the silhouette.
4. Items with no image get a drawn placeholder.

## Running locally

Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
```

then visit http://localhost:8000.

## Sharing with GitHub Pages

Push this repo to GitHub, then in the repo's **Settings → Pages** choose "Deploy from a branch",
branch `main`, folder `/ (root)`. The site appears at `https://<username>.github.io/gachapon/`.
