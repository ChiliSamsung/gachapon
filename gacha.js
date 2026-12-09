// Pull engine: rates, pity, and the 50/50 featured guarantee.
// Pure logic, no DOM. State is a plain object so it can be saved to localStorage.

(function () {
  function newState(banner) {
    return {
      currency: banner.startingCurrency,
      pity5: 0,          // pulls since last 5★
      pity4: 0,          // pulls since last 4★ or better
      guaranteed: false, // lost the last 50/50, so next 5★ is featured
      totalPulls: 0,
      owned: {},         // item name -> count
      history: [],       // newest first: { name, rarity, at }
      lastDaily: null,   // "YYYY-MM-DD"
    };
  }

  function chance5(banner, pullNumber) {
    const { rates, pity } = banner;
    if (pullNumber >= pity.hard5) return 1;
    if (pullNumber < pity.softStart5) return rates[5];
    // Soft pity: from softStart5 the chance climbs on an accelerating curve, a nudge at
    // first and steeper the closer it gets, reaching 100% at hard pity.
    // softCurve 1 = straight line; higher = gentler start, steeper finish.
    const t = (pullNumber - pity.softStart5 + 1) / (pity.hard5 - pity.softStart5 + 1);
    return rates[5] + (1 - rates[5]) * Math.pow(t, pity.softCurve || 1);
  }

  function pick(list, rng) {
    return list[Math.floor(rng() * list.length)];
  }

  function pullOne(banner, state, rng = Math.random) {
    const n5 = state.pity5 + 1;
    const n4 = state.pity4 + 1;
    let rarity;

    // Hidden kindness, not shown in the advertised rates: once the player owns some
    // of the 5★s but not all, the next 5★ is always one they're missing. To keep that
    // second one from coming too easily, no 5★ can drop until more than
    // pity.minGapToNext5 pulls have passed since the last one.
    const fives = banner.items.filter((i) => i.rarity === 5);
    const missing = fives.filter((i) => !state.owned[i.name]);
    const partial = missing.length > 0 && missing.length < fives.length;
    const blocked = partial && n5 <= (banner.pity.minGapToNext5 || 0);

    if (!blocked && rng() < chance5(banner, n5)) rarity = 5;
    else if (n4 >= banner.pity.hard4 || rng() < banner.rates[4]) rarity = 4;
    else rarity = 3;

    const pool = banner.items.filter((i) => i.rarity === rarity);
    let item;
    if (rarity === 5 && partial) {
      item = pick(missing, rng);
      state.guaranteed = false;
      state.pity5 = 0;
      state.pity4 = 0;
    } else if (rarity === 5) {
      const featured = pool.filter((i) => i.featured);
      const standard = pool.filter((i) => !i.featured);
      const winFeatured =
        featured.length > 0 &&
        (state.guaranteed || standard.length === 0 || rng() < banner.pity.featuredChance);
      item = winFeatured ? pick(featured, rng) : pick(standard, rng);
      state.guaranteed = featured.length > 0 && !winFeatured;
      state.pity5 = 0;
      state.pity4 = 0;
    } else if (rarity === 4) {
      item = pick(pool, rng);
      state.pity5 = n5;
      state.pity4 = 0;
    } else {
      item = pick(pool, rng);
      state.pity5 = n5;
      state.pity4 = n4;
    }

    state.totalPulls += 1;
    state.owned[item.name] = (state.owned[item.name] || 0) + 1;
    state.history.unshift({ name: item.name, rarity: item.rarity, at: Date.now() });
    if (state.history.length > 500) state.history.length = 500;
    return item;
  }

  function pull(banner, state, count, rng) {
    const cost = banner.pullCost * count;
    if (state.currency < cost) return null;
    state.currency -= cost;
    const results = [];
    for (let i = 0; i < count; i++) results.push(pullOne(banner, state, rng));
    return results;
  }

  window.Gacha = { newState, pull, pullOne, chance5 };
})();
