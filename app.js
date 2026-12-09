// UI: banner screen, the pull reveal sequence and collection.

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
    c.className = "card r" + item.rarity + (item.image && item.fit !== "cover" ? " cutout" : "");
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
    $("pull1").disabled = state.currency < B.pullCost;
    $("cost10").textContent = "✦ " + B.pullCost * 10;
    $("pull10").disabled = state.currency < B.pullCost * 10;
    const claimed = state.lastDaily === today();
    $("daily").disabled = claimed;
    $("daily").textContent = claimed ? "Daily claimed — come back tomorrow" : "Claim daily +" + B.dailyBonus + " ✦";
    renderCollection();
    if (bannerKey !== null && bannerKey !== ownedKey()) renderBannerArt();
  }

  // Main-screen card stack: the 5★ characters, featured first. Each is a mystery
  // (silhouette under drifting black smudges, "???") until owned, then shows her full
  // portrait. Tap the stack to flick the front card to the back.
  let bannerKey = null; // which 5★s were owned when the stack was built
  let bannerFront = 0;  // index (in stackItems) of the card in front
  const stackItems = () => {
    const fives = B.items.filter((i) => i.rarity === 5);
    return fives.length ? [...fives.filter((i) => i.featured), ...fives.filter((i) => !i.featured)] : [B.items[0]];
  };
  const ownedKey = () => stackItems().map((i) => (state.owned[i.name] ? 1 : 0)).join("");

  function bannerCard(item) {
    let card;
    if (state.owned[item.name]) {
      card = cardEl(item);
    } else {
      // only this card is obscured; the pull reveal shows the real art
      card = cardEl({ ...item, name: "???" });
      card.classList.add("mystery");
      card.querySelector("img")?.setAttribute("alt", "Mystery 5-star character");
      const smoke = document.createElement("div");
      smoke.className = "smoke";
      // cloud centres (in % of the card) spread over where the figure sits, jittered each visit
      const anchors = [[60, 22], [50, 40], [34, 54], [58, 60], [44, 80], [70, 38], [42, 66], [62, 46]];
      for (const [cx, cy] of anchors) {
        const puff = document.createElement("span");
        const size = 38 + Math.random() * 14;
        puff.style.width = puff.style.height = size + "%";
        puff.style.left = cx + (Math.random() - 0.5) * 14 - size / 2 + "%";
        puff.style.top = cy + (Math.random() - 0.5) * 12 - size / 2 + "%";
        // each smudge wanders and breathes on its own clock, so gaps open and close
        const drift = 7 + Math.random() * 6, pulse = 2.5 + Math.random() * 3;
        puff.style.animation =
          `smokeDrift ${drift}s ease-in-out ${-Math.random() * drift}s infinite alternate, ` +
          `smokePulse ${pulse}s ease-in-out ${-Math.random() * pulse}s infinite alternate`;
        smoke.appendChild(puff);
      }
      card.insertBefore(smoke, card.querySelector(".info"));
    }
    card.classList.add("stack-card");
    if (item.featured) {
      const tag = document.createElement("span");
      tag.className = "rateup";
      tag.textContent = "RATE UP";
      card.appendChild(tag);
    }
    return card;
  }

  function placeStack() {
    const cards = [...$("banner-art").querySelectorAll(".stack-card")];
    cards.forEach((c, i) => {
      const depth = (i - bannerFront + cards.length) % cards.length; // 0 = front
      c.style.setProperty("--depth", depth);
      c.style.zIndex = cards.length - depth;
      c.classList.toggle("front", depth === 0);
    });
    [...$("banner-dots").children].forEach((d, i) => d.classList.toggle("on", i === bannerFront));
  }

  function renderBannerArt() {
    const items = stackItems();
    const art = $("banner-art");
    art.innerHTML = "";
    bannerKey = ownedKey();
    bannerFront = Math.min(bannerFront, items.length - 1);
    items.forEach((item) => art.appendChild(bannerCard(item)));
    $("banner-dots").innerHTML = items.length > 1 ? items.map(() => "<i></i>").join("") : "";
    art.classList.toggle("stack", items.length > 1);
    placeStack();
    $("rates").textContent =
      `5★ ${(B.rates[5] * 100).toFixed(1)}% · 4★ ${(B.rates[4] * 100).toFixed(1)}% · ` +
      `5★ guaranteed by pull ${B.pity.hard5} · 4★ every ${B.pity.hard4}`;
  }

  function lockedCard(item) {
    const c = document.createElement("div");
    c.className = "card locked r" + item.rarity;
    const info = document.createElement("div");
    info.className = "info";
    info.innerHTML = '<span class="stars">' + "★".repeat(item.rarity) + "</span>???";
    c.appendChild(info);
    return c;
  }

  function renderCollection() {
    const grid = $("collection");
    grid.innerHTML = "";
    const sorted = [...B.items].sort((a, b) => b.rarity - a.rarity);
    let have = 0;
    for (const item of sorted) {
      const count = state.owned[item.name] || 0;
      if (count) have++;
      // Locked items give nothing away: no art, no name, just the rarity and "???".
      const c = count ? cardEl(item, { count }) : lockedCard(item);
      if (freshNames.has(item.name)) c.classList.add("fresh");
      grid.appendChild(c);
    }
    $("collection-summary").textContent = `${have} / ${B.items.length} collected`;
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


  // ---------- Sound (synthesized with Web Audio, no files) ----------
  const Sfx = (function () {
    const MUTE_KEY = "gachapon:muted";
    let muted = false;
    try { muted = localStorage.getItem(MUTE_KEY) === "1"; } catch (_) {}
    let ac = null, master = null, noiseBuf = null;
    const live = new Set();

    // Must first run inside a tap (iOS only allows audio to start from a gesture).
    // iPhone Safari mutes Web Audio in Silent mode unless the page says its sound is
    // media ("playback"), like a video. While the game's own mute is on, go back to
    // "ambient" so it doesn't pause the player's music for nothing.
    function setSession() {
      if (navigator.audioSession) navigator.audioSession.type = muted ? "ambient" : "playback";
    }

    function unlock() {
      setSession();
      if (!ac) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        ac = new AC();
        master = ac.createGain();
        master.gain.value = muted ? 0 : 0.7;
        master.connect(ac.destination);
        noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
        const d = noiseBuf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      // "interrupted": iOS paused it (a call, the app went to the background)
      if (ac.state === "suspended" || ac.state === "interrupted") ac.resume();
    }
    function ok() { return ac && !muted; }
    function track(src) { live.add(src); src.onended = () => live.delete(src); }
    function env(g, at, dur, peak, attack) {
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(peak, at + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    }
    function noise(dur, o = {}) {
      if (!ok()) return;
      const at = ac.currentTime + (o.delay || 0);
      const src = ac.createBufferSource();
      src.buffer = noiseBuf; src.loop = true;
      const f = ac.createBiquadFilter();
      f.type = o.type || "bandpass"; f.Q.value = o.q || 1;
      f.frequency.setValueAtTime(o.f0 || 800, at);
      if (o.f1) f.frequency.exponentialRampToValueAtTime(o.f1, at + dur);
      const g = ac.createGain();
      env(g, at, dur, o.gain || 0.3, o.attack != null ? o.attack : dur * 0.3);
      src.connect(f).connect(g).connect(master);
      src.start(at); src.stop(at + dur + 0.05); track(src);
    }
    function tone(freq, dur, o = {}) {
      if (!ok()) return;
      const at = ac.currentTime + (o.delay || 0);
      const osc = ac.createOscillator();
      osc.type = o.type || "sine";
      osc.frequency.setValueAtTime(freq, at);
      if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, at + dur);
      const g = ac.createGain();
      env(g, at, dur, o.gain || 0.2, o.attack || 0.005);
      osc.connect(g).connect(master);
      osc.start(at); osc.stop(at + dur + 0.05); track(osc);
    }
    function bell(freq, dur, gain, delay = 0) {
      tone(freq, dur, { gain, delay });
      tone(freq * 2.76, dur * 0.5, { gain: gain * 0.25, delay });
      tone(freq * 5.4, dur * 0.25, { gain: gain * 0.1, delay });
    }

    return {
      unlock,
      isMuted: () => muted,
      setMuted(m) {
        muted = m;
        try { localStorage.setItem(MUTE_KEY, m ? "1" : "0"); } catch (_) {}
        if (master) master.gain.value = m ? 0 : 0.7;
        setSession();
      },
      stopAll() { live.forEach((s) => { try { s.stop(); } catch (_) {} }); live.clear(); },
      skyOpen() { noise(1.6, { type: "lowpass", f0: 300, f1: 1400, gain: 0.25, attack: 0.6 }); },
      vortex() {
        noise(2.0, { type: "bandpass", f0: 180, f1: 700, q: 2, gain: 0.35, attack: 1.4 });
        tone(55, 2.0, { to: 82, gain: 0.12, attack: 1.2 });
      },
      shoot() { noise(0.7, { f0: 600, f1: 4000, q: 1.5, gain: 0.4, attack: 0.15 }); },
      streak(dur) { noise(dur, { f0: 900, f1: 1600, q: 0.8, gain: 0.16, attack: dur * 0.6 }); },
      tierUp(level) {
        // rising three-note chime when the meteor changes colour
        const base = level === 5 ? [784, 988, 1175, 1568] : [659, 784, 988];
        base.forEach((f, i) => bell(f, 0.9, 0.12, i * 0.08));
      },
      dive() {
        noise(0.5, { f0: 3000, f1: 400, q: 1, gain: 0.3, attack: 0.05 });
        noise(1.5, { f0: 250, f1: 3500, q: 1.2, gain: 0.45, attack: 1.3, delay: 0.45 });
      },
      boom() {
        tone(90, 1.6, { to: 30, gain: 0.6, attack: 0.01 });
        noise(1.3, { type: "lowpass", f0: 1200, f1: 80, gain: 0.5, attack: 0.01 });
      },
      hum() { tone(110, 2.2, { gain: 0.1, attack: 0.8 }); tone(165, 2.2, { gain: 0.06, attack: 1.0 }); },
      resolve() {
        noise(0.8, { type: "highpass", f0: 5000, gain: 0.12, attack: 0.02 });
        [523, 659, 784, 1047].forEach((f, i) => bell(f, 1.8, 0.09, i * 0.03));
      },
      pop() {
        tone(500, 0.14, { to: 1500, type: "triangle", gain: 0.25 });
        for (let i = 0; i < 6; i++) tone(1800 + Math.random() * 2400, 0.25, { gain: 0.05, delay: 0.04 + i * 0.035 });
      },
      ding(i) { bell([1047, 1319, 1568, 2093, 2637][i] || 2637, 1.2, 0.22); },
    };
  })();

  const muteBtn = $("mute");
  function renderMute() { muteBtn.textContent = Sfx.isMuted() ? "🔇" : "🔊"; }
  muteBtn.onclick = () => { Sfx.unlock(); Sfx.setMuted(!Sfx.isMuted()); renderMute(); };
  renderMute();

  // ---------- Canvases ----------
  const fx = $("fx");
  const ctx = fx.getContext("2d");
  const scene = $("scene");
  const sc = scene.getContext("2d");
  let W = innerWidth, H = innerHeight;

  function sizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    for (const [c, g] of [[fx, ctx], [scene, sc]]) {
      c.width = W * dpr; c.height = H * dpr;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  // ---------- Particles (fx layer, above the reveal) ----------
  let particles = [];
  let fxRunning = false;

  function burst(color, count, x = W / 2, y = H * 0.45, o = {}) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = (o.speed || 1) * (2 + Math.random() * 8);
      const r0 = o.ring ? o.ring * (0.7 + Math.random() * 0.5) : 0;
      particles.push({
        x: x + Math.cos(a) * r0, y: y + Math.sin(a) * r0,
        vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1.5,
        life: 1, decay: 0.008 + Math.random() * 0.014,
        size: (o.star ? 4 : 1.5) + Math.random() * (o.star ? 7 : 3.5),
        color: Math.random() < 0.3 ? "#ffffff" : color, star: !!o.star,
      });
    }
    if (!fxRunning) { fxRunning = true; requestAnimationFrame(tick); }
  }
  function sparkle(g, x, y, r) {
    g.beginPath();
    g.moveTo(x, y - r);
    g.quadraticCurveTo(x, y, x + r, y);
    g.quadraticCurveTo(x, y, x, y + r);
    g.quadraticCurveTo(x, y, x - r, y);
    g.quadraticCurveTo(x, y, x, y - r);
    g.fill();
  }
  function tick() {
    ctx.clearRect(0, 0, W, H);
    particles = particles.filter((p) => p.life > 0);
    for (const p of particles) {
      p.x += p.vx; p.y += p.vy;
      p.vx *= 0.96; p.vy = p.vy * 0.96 + 0.08;
      p.life -= p.decay;
      ctx.globalAlpha = Math.max(p.life, 0);
      ctx.fillStyle = p.color;
      if (p.star) sparkle(ctx, p.x, p.y, p.size * (0.6 + p.life * 0.4));
      else { ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill(); }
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
  function restartAnim(el, cls) {
    el.classList.remove(cls);
    void el.offsetWidth; // force reflow so the animation restarts
    el.classList.add(cls);
  }

  // ---------- The meteor cinematic (drawn on #scene) ----------
  // Timeline in ms. Each scene is a hard cut.
  const T = {
    vortex: 900,    // clouds start spiralling into a ring, top left
    shoot: 2700,    // a star drops through the ring
    horizon: 3350,  // CUT: meteor streaks along the horizon, colour builds
    down: 6450,     // meteor turns and plunges
    dive: 6900,     // CUT: it streaks down at the camera and fills the screen
    end: 8300,
  };
  const TAU = Math.PI * 2;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const BLUE = [120, 175, 255], PURPLE = [195, 115, 255], GOLD = [255, 200, 85];
  const mix = (a, b, t) => a.map((v, i) => Math.round(lerp(v, b[i], t)));
  const rgba = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  const FINAL = { 3: BLUE, 4: PURPLE, 5: GOLD };

  // How far along the horizon streak (0..1) each colour change happens.
  const SHIFTS = { 3: [], 4: [[0.38, 0.52, 4]], 5: [[0.3, 0.44, 4], [0.64, 0.78, 5]] };
  function meteorColor(rarity, p) {
    let c = BLUE;
    for (const [s, e, lvl] of SHIFTS[rarity]) {
      const target = lvl === 4 ? PURPLE : GOLD;
      if (p >= s) c = mix(c, target, clamp((p - s) / (e - s)));
    }
    return c;
  }

  function makeCloud(tint) {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const g = c.getContext("2d");
    const blobs = [[128, 145, 72], [78, 155, 52], [178, 155, 54], [104, 112, 50], [154, 110, 48], [56, 170, 36], [202, 170, 36]];
    for (const [x, y, r] of blobs) {
      const gr = g.createRadialGradient(x, y - r * 0.3, 0, x, y, r);
      gr.addColorStop(0, rgba([255, 255, 255], 1));
      gr.addColorStop(0.55, rgba(tint, 0.85));
      gr.addColorStop(1, rgba(tint, 0));
      g.fillStyle = gr;
      g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    }
    return c;
  }
  const CLOUD = makeCloud([238, 244, 255]);
  // single soft puff, used for the swirling vortex so the ring reads as one mass
  function makePuff(inner, outer) {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d");
    const gr = g.createRadialGradient(56, 54, 0, 64, 64, 64);
    gr.addColorStop(0, rgba(inner, 0.95));
    gr.addColorStop(0.5, rgba(outer, 0.6));
    gr.addColorStop(1, rgba(outer, 0));
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    return c;
  }
  const PUFF = makePuff([255, 255, 255], [225, 235, 252]);
  const PUFF_DARK = makePuff([190, 202, 228], [120, 138, 180]);

  function buildScene(rarity) {
    const rnd = Math.random;
    return {
      rarity,
      cover: Array.from({ length: 30 }, () => { const x = rnd(); return { x, y: rnd() * 1.2 - 0.1, s: 0.55 + rnd() * 0.6, side: x < 0.5 ? -1 : 1 }; }),
      drift: Array.from({ length: 8 }, () => ({ x: rnd() * 1.3 - 0.15, y: 0.3 + rnd() * 0.65, s: 0.3 + rnd() * 0.35, v: 0.01 + rnd() * 0.02 })),
      vortex: Array.from({ length: 110 }, (_, i) => ({ a: (i / 110) * TAU * 3 + rnd() * 0.4, k: rnd(), s: 0.55 + rnd() * 0.6, dark: rnd() < 0.45 })).sort((a, b) => b.dark - a.dark),
      stars: Array.from({ length: 140 }, () => ({ x: rnd(), y: rnd() * 0.7, r: 0.4 + rnd() * 1.2, tw: rnd() * TAU })),
      hills: [rnd() * 10, rnd() * 10, rnd() * 10, rnd() * 10],
      lines: Array.from({ length: 70 }, () => ({ a: rnd() * TAU, d: rnd(), len: 0.1 + rnd() * 0.25 })),
      trail: [], sparks: [], fired: new Set(),
    };
  }

  function drawSky(S, t) {
    const g = sc;
    // clear blue day sky that dims a little as the vortex gathers
    const sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, "#2f78d6"); sky.addColorStop(0.6, "#6fb0f0"); sky.addColorStop(1, "#bfe2ff");
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    const vp = easeOut(clamp((t - T.vortex) / (T.shoot - T.vortex)));
    g.fillStyle = `rgba(16,28,70,${0.32 * vp})`; g.fillRect(0, 0, W, H);

    for (const d of S.drift) {
      const sz = d.s * Math.max(W, H) * 0.55;
      const x = ((d.x + (d.v * t) / 1000) % 1.4) * W - sz * 0.3;
      g.globalAlpha = 0.75;
      g.drawImage(CLOUD, x - sz / 2, d.y * H - sz / 2, sz, sz);
    }
    g.globalAlpha = 1;

    // the cloud vortex, top-left
    const R = Math.max(44, Math.min(W, H) * 0.14);
    const V = { x: W * 0.26, y: H * 0.2 };
    if (t > T.vortex) {
      const e = vp;
      const spin = ((t - T.vortex) / 1000) * (1.1 + 1.6 * e);
      // the eye of the vortex glows from inside
      const eyeR = R * (0.2 + 0.8 * e);
      const eye = g.createRadialGradient(V.x, V.y, 0, V.x, V.y, eyeR * 1.15);
      eye.addColorStop(0, `rgba(255,255,255,${0.95 * e})`);
      eye.addColorStop(0.45, `rgba(170,205,255,${0.8 * e})`);
      eye.addColorStop(1, "rgba(40,70,150,0)");
      g.fillStyle = eye; g.beginPath(); g.arc(V.x, V.y, eyeR * 1.15, 0, TAU); g.fill();
      for (const v of S.vortex) {
        const rad = R * (1 + 0.45 * v.k) + R * 4.5 * (1 - e) * (0.5 + v.k);
        const ang = v.a + spin * (1.4 - v.k * 0.6);
        const sz = R * 1.5 * v.s * (0.8 + 0.6 * (1 - e));
        const x = V.x + Math.cos(ang) * rad, y = V.y + Math.sin(ang) * rad * 0.92;
        g.globalAlpha = clamp(e * 1.4) * 0.8;
        g.drawImage(v.dark ? PUFF_DARK : PUFF, x - sz / 2, y - sz / 2, sz, sz);
      }
      g.globalAlpha = 1;
    }

    // a star drops in from the corner and punches through the ring
    if (t > T.shoot) {
      const p = clamp((t - T.shoot) / (T.horizon - T.shoot));
      const E = { x: W * 1.15, y: H * 1.1 };
      const Sx = V.x - (E.x - V.x) * 0.22, Sy = V.y - (E.y - V.y) * 0.22;
      const q = p * p;
      const hx = lerp(Sx, E.x, q), hy = lerp(Sy, E.y, q);
      const head = 3 + 16 * p;
      drawMeteor(g, hx, hy, Math.atan2(E.y - Sy, E.x - Sx), head, Math.hypot(W, H) * (0.12 + 0.3 * p), BLUE, 1.2);
      if (p > 0.82) { g.fillStyle = `rgba(255,255,255,${(p - 0.82) / 0.18})`; g.fillRect(0, 0, W, H); }
    }

    // opening: a white cloud bank parts to reveal the sky
    if (t < 1500) {
      const p = easeInOut(clamp(t / 1300));
      g.fillStyle = `rgba(236,243,255,${Math.pow(1 - p, 1.5)})`; g.fillRect(0, 0, W, H);
      for (const c of S.cover) {
        const sz = c.s * Math.max(W, H) * 0.7;
        g.globalAlpha = 1 - p * 0.85;
        g.drawImage(CLOUD, c.x * W + c.side * p * W * 0.9 - sz / 2, c.y * H - sz / 2, sz, sz);
      }
      g.globalAlpha = 1;
    }
  }

  // A glowing head with a tapered tail pointing back along `ang`.
  function drawMeteor(g, x, y, ang, head, tail, color, glow) {
    g.save();
    g.globalCompositeOperation = "lighter";
    const tx = x - Math.cos(ang) * tail, ty = y - Math.sin(ang) * tail;
    const lg = g.createLinearGradient(x, y, tx, ty);
    lg.addColorStop(0, rgba(color, 0.9)); lg.addColorStop(1, rgba(color, 0));
    const nx = -Math.sin(ang) * head * 0.9, ny = Math.cos(ang) * head * 0.9;
    g.fillStyle = lg;
    g.beginPath(); g.moveTo(x + nx, y + ny); g.lineTo(tx, ty); g.lineTo(x - nx, y - ny); g.closePath(); g.fill();
    const gr = g.createRadialGradient(x, y, 0, x, y, head * 4 * glow);
    gr.addColorStop(0, "rgba(255,255,255,1)");
    gr.addColorStop(0.18, rgba(color, 0.95));
    gr.addColorStop(1, rgba(color, 0));
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, head * 4 * glow, 0, TAU); g.fill();
    g.fillStyle = "#fff"; g.beginPath(); g.arc(x, y, head * 0.55, 0, TAU); g.fill();
    g.restore();
  }

  function hillY(S, x, layer) {
    const hy = H * 0.7 + layer * H * 0.05;
    const h = S.hills;
    return hy - Math.sin(x * 0.006 + h[layer * 2]) * 16 - Math.sin(x * 0.017 + h[layer * 2 + 1]) * 8 - (layer ? 0 : 12);
  }
  function drawHills(S, layer, color) {
    const g = sc;
    g.fillStyle = color;
    g.beginPath(); g.moveTo(0, H);
    for (let x = 0; x <= W + 10; x += 10) g.lineTo(x, hillY(S, x, layer));
    g.lineTo(W, H); g.closePath(); g.fill();
  }

  function drawHorizon(S, t) {
    const g = sc;
    const span = T.down - T.horizon;
    const p = clamp(t / span);
    const color = meteorColor(S.rarity, p);
    const glow = 1 + p * { 3: 0.7, 4: 1.3, 5: 2.1 }[S.rarity];

    const sky = g.createLinearGradient(0, 0, 0, H * 0.75);
    sky.addColorStop(0, "#060f2a"); sky.addColorStop(0.65, "#183067"); sky.addColorStop(1, "#46689f");
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    for (const s of S.stars) {
      g.globalAlpha = 0.35 + 0.35 * Math.sin(s.tw + t / 400);
      g.fillStyle = "#dfe8ff";
      g.fillRect(s.x * W, s.y * H, s.r, s.r);
    }
    g.globalAlpha = 1;

    // meteor path: a long arc across the sky, then a sharp plunge
    let x, y, ang;
    if (t < span) {
      x = lerp(-0.12 * W, 0.8 * W, p);
      y = lerp(0.24 * H, 0.42 * H, p) - Math.sin(p * Math.PI) * H * 0.05;
      ang = Math.atan2(0.18 * H - Math.cos(p * Math.PI) * Math.PI * H * 0.05, 0.92 * W);
    } else {
      const q = clamp((t - span) / (T.dive - T.down));
      const x0 = 0.8 * W, y0 = 0.42 * H;
      x = lerp(x0, 0.9 * W, q); y = lerp(y0, H * 0.78, q * q);
      ang = Math.atan2(H * 0.36 * 2 * q + 1, 0.1 * W);
    }
    S.trail.push({ x, y });
    if (S.trail.length > 46) S.trail.shift();
    // point the tail along the real direction of travel
    const back = S.trail[Math.max(0, S.trail.length - 5)];
    if (Math.hypot(x - back.x, y - back.y) > 2) ang = Math.atan2(y - back.y, x - back.x);

    // sky lights up around the meteor
    g.save();
    g.globalCompositeOperation = "lighter";
    const hz = H * 0.7;
    const lr = W * 0.35 * glow;
    const hg = g.createRadialGradient(x, hz, 0, x, hz, lr);
    hg.addColorStop(0, rgba(color, 0.35)); hg.addColorStop(1, rgba(color, 0));
    g.fillStyle = hg; g.fillRect(0, 0, W, H);
    g.restore();

    drawHills(S, 0, "#0e1838");
    drawHills(S, 1, "#060a1c");

    // trail of fading embers
    g.save();
    g.globalCompositeOperation = "lighter";
    const head = 5 + 3 * glow;
    g.lineCap = "butt";
    for (let i = 1; i < S.trail.length; i++) {
      const k = i / S.trail.length;
      const a = S.trail[i - 1], b = S.trail[i];
      g.strokeStyle = rgba(color, 0.55 * k);
      g.lineWidth = head * 2 * (0.15 + 0.85 * k);
      g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
    }
    if (Math.random() < 0.9) {
      S.sparks.push({ x, y, vx: (Math.random() - 0.7) * 2, vy: Math.random() * 1.5, life: 1 });
    }
    S.sparks = S.sparks.filter((s) => (s.life -= 0.025) > 0);
    for (const s of S.sparks) {
      s.x += s.vx; s.y += s.vy;
      g.fillStyle = rgba(color, s.life);
      g.fillRect(s.x, s.y, 2, 2);
    }
    g.restore();

    // a pulse ring each time the colour steps up
    for (const [s, e] of SHIFTS[S.rarity]) {
      const since = (p - e) * span;
      if (since > 0 && since < 700) {
        const k = since / 700;
        g.save();
        g.globalCompositeOperation = "lighter";
        g.strokeStyle = rgba(color, 1 - k);
        g.lineWidth = 3 * (1 - k) + 1;
        g.beginPath(); g.arc(x, y, head * (2 + 14 * k), 0, TAU); g.stroke();
        g.restore();
      }
    }
    drawMeteor(g, x, y, ang, head, W * 0.12 * glow, color, glow);
  }

  function drawDive(S, t) {
    const g = sc;
    const p = clamp(t / (T.end - T.dive));
    // highlight replays skip the horizon, so a 5★ turns purple → gold here instead
    const color = S.diveFromPurple && S.rarity === 5
      ? mix(PURPLE, GOLD, easeInOut(clamp((p - 0.1) / 0.35))) : FINAL[S.rarity];
    const diag = Math.hypot(W, H);
    const cx = W * 0.5;
    const cy = lerp(-0.05 * H, 0.5 * H, easeOut(clamp(p * 1.3)));
    const r = 8 * Math.exp((p / 0.85) * Math.log(diag / 8));

    const bg = g.createRadialGradient(cx, cy, 0, W / 2, H / 2, diag * 0.7);
    bg.addColorStop(0, rgba(mix(color, [0, 0, 0], 0.55), 1));
    bg.addColorStop(1, "#02030a");
    g.fillStyle = bg; g.fillRect(0, 0, W, H);

    // speed lines rushing past
    g.save();
    g.globalCompositeOperation = "lighter";
    g.strokeStyle = rgba(color, 0.55);
    g.lineCap = "round";
    for (const l of S.lines) {
      const d = ((l.d + t / 700) % 1);
      const r0 = d * d * diag * 0.9 + r * 0.6;
      const r1 = r0 + l.len * diag * (0.3 + d);
      g.lineWidth = 1 + d * 3;
      g.beginPath();
      g.moveTo(cx + Math.cos(l.a) * r0, cy + Math.sin(l.a) * r0);
      g.lineTo(cx + Math.cos(l.a) * r1, cy + Math.sin(l.a) * r1);
      g.stroke();
    }
    g.restore();

    // tail streaming up behind the head
    g.save();
    g.globalCompositeOperation = "lighter";
    const tg = g.createLinearGradient(cx, cy, cx, cy - H * 0.9);
    tg.addColorStop(0, rgba(color, 0.9)); tg.addColorStop(1, rgba(color, 0));
    g.fillStyle = tg;
    g.beginPath(); g.moveTo(cx - r, cy); g.lineTo(cx, cy - H * 0.9); g.lineTo(cx + r, cy); g.closePath(); g.fill();
    const hg = g.createRadialGradient(cx, cy, 0, cx, cy, r * 2.2);
    hg.addColorStop(0, "#ffffff"); hg.addColorStop(0.35, rgba(color, 1)); hg.addColorStop(1, rgba(color, 0));
    g.fillStyle = hg; g.beginPath(); g.arc(cx, cy, r * 2.2, 0, TAU); g.fill();
    g.restore();

    if (p > 0.8) { g.fillStyle = rgba(color, clamp((p - 0.8) / 0.15)); g.fillRect(0, 0, W, H); }
  }

  let sceneRaf = 0;
  // Tapping during the meteor jumps ahead to the final plunge at the camera (the same
  // clip the "Skip all" highlights use); tapping during the plunge cuts to the reveal.
  // startAt > 0 joins the meteor partway through; cues already behind it don't fire.
  function playScene(rarity, startAt = 0) {
    const S = buildScene(rarity);
    const span = T.down - T.horizon;
    const cues = [
      [0, () => Sfx.skyOpen()],
      [T.vortex, () => Sfx.vortex()],
      [T.shoot, () => Sfx.shoot()],
      [T.horizon, () => Sfx.streak((T.down - T.horizon) / 1000)],
      ...SHIFTS[rarity].map(([s, , lvl]) => [T.horizon + s * span, () => Sfx.tierUp(lvl)]),
      [T.down, () => Sfx.dive()],
      [T.end - 120, () => Sfx.boom()],
    ];
    let chimeTimer = 0;
    // start the plunge fresh: the meteor turns purple → gold on the way in for a 5★
    function enterDive() {
      cues.forEach(([at], i) => { if (at < T.dive) S.fired.add(i); });
      S.diveFromPurple = true;
      Sfx.dive();
      if (rarity === 5) chimeTimer = setTimeout(() => Sfx.tierUp(5), (T.end - T.dive) * 0.12);
    }
    cues.forEach(([at], i) => { if (at < startAt) S.fired.add(i); });
    if (startAt >= T.dive) enterDive();
    return new Promise((resolve) => {
      let start = null, offset = startAt, t = startAt, cut = false, jumpedAt = -1e9;
      const onTap = () => {
        if (t < T.dive) {
          Sfx.stopAll();
          offset += T.dive - t; // the next frame lands on the start of the plunge
          t = T.dive;
          jumpedAt = performance.now();
          enterDive();
        } else if (performance.now() - jumpedAt > 300) { // ignore a double tap on the jump
          cut = true;
        }
      };
      const end = () => {
        if (tapResolve === onTap) tapResolve = null;
        resolve();
      };
      tapResolve = onTap;
      function frame(now) {
        if (skipAll || cut) {
          clearTimeout(chimeTimer);
          Sfx.stopAll();
          end();
          return;
        }
        if (start === null) start = now;
        t = now - start + offset;
        cues.forEach(([at, fn], i) => { if (t >= at && !S.fired.has(i)) { S.fired.add(i); fn(); } });
        if (t < T.horizon) drawSky(S, t);
        else if (t < T.dive) drawHorizon(S, t - T.horizon);
        else drawDive(S, t - T.dive);
        if (t < T.end) sceneRaf = requestAnimationFrame(frame);
        else end();
      }
      sceneRaf = requestAnimationFrame(frame);
    });
  }
  // Highlight replay: only the final plunge, the meteor rushing straight at the camera
  // and filling the screen (purple for a 4★, purple → gold for a 5★).
  const HIGHLIGHT_FROM = T.dive;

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

  // Art for the reveal: the item's image, or a drawn stand-in figure.
  function placeholderArt(item) {
    const c = RARITY_COLOR[item.rarity];
    const shape = item.rarity >= 4
      ? '<path d="M150 50c-40 0-66 31-66 72 0 29 13 52 32 64-55 15-90 58-100 132-2 15 8 32 23 32h222c15 0 25-17 23-32-10-74-45-117-100-132 19-12 32-35 32-64 0-41-26-72-66-72z" fill="url(#pg)"/>'
      : '<path d="M150 40 252 165 150 370 48 165z" fill="url(#pg)"/><path d="M48 165h204M150 40 112 165l38 205 38-205z" fill="none" stroke="rgba(255,255,255,.5)" stroke-width="3"/>';
    const wrap = document.createElement("div");
    wrap.innerHTML =
      '<svg viewBox="0 0 300 400" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="pg" x1="0" y1="0" x2="0" y2="1">' +
      `<stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="${c}"/></linearGradient></defs>${shape}` +
      `<text x="150" y="${item.rarity >= 4 ? 320 : 230}" font-family="-apple-system,sans-serif" font-size="56" font-weight="800" text-anchor="middle" fill="rgba(20,10,40,.45)">${initials(item.name)}</text></svg>`;
    return wrap.firstChild;
  }
  function artEl(item) {
    const art = document.createElement("div");
    art.className = "art";
    if (item.image) {
      const img = document.createElement("img");
      img.src = item.image;
      img.alt = item.name;
      img.draggable = false;
      img.onerror = () => img.replaceWith(placeholderArt(item));
      art.appendChild(img);
    } else {
      art.appendChild(placeholderArt(item));
    }
    return art;
  }

  // opts.index / opts.total are set during a ×10: shorter holds, a counter, and 3★ shown as a card.
  const SIL_MIN = 450; // ms the silhouette always shows, even when tapped through
  async function revealItem(item, isNew, opts = {}) {
    const multi = opts.total > 1;
    // edge-to-edge art always lands as a framed card; in a ×10, 3★ cut-outs do too
    const asCard = item.fit === "cover" || (multi && item.rarity === 3);
    const color = RARITY_COLOR[item.rarity];
    const show = $("show");
    show.style.setProperty("--glow", color);
    show.classList.add("on");
    sc.clearRect(0, 0, W, H);

    const name = $("rv-name"), stars = $("rv-stars"), nb = $("rv-new"), hint = $("rv-hint"), scrim = $("show-scrim");
    name.textContent = item.name;
    name.className = "rv-name";
    stars.innerHTML = "";
    for (let i = 0; i < item.rarity; i++) {
      const s = document.createElement("span");
      s.textContent = "★";
      stars.appendChild(s);
    }
    nb.className = "rv-new";
    hint.className = "rv-hint";
    scrim.className = "show-scrim";
    $("rv-counter").textContent = multi ? `${opts.index + 1} / ${opts.total}` : "";
    const art = artEl(item);
    // everything starts as a glowing black silhouette, cards included
    art.classList.add("silhouette", "enter");
    if (asCard) art.classList.add("card-frame");
    if (asCard && item.fit !== "cover") art.classList.add("cutout-in-card");
    $("art-mount").replaceChildren(art);

    const shownAt = performance.now();
    const finish = () => {
      // even when tapped straight through, the silhouette is seen for a moment and
      // then resolves (quicker than usual) into the art
      if (art.classList.contains("silhouette")) {
        const left = Math.max(0, SIL_MIN - (performance.now() - shownAt));
        setTimeout(() => { art.classList.add("quick"); art.classList.remove("silhouette"); }, left);
      }
      [scrim, name, ...stars.children, hint].forEach((el) => el.classList.add("in"));
      if (isNew) nb.classList.add("in");
    };
    if (skipAll) { finish(); return; }

    // the screen is full of light from the impact; it fades to the silhouette
    const bloom = $("bloom");
    bloom.style.background = color;
    restartAnim(bloom, "out");
    flash("#ffffff");
    if (asCard) {
      // card: a short silhouette, it resolves, then name and stars
      if (await wait(500)) return finish();
      art.classList.add("quick");
      art.classList.remove("silhouette");
      flash(color);
      Sfx.pop();
      if (await wait(350)) return finish();
      scrim.classList.add("in");
      name.classList.add("in");
      if (await wait(350)) return finish();
      for (const [i, s] of [...stars.children].entries()) {
        s.classList.add("in");
        Sfx.ding(i);
        if (await wait(180)) return finish();
      }
      if (isNew) nb.classList.add("in");
      hint.classList.add("in");
      return;
    }
    Sfx.hum();

    // silhouette holds (2s for a single pull, shorter between ×10 items), then resolves
    const hold = multi ? (item.rarity === 5 ? 1400 : 900) : 2000;
    if (await wait(hold)) return finish();
    art.classList.remove("silhouette", "enter");
    art.classList.add("breathe");
    flash(color);
    Sfx.resolve();
    const box = $("art-mount").getBoundingClientRect();
    const ax = box.left + box.width / 2, ay = box.top + box.height / 2;
    burst(color, 50, ax, ay, { speed: 0.8 });

    // stars pop up around the character
    if (await wait(multi ? 600 : 1000)) return finish();
    Sfx.pop();
    burst(color, 30 + item.rarity * 12, ax, ay, { star: true, ring: box.width * 0.45, speed: 0.6 });

    // name resolves middle-left
    if (await wait(multi ? 300 : 450)) return finish();
    scrim.classList.add("in");
    name.classList.add("in");

    // then the stars ding in one at a time beneath it
    if (await wait(multi ? 550 : 850)) return finish();
    for (const s of stars.children) {
      s.classList.add("in");
      Sfx.ding([...stars.children].indexOf(s));
      const r = s.getBoundingClientRect();
      burst(color, 8, r.left + r.width / 2, r.top + r.height / 2, { star: true, speed: 0.4 });
      if (await wait(multi ? 240 : 340)) return finish();
    }
    if (isNew) nb.classList.add("in");
    hint.classList.add("in");
  }

  // ×10 summary: all results in a grid, best first.
  function showResults(results, newFlags) {
    const grid = $("results-grid");
    grid.innerHTML = "";
    // same order as the one-by-one reveals, so the 4★/5★ stay spread out here too
    results.map((item, i) => ({ item, isNew: newFlags[i] }))
      .forEach(({ item, isNew }, i) => {
        const c = cardEl(item, { isNew });
        c.style.animationDelay = i * 0.06 + "s";
        grid.appendChild(c);
      });
    $("show").classList.remove("on");
    $("results").classList.add("on");
    return new Promise((resolve) => {
      $("results-done").onclick = (e) => { e.stopPropagation(); resolve(); };
    });
  }

  // Elements swoop down into the Collection tab.
  async function flyToCollection(els) {
    const target = $("collection-tab").getBoundingClientRect();
    const tx = target.left + target.width / 2, ty = target.top + target.height / 2;
    overlay.classList.add("fading");
    const glow = $("show").style.getPropertyValue("--glow");
    await Promise.all(els.map((el, i) => {
      const r = el.getBoundingClientRect();
      const clone = el.cloneNode(true);
      clone.classList.add("flyer");
      clone.style.setProperty("--glow", glow);
      Object.assign(clone.style, {
        left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px",
        marginLeft: 0, opacity: 1, animation: "none",
      });
      document.body.appendChild(clone);
      el.style.visibility = "hidden";
      const dx = tx - (r.left + r.width / 2), dy = ty - (r.top + r.height / 2);
      return clone.animate(
        [
          { transform: "translate(0,0) scale(1)", opacity: 1 },
          { transform: `translate(${dx * 0.3}px, ${dy * 0.15 - 40}px) scale(0.6)`, opacity: 1, offset: 0.35 },
          { transform: `translate(${dx}px, ${dy}px) scale(0.06)`, opacity: 0.2 },
        ],
        { duration: 750, delay: i * 45, easing: "cubic-bezier(.55,0,.75,.9)", fill: "forwards" }
      ).finished.then(() => { clone.remove(); el.style.visibility = ""; });
    }));
  }

  // One shooting-star cinematic for the best rarity, then each item in turn.
  // ×1: tap closes. ×10: tap finishes the current reveal, tap again for the next;
  // "Skip all" (or finishing the last one) goes to the summary grid.
  async function runReveal(results, newFlags) {
    const multi = results.length > 1;
    const best = Math.max(...results.map((r) => r.rarity));
    skipAll = false;
    overlay.classList.remove("fading");
    overlay.hidden = false;
    $("results").classList.remove("on");
    $("show").classList.remove("on");
    $("skip").textContent = multi ? "Skip all ›" : "Skip ›";
    $("skip").hidden = false;
    sizeCanvas();

    // start loading the art now so it's ready when the cinematic ends
    results.forEach((r) => { if (r.image) new Image().src = r.image; });
    await playScene(best);
    let skippedFrom = -1; // ×10: index of the first item the player didn't see
    for (let i = 0; i < results.length; i++) {
      if (multi && skipAll) { skippedFrom = i; break; }
      await revealItem(results[i], newFlags[i], { index: i, total: results.length });
      if (multi && skipAll) { skippedFrom = i + 1; break; } // this one was shown, finished
      $("skip").hidden = multi && i < results.length - 1 ? false : true;
      skipAll = false; // a single pull's Skip lands on the finished reveal; wait for a tap
      await wait(250); // ignore accidental double taps
      if (!skipAll) await waitTap();
    }

    // "Skip all" still shows every unseen 4★/5★: the meteor's final plunge at the camera
    // (purple, or purple → gold), then its reveal; tap through them one at a time, then the summary.
    if (skippedFrom >= 0) {
      skipAll = false;
      $("skip").hidden = true;
      const highlights = results.map((item, idx) => ({ item, idx }))
        .slice(skippedFrom).filter(({ item }) => item.rarity >= 4);
      for (const { item, idx } of highlights) {
        $("show").classList.remove("on");
        await playScene(item.rarity, HIGHLIGHT_FROM);
        await revealItem(item, newFlags[idx], { index: idx, total: results.length });
        await wait(250);
        await waitTap();
      }
    }
    $("skip").hidden = true;
    Sfx.stopAll();
    render();
    if (multi) {
      await showResults(results, newFlags);
      await flyToCollection([...$("results-grid").children]);
    } else {
      await flyToCollection([$("art-mount")]);
    }
    overlay.hidden = true;
    $("show").classList.remove("on");
    $("results").classList.remove("on");
    cancelAnimationFrame(sceneRaf);
    particles = [];
  }

  // ×10 reveal order, for anticipation: open on a 4★ (or the 5★ if it's the only
  // highlight), then spread the other 4★/5★ evenly through the rest, best ones later,
  // with the 3★ shuffled in between. Only the order shown changes, not what was pulled.
  function revealOrder(results) {
    if (results.length < 2) return results;
    const shuffle = (a) => {
      for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
      return a;
    };
    const hi = shuffle(results.filter((r) => r.rarity >= 4)).sort((a, b) => a.rarity - b.rarity);
    const lo = shuffle(results.filter((r) => r.rarity < 4));
    if (!hi.length) return lo;
    const out = new Array(results.length).fill(null);
    out[0] = hi.shift(); // lowest-rarity highlight leads
    const n = results.length, k = hi.length;
    let prev = 0;
    hi.forEach((item, j) => {
      let pos = Math.round(((j + 1) * n) / (k + 1));
      pos = Math.min(n - (k - j), Math.max(prev + 1, pos)); // keep room for the rest
      out[pos] = item;
      prev = pos;
    });
    // the summary grid is 5 wide: don't let a highlight sit straight under another
    const COLS = 5;
    for (let p = COLS; p < n; p++) {
      if (!out[p] || !out[p - COLS]) continue;
      // shift it one slot left or right, if that spot has no highlight above or beside it
      for (const q of [p + 1, p - 1]) {
        const sameRow = q >= COLS && q < n && Math.floor(q / COLS) === Math.floor(p / COLS);
        const beside = [q - 1, q + 1].filter((x) => x !== p).some((x) => out[x]);
        if (sameRow && !out[q] && !out[q - COLS] && !beside) { out[q] = out[p]; out[p] = null; break; }
      }
    }
    return out.map((slot) => slot || lo.shift());
  }

  async function doPull(count) {
    Sfx.unlock(); // inside the tap, so iOS lets sound play
    const ownedBefore = { ...state.owned };
    const pulled = G.pull(B, state, count);
    if (!pulled) return;
    save();
    const results = revealOrder(pulled);

    const seen = new Set();
    const newFlags = results.map((item) => {
      const isNew = !ownedBefore[item.name] && !seen.has(item.name);
      seen.add(item.name);
      return isNew;
    });
    freshNames = new Set(results.map((r) => r.name));

    await runReveal(results, newFlags);
    render();
    const newCount = newFlags.filter(Boolean).length;
    const badge = $("tab-badge");
    badge.textContent = "+" + (newCount || results.length);
    badge.hidden = false;
    restartAnim($("collection-tab"), "pulse");
  }

  // ---------- Wiring ----------
  $("pull1").onclick = () => doPull(1);
  $("pull10").onclick = () => doPull(10);
  // Tap the currency pill for +1000, so there's always more to pull with.
  const TOP_UP = 1000;
  $("add-currency").onclick = () => {
    Sfx.unlock();
    state.currency += TOP_UP;
    save();
    render();
    const pill = $("add-currency");
    restartAnim(pill, "bump");
    const gain = document.createElement("span");
    gain.className = "gain";
    gain.textContent = "+" + TOP_UP.toLocaleString();
    pill.appendChild(gain);
    gain.addEventListener("animationend", () => gain.remove());
    Sfx.ding(2);
  };
  $("daily").onclick = () => {
    if (state.lastDaily === today()) return;
    state.lastDaily = today();
    state.currency += B.dailyBonus;
    save();
    render();
  };
  // Tap the card stack: the front card flicks aside, then tucks in behind the others.
  let flicking = false;
  $("banner-art").addEventListener("click", () => {
    const cards = [...$("banner-art").querySelectorAll(".stack-card")];
    if (cards.length < 2 || flicking) return;
    flicking = true;
    const front = cards[bannerFront];
    front.classList.add("flick");
    setTimeout(() => {
      bannerFront = (bannerFront + 1) % cards.length;
      placeStack(); // the flicked card drops behind while it's off to the side
      front.classList.remove("flick");
      setTimeout(() => (flicking = false), 320);
    }, 230);
  });

  // Two-tap confirm inside the page (no confirm() pop-up: some in-app browsers
  // never show it and silently answer Cancel). The first tap arms it for 4s.
  const resetBtn = $("reset");
  const RESET_LABEL = resetBtn.textContent;
  let resetArmed = 0;
  resetBtn.onclick = () => {
    if (!resetArmed) {
      resetBtn.textContent = "Tap again to erase everything";
      resetBtn.classList.add("armed");
      resetArmed = setTimeout(disarmReset, 4000);
      return;
    }
    disarmReset();
    state = G.newState(B);
    save();
    freshNames = new Set();
    $("tab-badge").hidden = true;
    render();
    renderBannerArt(); // back to the mystery card
    resetBtn.textContent = "Progress reset ✓";
    setTimeout(() => { if (!resetArmed) resetBtn.textContent = RESET_LABEL; }, 1500);
  };
  function disarmReset() {
    clearTimeout(resetArmed);
    resetArmed = 0;
    resetBtn.textContent = RESET_LABEL;
    resetBtn.classList.remove("armed");
  }
  document.querySelectorAll(".tabs button").forEach((b) => (b.onclick = () => showTab(b.dataset.tab)));
  addEventListener("resize", () => { if (!overlay.hidden) sizeCanvas(); });

  // Preview without spending: #test5 / #test4 / #test3 replays one rarity,
  // #test10 plays a ×10 with one 5★, two 4★ and seven 3★. Nothing is saved.
  addEventListener("hashchange", maybeTest);
  function maybeTest() {
    const m = location.hash.match(/^#test(10|[345])$/);
    if (!m) return;
    history.replaceState(null, "", location.pathname + location.search);
    const of = (r) => B.items.filter((i) => i.rarity === r);
    const pickR = (r) => { const l = of(r); return l[Math.floor(Math.random() * l.length)]; };
    let results;
    if (m[1] === "10") {
      results = revealOrder([5, 4, 4, 3, 3, 3, 3, 3, 3, 3].map(pickR));
    } else {
      results = [pickR(+m[1])];
    }
    runReveal(results, results.map(() => false));
  }

  // ---------- Debug menu: replay the pull for any item ----------
  // Open by holding the banner title for 2 seconds.
  const debugEl = $("debug");
  function openDebug() {
    const list = $("debug-list");
    list.innerHTML = "";
    [...B.items].sort((a, b) => b.rarity - a.rarity).forEach((item) => {
      const btn = document.createElement("button");
      btn.className = "debug-item r" + item.rarity;
      if (item.image) {
        const img = document.createElement("img");
        img.src = item.image; img.alt = "";
        if (item.fit === "cover") img.style.objectFit = "cover";
        btn.appendChild(img);
      } else {
        const t = document.createElement("span"); t.className = "thumb"; btn.appendChild(t);
      }
      const n = document.createElement("span"); n.className = "dn"; n.textContent = item.name;
      const st = document.createElement("span"); st.className = "ds"; st.textContent = "★".repeat(item.rarity);
      btn.append(n, st);
      btn.onclick = () => { Sfx.unlock(); debugEl.hidden = true; runReveal([item], [false]); };
      list.appendChild(btn);
    });
    debugEl.hidden = false;
  }
  $("debug-close").onclick = () => { debugEl.hidden = true; };
  debugEl.addEventListener("click", (e) => { if (e.target === debugEl) debugEl.hidden = true; });
  $("debug-ten").onclick = () => {
    Sfx.unlock();
    debugEl.hidden = true;
    location.hash = "#test10";
  };
  let holdTimer = 0;
  const title = $("banner-name");
  const startHold = () => { clearTimeout(holdTimer); holdTimer = setTimeout(openDebug, 2000); };
  const endHold = () => clearTimeout(holdTimer);
  title.addEventListener("pointerdown", startHold);
  ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => title.addEventListener(ev, endHold));
  title.addEventListener("contextmenu", (e) => e.preventDefault());

  renderBannerArt();
  render();
  maybeTest();
})();
