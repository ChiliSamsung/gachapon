// Banner config: edit this file to add your own characters and artwork.
//
// - Put image files in the art/ folder (PNG, JPG, WEBP, or GIF).
// - Set `image` to the file's path, e.g. "art/aria.png".
// - Leave `image` empty ("") and a placeholder card is drawn instead.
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
    softStart5: 74, // from this pull on, 5★ chance rises sharply
    hard5: 90,      // a 5★ is guaranteed by this pull
    hard4: 10,      // a 4★ or better is guaranteed every 10 pulls
    featuredChance: 0.5, // chance a 5★ is the featured one (losing guarantees the next)
  },

  items: [
    { name: "Aria of the Dawn", rarity: 5, featured: true, image: "" },
    { name: "Kael the Ironclad", rarity: 5, image: "" },
    { name: "Mira Moonsong",     rarity: 5, image: "" },

    { name: "Pip the Tinkerer",  rarity: 4, image: "" },
    { name: "Sable",             rarity: 4, image: "" },
    { name: "Juniper",           rarity: 4, image: "" },
    { name: "Ryo",               rarity: 4, image: "" },

    { name: "Rusty Sword",       rarity: 3, image: "" },
    { name: "Oak Staff",         rarity: 3, image: "" },
    { name: "Traveler's Bow",    rarity: 3, image: "" },
    { name: "Tin Shield",        rarity: 3, image: "" },
    { name: "Old Lantern",       rarity: 3, image: "" },
  ],
};
