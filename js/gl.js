/* WebGL2 도우미와, 손끝을 따라 실제로 흐르는 공기(유체) 계산 */
const cv = document.getElementById('cv');
const gl = cv.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
const GL_OK = !!gl && !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
// 천처럼 아주 매끈해야 하는 계산은 가능하면 더 정밀한 숫자로 해요
const FINE = GL_OK && !!gl.getExtension('EXT_color_buffer_float') && !!gl.getExtension('OES_texture_float_linear');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mix = (a, b, t) => a + (b - a) * t;

const QUAD = `#version 300 es
out vec2 uv; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); uv=p; gl_Position=vec4(p*2.-1.,0.,1.); }`;
const HEAD = `#version 300 es
precision highp float; precision highp sampler2D;
in vec2 uv; out vec4 o;
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ return vn(p)*.55+vn(p*2.03+7.1)*.28+vn(p*4.1+3.7)*.17; }
`;
function program(vs, fs) {
  const mk = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  const p = gl.createProgram();
  gl.attachShader(p, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = { at: gl.getUniformLocation(p, a.name), type: a.type }; }
  return { p, u };
}
const frag = body => program(QUAD, HEAD + body);
/* 값을 이름으로 넣어요: 숫자, 배열, 텍스처 */
function use(pr, vals) {
  gl.useProgram(pr.p); let unit = 0;
  for (const k in vals) {
    const u = pr.u[k], v = vals[k]; if (!u) continue;
    if (u.type === gl.SAMPLER_2D) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(u.at, unit++); }
    else if (typeof v === 'number') gl.uniform1f(u.at, v);
    else gl[`uniform${v.length}f`](u.at, ...v);
  }
}
let vaoEmpty = null;
function target(w, h, fine) {
  const tex = gl.createTexture(), fb = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, fine && FINE ? gl.RGBA32F : gl.RGBA16F, w, h, 0, gl.RGBA, fine && FINE ? gl.FLOAT : gl.HALF_FLOAT, null);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  return { tex, fb, w, h, px: [1 / w, 1 / h] };
}
function pair(w, h, fine) { const d = { a: target(w, h, fine), b: target(w, h, fine), swap() { [d.a, d.b] = [d.b, d.a]; } }; return d; }
function freeT(...ts) { for (const t of ts) if (t) for (const x of t.a ? [t.a, t.b] : [t]) { gl.deleteTexture(x.tex); gl.deleteFramebuffer(x.fb); } }
/* out이 없으면 화면에 그려요 */
function draw(pr, vals, out) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, out ? out.fb : null); gl.viewport(0, 0, out ? out.w : cv.width, out ? out.h : cv.height);
  use(pr, vals); gl.bindVertexArray(vaoEmpty ||= gl.createVertexArray()); gl.drawArrays(gl.TRIANGLES, 0, 3);
}
const step = (pr, vals, d) => { draw(pr, vals, d.b); d.swap(); };
const simSize = (short, asp) => asp > 1 ? [Math.round(short * asp), short] : [short, Math.round(short / asp)];

const SEG = `float segd(vec2 p,vec2 a,vec2 b){ vec2 q=p-a,d=b-a; float t=clamp(dot(q,d)/max(dot(d,d),1e-9),0.,1.); return length(q-d*t); }\n`;
/* 공기: 좌표는 화면 높이를 1로 하는 단위, 속도는 1초에 움직인 높이 */
class Air {
  constructor() {
    this.pSplat = frag(SEG + `uniform sampler2D v; uniform vec2 a,b,f; uniform float r,asp;
      void main(){ float d=segd(uv*vec2(asp,1.),a,b); o=texture(v,uv); o.xy=mix(o.xy,f,exp(-d*d/(r*r))*.65); }`);
    this.pAdv = frag(`uniform sampler2D v; uniform float dt,asp,loss; void main(){ vec2 q=uv-dt*texture(v,uv).xy/vec2(asp,1.); o=vec4(texture(v,q).xy/(1.+loss*dt),0.,1.); }`);
    this.pDiv = frag(`uniform sampler2D v; uniform vec2 px; void main(){
      o=vec4(.5*(texture(v,uv+vec2(px.x,0.)).x-texture(v,uv-vec2(px.x,0.)).x+texture(v,uv+vec2(0.,px.y)).y-texture(v,uv-vec2(0.,px.y)).y),0.,0.,1.); }`);
    this.pJac = frag(`uniform sampler2D p,d; uniform vec2 px; void main(){
      o=vec4((texture(p,uv+vec2(px.x,0.)).x+texture(p,uv-vec2(px.x,0.)).x+texture(p,uv+vec2(0.,px.y)).x+texture(p,uv-vec2(0.,px.y)).x-texture(d,uv).x)*.25,0.,0.,1.); }`);
    this.pGrad = frag(`uniform sampler2D p,v; uniform vec2 px; void main(){ vec2 g=.5*vec2(texture(p,uv+vec2(px.x,0.)).x-texture(p,uv-vec2(px.x,0.)).x,texture(p,uv+vec2(0.,px.y)).x-texture(p,uv-vec2(0.,px.y)).x);
      o=vec4(texture(v,uv).xy-g,0.,1.); }`);
  }
  size(asp) { const [w, h] = simSize(112, asp); freeT(this.v, this.p, this.d); this.v = pair(w, h); this.p = pair(w, h); this.d = target(w, h); this.asp = asp; }
  push(a, b, f, r) { step(this.pSplat, { v: this.v.a.tex, a, b, f, r, asp: this.asp }, this.v); }
  step(dt, loss) {
    const px = this.d.px;
    step(this.pAdv, { v: this.v.a.tex, dt, asp: this.asp, loss }, this.v);
    draw(this.pDiv, { v: this.v.a.tex, px }, this.d);
    for (let i = 0; i < 14; i++) step(this.pJac, { p: this.p.a.tex, d: this.d.tex, px }, this.p);
    step(this.pGrad, { p: this.p.a.tex, v: this.v.a.tex, px }, this.v);
  }
  get tex() { return this.v.a.tex; }
}
