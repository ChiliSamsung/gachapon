// Banner config: edit this file to add your own characters and artwork.
//
// - Put image files in the art/ folder (PNG, JPG, WEBP, or GIF).
// - Set `image` to the file's path, e.g. "art/aria.png".
// - Leave `image` empty ("") and a placeholder card is drawn instead.
// - Cut-out art (transparent PNG/WEBP) looks best: the reveal shows its outline as a silhouette.
// - `rarity` is 3, 4, or 5 (stars).
// - Set `featured: true` on a 5★ to make it the rate-up character.

window.BANNER = {
  name: "Starfall Wish",
  currencyName: "Stardust",
  startingCurrency: 1600,   // 1 pull = 160, so this is 10 pulls
  pullCost: 160,
  dailyBonus: 1600,         // tap "Claim daily" once a day for more pulls

  rates: {
    5: 0.006,   // 0.6% base chance for a 5★
    4: 0.051,   // 5.1% base chance for a 4★
  },
  pity: {
    softStart5: 50, // from this pull on, the 5★ chance starts climbing...
    softCurve: 2,   // ...slowly at first, then faster and faster (1 = straight line)
    hard5: 90,      // a 5★ is guaranteed by this pull
    hard4: 10,      // a 4★ or better is guaranteed every 10 pulls
    featuredChance: 0.5, // chance a 5★ is the featured one (losing guarantees the next)
    // Hidden (not shown in the rates): after the first 5★, the next one is always a
    // 5★ the player is still missing, and it can't drop within this many pulls.
    minGapToNext5: 30,
  },

  // fit: leave out for cut-out art with a transparent background (shown whole,
  // revealed as a glowing silhouette). Use fit: "cover" for edge-to-edge art like
  // textures: it fills a framed card, cropped to the centre, with no silhouette.
  items: [
    { name: "Ivy Verdanthe, Stonebinder",  rarity: 5, featured: true, image: "art/ivy-wall.webp" },
    { name: "Venus Dionaea, Lurebloom",    rarity: 5, featured: true, image: "art/flytrap-ledge.webp" },

    { name: "Little Ivy",                  rarity: 4, image: "art/chibi-ivy.webp" },
    { name: "Little Venus",                rarity: 4, image: "art/chibi-flytrap.webp" },
    { name: "Wren Ashby, Wanderer",        rarity: 4, image: "art/green-tee.webp" },

    { name: "Dangling Urn",                rarity: 3, image: "art/hanging-pot.webp" },
    { name: "Obsidian Haulsteed",          rarity: 3, image: "art/black-truck.webp" },
    { name: "Slumberforge",                rarity: 3, image: "art/quiet-bed.webp" },
    { name: "Downbeat Rune",               rarity: 3, image: "art/stone-arrow.webp" },
    { name: "Ivy Bricks",                  rarity: 3, image: "art/ivy-bricks.webp", fit: "cover" },
    { name: "Duskstone",                   rarity: 3, image: "art/dark-tiles.webp", fit: "cover" },
    { name: "Dark Pillar",                 rarity: 3, image: "art/dark-pillar.webp", fit: "cover" },
  ],
};
