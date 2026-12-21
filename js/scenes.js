/* 다섯 풍경. 각 풍경은 size(화면비) / touch(손의 움직임) / frame(그리기)을 가져요.
   손의 움직임 s = { a:[x,y], b:[x,y], v:[vx,vy], sp:빠르기, id, first, ghost } — 화면 높이가 1이에요 */
const ease = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
/* 일정 거리를 쓸 때마다 한 음씩 */
class Steps { constructor(gap, wait) { this.gap = gap; this.wait = wait; this.m = new Map(); } hit(s, now) { const q = this.m.get(s.id) || { d: this.gap, t: 0 }; if (s.first) q.d = this.gap; q.d += Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]); this.m.set(s.id, q); if (q.d < this.gap || now - q.t < this.wait) return false; q.d = 0; q.t = now; return true; } }
const tapBuzz = n => { try { navigator.vibrate?.(n); } catch (e) {} };

/* ---------- 바람: 해 질 녘 억새밭 ---------- */
class Wind {
  constructor(air) {
    this.air = air; this.notes = new Steps(.2, 190); this.N = 9;
    this.pBend = frag(`uniform sampler2D s,v; uniform float dt,t,asp; void main(){ vec4 q=texture(s,uv); vec2 w=texture(v,uv).xy; w=w/(1.+.6*length(w))*1.35;
      vec2 p=uv*vec2(asp,1.); float g=vn(p*2.2-vec2(t*.42,t*.05)); w.x+=(.02+.2*g*g);
      vec2 a=(w-q.xy)*26.-q.zw*5.2; q.zw+=a*dt; q.xy+=q.zw*dt; o=clamp(q,-6.,6.); }`);
    const PAL = `const float HZ=.56; vec3 sky(vec2 p,float sx){ float y=clamp((p.y-HZ)/(1.-HZ),0.,1.); vec3 c=mix(vec3(.93,.76,.62),vec3(.72,.65,.66),smoothstep(0.,.38,y)); c=mix(c,vec3(.34,.42,.52),smoothstep(.2,1.,y));
      float d=length((p-vec2(sx,HZ+.045))*vec2(1.,1.25)); return c+vec3(1.,.72,.42)*(.42*exp(-d*5.)+.5*exp(-d*d*260.)); }\n`;
    this.pSky = frag(PAL + `uniform float asp,t; void main(){ vec2 p=uv*vec2(asp,1.); float sx=asp*.68; vec3 c=sky(p,sx);
      float cl=fbm(vec2(p.x*1.1-t*.006,p.y*5.5)); c=mix(c,c*1.07+vec3(.05,.03,.02),smoothstep(.45,.8,cl)*smoothstep(HZ,HZ+.2,p.y));
      for(int i=0;i<3;i++){ float f=float(i); float r=HZ+.085-.03*f+(.05-.012*f)*(fbm(vec2(p.x*(1.5+f*.8)+f*9.,f))*2.-1.); vec3 m=mix(vec3(.72,.62,.6),vec3(.5,.45,.46),f*.5); float g=exp(-abs(p.x-sx)*2.2); m+=vec3(.2,.12,.05)*g; c=mix(c,mix(m,c,.42-f*.1),smoothstep(r+.0015,r-.0015,p.y)); }
      c=mix(c,vec3(.36,.29,.25),smoothstep(HZ,HZ-.06,p.y)); o=vec4(c+(h21(gl_FragCoord.xy)-.5)/160.,1.); }`);
    this.pGrass = program(`#version 300 es
precision highp float; precision highp sampler2D; layout(location=0) in vec4 I; layout(location=1) in float T; uniform sampler2D s; uniform float asp,t,ph;
out float vt,vs,vr,vp,vb; out vec2 vp2;
void main(){ float HZ=.56, per=clamp((HZ-I.y)/(HZ+.34),0.,1.), side=(gl_VertexID&1)==0?-1.:1.; float H=(.02+.36*per)*(.62+.6*I.z); vec2 b=vec2(I.x*asp,I.y);
 vec2 q=texture(s,vec2(b.x/asp,clamp(I.y+H*.6,.004,.996))).xy; float r=fract(I.z*91.7);
 float a=.07+(I.w-.5)*.36+q.x*1.05+sin(t*(1.1+r)+I.z*40.)*.022; a=1.42*a/(1.+abs(a)*.62); if(abs(a)<.002)a=.002;
 float sq=1./(1.+.4*abs(q.y)); float th=a*T; vec2 p=vec2((1.-cos(th))/a,sin(th)/a*sq)*H; vec2 n=vec2(cos(th),-sin(th));
 float pl=smoothstep(.56,.7,T)*(1.-smoothstep(.8,1.,T)*.82); float w=(.0007+.0026*per)*(1.-.5*T)+pl*(.0012+.0125*per)*(.7+.6*r); w=max(w,ph*.55);
 vec2 P=b+p+n*side*w; gl_Position=vec4(P.x/asp*2.-1.,P.y*2.-1.,0.,1.); vt=T; vs=side; vr=I.z; vp=per; vb=clamp(length(q)*.55,0.,1.); vp2=P; }`,
      HEAD.replace('in vec2 uv;', 'in float vt,vs,vr,vp,vb; in vec2 vp2;') + PAL + `uniform float asp; void main(){ float sx=asp*.68, e=1.-abs(vs), pl=smoothstep(.56,.68,vt);
 float hair=.5+.5*sin((vt*(150.+60.*vr)-abs(vs)*13.)+vr*60.); float A=mix(smoothstep(0.,.5,e)*.95,smoothstep(0.,.75,e+.12*hair)*(.42+.5*hair),pl);
 float sun=exp(-abs(vp2.x-sx)*1.7); vec3 root=vec3(.17,.135,.12), mid=vec3(.5,.385,.27), tip=mix(vec3(.82,.71,.61),vec3(1.,.83,.6),sun);
 vec3 c=mix(root,mid,smoothstep(.05,.6,vt)); c=mix(c,tip,pl*(.72+.28*e)); c*=.74+.34*vr; c+=vec3(1.,.82,.58)*(vb*vb*.3+vb*.1)*smoothstep(.25,.95,vt)*(.45+.75*sun);
 float hz=pow(1.-vp,5.); c=mix(c,vec3(.86,.69,.56)+.1*sun,hz*.72); c*=mix(vec3(1.),vec3(.40,.35,.36),smoothstep(.3,.92,vp)*(1.-.35*vb)); o=vec4(c,A*mix(1.,.8,hz)); }`);
    const K = 56; this.K = K;
    this.pSeed = frag(`uniform sampler2D s,v; uniform float dt,t,asp; void main(){ vec4 q=texture(s,uv); float r=h21(uv*311.+7.); vec2 w=texture(v,q.xy).xy; w=w/(1.+.3*length(w));
      q.xy+=(w*.62+vec2(.026+.02*r,.006*sin(t*.7+r*40.)-.004))*dt/vec2(asp,1.); q.z+=dt*(.05+.05*r)*(1.+length(w));
      if(q.z>1.||q.x>1.05||q.x<-.05||q.y>1.05||q.y<-.05||q.w<.5){ bool f=q.w<.5; q=vec4(h21(uv*97.+t)*1.04-.02,h21(uv*53.-t)*.72,f?r:0.,1.); } o=q; }`);
    this.pDots = program(`#version 300 es
precision highp float; precision highp sampler2D; uniform sampler2D s; uniform float K,H; out float a,r; void main(){ int k=int(K); ivec2 i=ivec2(gl_VertexID%k,gl_VertexID/k); vec4 q=texelFetch(s,i,0); r=fract(float(gl_VertexID)*.6180339); a=smoothstep(0.,.15,q.z)*smoothstep(1.,.7,q.z)*(.25+.75*r); gl_Position=vec4(q.xy*2.-1.,0.,1.); gl_PointSize=H*(.0022+.0062*r*r*r); }`,
      `#version 300 es
precision highp float; in float a,r; out vec4 o; void main(){ float d=length(gl_PointCoord-.5)*2.; o=vec4(1.,.93,.82,a*exp(-d*d*4.)*smoothstep(1.,.7,d)*.85); }`);
  }
  size(asp) {
    this.asp = asp; freeT(this.s, this.q); const [w, h] = simSize(144, asp); this.s = pair(w, h); this.q = pair(this.K, this.K);
    const n = this.n = Math.round(clamp(6500 + asp * 8500, 9000, 22000)), d = [], S = [];
    for (let i = 0; i < n; i++) S.push(Math.pow(Math.random(), 1.75)); S.sort((a, b) => a - b);
    for (const s of S) d.push(Math.random() * 1.16 - .1, .56 - .9 * s, Math.random(), Math.random());
    if (!this.vao) { this.vao = gl.createVertexArray(); this.ib = gl.createBuffer(); gl.bindVertexArray(this.vao); const tb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, tb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(Array.from({ length: (this.N + 1) * 2 }, (_, i) => (i >> 1) / this.N)), gl.STATIC_DRAW); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, this.ib); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(0, 1); }
    gl.bindBuffer(gl.ARRAY_BUFFER, this.ib); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW);
  }
  touch(s, now) {
    this.air.push(s.a, s.b, s.v.map(v => v * .62 / (1 + s.sp * .16)), .1 + Math.min(s.sp, 3) * .012);
    if (!s.ghost && s.sp > .12 && this.notes.hit(s, now)) { Sound.ring(Math.round(3 + s.b[1] * 11 + Math.random()), clamp(.2 + s.sp * .16, .22, .75), s.b[0] / this.asp * 2 - 1); tapBuzz(3); }
  }
  frame(dt, t) {
    const air = this.air, asp = this.asp; air.step(dt, .55);
    for (let i = 0; i < 2; i++) step(this.pBend, { s: this.s.a.tex, v: air.tex, dt: dt / 2, t, asp }, this.s);
    step(this.pSeed, { s: this.q.a.tex, v: air.tex, dt, t: t % 100, asp }, this.q);
    draw(this.pSky, { asp, t });
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    use(this.pGrass, { s: this.s.a.tex, asp, t, ph: 1 / cv.height }); gl.bindVertexArray(this.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (this.N + 1) * 2, this.n);
    use(this.pDots, { s: this.q.a.tex, K: this.K, H: cv.height }); gl.bindVertexArray(vaoEmpty); gl.drawArrays(gl.POINTS, 0, this.K * this.K); gl.disable(gl.BLEND);
  }
}

/* ---------- 물: 옅은 청자빛 물 ---------- */
class Water {
  constructor() {
    this.notes = new Steps(.13, 120); this.acc = 0;
    this.pPush = frag(SEG + `uniform sampler2D s; uniform vec2 a,b; uniform float r,k,asp; void main(){ o=texture(s,uv); float d=segd(uv*vec2(asp,1.),a,b)/r; vec2 q=uv*vec2(asp,1.)-a,D=b-a; float L=length(D); if(L>1e-5){ D/=L; float al=dot(q,D)/r, pe=dot(q,vec2(-D.y,D.x))/r; d=pe; o.x-=k*(1.-d*d*.6)*exp(-d*d)*.5*(tanh(al*1.2)-tanh((al-L/r)*1.2)); } else o.x-=k*(1.-d*d*.6)*exp(-d*d); }`);
    this.pWave = frag(`uniform sampler2D s; uniform vec2 px; void main(){ vec4 c=texture(s,uv); vec2 x=vec2(px.x,0.),y=vec2(0.,px.y);
      float n=texture(s,uv+x).x+texture(s,uv-x).x+texture(s,uv+y).x+texture(s,uv-y).x, d=texture(s,uv+x+y).x+texture(s,uv-x+y).x+texture(s,uv+x-y).x+texture(s,uv-x-y).x;
      float L=(n*4.+d-20.*c.x)/6.; float h=c.x+(c.x-c.y)*.9945+.23*L; h+=.018*L; o=vec4(h*.9992,c.x,0.,1.); }`);
    this.pShow = frag(`uniform sampler2D s; uniform vec2 px; uniform float t,asp,sc;
      float sw(vec2 p){ return (fbm(p*2.1+vec2(t*.05,-t*.035))+.5*fbm(p*4.3-vec2(t*.07,t*.02)))*.05; }
      float H(vec2 u){ return texture(s,u).x; }
      float ca(vec2 p){ vec2 q=p*5.; float v=0.; for(int i=0;i<3;i++){ q+=vec2(sin(q.y*1.3+t*.32+float(i)*2.),cos(q.x*1.2-t*.27+float(i))); v+=abs(sin(q.x+q.y*.4)); } return pow(1.-v/3.,3.); }
      void main(){ vec2 p=uv*vec2(asp,1.); vec2 e=px*1.5; float ew=.004;
       vec2 g=vec2(H(uv+vec2(e.x,0.))-H(uv-vec2(e.x,0.)),H(uv+vec2(0.,e.y))-H(uv-vec2(0.,e.y)))*sc; vec2 gw=vec2(sw(p+vec2(ew,0.))-sw(p-vec2(ew,0.)),sw(p+vec2(0.,ew))-sw(p-vec2(0.,ew)))/(2.*ew); vec2 G=g+gw*.55;
       float L=(H(uv+vec2(e.x,0.))+H(uv-vec2(e.x,0.))+H(uv+vec2(0.,e.y))+H(uv-vec2(0.,e.y))-4.*H(uv))*sc*1.6;
       vec2 f=p-G*.11; float depth=smoothstep(-.1,1.25,length((uv-vec2(.36,.68))*vec2(.9,1.)));
       vec3 c=mix(vec3(.80,.89,.85),vec3(.36,.56,.54),depth); c*=.95+.09*fbm(f*3.); c+=vec3(.9,1.,.93)*ca(f*.9)*.2*(1.-depth*.5); c*=1.-clamp(L,-.5,.6)*.55; 
       vec3 n=normalize(vec3(-G,1.)); vec3 l=normalize(vec3(-.42,.6,.68)), hv=normalize(l+vec3(0.,0.,1.)); float fr=pow(1.-n.z,1.4);
       c=mix(c,vec3(.94,.97,.96),clamp(fr*1.1,0.,.55)); c+=vec3(1.,.99,.95)*(pow(max(dot(n,hv),0.),420.)*1.1+pow(max(dot(n,hv),0.),50.)*.1); c*=1.+dot(G,vec2(-.3,.42))*.5;
       o=vec4(c+(h21(gl_FragCoord.xy)-.5)/160.,1.); }`);
  }
  size(asp) { this.asp = asp; freeT(this.s); const [w, h] = simSize(300, asp); this.s = pair(w, h); }
  push(a, b, r, k) { step(this.pPush, { s: this.s.a.tex, a, b, r, k, asp: this.asp }, this.s); }
  touch(s, now) {
    this.push(s.a, s.b, s.first ? .042 : .03, s.first ? .2 : .085 * (s.ghost ? .7 : 1));
    if (this.pads) { // 연주하기: 자리 위에 닿을 때만 그 음이 나요
      let best = -1, bd = .085; this.pads.forEach((_, i) => { const [x, y] = this.padAt(i), d = Math.hypot(x * this.asp - s.b[0], y - s.b[1]); if (d < bd) { bd = d; best = i; } });
      if (s.first || best !== this.on.get(s.id)) { this.on.set(s.id, best); if (best >= 0) { this.strike(best, s.first ? .85 : .65); tapBuzz(7); this.onHit?.(best); } }
      return;
    }
    if (!s.ghost && (s.first || s.sp > .12) && this.notes.hit(s, now)) { Sound.ring(Math.round(s.b[1] * 8 + Math.random() * 1.4), s.first ? .9 : clamp(.25 + s.sp * .25, .25, .8), s.b[0] / this.asp * 2 - 1); tapBuzz(4); }
  }
  /* 연주하기 자리: 낮은 음은 왼쪽, 높은 음은 오른쪽. 좁은 화면에서는 위아래로 엇갈려요 */
  setPads(p) { this.pads = p; this.on = new Map(); this.showPads = true; }
  padAt(i) { const n = this.pads.length, k = i / (n - 1), row = this.asp < .9 ? [.1, -.02, -.14][i % 3] : [.045, -.045][i % 2]; return [mix(this.asp < .9 ? .11 : .16, this.asp < .9 ? .89 : .84, k), .52 + row + .07 * Math.sin(k * Math.PI)]; }
  strike(i, v) { const [x, y] = this.padAt(i), p = [x * this.asp, y]; this.push(p, p, .034, .095); Sound.drop(this.pads[i], v, x * 2 - 1); }
  frame(dt, t) {
    const m = Sound.mix(); if (Math.random() < dt * (m.water && !m.melody ? .85 : .35)) { const p = [Math.random() * this.asp, Math.random()]; this.push(p, p, .014, .09); if (!this.pads) Sound.fall(p[0] / this.asp * 2 - 1); } // 이따금 떨어지는 물방울
    this.acc = Math.min(this.acc + dt, .05); while (this.acc > 1 / 120) { this.acc -= 1 / 120; step(this.pWave, { s: this.s.a.tex, px: this.s.a.px }, this.s); }
    draw(this.pShow, { s: this.s.a.tex, px: this.s.a.px, t, asp: this.asp, sc: 3.4 });
  }
}

/* ---------- 비단: 잡은 곳이 끌려오고, 놓으면 천천히 펴지는 천 ---------- */
class Silk {
  constructor() {
    this.acc = 0;
    // 천의 각 점: xy = 제자리에서 밀린 거리, zw = 움직이는 속도
    this.pGrip = frag(SEG + `uniform sampler2D s; uniform vec2 a,b,f; uniform float r,k,asp; void main(){ o=texture(s,uv); float d=segd(uv*vec2(asp,1.),a,b)/r; o.zw=mix(o.zw,f,k*exp(-d*d)); }`);
    this.pCloth = frag(`uniform sampler2D s; uniform vec2 px; uniform float dt; void main(){ vec4 c=texture(s,uv); vec2 x=vec2(px.x,0.),y=vec2(0.,px.y);
      vec4 m=(texture(s,uv+x)+texture(s,uv-x)+texture(s,uv+y)+texture(s,uv-y))*.25-c; // 이웃한 올이 서로 당겨요
      vec2 acc=m.xy*1500.-c.xy*(1.5+9.*dot(c.xy,c.xy))-c.zw*2.6; vec2 w=c.zw+acc*dt+m.zw*.85; o=vec4(c.xy+w*dt,w); }`);
    this.pFold = frag(`uniform sampler2D s; uniform vec2 px; uniform float asp; float D(vec2 uv){ vec2 e=px*2.; return (texture(s,uv+vec2(e.x,0.)).x-texture(s,uv-vec2(e.x,0.)).x)/(2.*e.x*asp)+(texture(s,uv+vec2(0.,e.y)).y-texture(s,uv-vec2(0.,e.y)).y)/(2.*e.y); }
      void main(){ vec2 k=px*2.; o=vec4(texture(s,uv).xy,D(uv)*.3+.125*(D(uv+vec2(k.x,0.))+D(uv-vec2(k.x,0.))+D(uv+vec2(0.,k.y))+D(uv-vec2(0.,k.y)))+.05*(D(uv+k)+D(uv-k)+D(uv+vec2(k.x,-k.y))+D(uv+vec2(-k.x,k.y))),1.); }`);
    this.pShow = frag(`uniform sampler2D d; uniform vec2 px; uniform float t,asp;
      vec3 cub(vec2 u){ vec2 q=u/px-.5,f=fract(q); q-=f; vec2 f2=f*f,f3=f2*f, w0=(1.-f)*(1.-f)*(1.-f)/6., w1=(4.-6.*f2+3.*f3)/6., w3=f3/6., w2=1.-w0-w1-w3, g0=w0+w1,g1=w2+w3; vec2 a=(q-.5+w1/g0)*px,b=(q+1.5+w3/g1)*px;
        return g0.y*(g0.x*texture(d,a).xyz+g1.x*texture(d,vec2(b.x,a.y)).xyz)+g1.y*(g0.x*texture(d,vec2(a.x,b.y)).xyz+g1.x*texture(d,b).xyz); }
      // 부드럽게 드리운 긴 주름
      float drape(vec2 p){ float a=p.x*.84+p.y*.54, b=-p.x*.54+p.y*.84; a+=.2*(vn(vec2(b*.9+3.,a*.7+t*.012))-.5)+.07*(vn(vec2(b*2.1,a*1.3+9.))-.5);
        float f=vn(vec2(a*3.1+4.,b*.34))*2.-1., g=vn(vec2(a*6.8+11.,b*.55+2.))*2.-1., k=vn(vec2(a*15.+5.,b*.9))*2.-1.; f=sin(f*1.5708); return .115*f+.04*g*(.7+.5*f)+.0085*k*(.7+.6*g); }
      float ht(vec2 u){ vec3 c=cub(u); float gather=clamp(-c.z,-.8,1.4); // 밀려 모이면 주름이 깊어지고, 당겨지면 팽팽해져요
        return drape(u*vec2(asp,1.)-c.xy)*(1.+.75*gather)+.035*gather; }
      void main(){ vec2 p=uv*vec2(asp,1.); float e=.004, h=ht(uv); vec2 g=vec2(ht(uv+vec2(e/asp,0.))-ht(uv-vec2(e/asp,0.)),ht(uv+vec2(0.,e))-ht(uv-vec2(0.,e)))/(2.*e);
       vec3 n=normalize(vec3(-g*1.5,1.)), l=normalize(vec3(-.5,.55,.67)), hv=normalize(l+vec3(0.,0.,1.)); float df=max(dot(n,l),0.), nh=max(dot(n,hv),0.);
       // 새틴은 날카로운 점이 아니라 넓고 은은하게 빛나요
       float sheen=pow(nh,9.), gl=pow(nh,46.), rim=pow(1.-n.z,1.6);
       vec3 c=mix(vec3(.27,.10,.125),vec3(.66,.315,.315),smoothstep(.12,.86,df)); c=mix(c,vec3(.96,.66,.58),sheen*.5); c+=vec3(1.,.85,.76)*gl*.34; c+=vec3(.5,.22,.25)*rim*.16; c*=.86+.9*clamp(h+.1,0.,.28);
       vec2 q=p-cub(uv).xy; c*=1.+.014*sin((q.x*.84+q.y*.54)*1300.)*sin((q.y*.84-q.x*.54)*1300.); o=vec4(c+(h21(gl_FragCoord.xy)-.5)/130.,1.); }`);
  }
  size(asp) { this.asp = asp; freeT(this.s, this.f); const [w, h] = simSize(96, asp); this.s = pair(w, h, true); this.f = target(w, h, true); }
  touch(s) { const m = s.ghost ? .35 : 1 / (1 + s.sp * .22); step(this.pGrip, { s: this.s.a.tex, a: s.a, b: s.b, f: s.v.map(v => v * m), r: .17, k: s.ghost ? .2 : .42, asp: this.asp }, this.s); }
  frame(dt, t) {
    this.acc = Math.min(this.acc + dt, .05); while (this.acc > 1 / 120) { this.acc -= 1 / 120; step(this.pCloth, { s: this.s.a.tex, px: this.s.a.px, dt: 1 / 120 }, this.s); }
    draw(this.pFold, { s: this.s.a.tex, px: this.f.px, asp: this.asp }, this.f); draw(this.pShow, { d: this.f.tex, px: this.f.px, t, asp: this.asp });
  }
}

/* ---------- 모래: 갈퀴로 결을 내는 돌 정원 ---------- */
class Sand {
  constructor() {
    this.dir = new Map();
    const ST = `uniform vec3 s1,s2; float sd(vec2 p,vec3 s,float k){ vec2 q=p-s.xy; float a=atan(q.y,q.x); return length(q*vec2(1.,1.22))-s.z*(1.+.07*sin(a*2.+k)+.045*sin(a*3.+k*2.)); }\n`;
    this.pInit = frag(ST + `uniform float asp; void main(){ vec2 p=uv*vec2(asp,1.); float P=.0235; float d=min(sd(p,s1,1.),sd(p,s2,4.)); float R=P*5.; float a=.5+.5*cos(6.28318*d/P), b=.5+.5*cos(6.28318*p.y/P); o=vec4(mix(a,b,smoothstep(R-.002,R+.002,d)),0.,0.,1.); }`);
    this.pDot = frag(`uniform sampler2D s; uniform vec2 a,b; uniform float r,asp; void main(){ o=texture(s,uv); vec2 p=uv*vec2(asp,1.); float d=min(length(p-a),length(p-b)); o.x=mix(o.x,.12,.8*smoothstep(r,r*.3,d)); }`); // 게 발자국
    this.pRake = frag(`uniform sampler2D s; uniform vec2 a,b,n; uniform float asp,w,P; void main(){ o=texture(s,uv); vec2 p=uv*vec2(asp,1.)-a, d=b-a; float L=length(d); vec2 u=vec2(n.y,-n.x); float al=dot(p,u), la=dot(p,n);
      float end=L+sqrt(max(0.,w*w-la*la))*.35; float m=smoothstep(w,w-.004,abs(la))*smoothstep(-.005,0.,al)*smoothstep(end+.003,end-.003,al); float h=.5+.5*cos(6.28318*la/P); h+=.35*smoothstep(w-.012,w-.004,abs(la))*step(al,L); o.x=mix(o.x,h,m); }`);
    this.pShow = frag(ST + `uniform sampler2D s; uniform vec2 px; uniform float asp; float H(vec2 u){ return texture(s,u).x; }
      vec3 stone(vec2 p,vec3 s,float k,vec3 c,inout float done){ float d=sd(p,s,k); float sh=sd(p-vec2(.045,-.05)*s.z*7.,s,k); c*=1.-.5*smoothstep(.035,-.03,sh)*(1.-done); c*=1.-.35*smoothstep(.016,0.,d);
        if(d<.002){ float z=clamp(-d/s.z,0.,1.); vec2 q=(p-s.xy)/s.z; vec3 n=normalize(vec3(q*(1.05-.55*z)+(vec2(fbm(p*34.+k),fbm(p*34.+9.+k))-.5)*.28,.32+z*1.1)); float l=max(dot(n,normalize(vec3(-.6,.62,.5))),0.); vec3 r=mix(vec3(.105,.11,.118),vec3(.40,.395,.385),l*l)*(.85+.3*fbm(p*70.)); r+=vec3(.5,.48,.44)*pow(l,14.)*.22; c=mix(c,r,smoothstep(.002,-.001,d)); } return c; }
      void main(){ vec2 p=uv*vec2(asp,1.); vec2 e=px; vec2 g=vec2(H(uv+vec2(e.x,0.))-H(uv-vec2(e.x,0.)),H(uv+vec2(0.,e.y))-H(uv-vec2(0.,e.y)))/(2.*e*vec2(asp,1.))*.0046; float gr=h21(floor(gl_FragCoord.xy*.8)), g2=h21(floor(gl_FragCoord.xy*.8)+31.); vec3 n=normalize(vec3(-g+(vec2(gr,g2)-.5)*.34,1.)); vec3 l=normalize(vec3(-.62,.56,.42)); float d=max(dot(n,l),0.);
       vec3 c=mix(vec3(.40,.365,.35),vec3(.985,.945,.885),smoothstep(.02,.82,d)); c*=.94+.1*fbm(p*2.4); c*=.86+.14*H(uv); c*=1.-.2*smoothstep(.3,1.3,length((uv-vec2(.35,.7)))); if(gr>.985)c*=.78; float done=0.; c=stone(p,s1,1.,c,done); c=stone(p,s2,4.,c,done); o=vec4(c,1.); }`);
  }
  stones() { const a = this.asp; return { s1: a > 1 ? [a * .66, .56, .1] : [a * .64, .62, .085], s2: a > 1 ? [a * .66 + .24, .4, .05] : [a * .28, .42, .045] }; }
  size(asp) { this.asp = asp; freeT(this.s); const h = Math.min(cv.height, 1100); this.s = pair(Math.round(h * asp), h); this.clear(); }
  dot(a, b, r) { step(this.pDot, { s: this.s.a.tex, a, b, r, asp: this.asp }, this.s); }
  clear() { step(this.pInit, { asp: this.asp, ...this.stones() }, this.s); this.dir.clear(); }
  touch(s) {
    if (s.first) { this.dir.delete(s.id); this.at = { ...this.at, [s.id]: s.b }; return; }
    let a = this.at?.[s.id] || s.a, dx = s.b[0] - a[0], dy = s.b[1] - a[1], L = Math.hypot(dx, dy); if (L < .006) return;
    const k = Math.max(1, Math.ceil(L / .02)), o = this.dir.get(s.id); let n = [-dy / L, dx / L]; const from = o || n;
    for (let i = 1; i <= k; i++) { // 방향이 바뀔 때 갈퀴가 부드럽게 돌아가게
      const q = i / k; let m = [mix(from[0], n[0], q * .6), mix(from[1], n[1], q * .6)], l = Math.hypot(...m); if (l < .2) m = n, l = 1; m = [m[0] / l, m[1] / l];
      const A = [a[0] + dx * (i - 1) / k, a[1] + dy * (i - 1) / k], B = [a[0] + dx * i / k, a[1] + dy * i / k]; step(this.pRake, { s: this.s.a.tex, a: A, b: B, n: m, asp: this.asp, w: .0588, P: .0235 }, this.s); if (i === k) this.dir.set(s.id, m);
    }
    this.at[s.id] = s.b; if (s.sp > .3 && Math.random() < .25) tapBuzz(2);
  }
  frame() { draw(this.pShow, { s: this.s.a.tex, px: this.s.a.px, asp: this.asp, ...this.stones() }); }
}

/* ---------- 현: 어둠 속에 걸린 빛나는 줄 ---------- */
class Strings {
  constructor() {
    this.M = 64;
    this.pBack = frag(`uniform float asp,t,e; void main(){ vec2 p=uv*vec2(asp,1.); vec3 c=mix(vec3(.075,.10,.135),vec3(.17,.20,.235),smoothstep(0.,1.,uv.y+.25*(fbm(p*1.3+t*.02)-.5))); float d=length((uv-vec2(.5,.5))*vec2(1.2,.9)); c+=vec3(.34,.22,.12)*(.2+e*.14)*exp(-d*d*5.); o=vec4(c+(h21(gl_FragCoord.xy)-.5)/120.,1.); }`);
    this.pStr = program(`#version 300 es
precision highp float; uniform float asp,x0,amp,y0,ph,bend,wd; uniform vec2 pt; out float sd; out float vy;
void main(){ float T=float(gl_VertexID/2)/64., side=(gl_VertexID&1)==0?-1.:1.; float y=T*1.04-.02; float tri=T<y0?T/y0:(1.-T)/(1.-y0); float x=x0+bend*tri; x+=amp*(sin(3.14159*T)*cos(ph)+.45*sin(6.28318*T)*cos(ph*2.+.6)*(1.-2.*abs(y0-.5))+.22*sin(9.42478*T)*cos(ph*3.));
 x+=side*wd; gl_Position=vec4(x/asp*2.-1.,y*2.-1.,0.,1.); sd=side; vy=T; }`, `#version 300 es
precision highp float; in float sd,vy; uniform float wd,core,glow,tn; out vec4 o; void main(){ float d=abs(sd)*wd; float a=smoothstep(core*1.25,core*.6,d); float g=exp(-d*95.)*glow; vec3 k=mix(vec3(1.,.71,.43),vec3(1.,.89,.74),tn); float sh=.5+.5*smoothstep(0.,.5,vy)*smoothstep(1.,.55,vy); o=vec4(k*(a*(.62+glow*1.1)*sh+g*.5*sh),1.); }`);
  }
  size(asp) { this.asp = asp; const n = this.pads ? this.pads.length : Math.round(clamp(asp * 13, 9, 22)), sp = asp / (n + .6); this.sp = sp; this.L = Array.from({ length: n }, (_, i) => ({ x: sp * (i + .8), amp: 0, y: .5, ph: 0, bend: 0, by: null, i })); }
  setPads(p) { this.pads = p; this.size(this.asp); }
  padAt(i, k) { return [this.L[i].x / this.asp, .52 + .13 * Math.sin(k * .85)]; }
  strike(i, v, k = 0) { const q = this.L[i]; q.y = this.padAt(i, k)[1]; q.bend = this.sp * .3 * (k % 2 ? 1 : -1); this.release(q, v * 2); }
  release(q, v) {
    q.by = null; q.amp = clamp(Math.abs(q.bend) * .9 + v * .003, .004, this.sp * .55) * (Math.sign(q.bend) || 1); q.bend = 0; q.ph = 0;
    (this.pads ? Sound.harp : Sound.ring).call(Sound, this.pads ? this.pads[q.i] : q.i - (this.L.length > 14 ? 3 : 0), clamp(.35 + v * .18 + Math.abs(q.amp) / this.sp * .4, .3, 1), q.x / this.asp * 2 - 1); tapBuzz(7);
  }
  touch(s) {
    if (s.ghost) return;
    if (this.pads) { // 연주하기: 누르거나 지나가는 순간 바로 울려요
      const now = performance.now(); let near = null;
      if (s.first) for (const q of this.L) if (!near || Math.abs(q.x - s.b[0]) < Math.abs(near.x - s.b[0])) near = q;
      for (const q of this.L) {
        const cross = !s.first && (s.a[0] - q.x) * (s.b[0] - q.x) <= 0 && s.a[0] !== s.b[0]; if (!(cross || (q === near && Math.abs(q.x - s.b[0]) < this.sp * .6)) || now - (q.t || 0) < (s.first ? 50 : 200)) continue;
        q.t = now; q.y = clamp(s.b[1], .06, .94); q.bend = this.sp * .3 * (s.b[0] < s.a[0] ? -1 : 1); this.release(q, s.first ? 1.4 : clamp(s.sp, .6, 2.5)); this.onHit?.(q.i);
      }
      return;
    }
    const lim = this.sp * .52;
    for (const q of this.L) {
      const c = q.x + q.bend, cross = (s.a[0] - c) * (s.b[0] - c) <= 0 && s.a[0] !== s.b[0], tap = s.first && Math.abs(s.b[0] - q.x) < this.sp * .5;
      if (q.by === null && (cross || tap)) { q.by = s.id; q.amp = 0; }
      if (q.by === s.id) { q.y = clamp(s.b[1], .06, .94); q.bend = s.b[0] - q.x; if (Math.abs(q.bend) > lim) { q.bend = Math.sign(q.bend) * lim; this.release(q, s.sp); } }
    }
  }
  up(id) { for (const q of this.L) if (q.by === id) this.release(q, .3); }
  frame(dt, t) {
    let e = 0; for (const q of this.L) { q.ph += dt * (34 + q.i * 2.2); q.amp *= Math.exp(-dt * (1.15 + q.i * .05)); e += Math.abs(q.amp) / this.sp; } this.e = mix(this.e || 0, Math.min(1, e * .5), .1);
    draw(this.pBack, { asp: this.asp, t, e: this.e }); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.bindVertexArray(vaoEmpty);
    for (const q of this.L) { const g = clamp(Math.abs(q.amp) / this.sp * 2.4 + Math.abs(q.bend) / this.sp * .9, 0, 1), core = .0013 + .0011 * (1 - q.i / this.L.length); use(this.pStr, { asp: this.asp, x0: q.x, amp: q.amp, y0: q.y, ph: q.ph, bend: q.bend, wd: .034, core: Math.max(core, .9 / cv.height), glow: .1 + g * .4 + .05 * Math.sin(t * .6 + q.i * .7), tn: q.i / this.L.length }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 130); }
    gl.disable(gl.BLEND);
  }
}
