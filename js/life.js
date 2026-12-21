/* 가끔 찾아오는 작은 손님: 바람에는 반딧불, 물에는 나비, 모래에는 게.
   풍경 위에 겹친 얇은 캔버스에 그려요. 좌표는 풍경과 같이 화면 높이 = 1, y는 위쪽 */
const Life = {
  c: $('#life'), id: '', who: null, wait: 5, H: 1, asp: 1, clean: true,
  pic: Object.fromEntries(['butterfly', 'crab'].map(n => { const i = new Image(); i.src = `img/${n}.webp`; return [n, i]; })),
  first: { wind: 2, water: 2.5, sand: 2.5 }, every: { wind: [30, 40], water: [30, 40], sand: [30, 40] }, // 처음 나타날 때, 떠난 뒤 다시 올 때까지(초)
  rnd(a, b) { return a + Math.random() * (b - a); },
  enter(id) { this.id = id; this.who = null; this.wait = this.first[id] ?? 1e9; },
  /* hands: 지금 화면에 닿은 손들 [{ p, v }], scene: 물결과 발자국을 남길 풍경 */
  frame(dt, t, hands, scene) {
    const c = this.c, g = this.g ||= c.getContext('2d'), k = Math.min(devicePixelRatio || 1, 2), w = Math.round(innerWidth * k), h = Math.round(innerHeight * k);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } this.H = h; this.asp = w / h;
    if (!this.who) {
      if (!this.clean) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); this.clean = true; }
      if (document.body.classList.contains('play') || (this.wait -= dt) > 0) return; // 연주하는 동안에는 새로 오지 않아요
      const make = { wind: 'flies', water: 'butterfly', sand: 'crab' }[this.id]; if (!make) return; this.who = this[make](scene);
    }
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); this.clean = false;
    if (this.who(dt, t, hands, scene, g)) { this.who = null; this.wait = this.rnd(...this.every[this.id]); }
  },
  at(g, x, y, r, rot = 0) { g.setTransform(r * this.H, 0, 0, r * this.H, x * this.H, (1 - y) * this.H); g.rotate(rot); },

  /* ---- 반딧불 ---- */
  flies() {
    if (!this.glow) { const s = this.glow = document.createElement('canvas'); s.width = s.height = 128; const q = s.getContext('2d'), r = q.createRadialGradient(64, 64, 0, 64, 64, 64); [[0, '#fffff0ff'], [.07, '#fbffc4ff'], [.14, '#e6f57acc'], [.34, '#cfe65a44'], [.65, '#c2dc4c14'], [1, '#c2dc4c00']].forEach(([a, b]) => r.addColorStop(a, b)); q.fillStyle = r; q.fillRect(0, 0, 128, 128); }
    const n = Math.round(clamp(this.asp * 10, 11, 18)), life = this.rnd(2.8, 3.4); let age = 0;
    const L = Array.from({ length: n }, () => ({ x: this.rnd(.06, .94) * this.asp, y: this.rnd(.14, .5), vx: 0, vy: 0, a: this.rnd(0, 6.3), p: this.rnd(0, 6.3), w: this.rnd(1.6, 2.6), r: this.rnd(.032, .056), d: this.rnd(0, .5) }));
    return (dt, t, hands, _, g) => {
      age += dt; g.setTransform(1, 0, 0, 1, 0, 0);
      for (const f of L) {
        f.a += (Math.random() - .5) * dt * 7; f.vx += Math.cos(f.a) * dt * .05; f.vy += (Math.sin(f.a) * .045 + (clamp(f.y, .14, .56) - f.y) * .5) * dt;
        for (const h of hands) { const q = Math.exp(-((f.x - h.p[0]) ** 2 + (f.y - h.p[1]) ** 2) / .03) * dt; f.vx += clamp(h.v[0], -2, 2) * q * 1.2; f.vy += (clamp(h.v[1], -2, 2) * 1.2 + .25) * q; } // 손바람에 밀려가요
        const k = Math.exp(-dt * 1.1); f.vx *= k; f.vy *= k; f.x += f.vx * dt; f.y += f.vy * dt;
        const on = clamp((age - f.d) / .5, 0, 1) * clamp((life - age - f.d * .5) / .7, 0, 1), b = Math.pow(.5 + .5 * Math.sin(age * f.w + f.p), 1.5), R = f.r * this.H * (.75 + .25 * b);
        g.globalAlpha = on * (.3 + .7 * b); g.drawImage(this.glow, f.x * this.H - R, (1 - f.y) * this.H - R, R * 2, R * 2);
        const z = f.r * this.H * .055, tilt = clamp(f.vx * 6, -1, 1); g.save(); g.translate(f.x * this.H, (1 - f.y) * this.H); g.rotate(tilt); g.globalAlpha = on * (.12 + .5 * b); // 배 끝이 빛나는 작은 딱정벌레
        g.fillStyle = '#2b2018'; g.beginPath(); g.ellipse(0, -z * 1.7, z * .62, z * 1.5, 0, 0, 7); g.fill(); g.fillStyle = '#8c4a2c'; g.beginPath(); g.ellipse(0, -z * 3, z * .5, z * .45, 0, 0, 7); g.fill();
        g.globalAlpha = on * .16; g.fillStyle = '#efe6d2'; for (const m of [-1, 1]) { g.beginPath(); g.ellipse(m * z * 1.5, -z * 2, z * 1.5, z * (.35 + .35 * Math.abs(Math.sin(age * 40 + f.p))), m * -.5, 0, 7); g.fill(); } g.restore();
      }
      g.globalAlpha = 1; return age > life;
    };
  },

  /* ---- 나비: 날아와 물 위에 잠깐 앉았다 가요 ---- */
  butterfly() {
    const A = this.asp, edge = () => { const q = Math.random() * (A + 1); return Math.random() < .5 ? (q < A ? [q, 1.12] : [A + .12, q - A]) : (q < A ? [q, -.12] : [-.12, q - A]); }, // 화면 네 변 중 아무 데나
      spot = [this.rnd(.2, .8) * A, this.rnd(.32, .74)], from = edge(), to = edge(), stay = this.rnd(2, 3), size = clamp(26 / innerHeight, .032, .054);
    let mode = 0, u = 0, x = from[0], y = from[1], z = 1, rot = Math.atan2(spot[0] - from[0], spot[1] - from[1]), flap = 0, dip = 0;
    return (dt, t, hands, water, g) => {
      const px = x, py = y; let open;
      if (mode === 1) {
        u += dt; z = 0; flap += dt * 2.6; open = .66 + .32 * Math.cos(flap); dip += dt;
        if (dip > 1.1) { dip = 0; water.push(spot, spot, .011, .022); } // 앉은 자리에서 아주 작은 물결
        if (u > stay || hands.some(h => Math.hypot(h.p[0] - x, h.p[1] - y) < .17)) { mode = 2; u = 0; flap = 0; water.push(spot, spot, .015, .05); }
      } else {
        u += dt / (mode ? 1.7 : 1.9); const e = mode ? u * u * (1.6 - .6 * u) : 1 - (1 - u) ** 2, a = mode ? spot : from, b = mode ? to : spot; z = mode ? clamp(u * 2.2, 0, 1) : clamp((1 - u) * 1.7, 0, 1);
        x = mix(a[0], b[0], e) + Math.sin(u * 9) * .024 * z; y = mix(a[1], b[1], e) + (Math.sin(u * 12 + 1) * .026 + Math.sin(u * 3.14) * .05) * z;
        flap += dt * (mode || u < .8 ? 25 : 15); open = .56 + .44 * Math.cos(flap);
        const dx = x - px, dy = y - py; if (Math.hypot(dx, dy) > 1e-5) { let d = Math.atan2(dx, dy) - rot; d = Math.atan2(Math.sin(d), Math.cos(d)); rot += d * (1 - Math.exp(-dt * 6 * Math.min(1, z * 2))); }
        if (u >= 1) { if (mode) return true; mode = 1; u = 0; flap = 0; x = spot[0]; y = spot[1]; water.push(spot, spot, .016, .06); }
      }
      const s = size * (1 + z * .22), off = .012 + z * .075;
      this.at(g, x + off * .8, y - off, s, rot); g.globalAlpha = .34 - .2 * z; this.wings(g, open, true); g.globalAlpha = 1;
      this.at(g, x, y, s, rot); this.wings(g, open, false); return false;
    };
  },
  /* 실제 배추흰나비 사진: 날개 한쪽을 좌우로 뒤집어 양쪽에 달고, 폭을 줄였다 늘여 날갯짓을 만들어요 */
  wings(g, open, flat) {
    const im = this.pic.butterfly; if (!im.complete || !im.naturalWidth) return; const u = 1 / 200, W = 240 * u, H = 377 * u, cx = 45 * u, cy = 178 * u;
    if (!this.dark) { const c = this.dark = document.createElement('canvas'); c.width = 240; c.height = 377; const q = c.getContext('2d'); q.drawImage(im, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#17403b'; q.fillRect(0, 0, 240, 377); }
    const al = g.globalAlpha;
    for (const m of [-1, 1]) {
      g.save(); g.scale(m, 1); g.scale(Math.max(.08, open), 1);
      g.drawImage(flat ? this.dark : im, 0, 0, 240, 377, -cx, -cy, W, H);
      if (!flat) { g.globalAlpha = clamp((1 - open) * .3 + (m > 0 ? .07 : 0), 0, .32); g.drawImage(this.dark, 0, 0, 240, 377, -cx, -cy, W, H); g.globalAlpha = al; } // 날개를 세울수록 그늘져요
      g.restore();
    }
  },

  /* ---- 쪼끄만 게: 옆으로 종종종, 멈칫, 다시 종종종 ---- */
  crab(sand) {
    const A = this.asp, r = clamp(8 / innerHeight, .0095, .016), rocks = Object.values(sand.stones());
    const free = (x, y) => x > .07 && x < A - .07 && y > .17 && y < .86 && rocks.every(s => Math.hypot(x - s[0], y - s[1]) > s[2] * 1.2 + .035);
    // 돌을 피해 걸을 수 있는 자리와 방향을 무작위로 골라요
    let life = this.rnd(3.4, 4.2), x0 = A / 2, y0 = .24, th = 0, dir = 1;
    for (let i = 0; i < 80; i++) { const a = this.rnd(.07, A - .07), b = this.rnd(.17, .86), q = this.rnd(-.75, .75), m = Math.random() < .5 ? 1 : -1; if ([0, .08, .16, .24, .32, .4].every(d => free(a + Math.cos(q) * d * m, b + Math.sin(q) * d * m))) { x0 = a; y0 = b; th = q; dir = m; break; } }
    const co = Math.cos(th), si = Math.sin(th); let x = x0, d = 0, v = 0, go = this.rnd(.9, 1.4), rest = 0, ph = 0, trail = 0, age = 0, up = 0, y = y0, scare = 0;
    return (dt, t, hands, sand, g) => {
      age += dt; scare = Math.max(0, scare - dt); for (const h of hands) if (Math.hypot(h.p[0] - x, h.p[1] - y) < .2) { scare = .8; dir = (x - h.p[0]) * co + (y - h.p[1]) * si >= 0 ? 1 : -1; } // 손이 다가오면 반대쪽으로 달아나요
      if (scare) { rest = 0; go = Math.max(go, .6); } else if (rest > 0) { rest -= dt; if (rest <= 0) go = 9; } else if ((go -= dt) <= 0) rest = this.rnd(.35, .6);
      const want = rest > 0 ? 0 : dir * (scare ? .34 : .13) * clamp((age - .5) * 4, 0, 1); v += (want - v) * (1 - Math.exp(-dt * 12)); d += v * dt; const w = .012 * Math.sin(d * 9); x = x0 + co * d - si * w; y = y0 + si * d + co * w; if (!free(x, y) && age > .6) life = Math.min(life, age + .55); // 돌이나 가장자리에 닿으면 파고들어요
      ph += Math.abs(v) * dt / r * 2.1;
      trail += Math.abs(v * dt); if (trail > r * .95) { trail = 0; const j = (Math.random() - .5) * r * .3; sand.dot([x + j - si * r * 1.2, y + co * r * 1.2], [x - j + si * r * 1.75, y - co * r * 1.75], r * .24); }
      up = clamp(age / .55, 0, 1) * clamp((life - age) / .55, 0, 1); const pop = up * up * (3 - 2 * up); // 모래에서 쏙 나왔다가 다시 파고들어요
      // 실제 바닷게 사진: 맨 위 칸은 몸통, 아래 여섯 칸은 다리. 다리마다 뿌리를 축으로 번갈아 움직여요
      const im = this.pic.crab, amp = Math.min(1, Math.abs(v) * 22), rot = -th - .1 * Math.cos(d * 9) + .02 * Math.sin(ph) * amp, u = r * 6.2 / 360 * (.55 + .45 * pop), bob = Math.abs(Math.sin(ph)) * r * .05 * amp; if (!im.complete || !im.naturalWidth) return false;
      if (!this.crabShade) { const c = this.crabShade = document.createElement('canvas'); c.width = 90; c.height = 378; const q = c.getContext('2d'); q.drawImage(im, 0, 0, 90, 378); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#1c130e'; q.fillRect(0, 0, c.width, c.height); }
      for (const shade of [true, false]) {
        const src = shade ? this.crabShade : im, k = shade ? .25 : 1; // 그림자는 작게 줄인 그림을 늘려 부드럽게
        this.at(g, x + (shade ? r * .22 : 0), y + bob - (shade ? r * .26 : 0), u, rot); g.globalAlpha = (shade ? .5 : 1) * pop;
        [[108, 115], [122, 147], [132, 151], [224, 115], [211, 142], [203, 149]].forEach(([px, py], i) => {
          const s = Math.sin(ph * .9 + i * 2.1 + (i > 2 ? 3.14 : 0)), lift = Math.max(0, Math.cos(ph * .9 + i * 2.1 + (i > 2 ? 3.14 : 0)));
          g.save(); g.translate(px - 180, py - 108); g.rotate(s * .13 * amp); g.scale(1 - lift * .09 * amp, 1); g.drawImage(src, 0, 216 * (i + 1) * k, 360 * k, 216 * k, -px, -py, 360, 216); g.restore();
        });
        g.drawImage(src, 0, 0, 360 * k, 216 * k, -180, -108, 360, 216);
      }
      g.globalAlpha = 1;
      return age > life;
    };
  },
};
