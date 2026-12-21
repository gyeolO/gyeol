const $ = s => document.querySelector(s);
/* 연주하기: 물과 현에서 노래를 따라 칠 수 있게 다음 자리를 알려줘요.
   악보 쓰는 법: 음이름 + 반음 올림(#) + 옥타브(, 낮게 / ' 높게) + 박자(없으면 1박). 예) G,.5 = 낮은 솔 반 박
   모두 저작권 보호 기간이 지난 곡이거나 전래 민요예요. beat = 한 박의 길이(초), times = 몇 절까지 */
const SONGS = [
  { name: '작은 별', beat: 0.62, s: "C C G G A A G2 F F E E D D C2 G G F F E E D2 G G F F E E D2 C C G G A A G2 F F E E D D C2", times: 2 },
  { name: '엘리제를 위하여', beat: 0.3, s: "E' D#' E' D#' E' B D' C' A3 C E A B3 E G# B C'3 E E' D#' E' D#' E' B D' C' A3 C E A B3 E C' B A3 B C' D' E'3 G F' E' D'3 F E' D' C'3 E D' C' B4 E' D#' E' D#' E' B D' C' A3 C E A B3 E G# B C'3 E E' D#' E' D#' E' B D' C' A3 C E A B3 E C' B A3 B C' D' E'3 G F' E' D'3 F E' D' C'3 E D' C' B4 E' D#' E' D#' E' B D' C' A3 C E A B3 E G# B C'3 E E' D#' E' D#' E' B D' C' A3 C E A B3 E C' B A6" },
  { name: '캐논', beat: 0.6, s: "E'2 D'2 C'2 B2 A2 G2 A2 B2 C'2 B2 A2 G2 F2 E2 F2 D2 G' E'.5 F'.5 G' E'.5 F'.5 G'.5 G.5 A.5 B.5 C'.5 D'.5 E'.5 F'.5 E' C'.5 D'.5 E' E.5 F.5 G.5 A.5 G.5 F.5 G.5 E.5 F.5 G.5 F A.5 G.5 F E.5 D.5 E.5 D.5 C.5 D.5 E.5 F.5 G.5 A.5 F A.5 G.5 A B.5 C'.5 G.5 A.5 B.5 C'.5 D'.5 E'.5 F'.5 G'.5 E'2 D'2 C'2 B2 A2 G2 A2 B2 C'4" },
  { name: '짐노페디 1번', beat: 0.8, s: "E' G' F' E' B A B C' G3 E5 E' G' F' E' B A B C' G3 E5", times: 2 },
  { name: '브람스 자장가', beat: 0.72, s: "E.5 E.5 G1.5 E.5 E G2 E.5 G.5 C' B1.5 A.5 A G D.5 E.5 F D D.5 E.5 F2 D.5 F.5 B.5 A.5 G B C'2 C.5 C.5 C'2 A.5 F.5 G2 E.5 C.5 F G A G2 C.5 C.5 C'2 A.5 F.5 G2 E.5 C.5 F E D C3", times: 2 },
  { name: '고요한 밤', beat: 0.62, s: "G1.5 A.5 G E3 G1.5 A.5 G E3 D'2 D' B3 C'2 C' G3 A2 A C'1.5 B.5 A G1.5 A.5 G E3 A2 A C'1.5 B.5 A G1.5 A.5 G E3 D'2 D' F'1.5 D'.5 B C'3 E'3 C'1.5 G.5 E G1.5 F.5 D C4", times: 2 },
  { name: '어메이징 그레이스', beat: 0.7, s: "G, C2 E.5 C.5 E2 D C2 A, G,2 G, C2 E.5 C.5 E2 D G5 E G1.5 E.5 G.5 E.5 C2 G, A,1.5 C.5 C.5 A,.5 G,2 G, C2 E.5 C.5 E2 D C3", times: 3 },
  { name: '올드 랭 사인', beat: 0.66, s: "G, C1.5 C.5 C E D1.5 C.5 D E C1.5 C.5 E G A3 A G1.5 E.5 E C D1.5 C.5 D E C1.5 A,.5 A, G, C3 A G1.5 E.5 E C D1.5 C.5 D A G1.5 E.5 E G A3 C' G1.5 E.5 E C D1.5 C.5 D E C1.5 A,.5 A, G, C3", times: 2 },
  { name: '즐거운 나의 집', beat: 0.66, s: "C.5 D.5 E1.5 F.5 F G G2 E G F1.5 E.5 F D E3 C.5 D.5 E1.5 F.5 F G G2 E G F1.5 E.5 F D C3 G C'1.5 B.5 A G G2 E G F1.5 E.5 F D E3 G C'1.5 B.5 A G G2 E G F1.5 E.5 F D C4", times: 2 },
  { name: '아리랑', beat: 0.7, s: "G,1.5 A,.5 G,.5 A,.5 C1.5 D.5 C.5 D.5 E D.5 C.5 A,.5 G,.5 G,1.5 A,.5 G,.5 A,.5 C1.5 D.5 C.5 D.5 E.5 D.5 C.5 A,.5 G,.5 A,.5 C1.5 D.5 C C3 G2 G G E D E D.5 C.5 A,.5 G,.5 G,1.5 A,.5 G,.5 A,.5 C1.5 D.5 C.5 D.5 E.5 D.5 C.5 A,.5 G,.5 A,.5 C1.5 D.5 C C3", times: 2 },
];
const DEG = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 }, SEMI = [0, 2, 4, 5, 7, 9, 11];
const semis = d => SEMI[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7) + 12; // 도 = 기준음보다 한 옥타브 위
for (const g of SONGS) g.notes = Array(g.times || 1).fill(g.s).join(' ').split(' ').map(x => { const m = /^([A-G])(#?)([,']?)([\d.]*)$/.exec(x); const d = DEG[m[1]] + (m[3] === ',' ? -7 : m[3] ? 7 : 0); return { d, st: semis(d) + (m[2] ? 1 : 0), len: m[4] ? +m[4] : 1 }; });

const Play = {
  song: null, k: 0, demo: null, scene: null, done: 0,
  start(scene, song) {
    this.stop(); this.scene = scene; this.song = song; this.k = 0;
    // 노래에 나오는 음 + 그 사이의 흰 건반 음. 적어도 여덟 자리 (반음이 있는 곡은 나오는 음만)
    const ns = song.notes, set = new Set(ns.map(n => n.st)); let lo = Math.min(...ns.map(n => n.d)), hi = Math.max(...ns.map(n => n.d));
    if (ns.every(n => n.st === semis(n.d))) { while (hi - lo < 7) { hi++; if (hi - lo < 7 && lo > -3) lo--; } for (let d = lo; d <= hi; d++) set.add(semis(d)); }
    this.pads = [...set].sort((a, b) => a - b).map(st => ({ st })); this.seq = ns.map(n => this.pads.findIndex(p => p.st === n.st));
    scene.setPads(this.pads); scene.onHit = i => this.hit(i);
    document.body.classList.add('play'); $('#pbName').textContent = song.name; this.dots(); this.show();
  },
  stop() {
    if (!this.song) return; this.scene.setPads(null); this.scene.onHit = null; this.song = this.demo = null; clearTimeout(this.done); this.done = 0;
    document.body.classList.remove('play'); $('#pads').innerHTML = ''; for (const e of ['#g0', '#g1']) $(e).classList.remove('on'); this.label();
  },
  put(el, i, k) { const [x, y] = this.scene.padAt(i, k); el.style.left = x * 100 + '%'; el.style.top = (1 - y) * 100 + '%'; },
  dots() { $('#pads').innerHTML = ''; if (this.scene.showPads) this.pads.forEach((_, i) => { const e = document.createElement('i'); this.put(e, i, 0); $('#pads').append(e); }); },
  /* 지금 칠 자리(g0)와 그다음 자리(g1) */
  show() {
    const N = this.song.notes, set = (el, k, wait) => {
      el.classList.remove('on'); if (k >= N.length) return; this.put(el, this.seq[k], k); void el.offsetWidth; if (wait != null) el.style.setProperty('--wait', wait + 's'); el.classList.add('on');
    };
    set($('#g0'), this.k, this.k ? Math.max(.25, N[this.k - 1].len * this.song.beat) : 1.2); set($('#g1'), this.k + 1);
    $('#g1').classList.toggle('same', this.k + 1 < N.length && this.seq[this.k + 1] === this.seq[this.k]);
    $('#pbBar').style.transform = `scaleX(${this.k / N.length})`; $('#pbNum').textContent = `${this.k} / ${N.length}`; this.label();
  },
  label() { $('#pbDemo').textContent = this.demo ? '듣기 멈추기' : '먼저 듣기'; },
  hit(i) {
    if (this.demo) { this.demo = null; this.k = 0; this.show(); } // 듣는 중에 손을 대면 바로 내 차례
    if (this.done || i !== this.seq[this.k]) return;
    this.k++; this.show(); if (this.k >= this.song.notes.length) this.finish(true);
  },
  finish(mine) {
    const name = this.song.name; if (mine) [0, 2, 4, 7].forEach((d, n) => setTimeout(() => Sound.bell({ st: semis(d) + 12 }, .5, n * .4 - .6), 500 + n * 150));
    caption(mine ? `‘${name}’, 끝까지 연주했어요.` : '이제 빛나는 자리를 따라 연주해 보세요.');
    this.done = setTimeout(() => { this.done = 0; this.k = 0; if (this.song) this.show(); }, mine ? 2600 : 900);
  },
  toggleDemo() { clearTimeout(this.done); this.done = 0; this.k = 0; this.demo = this.demo ? null : { t: .5 }; this.show(); },
  tick(dt) {
    const D = this.demo; if (!D || (D.t -= dt) > 0) return; const N = this.song.notes, n = N[this.k];
    this.scene.strike(this.seq[this.k], .65, this.k); D.t += n.len * this.song.beat; this.k++; this.show(); if (this.k >= N.length) { this.demo = null; this.label(); this.finish(false); }
  },
};
