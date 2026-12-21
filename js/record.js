/* 저장할 때 3초 보여줄 쿠팡 파트너스 광고. 둘 중 하나만 채우면 돼요.
   - 배너 코드: 파트너스에서 받은 <iframe src="..."> 의 src 주소를 iframe에
   - 상품 링크: link에 파트너스 링크(https://link.coupang.com/...), image와 text에 상품 사진 주소와 이름
   풍경마다 다르게 하려면 scenes에 풍경 이름(wind, water, sand, string)으로 같은 항목을 적어요.
   비어 있으면 광고 없이 바로 저장돼요. 같은 사람에게는 every시간에 한 번만 보여줘요.
   광고를 누르지 않아도 저장되어야 해요. 방문이나 클릭을 저장 조건으로 바꾸지 마세요. */
const AD = { iframe: '', link: '', image: '', text: '', sec: 3, every: 2,
  scenes: {
    // 풍경마다 상품 여러 개. 옆으로 넘겨 봐요. { link: 파트너스 링크, image: 상품 사진, alt: 상품 이름 }
    water: { items: [
      { link: 'https://link.coupang.com/a/jEqX5BshR6', image: 'img/ad-water.webp', alt: 'LED 샌드아트 무드등' },
    ] },
  } };
const adOk = u => /^https:\/\/([\w-]+\.)*coupang\.com\//.test(u || '');
const adOf = id => { const A = { ...AD, ...AD.scenes[id] }; A.items = (A.items || [A]).filter(x => adOk(x.link)); return A; };

/* 녹음하기: 이 사이트가 내는 소리만 담아요. 마이크는 쓰지 않고, 파일은 어디로도 보내지 않아요. */
const Rec = {
  mr: null, blob: null, url: '', ext: '', sec: 0, t0: 0, tick: 0, busy: false, wait: 0,
  ok: !!window.MediaRecorder,
  time(s) { s = Math.floor(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); },
  len() { return this.sec + (this.mr?.state === 'recording' ? (performance.now() - this.t0) / 1000 : 0); },
  label() {
    const b = $('#rec'), on = !!this.mr; b.classList.toggle('on', on); b.innerHTML = on ? `${this.time(this.len())}<span> 멈추기</span>` : this.blob ? '내 녹음' : '녹음하기';
    b.setAttribute('aria-label', on ? '녹음 멈추기' : b.textContent);
  },
  start() {
    Sound.start(); if (!Sound.ac || this.mr || this.busy) return; this.drop();
    if (!Sound.tap) { Sound.tap = Sound.ac.createMediaStreamDestination(); Sound.lim.connect(Sound.tap); }
    const mime = ['audio/mp4;codecs=mp4a.40.2', 'audio/webm;codecs=opus'].find(m => MediaRecorder.isTypeSupported(m)), parts = [];
    let mr; try { mr = new MediaRecorder(Sound.tap.stream, { ...(mime && { mimeType: mime }), audioBitsPerSecond: 192000 }); mr.start(1000); } catch (e) { return caption('이 브라우저에서는 녹음할 수 없어요.'); }
    this.mr = mr; this.sec = 0; this.t0 = performance.now();
    mr.ondataavailable = e => { if (e.data.size) parts.push(e.data); };
    mr.onstop = () => this.done(new Blob(parts, { type: mr.mimeType }));
    this.tick = setInterval(() => this.label(), 250); this.label(); caption('녹음하고 있어요. 자유롭게 연주해 보세요.');
  },
  stop() { const mr = this.mr; if (!mr) return; this.sec = this.len(); this.mr = null; this.busy = true; clearInterval(this.tick); mr.stop(); this.label(); },
  /* 다른 앱에 다녀오는 동안은 잠시 멈춰요 */
  hold(hidden) { const mr = this.mr; if (!mr) return; if (hidden && mr.state === 'recording') { this.sec = this.len(); mr.pause(); } else if (!hidden && mr.state === 'paused') { mr.resume(); this.t0 = performance.now(); } },
  async done(raw) {
    this.ext = 'm4a';
    if (!/mp4/.test(raw.type)) { // 어느 기기에서나 열리도록 wav로 바꿔요
      try { raw = this.wav(await Sound.ac.decodeAudioData(await raw.arrayBuffer())); this.ext = 'wav'; } catch (e) { this.ext = /ogg/.test(raw.type) ? 'ogg' : 'webm'; }
    }
    this.busy = false; this.blob = raw; this.url = URL.createObjectURL(raw); this.label(); this.show();
  },
  wav(b) {
    const C = b.numberOfChannels, n = b.length, v = new DataView(new ArrayBuffer(44 + n * C * 2)), s = (o, x) => [...x].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
    s(0, 'RIFF'); v.setUint32(4, 36 + n * C * 2, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, C, true); v.setUint32(24, b.sampleRate, true); v.setUint32(28, b.sampleRate * C * 2, true); v.setUint16(32, C * 2, true); v.setUint16(34, 16, true); s(36, 'data'); v.setUint32(40, n * C * 2, true);
    const ch = Array.from({ length: C }, (_, c) => b.getChannelData(c)); for (let i = 0, o = 44; i < n; i++) for (let c = 0; c < C; c++, o += 2) v.setInt16(o, clamp(ch[c][i], -1, 1) * 32767, true);
    return new Blob([v], { type: 'audio/wav' });
  },
  drop() { if (this.url) URL.revokeObjectURL(this.url); this.blob = null; this.url = ''; this.saved = false; $('#recPlay').removeAttribute('src'); this.label(); },
  show() { const a = $('#recPlay'); if (a.src !== this.url) a.src = this.url; $('#recLen').textContent = this.time(this.sec); this.note(); $('#recBox').showModal(); },
  note(x) { $('#recNote').textContent = x || (this.saved ? '저장했어요. 새로 녹음하면 여기 있는 녹음은 사라져요.' : '아직 저장하지 않았어요. 새로 녹음하거나 사이트를 닫으면 사라져요.'); },
  save() {
    if (this.wait || !this.blob) return; const A = adOf(Sound.scene), fr = adOk(A.iframe), ln = A.items.length > 0;
    let last = 0; try { last = +localStorage.getItem('gyeol.ad') || 0; } catch (e) {}
    if ((!fr && !ln) || Date.now() - last < AD.every * 3600e3) return this.file(); // 광고가 없거나, 최근에 이미 봤으면 바로 저장
    try { localStorage.setItem('gyeol.ad', Date.now()); } catch (e) {}
    $('#adStrip').hidden = fr; $('#ad .adHead').hidden = fr; $('#adFrame').hidden = !fr;
    if (fr) { if ($('#adFrame').src !== A.iframe) $('#adFrame').src = A.iframe; } else this.fill($('#adStrip'), A.items);
    $('#ad').hidden = false;
    let n = A.sec; const b = $('#recSave'); b.disabled = true;
    const go = () => { if (n <= 0) { this.calm(); $('#ad').hidden = false; return this.file(); } b.textContent = `${n}초 뒤 저장돼요`; n--; this.wait = setTimeout(go, 1000); }; go();
  },
  /* 소리 설정 창 옆의 광고: 막는 것 없이 그 풍경에 광고가 있을 때만 보여요 */
  side() {
    const A = adOf(Sound.scene), el = $('#sndAd'), on = A.items.length > 0; el.hidden = !on; $('#sndBox').classList.toggle('wide', on); if (!on) return;
    this.fill(el.querySelector('.strip'), A.items);
  },
  /* 광고 띠 채우기: 사진이 있으면 사진, 없으면 이름 */
  fill(box, items) {
    box.replaceChildren(...items.map(x => { const a = document.createElement('a'); a.href = x.link; a.target = '_blank'; a.rel = 'sponsored noopener';
      if (x.image) { const im = new Image(); im.src = x.image; im.alt = x.alt || x.text || '광고 상품'; im.loading = 'lazy'; a.append(im); } else { const b = document.createElement('b'); b.textContent = x.text || x.alt || '쿠팡에서 둘러보기'; a.append(b); } return a; }));
    box.classList.toggle('one', items.length === 1); box.scrollLeft = 0;
  },
  calm() { clearTimeout(this.wait); this.wait = 0; $('#ad').hidden = true; const b = $('#recSave'); b.disabled = false; b.textContent = '기기에 저장'; },
  file() {
    const d = new Date(), p = x => String(x).padStart(2, '0'), a = document.createElement('a'); a.href = this.url; a.download = `결 ${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}.${this.ext}`;
    document.body.append(a); a.click(); a.remove(); this.saved = true; this.note('저장을 시작했어요. 기기의 다운로드 폴더를 확인해 주세요.');
  },
  init() {
    if (!this.ok) { $('#rec').hidden = true; return; } const box = $('#recBox');
    $('#rec').addEventListener('click', () => { if (this.mr) this.stop(); else if (this.blob) this.show(); else this.start(); });
    $('#recSave').addEventListener('click', () => this.save()); $('#recNew').addEventListener('click', () => { box.close(); this.start(); });
    $('#recX').addEventListener('click', () => box.close()); box.addEventListener('click', e => { if (e.target === box) box.close(); });
    box.addEventListener('close', () => { this.calm(); $('#recPlay').pause(); });
    addEventListener('beforeunload', e => { if (this.mr || (this.blob && !this.saved)) { e.preventDefault(); e.returnValue = ''; } });
  },
};
