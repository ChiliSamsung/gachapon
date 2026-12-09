// UI: banner screen, the pull reveal sequence, collection, and history.

(function () {
  const B = window.BANNER;
  const G = window.Gacha;
  const SAVE_KEY = "gachapon:" + B.name;
  const RARITY_COLOR = { 3: "#5a8dee", 4: "#b06cf0", 5: "#f5b942" };
  const $ = (id) => document.getElementById(id);

  // ---------- State ----------
  let state = load();
  let freshNames = new Set(); // obtained in the last pull, highlighted in Collection

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (saved && typeof saved.currency === "number") return saved;
    } catch (_) {}
    return G.newState(B);
  }
  function save() {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  }
  function today() {
    return new Date().toISOString().slice(0, 10);
  }

  // ---------- Cards ----------
  function initials(name) {
    return name.split(/\s+/).filter((w) => /^[A-Za-z]/.test(w)).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  }
  function placeholder(item) {
    const p = document.createElement("div");
    p.className = "placeholder";
    p.textContent = initials(item.name);
    return p;
  }
  function cardEl(item, opts = {}) {
    const c = document.createElement("div");
    c.className = "card r" + item.rarity;
    if (item.image) {
      const img = document.createElement("img");
      img.src = item.image;
      img.alt = item.name;
      img.draggable = false;
      img.onerror = () => img.replaceWith(placeholder(item));
      c.appendChild(img);
    } else {
      c.appendChild(placeholder(item));
    }
    if (opts.info !== false) {
      const info = document.createElement("div");
      info.className = "info";
      info.innerHTML = '<span class="stars">' + "★".repeat(item.rarity) + "</span>";
      info.appendChild(document.createTextNode(item.name));
      c.appendChild(info);
    }
    if (opts.count > 1) {
      const n = document.createElement("span");
      n.className = "count";
      n.textContent = "×" + opts.count;
      c.appendChild(n);
    }
    if (opts.isNew) {
      const n = document.createElement("span");
      n.className = "new";
      n.textContent = "NEW";
      c.appendChild(n);
    }
    return c;
  }

  // ---------- Main screen ----------
  function render() {
    $("banner-name").textContent = B.name;
    document.title = B.name;
    $("currency").textContent = state.currency.toLocaleString();
    $("pity5").textContent = state.pity5;
    $("pity4").textContent = state.pity4;
    $("hard5").textContent = B.pity.hard5;
    $("hard4").textContent = B.pity.hard4;
    $("guarantee").hidden = !state.guaranteed;
    $("cost1").textContent = "✦ " + B.pullCost;
    $("cost10").textContent = "✦ " + B.pullCost * 10;
    $("pull1").disabled = state.currency < B.pullCost;
    $("pull10").disabled = state.currency < B.pullCost * 10;
    const claimed = state.lastDaily === today();
    $("daily").disabled = claimed;
    $("daily").textContent = claimed ? "Daily claimed — come back tomorrow" : "Claim daily +" + B.dailyBonus + " ✦";
    renderCollection();
    renderHistory();
  }

  function renderBannerArt() {
    const featured = B.items.find((i) => i.featured) || B.items.find((i) => i.rarity === 5) || B.items[0];
    const art = $("banner-art");
    art.innerHTML = "";
    art.appendChild(cardEl(featured));
    if (featured.featured) {
      const tag = document.createElement("span");
      tag.className = "rateup";
      tag.textContent = "RATE UP";
      art.appendChild(tag);
    }
    $("rates").textContent =
      `5★ ${(B.rates[5] * 100).toFixed(1)}% · 4★ ${(B.rates[4] * 100).toFixed(1)}% · ` +
      `5★ guaranteed by pull ${B.pity.hard5} · 4★ every ${B.pity.hard4}`;
  }

  function renderCollection() {
    const grid = $("collection");
    grid.innerHTML = "";
    const sorted = [...B.items].sort((a, b) => b.rarity - a.rarity);
    let have = 0;
    for (const item of sorted) {
      const count = state.owned[item.name] || 0;
      if (count) have++;
      const c = cardEl(item, { count });
      if (!count) c.classList.add("locked");
      if (freshNames.has(item.name)) c.classList.add("fresh");
      grid.appendChild(c);
    }
    $("collection-summary").textContent = `${have} / ${B.items.length} collected`;
  }

  function renderHistory() {
    const list = $("history");
    list.innerHTML = "";
    for (const h of state.history.slice(0, 100)) {
      const li = document.createElement("li");
      const name = document.createElement("span");
      name.className = "r" + h.rarity;
      name.textContent = "★".repeat(h.rarity) + " " + h.name;
      const t = document.createElement("time");
      t.textContent = new Date(h.at).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
      li.append(name, t);
      list.appendChild(li);
    }
    const fives = state.history.filter((h) => h.rarity === 5).length;
    $("history-summary").textContent = `${state.totalPulls} total pulls · ${fives} five-stars (last 500 shown in stats)`;
  }

  function showTab(name) {
    document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("active", t.id === "tab-" + name));
    document.querySelectorAll(".tabs button").forEach((b) => b.classList.toggle("active", b.dataset.tab === name));
    if (name === "collection") {
      $("tab-badge").hidden = true;
      renderCollection();
      freshNames = new Set(); // highlight plays once
    }
  }

  // ---------- Particles ----------
  const fx = $("fx");
  const ctx = fx.getContext("2d");
  let particles = [];
  let fxRunning = false;

  function sizeCanvas() {
    const dpr = window.devicePixelRatio || 1;
    fx.width = innerWidth * dpr;
    fx.height = innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function burst(color, count, x = innerWidth / 2, y = innerHeight * 0.45) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 2 + Math.random() * 9;
      particles.push({
        x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 2,
        life: 1, decay: 0.008 + Math.random() * 0.015,
        size: 1.5 + Math.random() * 3.5, color: Math.random() < 0.25 ? "#ffffff" : color,
      });
    }
    if (!fxRunning) { fxRunning = true; requestAnimationFrame(tick); }
  }
  function tick() {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    particles = particles.filter((p) => p.life > 0);
    for (const p of particles) {
      p.x += p.vx; p.y += p.vy;
      p.vx *= 0.97; p.vy = p.vy * 0.97 + 0.12;
      p.life -= p.decay;
      ctx.globalAlpha = Math.max(p.life, 0);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (particles.length) requestAnimationFrame(tick);
    else fxRunning = false;
  }

  function flash(color) {
    const f = $("flash");
    f.style.background = color;
    restartAnim(f, "go");
  }
  function replay(el) {
    el.style.animation = "none";
    void el.offsetWidth;
    el.style.animation = "";
  }
  function restartAnim(el, cls) {
    el.classList.remove(cls);
    void el.offsetWidth; // force reflow so the animation restarts
    el.classList.add(cls);
  }

  // ---------- Reveal sequence ----------
  const overlay = $("reveal");
  let tapResolve = null;
  let skipAll = false;

  overlay.addEventListener("click", () => { if (tapResolve) tapResolve(true); });
  $("skip").addEventListener("click", (e) => {
    e.stopPropagation();
    skipAll = true;
    if (tapResolve) tapResolve(true);
  });

  // Resolves after ms, or early (with true) if the player taps.
  function wait(ms) {
    return new Promise((resolve) => {
      const t = setTimeout(() => { tapResolve = null; resolve(false); }, ms);
      tapResolve = (v) => { clearTimeout(t); tapResolve = null; resolve(v); };
    });
  }
  function waitTap() {
    return new Promise((resolve) => { tapResolve = (v) => { tapResolve = null; resolve(v); }; });
  }
  function stage(name) {
    document.querySelectorAll(".stage").forEach((s) => s.classList.toggle("show", s.id === "stage-" + name));
  }

  async function playCapsule(best) {
    stage("capsule");
    const cap = $("capsule");
    cap.className = "capsule";
    cap.style.setProperty("--cap", RARITY_COLOR[3]);
    void cap.offsetWidth;
    cap.classList.add("drop");
    if (await wait(650)) return;

    cap.classList.remove("drop");
    restartAnim(cap, "wobble");
    // Tease: the capsule shifts color mid-wobble if the pull is good.
    if (best >= 4) {
      if (await wait(380)) return;
      cap.style.setProperty("--cap", RARITY_COLOR[4]);
    }
    if (best === 5) {
      if (await wait(300)) return;
      cap.style.setProperty("--cap", RARITY_COLOR[5]);
    }
    if (await wait(best === 5 ? 320 : best === 4 ? 620 : 1000)) return;

    cap.classList.remove("wobble");
    cap.classList.add("open");
    const rays = $("rays");
    rays.style.setProperty("--ray", RARITY_COLOR[best]);
    restartAnim(rays, "go");
    flash(RARITY_COLOR[best]);
    burst(RARITY_COLOR[best], best === 5 ? 160 : best === 4 ? 90 : 45);
    await wait(850);
  }

  function showItem(item, index, total, isNew) {
    stage("card");
    const color = RARITY_COLOR[item.rarity];
    $("stage-card").style.setProperty("--glow", color);

    const sc = $("showcase");
    sc.innerHTML = "";
    sc.appendChild(cardEl(item, { info: false }));
    restartAnim(sc, "enter");

    const stars = $("sc-stars");
    stars.innerHTML = "";
    for (let i = 0; i < item.rarity; i++) {
      const s = document.createElement("span");
      s.textContent = "★";
      s.style.animationDelay = 0.35 + i * 0.1 + "s";
      stars.appendChild(s);
    }
    const name = $("sc-name");
    name.textContent = item.name;
    replay(name);
    const nb = $("sc-new");
    nb.hidden = !isNew;
    nb.style.display = isNew ? "inline-block" : "none";
    if (isNew) replay(nb);
    $("sc-counter").textContent = total > 1 ? `${index + 1} / ${total} · tap to continue` : "tap to continue";

    if (item.rarity >= 4) {
      flash(color);
      burst(color, item.rarity === 5 ? 120 : 50, innerWidth / 2, innerHeight * 0.4);
    }
  }

  async function showSummary(results, newFlags) {
    stage("summary");
    const grid = $("summary-grid");
    grid.innerHTML = "";
    grid.classList.toggle("one", results.length === 1);
    const order = results.map((item, i) => ({ item, isNew: newFlags[i] }))
      .sort((a, b) => b.item.rarity - a.item.rarity);
    order.forEach(({ item, isNew }, i) => {
      const c = cardEl(item, { isNew });
      c.style.animationDelay = i * 0.06 + "s";
      grid.appendChild(c);
    });
    await new Promise((resolve) => {
      $("summary-done").onclick = (e) => { e.stopPropagation(); resolve(); };
    });
  }

  // Cards swoop down into the Collection tab, then the tab pulses.
  async function flyToCollection() {
    const target = $("collection-tab").getBoundingClientRect();
    const tx = target.left + target.width / 2;
    const ty = target.top + target.height / 2;
    const cards = [...$("summary-grid").children];
    overlay.classList.add("fading");

    const anims = cards.map((card, i) => {
      const r = card.getBoundingClientRect();
      const clone = card.cloneNode(true);
      clone.classList.add("flyer");
      Object.assign(clone.style, {
        left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px",
        opacity: 1, animation: "none",
      });
      document.body.appendChild(clone);
      card.style.visibility = "hidden";
      const dx = tx - (r.left + r.width / 2);
      const dy = ty - (r.top + r.height / 2);
      const a = clone.animate(
        [
          { transform: "translate(0,0) scale(1)", opacity: 1 },
          { transform: `translate(${dx * 0.3}px, ${dy * 0.15 - 40}px) scale(0.8)`, opacity: 1, offset: 0.35 },
          { transform: `translate(${dx}px, ${dy}px) scale(0.12)`, opacity: 0.2 },
        ],
        { duration: 750, delay: i * 45, easing: "cubic-bezier(.55,0,.75,.9)", fill: "forwards" }
      );
      return a.finished.then(() => clone.remove());
    });
    await Promise.all(anims);
  }

  async function doPull(count) {
    const ownedBefore = { ...state.owned };
    const results = G.pull(B, state, count);
    if (!results) return;
    save();

    const seen = new Set();
    const newFlags = results.map((item) => {
      const isNew = !ownedBefore[item.name] && !seen.has(item.name);
      seen.add(item.name);
      return isNew;
    });
    freshNames = new Set(results.map((r) => r.name));
    const best = Math.max(...results.map((r) => r.rarity));

    skipAll = false;
    overlay.classList.remove("fading");
    overlay.hidden = false;
    $("skip").hidden = false;
    sizeCanvas();

    await playCapsule(best);
    for (let i = 0; i < results.length && !skipAll; i++) {
      showItem(results[i], i, results.length, newFlags[i]);
      await wait(250); // ignore accidental double taps
      if (!skipAll) await waitTap();
    }
    $("skip").hidden = true;
    await showSummary(results, newFlags);
    render();
    await flyToCollection();

    overlay.hidden = true;
    particles = [];
    render();
    const newCount = newFlags.filter(Boolean).length;
    const badge = $("tab-badge");
    badge.textContent = newCount ? "+" + newCount : "+" + results.length;
    badge.hidden = false;
    restartAnim($("collection-tab"), "pulse");
  }

  // ---------- Wiring ----------
  $("pull1").onclick = () => doPull(1);
  $("pull10").onclick = () => doPull(10);
  $("daily").onclick = () => {
    if (state.lastDaily === today()) return;
    state.lastDaily = today();
    state.currency += B.dailyBonus;
    save();
    render();
  };
  $("reset").onclick = () => {
    if (!confirm("Reset all pulls, currency, and your collection?")) return;
    state = G.newState(B);
    save();
    render();
  };
  document.querySelectorAll(".tabs button").forEach((b) => (b.onclick = () => showTab(b.dataset.tab)));
  addEventListener("resize", () => { if (!overlay.hidden) sizeCanvas(); });

  renderBannerArt();
  render();
})();
