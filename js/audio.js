/* 모든 소리는 녹음 파일 없이 그 자리에서 만들어요. 음은 5음계만 써서 어떻게 쓸어도 어울려요. */
const Sound = {
  ac: null, on: true, scale: [0, 2, 4, 7, 9], root: 146.83,
  start() {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {} // 아이폰 무음 스위치에서도 들리게
    this.android = /Android/i.test(navigator.userAgent);
    this.media(); // 무음 모드에서도 미디어로 들리게
    if (this.ac) { if (this.ac.state !== 'running' && !document.hidden) this.ac.resume(); if (this.viaMedia && this.player.paused && !document.hidden) this.player.play().catch(() => {}); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const a = this.ac = new C(), sr = a.sampleRate;
    /* 휴대폰 스피커는 작고 낮은 소리를 잘 못 내요. 휴대폰에서는 소리를 키우고 큰 소리는 눌러 고르게 맞춰요 (녹음에도 그대로 담겨요) */
    const phone = this.phone = matchMedia('(pointer: coarse)').matches && !matchMedia('(hover: hover)').matches;
    this.out = a.createGain(); this.out.gain.value = phone ? 2 : .9;
    const lim = a.createDynamicsCompressor(); lim.threshold.value = phone ? -24 : -10; lim.ratio.value = phone ? 12 : 8; lim.knee.value = phone ? 8 : 12; lim.attack.value = .003; lim.release.value = .2;
    const make = a.createGain(); make.gain.value = phone ? 2.6 : 1; lim.connect(make);
    const clip = a.createWaveShaper(); clip.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * 1.15) / Math.tanh(1.15)); make.connect(clip); // 혹시 넘치는 소리는 부드럽게 눌러요
    this.lim = clip; this.spk = a.createGain(); this.spk.gain.value = this.on ? 1 : 0; // 소리를 꺼도 녹음에는 담겨요
    /* 휴대폰 스피커가 못 내는 낮은 소리는 덜고, 잘 들리는 소리는 살려요 */
    if (phone) { const hp = a.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 190; hp.Q.value = .7; const pr = a.createBiquadFilter(); pr.type = 'peaking'; pr.frequency.value = 2600; pr.Q.value = .8; pr.gain.value = 6; this.out.connect(hp).connect(pr).connect(lim); }
    else this.out.connect(lim);
    clip.connect(this.spk);
    /* 안드로이드 크롬은 웹 소리를 미디어보다 작게 내요. 녹음을 들을 때처럼 미디어(audio 태그)로 내보내요. 안 되면 원래 길로 */
    const direct = () => { try { this.spk.disconnect(); } catch (e) {} this.spk.connect(a.destination); this.viaMedia = false; };
    if (this.android && a.createMediaStreamDestination) {
      const ms = a.createMediaStreamDestination(), el = this.player = new Audio(); this.spk.connect(ms); el.srcObject = ms.stream; el.setAttribute('playsinline', ''); this.viaMedia = true;
      el.play().catch(direct);
      document.addEventListener('visibilitychange', () => { if (!document.hidden && this.viaMedia && el.paused) el.play().catch(() => {}); });
    } else direct();
    // 넓은 공간의 울림
    const len = Math.floor(sr * 4.2), ir = a.createBuffer(2, len, sr);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < len; i++) { const t = i / len, k = .55 - .47 * t; lp += ((Math.random() * 2 - 1) - lp) * k; d[i] = lp * Math.pow(1 - t, 3.2) * Math.min(1, i / (sr * .012)); } }
    const rv = a.createConvolver(); rv.buffer = ir; this.wet = a.createGain(); this.wet.gain.value = 1; const wg = a.createGain(); wg.gain.value = .55; this.wet.connect(rv).connect(wg).connect(this.out);
    this.dry = a.createGain(); this.dry.connect(this.out);
    // 부드러운 바람의 재료 (분홍 소음)
    const n = sr * 6, nb = this.noise = a.createBuffer(2, n, sr);
    for (let c = 0; c < 2; c++) { const d = nb.getChannelData(c); let x = 0, y = 0, z = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; x = .997 * x + .03 * w; y = .963 * y + .075 * w; z = .57 * z + .25 * w; d[i] = (x + y + z) * .8; } for (let i = 0; i < 2000; i++) d[i] = d[i] * i / 2000 + d[n - 2000 + i] * (1 - i / 2000); }
    this.noiseEnd = 6 - 2000 / sr;
  },
  /* 아이폰은 무음 스위치를 켜면 웹 소리를 꺼요. 소리 없는 오디오를 함께 틀어두면 음악처럼 '미디어'로 취급돼 들려요 */
  media() {
    if (document.hidden || this.android) return; let m = this.silent; // 안드로이드는 무음 모드와 상관없이 미디어로 나와요
    if (!m) {
      const sr = 8000, n = sr / 2, v = new DataView(new ArrayBuffer(44 + n)), s = (o, x) => [...x].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
      s(0, 'RIFF'); v.setUint32(4, 36 + n, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, sr, true); v.setUint32(28, sr, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); s(36, 'data'); v.setUint32(40, n, true);
      for (let i = 0; i < n; i++) v.setUint8(44 + i, 128); // 8비트 무음
      m = this.silent = document.createElement('audio'); m.src = URL.createObjectURL(new Blob([v], { type: 'audio/wav' })); m.loop = true; m.preload = 'auto'; m.setAttribute('playsinline', ''); m.setAttribute('x-webkit-airplay', 'deny'); m.volume = 0.01;
      document.addEventListener('visibilitychange', () => { if (document.hidden) m.pause(); });
    }
    if (m.paused) m.play().catch(() => {});
  },
  setOn(v) { this.on = v; if (this.ac) this.spk.gain.setTargetAtTime(v ? 1 : 0, this.ac.currentTime, .08); },
  /* i: 5음계에서 몇 번째 음인지, 또는 { st: 기준음에서 몇 반음 위인지 } */
  note(i) { if (typeof i === 'object') return this.root * 2 ** (i.st / 12); const n = this.scale.length; return this.root * 2 ** ((this.scale[((i % n) + n) % n] + 12 * Math.floor(i / n)) / 12); },
  bus(pan, wet, dry) { const a = this.ac, p = a.createStereoPanner(); p.pan.value = clamp(pan, -1, 1) * .7; const w = a.createGain(), d = a.createGain(); w.gain.value = wet; d.gain.value = dry; p.connect(w).connect(this.wet); p.connect(d).connect(this.dry); return p; },
  partial(dst, f, vol, t, atk = .004, f2) {
    const a = this.ac, t0 = a.currentTime, o = a.createOscillator(), g = a.createGain(); o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + .09);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + atk); g.gain.setTargetAtTime(0, t0 + atk, t / 4.5); o.connect(g).connect(dst); o.start(t0); o.stop(t0 + t + .1);
  },
  /* 풍경(風磬) 같은 맑은 종 */
  bell(i, v, pan) { if (!this.ac) return; const f = this.note(i), b = this.bus(pan, .9, .35); this.partial(b, f, .13 * v, 3.2, .006); this.partial(b, f * 2.004, .05 * v, 2.2); this.partial(b, f * 2.76, .035 * v, 1.1); this.partial(b, f * 5.4, .014 * v, .5); },
  drop(i, v, pan) { if (!this.ac) return; const f = this.note(i), b = this.bus(pan, .85, .45); this.partial(b, f * .82, .2 * v, 1.1, .003, f); this.partial(b, f * 2.01, .02 * v, .3); },
  /* 줄을 뜯는 소리: 줄의 떨림을 그대로 계산해서 만들어요 (Karplus-Strong) */
  harps: new Map(),
  harp(i, v, pan) {
    if (!this.ac) return; const a = this.ac, sr = a.sampleRate; const key = Math.round(this.note(i) * 10); let buf = this.harps.get(key);
    if (!buf) {
      const f = this.note(i), N = sr / f, L = Math.floor(N - .5), fr = N - .5 - L, n = Math.floor(sr * 3.4), line = new Float32Array(L + 1); buf = a.createBuffer(1, n, sr); const d = buf.getChannelData(0);
      let lp = 0; for (let k = 0; k <= L; k++) { lp += ((Math.random() * 2 - 1) - lp) * .42; line[k] = lp; } const m = line.reduce((x, y) => x + y, 0) / (L + 1); for (let k = 0; k <= L; k++) line[k] -= m;
      const damp = Math.pow(.001, 1 / (f * 3.6)); let at = 0, prev = 0, pk = 0;
      for (let k = 0; k < n; k++) { const s0 = line[at], s1 = line[(at + 1) % (L + 1)], s = s1 * (1 - fr) + s0 * fr; d[k] = s; line[at] = damp * .5 * (s + prev); prev = s; at = (at + 1) % (L + 1); pk = Math.max(pk, Math.abs(s)); }
      for (let k = 0; k < n; k++) d[k] *= .8 / pk * Math.min(1, (n - k) / 4000); this.harps.set(key, buf);
    }
    const s = a.createBufferSource(), g = a.createGain(), lp = a.createBiquadFilter(); s.buffer = buf; g.gain.value = .42 * v; lp.type = 'lowpass'; lp.frequency.value = 1400 + 5200 * v;
    s.connect(lp).connect(g).connect(this.bus(pan, .6, .75)); s.start();
  },
  /* ---- 소리 고르기: 풍경마다 멜로디와 그 풍경의 소리를 켜고 꺼요. 모래에는 멜로디가 없어요 ---- */
  KINDS: ['wind', 'water', 'sand', 'string'], mixes: {}, scene: 'wind', voices: {},
  mix(id = this.scene) { return this.mixes[id] ||= { ...(id !== 'sand' && { melody: true }), [id]: true }; },
  load() { try { const m = JSON.parse(localStorage.getItem('gyeol.sound')) || {}; for (const id of this.KINDS) for (const k in this.mix(id)) if (typeof m[id]?.[k] === 'boolean') this.mixes[id][k] = m[id][k]; } catch (e) {} },
  set(k, v) { this.mix()[k] = v; try { localStorage.setItem('gyeol.sound', JSON.stringify(this.mixes)); } catch (e) {} this.apply(); },
  /* 손이 닿아 울리는 순간. 멜로디를 끄면 음 대신 물방울, 줄 튕기는 소리처럼 음정 없는 소리만 나요 */
  ring(i, v, pan) {
    const m = this.mix(), k = this.scene; if (!this.ac || !m[k]) return;
    if (m.melody) this[{ wind: 'bell', water: 'drop', string: 'harp' }[k]]?.(i, v, pan); else if (k === 'water') this.drip(v, pan); else if (k === 'string') this.pluck(v, pan);
  },
  /* 똑, 하고 떨어지는 물방울 */
  drip(v, pan) { if (!this.ac) return; const f = 230 + Math.random() * 230, b = this.bus(pan, .8, .6); this.partial(b, f, .34 * v, .34, .003, f * 1.45); if (this.phone) this.partial(b, f * 3.02, .07 * v, .16, .002, f * 4.1); /* 작은 스피커에서도 또렷하게 */ if (Math.random() < .4) setTimeout(() => this.partial(b, f * 1.25, .12 * v, .24, .003, f * 1.75), 70 + Math.random() * 60); },
  /* 손으로 막은 줄을 튕기는 소리 */
  pluck(v, pan) {
    if (!this.ac) return; const a = this.ac, t = a.currentTime, b = this.bus(pan, .35, .9);
    for (const [f, q, vol, len] of [[1500 + Math.random() * 900, 1.2, .5, .03], [230 + Math.random() * 60, 2, 1.5, .07]]) { const s = a.createBufferSource(), p = a.createBiquadFilter(), g = a.createGain(); s.buffer = this.noise; p.type = 'bandpass'; p.frequency.value = f; p.Q.value = q; g.gain.setValueAtTime(vol * v, t); g.gain.setTargetAtTime(0, t + .003, len); s.connect(p).connect(g).connect(b); s.start(t, Math.random() * 5, .6); }
  },
  /* 저절로 떨어지는 물방울 (멜로디를 끄고 물소리를 켰을 때) */
  fall(pan) { const m = this.mix(); if (m.water && !m.melody && !document.body.classList.contains('play')) this.drip(.3 + Math.random() * .4, pan); },

  enter(id) { this.scene = id; if (!this.ac) return; for (const k in this.voices) this.hush(k); this.apply(); },
  apply() { if (!this.ac) return; const m = this.mix(); for (const k of [...this.KINDS, 'pad']) { const on = k === 'pad' ? m.melody : m[k]; if (on && !this.voices[k]) this.voices[k] = this.voice(k); else if (!on && this.voices[k]) this.hush(k); } },
  hush(k) { const old = this.voices[k], t = this.ac.currentTime; delete this.voices[k]; old.g.gain.cancelScheduledValues(t); old.g.gain.setTargetAtTime(0, t, .35); setTimeout(() => { old.src.forEach(s => { try { s.stop(); } catch (e) {} }); old.g.disconnect(); }, 2500); },
  /* 쓸 때 계속 나는 소리 하나. 'pad'는 아주 작게 깔리는 화음 */
  voice(kind) {
    const a = this.ac, t = a.currentTime, g = a.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(1, t, .8); const w = a.createGain(); w.gain.value = .5; g.connect(this.dry); g.connect(w).connect(this.wet);
    const src = [], V = { kind, g, src, e: 0 };
    if (kind === 'pad') {
      const chord = { wind: [0, 3, 5], water: [0, 2, 6], string: [0, 3, 6] }[this.scene];
      chord.forEach((i, n) => { if (!n) return; const o = a.createOscillator(), k = a.createGain(), l = a.createOscillator(), lg = a.createGain(); o.frequency.value = this.note(i); o.detune.value = n * 3 - 3; k.gain.value = .0009; // 배경 화음의 크기
        l.frequency.value = .05 + n * .023; lg.gain.value = .0005; l.connect(lg).connect(k.gain); o.connect(k).connect(g); o.start(); l.start(); src.push(o, l); });
      return V;
    }
    const bands = { wind: [[420, 1.1, 1], [1150, 5, .5], [2600, 3, .16]], water: [[520, 1.4, .34], [1500, 2.5, .1]], sand: [[1900, .7, .5], [5200, .9, .5]], string: [] }[kind];
    V.pan = a.createStereoPanner(); V.mv = a.createGain(); V.mv.gain.value = 0; V.mv.connect(V.pan).connect(g);
    V.f = bands.map(([f, q, v]) => { const s = a.createBufferSource(), b = a.createBiquadFilter(), k = a.createGain(); s.buffer = this.noise; s.loop = true; s.loopEnd = this.noiseEnd; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; k.gain.value = v; s.connect(b).connect(k).connect(V.mv); s.start(0, Math.random() * 4); src.push(s); return { b, f }; });
    return V;
  },
  /* 매 프레임: 손의 빠르기(speed)와 자리(x, y: 0~1) */
  move(speed, x, y, dt) {
    if (!this.ac) return; const t = this.ac.currentTime;
    for (const V of Object.values(this.voices)) {
      if (!V.mv) continue; const e = clamp(speed / ({ wind: 4 }[V.kind] || 2.2), 0, 1), up = e > V.e;
      V.e += (e - V.e) * (1 - Math.exp(-dt * (up ? { wind: 4 }[V.kind] || 9 : { wind: 1.3 }[V.kind] || 5))); const s = V.e; // 바람은 손을 떼도 천천히 잦아들어요
      V.mv.gain.setTargetAtTime(Math.pow(s, 1.3) * (V.kind === 'wind' ? 1.25 : 1.1), t, .04); if (speed > 0) V.pan.pan.setTargetAtTime((x - .5) * 1.3, t, .12);
      V.f.forEach((f, i) => f.b.frequency.setTargetAtTime(f.f * (V.kind === 'wind' ? (.7 + s * .9 + (i === 1 ? y * .8 : 0)) : .85 + s * .5), t, .1));
    }
  },
};
Sound.load();
