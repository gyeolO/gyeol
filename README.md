# 결

손끝을 따라 바람이 불고 소리가 남는, 조용한 감각 사이트예요. `index.html`을 더블클릭하면 열려요. 빌드는 필요 없어요.

| 파일 | 하는 일 |
|---|---|
| `js/gl.js` | WebGL2 도우미, 손을 따라 흐르는 공기 계산 |
| `js/audio.js` | 모든 소리 (녹음 파일 없이 합성, 5음계) |
| `js/scenes.js` | 풍경 다섯: 바람, 물, 비단, 모래, 현 |
| `js/play.js` | 연주하기: 노래 10곡의 악보와 따라 치기 안내 |
| `js/record.js` | 녹음하기와 기기에 저장. 맨 위 `AD`에 쿠팡 파트너스 배너 코드나 링크를 넣으면 저장할 때 3초 보여줘요 (2시간에 한 번) |
| `js/life.js` | 가끔 찾아오는 반딧불(바람), 나비(물), 게(모래). 나타나는 간격은 `first`와 `every` |
| `js/main.js` | 화면 전환, 손의 움직임. 이름과 안내 문구는 맨 위 `LIST` |
| `style.css` | 글자와 배치 |

- 노래 추가: `play.js`의 `SONGS`에 한 줄. 악보 쓰는 법은 파일 맨 위에 있어요.
- 소리 고르기: `audio.js`의 `mix`. 풍경마다 멜로디와 그 풍경의 소리를 켜고 꺼요.
- 음의 높이와 음계: `audio.js`의 `root`, `scale`
- 바람이 잦아드는 빠르기: `scenes.js`의 `Wind.frame`에 있는 `air.step(dt, .55)` (작을수록 오래 남아요)
- 사이트 이름 "결"은 `index.html`의 제목, `.mark`, `h1` 세 곳에 있어요.
- 글꼴(Pretendard)만 인터넷에서 불러와요. 소리 설정만 이 기기에 기억하고, 밖으로 보내는 정보는 없어요.

## 사진 출처
나비와 게는 실제 표본 사진에서 배경을 지워 썼어요. 둘 다 CC0(저작권 포기)라 자유롭게 쓸 수 있어요.
- 배추흰나비 `img/butterfly.webp`: UC Santa Barbara, https://www.gbif.org/occurrence/4506649802
- 바닷게 `img/crab.webp` (붉게 물들이고 질감을 다듬음): Yale Peabody Museum (YPM 67864), https://www.gbif.org/occurrence/864868450
