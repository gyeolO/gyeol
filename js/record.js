/* 저장할 때 3초 보여줄 쿠팡 파트너스 광고.
   link가 비어 있으면 광고 없이 바로 저장돼요. image와 text는 파트너스에서 받은 배너 이미지 주소와 상품 이름이에요.
   광고를 누르지 않아도 저장되어야 해요. 방문이나 클릭을 저장 조건으로 바꾸지 마세요. */
const AD = { link: '', image: '', text: '', sec: 3 };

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
    if (this.wait || !this.blob) return; if (!/^https:\/\//.test(AD.link)) return this.file();
    const a = $('#adLink'), im = $('#adImg'); a.href = AD.link; im.hidden = !AD.image; if (AD.image) im.src = AD.image; $('#adText').textContent = AD.text || '쿠팡에서 보기'; $('#ad').hidden = false;
    let n = AD.sec; const b = $('#recSave'); b.disabled = true;
    const go = () => { if (n <= 0) { this.calm(); $('#ad').hidden = false; return this.file(); } b.textContent = `${n}초 뒤 저장돼요`; n--; this.wait = setTimeout(go, 1000); }; go();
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
