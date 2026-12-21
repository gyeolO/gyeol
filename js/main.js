/* 화면 전환, 손의 움직임, 매 프레임 */
const LIST = [
  { id: 'wind', name: '바람', hint: '천천히 쓸어보세요. 바람이 손을 따라옵니다.', bar: '#5c6b7d' },
  { id: 'water', name: '물', hint: '수면에 손끝을 대보세요.', bar: '#b9d3cb', ink: true, play: true },
  { id: 'silk', name: '비단', hint: '천을 길게 쓸어보세요. 사락사락 스칩니다.', bar: '#6d3338' },
  { id: 'sand', name: '모래', hint: '갈퀴질하듯 결을 내보세요.', bar: '#d9d0c4', ink: true },
  { id: 'string', name: '현', hint: '줄을 당겼다 놓거나, 한 번에 쓸어보세요.', bar: '#18202a', play: true },
];
let capT = 0;
const caption = text => { $('#cap span').textContent = text; $('#cap').classList.add('on'); clearTimeout(capT); capT = setTimeout(() => $('#cap').classList.remove('on'), 4200); };
if (!GL_OK) { $('#nogl').hidden = false; $('#enter').hidden = true; }
else {
  const air = new Air(), make = { wind: () => new Wind(air), water: () => new Water(), silk: () => new Silk(), sand: () => new Sand(), string: () => new Strings() };
  const made = {}, still = matchMedia('(prefers-reduced-motion: reduce)');
  let cur = null, curId = '', asp = 0, scale = Math.min(devicePixelRatio || 1, 2), begun = false, idle = 0, ghost = null, swapT = 0;
  const ptr = new Map();

  function fit(force) {
    const w = Math.round(innerWidth * scale), h = Math.round(innerHeight * scale); if (!w || !h) return;
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    const a = w / h;
    // 주소창이 접히는 정도로는 그려둔 모래를 지우지 않아요
    if (force || Math.abs(a / asp - 1) > .14 || !asp) { asp = a; air.size(a); for (const k in made) made[k].size(a); if (Play.song) { Play.dots(); Play.show(); } }
  }
  function open(id) {
    const m = LIST.find(x => x.id === id) || LIST[0]; if (m.id === curId) return;
    const first = !curId; Play.stop(); curId = m.id; ptr.clear(); ghost = null; idle = 0; document.body.classList.remove('touching');
    document.querySelectorAll('#scenes button').forEach(b => b.dataset.id === m.id ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
    const go = () => {
      if (!made[m.id]) { made[m.id] = make[m.id](); made[m.id].size(asp); } else if (m.id !== 'sand') { made[m.id].size(asp); }
      air.size(asp); cur = made[m.id]; Life.enter(m.id); cv.classList.remove('swap'); document.body.classList.toggle('ink', !!m.ink); document.body.dataset.scene = m.id; $('meta[name=theme-color]').content = m.bar; document.body.style.background = m.bar; $('#clear').hidden = m.id !== 'sand'; $('#play').hidden = !m.play;
      if (begun) { Sound.enter(m.id); caption(m.hint); }
    };
    clearTimeout(swapT); if (first) go(); else { cv.classList.add('swap'); document.body.style.background = m.bar; swapT = setTimeout(go, 520); }
    try { history.replaceState(null, '', '#' + m.id); } catch (e) {}
  }
  $('#scenes').innerHTML = LIST.map(m => `<button data-id="${m.id}">${m.name}</button>`).join('');
  $('#scenes').addEventListener('click', e => { const b = e.target.closest('button'); if (b) open(b.dataset.id); });
  addEventListener('keydown', e => { if (begun && !document.querySelector('dialog[open]') && /^[1-5]$/.test(e.key) && !e.metaKey && !e.ctrlKey && !e.altKey) open(LIST[e.key - 1].id); });

  // 연주하기: 노래 목록
  const songs = $('#songs');
  $('#songList').innerHTML = SONGS.map((g, i) => `<li><button data-i="${i}"><b>${g.name}</b><span>음 ${g.notes.length}개</span></button></li>`).join('');
  const openSongs = () => { if (cur?.setPads && !cv.classList.contains('swap')) songs.showModal(); };
  $('#play').addEventListener('click', openSongs); $('#pbList').addEventListener('click', openSongs);
  $('#songsX').addEventListener('click', () => songs.close());
  songs.addEventListener('click', e => { if (e.target === songs) return songs.close(); const b = e.target.closest('[data-i]'); if (!b) return; songs.close(); ptr.clear(); Play.start(cur, SONGS[+b.dataset.i]); caption('빛나는 자리를 차례로 눌러보세요.'); });
  $('#pbDemo').addEventListener('click', () => Play.toggleDemo()); $('#pbEnd').addEventListener('click', () => Play.stop());

  Rec.init();

  $('#enter').addEventListener('click', () => {
    if (begun) return; begun = true; Sound.start(); Sound.enter(curId); $('#cover').classList.add('gone'); $('#cover').setAttribute('inert', ''); document.body.classList.remove('intro');
    setTimeout(() => { $('#cover').hidden = true; }, 1500); setTimeout(() => caption(LIST.find(x => x.id === curId).hint), 1200);
    [5, 7, 9].forEach((n, i) => setTimeout(() => { if (Sound.mix().melody) Sound.bell(n, .5, i * .5 - .5); }, i * 190));
  });
  for (const ev of ['pointerup', 'touchend']) addEventListener(ev, () => { if (begun) Sound.start(); }, { passive: true }); // 전화 등으로 끊긴 소리 되살리기
  document.addEventListener('visibilitychange', () => { if (!Sound.ac) return; Rec.hold(document.hidden); if (document.hidden) Sound.ac.suspend(); else Sound.ac.resume(); });
  // 소리 고르기
  const snd = $('#sndBox'), NAMES = { all: '전체 소리', melody: '멜로디', wind: '바람소리', water: '물소리', silk: '비단소리', sand: '모래소리', string: '현소리' };
  $('#sndList').innerHTML = Object.entries(NAMES).map(([k, n]) => `<li><button role="switch" data-k="${k}"><b>${n}</b>${k === 'melody' ? '<span>끄면 음 없이 풍경의 소리만 들려요</span>' : ''}<i></i></button></li>`).join('');
  const drawSnd = () => { const m = Sound.mix(); $('#sndT').textContent = `‘${LIST.find(x => x.id === curId).name}’에서 들을 소리`; snd.classList.toggle('off', !Sound.on); snd.querySelectorAll('li').forEach(l => { const k = l.firstChild.dataset.k; l.hidden = k !== 'all' && !(k in m); }); // 이 풍경의 소리만 $('#snd').textContent = Sound.on ? '소리' : '소리 꺼짐';
    snd.querySelectorAll('[data-k]').forEach(b => b.setAttribute('aria-checked', b.dataset.k === 'all' ? Sound.on : m[b.dataset.k])); };
  $('#snd').addEventListener('click', () => { if (!begun || cv.classList.contains('swap')) return; drawSnd(); Rec.side(); snd.showModal(); });
  $('#sndX').addEventListener('click', () => snd.close());
  snd.addEventListener('click', e => { if (e.target === snd) return snd.close(); const k = e.target.closest('[data-k]')?.dataset.k; if (!k) return;
    if (k === 'all') Sound.setOn(!Sound.on); else { const v = !Sound.mix()[k]; Sound.set(k, v); if (v) Sound.ring(4, .5, 0); } drawSnd(); });
  $('#clear').addEventListener('click', () => made.sand?.clear());
  const de = document.documentElement, rq = de.requestFullscreen || de.webkitRequestFullscreen; if (!rq) $('#full').hidden = true;
  $('#full').addEventListener('click', () => { if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen || document.webkitExitFullscreen).call(document); else rq.call(de)?.catch?.(() => {}); });
  for (const ev of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(ev, () => { $('#full').textContent = document.fullscreenElement || document.webkitFullscreenElement ? '닫기' : '전체 화면'; });

  const at = e => [e.clientX / innerHeight, 1 - e.clientY / innerHeight];
  cv.addEventListener('pointerdown', e => { if (!begun || !cur || e.button) return; try { cv.setPointerCapture(e.pointerId); } catch (_) {} const p = at(e), id = e.pointerId;
    if (ptr.has(id)) cur.up?.(id); ptr.set(id, { p: [...p], to: p, first: false, v: [0, 0] });
    cur.touch({ a: p, b: p, v: [0, 0], sp: 0, id, first: true, ghost: false }, performance.now()); // 누르는 순간 바로 울리게
    document.body.classList.add('touching'); });
  cv.addEventListener('pointermove', e => { const q = ptr.get(e.pointerId); if (q) q.to = at(e); });
  const up = e => { const q = ptr.get(e.pointerId); if (q) q.up = true; };
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) cv.addEventListener(ev, up);
  // 앱 속 브라우저에서도 화면이 같이 밀리지 않게
  cv.addEventListener('touchstart', e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
  document.addEventListener('touchmove', e => { if (e.cancelable && !e.target.closest?.('dialog')) e.preventDefault(); }, { passive: false });
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); setTimeout(() => location.reload(), 300); });

  /* 아무도 만지지 않을 때 혼자 지나가는 바람 */
  function drift(dt, t) {
    idle = ptr.size ? 0 : idle + dt; if (Play.song || (begun && idle < 7) || still.matches || !['wind', 'silk', 'water'].includes(curId)) { ghost = null; return; }
    const k = t * .55, p = [asp * (.5 + .46 * Math.sin(k)), .42 + .16 * Math.sin(k * 1.7 + 1)], a = ghost || p; ghost = p;
    const v = [(p[0] - a[0]) / dt, (p[1] - a[1]) / dt]; cur.touch({ a, b: p, v, sp: Math.hypot(...v), id: -1, ghost: true, first: false }, 0);
  }
  let last = performance.now(), T = 0, slow = 0, frames = 0;
  function loop(now) {
    requestAnimationFrame(loop); const raw = (now - last) / 1000; last = now; const dt = clamp(raw, .001, .033); T += dt; if (!cur || document.hidden) return;
    let sp = 0, x = .5, y = .5;
    for (const [id, q] of ptr) {
      const k = q.first ? 1 : 1 - Math.exp(-dt * 22), a = [...q.p], b = [mix(a[0], q.to[0], k), mix(a[1], q.to[1], k)], v = [(b[0] - a[0]) / dt, (b[1] - a[1]) / dt];
      q.v = [mix(q.v[0], v[0], .5), mix(q.v[1], v[1], .5)]; const s = Math.hypot(...q.v); q.p = b;
      cur.touch({ a, b, v: q.v, sp: s, id, first: q.first, ghost: false }, now); q.first = false; if (s > sp) { sp = s; x = b[0] / asp; y = b[1]; }
      if (q.up && Math.hypot(q.to[0] - b[0], q.to[1] - b[1]) < .004) { ptr.delete(id); cur.up?.(id); if (!ptr.size) document.body.classList.remove('touching'); }
    }
    Play.tick(dt); drift(dt, T); Sound.move(sp, x, y, dt); cur.frame(dt, T); if (begun) Life.frame(dt, T, [...ptr.values()], cur);
    // 느린 기기에서는 해상도를 조금씩 낮춰 부드러움을 지켜요
    if (raw < .2) { frames++; slow += raw; if (frames >= 50) { if (slow / frames > .024 && scale > .8) { scale = Math.max(.8, scale * .82); fit(); } frames = 0; slow = 0; } }
  }
  addEventListener('resize', () => fit());
  fit(); open(location.hash.slice(1)); requestAnimationFrame(loop);
}
