// A paper theatre in WebGL2. Every sprite is a flat card standing somewhere in 3D; the camera moves between them.
// Nothing here keeps state between frames, so the same time always draws the same picture on both screens.
const VS = `#version 300 es
layout(location=0) in vec2 q; uniform mat4 uVP; uniform vec3 uPos, uRot; uniform vec4 uSize, uFx; uniform float uFlip, uWY; out vec2 v; out float vd, vs;
void main(){ vec2 p=(q-uSize.zw)*uSize.xy; vec3 a=vec3(p,0.); float e=abs(q.x-.5)*2.; a.x+=uFx.x*q.y*q.y*uSize.y; a.z+=uFx.y*e*uSize.x*.5; a.z+=uFx.w*sin(q.y*3.1416)*uSize.y*.2;
 float c=cos(uRot.z),s=sin(uRot.z); a.xy=mat2(c,s,-s,c)*a.xy; c=cos(uRot.x);s=sin(uRot.x); a.yz=mat2(c,s,-s,c)*a.yz; c=cos(uRot.y);s=sin(uRot.y); a.xz=mat2(c,-s,s,c)*a.xz;
 a+=uPos; if(uFlip>.5) a.y=2.*uWY-a.y; v=vec2(q.x,1.-q.y); vs=1.+uFx.y*(q.x<.5?.28:-.5)-abs(uRot.x)*.32; gl_Position=uVP*vec4(a,1.); vd=gl_Position.w; }`;
const FS = `#version 300 es
precision highp float; in vec2 v; in float vd, vs; uniform sampler2D uT; uniform vec4 uTint, uFog; uniform vec4 uM; uniform float uTime; out vec4 o; // uM: blur, glow, lit windows, water wobble
void main(){ vec2 u=v; if(uM.w>0.) u.x+=sin(v.y*46.+uTime*2.6+v.x*5.)*uM.w; vec4 t=texture(uT,u,uM.x); if(t.a<.004) discard; vec3 c=t.rgb*uTint.rgb*vs;
 float l=max(t.r,t.g)/max(t.a,.01); c=mix(c,t.rgb*1.16,uM.z*smoothstep(.5,.86,l)); float f=1.-exp(-pow(vd*uFog.a,1.7)); c=mix(c,uFog.rgb*t.a,f*(1.-uM.y)); o=vec4(c,t.a*(1.-uM.y))*uTint.a; }`;
const FULL = `#version 300 es
layout(location=0) in vec2 q; out vec2 v; void main(){ v=q*2.-1.; gl_Position=vec4(v,0.,1.); }`;
const SKY = `#version 300 es
precision highp float; in vec2 v; uniform vec3 uA,uB,uC,uSunC; uniform vec4 uSun; uniform vec4 uK; out vec4 o; // uK: horizon, aspect, time, stars
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
void main(){ float y=(v.y-uK.x)/1.5; vec3 c=y<.42?mix(uC,uB,smoothstep(0.,.42,y)):mix(uB,uA,smoothstep(.42,1.05,y)); vec2 d=(v-uSun.xy)*vec2(uK.y,1.); float r=length(d), a=atan(d.y,d.x);
 float ray=.5+.5*sin(a*14.+uK.z*.07)*sin(a*5.-uK.z*.05); c+=uSunC*(exp(-r*2.3)*.55+exp(-r*r*70.)*.9+ray*exp(-r*1.25)*.2)*uSun.z; c=mix(c,uSunC*1.06,smoothstep(.125,.118,r)*uSun.w);
 if(uK.w>0.&&y>0.){ vec2 g=v*vec2(uK.y,1.)*22.; vec2 i=floor(g), f=fract(g)-.5; float s=h(i); if(s>.82){ vec2 q=f-vec2(h(i+3.)-.5,h(i+7.)-.5)*.6; float z=.05+.1*h(i+1.); c+=vec3(1.,.95,.8)*smoothstep(z,0.,length(q))*uK.w*(.55+.45*sin(uK.z*2.+s*90.))*smoothstep(0.,.3,y); } }
 vec2 w=gl_FragCoord.xy; float grain=h(floor(w/1.5))*.022+(sin(w.x*.9)*sin(w.y*.9))*.006; o=vec4(c+grain-.011,1.); }`;
const WVS = `#version 300 es
layout(location=0) in vec2 q; uniform mat4 uVP; uniform vec4 uArea; uniform float uWY; out vec3 w; out float vd; void main(){ w=vec3(mix(uArea.x,uArea.y,q.x),uWY,mix(uArea.z,uArea.w,q.y)); gl_Position=uVP*vec4(w,1.); vd=gl_Position.w; }`;
const WFS = `#version 300 es
precision highp float; in vec3 w; in float vd; uniform vec3 uDeep,uC,uSunC; uniform vec4 uK; uniform vec4 uL; uniform vec4 uFog; out vec4 o; // uK: time, flakes, sun x at the horizon, camera z   uL: light from the sky
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
vec3 pal(float k){ return k<.2?vec3(.96,.72,.27):k<.36?vec3(.27,.68,.65):k<.5?vec3(.56,.33,.74):k<.64?vec3(.86,.38,.52):k<.78?vec3(.99,.88,.55):k<.9?vec3(.24,.47,.78):vec3(1.,.6,.4); }
vec4 flakes(vec2 p,float sc,float t){ p=p*sc; p.x+=n(p*.35+t*.05)*1.6; vec2 i=floor(p),f=fract(p)-.5; float r=h(i),r2=h(i+17.3); vec2 q=f-vec2(r-.5,r2-.5)*.45; q.x+=q.y*(r2-.5)*1.4; float z=.2+.26*r2, d=max(abs(q.x)/1.25,abs(q.y)*1.35); float aa=max(fwidth(d),.002); float k=smoothstep(z+aa,z-aa,d); float tw=.45+.55*sin(t*(.6+r)+r2*20.); float fade=smoothstep(.85,.25,aa*2.); return vec4(pal(h(i+5.1))*(.72+.5*tw),k*fade*step(.36,r)*(.35+.6*tw)); }
void main(){ float t=uK.x, d=vd; vec2 p=w.xz*vec2(1.,1.9); vec3 c=mix(uDeep,uC*.62,smoothstep(6.,70.,d)); float a=mix(.9,.44,smoothstep(3.,34.,d));
 vec4 f=flakes(p,1.15,t); vec4 g=flakes(p+41.,2.3,t*1.2); c=mix(c,g.rgb*(uL.rgb*.8+.2),g.a*.62*uK.y); c=mix(c,f.rgb*(uL.rgb*.8+.2),f.a*.78*uK.y); a=max(a,max(f.a,g.a)*.85*uK.y);
 float rip=n(vec2(w.x*.55,w.z*2.6+t*.5))*n(vec2(w.x*1.3-t*.2,w.z*5.)); c+=uL.rgb*smoothstep(.42,.7,rip)*.13; float path=exp(-pow((w.x-uK.z*(uK.w-w.z))/(1.2+.16*(uK.w-w.z)),2.)); float gl=smoothstep(.5,.78,n(vec2(w.x*1.7,w.z*4.2-t*.8))+.18*path); c+=uSunC*path*(gl*.55+.1)*uL.a; a=max(a,path*gl*.8*uL.a);
 float k=1.-exp(-pow(d*uFog.a,1.7)); c=mix(c,uFog.rgb,k*.8); o=vec4(c*a,a); }`;
const PVS = `#version 300 es
uniform mat4 uVP; uniform vec4 uO,uP,uB; uniform vec3 uC1,uC2; uniform float uPx,uFlip,uWY; out vec4 vc; // uO: burst point + time since the burst, uP: radius, kind, seed, life, uB: launch x, launch y, fade, trail step
float h(float n){ return fract(sin(n*127.1+uP.z*311.7)*43758.5453); }
void main(){ int lag=gl_VertexID%8, id=gl_VertexID/8; float I=float(id), L=float(lag), r1=h(I),r2=h(I+.37),r3=h(I+.71),r4=h(I+.13), T=uO.w; vec3 p; float a, z; vec3 col;
 if(T<0.){ float k=clamp(1.+(T-L*.035-r1*.02)/1.05,0.,1.); k=1.-(1.-k)*(1.-k); p=vec3(mix(uB.x,uO.x,k)+sin(k*20.+r1*6.)*.08,mix(uB.y,uO.y,k),uO.z); a=I<3.&&T>-1.05?(1.-L/8.)*.8:0.; z=.5; col=mix(uC1,vec3(1.,.9,.6),.7); }
 else { float tt=T-L*uB.w*(1.+T*.45); a=tt<0.?0.:1.; tt=max(tt,0.); float ph=r2*6.28318, cz=1.-2.*r1, sr=sqrt(1.-cz*cz); vec3 d=vec3(cos(ph)*sr,sin(ph)*sr,cz); float g=.55, e=2.7, sp=.72+.28*pow(r3,.4);
  if(uP.y>.5&&uP.y<1.5){ float A=I/float(40)*6.28318; d=vec3(cos(A),sin(A)*.42+cos(A)*.18,sin(A)*.8); sp=I<40.?1.:.34+.2*r3; if(I>=40.) d=vec3(cos(ph)*sr,sin(ph)*sr,cz); }
  else if(uP.y>1.5&&uP.y<2.5){ float A=r2*6.28318; d=vec3(16.*pow(sin(A),3.),13.*cos(A)-5.*cos(2.*A)-2.*cos(3.*A)-cos(4.*A)+2.,0.)/16.; sp=I<150.?1.-.05*r3:.98*sqrt(r3)*.9; g=.12; e=3.1; }
  else if(uP.y>2.5&&uP.y<3.5){ g=1.9; e=1.7; sp=.55+.45*r3; }
  float R=uP.x*sp*(1.-exp(-tt*e)); p=uO.xyz+d*R+vec3(0.,-g*tt*tt*uP.x*.16,0.); float end=uP.w*(.72+.28*r4); a*=1.-smoothstep(end*.58,end,tt); a*=pow(1.-L/8.,1.25)*1.25; a*=mix(1.,step(.4,fract(r3*50.+T*9.)),smoothstep(end*.6,end*.9,tt)); col=mix(r4<.36?uC2:uC1,vec3(1.,.97,.86),exp(-tt*4.5)*.85); z=.62+.5*r4; }
 if(uFlip>.5) p.y=2.*uWY-p.y; gl_Position=uVP*vec4(p,1.); gl_PointSize=clamp(uPx*z*(1.-L*.07)/gl_Position.w,1.5,60.); vc=vec4(col,a*uB.z); if(a<=.003) gl_Position=vec4(2.,2.,2.,1.); }`;
const PFS = `#version 300 es
precision mediump float; in vec4 vc; out vec4 o; void main(){ vec2 p=gl_PointCoord*2.-1.; float d=abs(p.x)+abs(p.y), r=dot(p,p); float k=1.25*smoothstep(.55,.38,d)+.6*exp(-r*3.6)*(1.-smoothstep(.7,1.,r)); o=vec4(vc.rgb*vc.a*k,0.); }`;
const OFS = `#version 300 es
precision highp float; in vec2 v; uniform vec4 uC; uniform float uK; out vec4 o; void main(){ float r=dot(v*vec2(.78,.86),v*vec2(.78,.86)); float a=smoothstep(.42,1.35,r)*uK; o=vec4(uC.rgb*uC.a,max(a,uC.a)); }`;

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const sm = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k, rgb = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16) / 255), mix3 = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
export const spring = x => x <= 0 ? 0 : 1 - Math.exp(-5.2 * x) * Math.cos(9 * x); // a paper flap that overshoots once and settles
export const hash = n => { const x = Math.sin(n * 127.1 + 11.3) * 43758.5453; return x - Math.floor(x); };
export { clamp };
const shared = new Map();
export const picture = src => { if (!shared.has(src)) shared.set(src, new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { shared.delete(src); no(new Error('โหลดภาพไม่สำเร็จ: ' + src)); }; i.src = src; })); return shared.get(src); };
export function paint(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); return c; }

export class Stage {
  constructor(cv, maxPx = 2.4e6) {
    this.cv = cv; this.maxPx = maxPx; const gl = this.gl = cv.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance' }); if (!gl) throw new Error('no webgl2'); this.T = {}; this.list = []; this.q = 1;
    this.lost = false; cv.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; });
    const N = 6, g = []; for (let y = 0; y < N; y++) for (let x = 0; x < 2; x++) for (const [a, b] of [[0, 0], [1, 0], [0, 1], [0, 1], [1, 0], [1, 1]]) g.push((x + a) / 2, (y + b) / N); this.n = g.length / 2;
    this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(g), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); this.none = gl.createVertexArray();
    this.pc = this.prog(VS, FS); this.ps = this.prog(FULL, SKY); this.pw = this.prog(WVS, WFS); this.pp = this.prog(PVS, PFS); this.po = this.prog(FULL, OFS); gl.enable(gl.BLEND); gl.disable(gl.DEPTH_TEST); this.resize();
    this.add('glow', paint(128, 128, x => { const r = x.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.18, 'rgba(255,255,255,.5)'); r.addColorStop(.5, 'rgba(255,255,255,.13)'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, 128, 128); })); this.add('dot', paint(4, 4, x => { x.fillStyle = '#fff'; x.fillRect(0, 0, 4, 4); }));
  }
  prog(vs, fs) { const gl = this.gl, p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); } gl.linkProgram(p); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const k = gl.getActiveUniform(p, i).name; u[k] = gl.getUniformLocation(p, k); } return { p, u }; }
  resize(w = this.cv.clientWidth || innerWidth, h = this.cv.clientHeight || innerHeight) { const d = Math.min(devicePixelRatio || 1, 2, Math.sqrt(this.maxPx / (w * h))) * Math.sqrt(this.q); const W = Math.max(2, Math.round(w * d)), H = Math.max(2, Math.round(h * d)); if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; } this.W = W; this.H = H; this.asp = W / H; }
  pace() { // a slow phone gets fewer pixels instead of a slideshow; if fewer pixels do not help, something else is the limit and the picture goes back to sharp
    const n = performance.now(), dt = n - (this.pt || n); this.pt = n; if (!dt || dt > 250 || this.fixed) return; this.pn = (this.pn || 0) + 1; this.pe = this.pn < 2 ? dt : this.pe * .93 + dt * .07; if (this.pn < 45) return;
    if (this.was) { if (this.pe > this.was[1] * .88) { this.q = this.was[0]; this.fixed = true; return; } this.was = null; } if (this.pe > 40 && this.q > .32) { this.was = [this.q, this.pe]; this.q *= .7; this.pn = 0; }
  }
  add(name, src, live) { const gl = this.gl, t = this.T[name] || (this.T[name] = { t: gl.createTexture() }); gl.bindTexture(gl.TEXTURE_2D, t.t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); t.w = src.videoWidth || src.naturalWidth || src.width; t.h = src.videoHeight || src.naturalHeight || src.height; if (!live) gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, live ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; }
  async load(names, step = () => {}) { let k = 0; await Promise.all(names.map(async n => { const i = await picture(`assets/${n}.webp`); if (!this.T[n] && !this.lost) this.add(n, i); step(++k / names.length); })); }
  free() { this.gl.getExtension('WEBGL_lose_context')?.loseContext(); this.lost = true; }

  /* camera: tv is the tangent of half the vertical view; wide enough that a phone held upright still sees both banks */
  cam({ x, y, z, yaw = 0, pitch = 0, roll = 0, tv = .424, focus = 7, dof = 1 }) {
    this.tv = Math.max(tv, .31 / this.asp); this.th = this.tv * this.asp; this.c = { x, y, z, yaw, pitch, roll, focus, dof }; const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll);
    const F = [sy * cp, sp, -cy * cp]; let R = [cy, 0, sy], U = [-sy * sp, cp, cy * sp]; if (roll) { const r = R.map((v, i) => v * cr + U[i] * sr); U = U.map((v, i) => v * cr - R[i] * sr); R = r; } // yaw turns right, -z is ahead
    this.R = R; this.U = U; this.F = F; const n = .1, f = 400, a = 1 / this.th, b = 1 / this.tv, A = -(f + n) / (f - n), B = -2 * f * n / (f - n), P = [x, y, z], d = v => v[0] * P[0] + v[1] * P[1] + v[2] * P[2];
    const V = [[...R, -d(R)], [...U, -d(U)], [-F[0], -F[1], -F[2], d(F)]]; const m = new Float32Array(16); for (let c = 0; c < 4; c++) { m[c * 4] = a * V[0][c]; m[c * 4 + 1] = b * V[1][c]; m[c * 4 + 2] = A * V[2][c] + (c === 3 ? B : 0); m[c * 4 + 3] = -V[2][c]; } this.VP = m; this.list.length = 0;
  }
  depth(x, y, z) { return (x - this.c.x) * this.F[0] + (y - this.c.y) * this.F[1] + (z - this.c.z) * this.F[2]; }
  at(sx, sy, d) { const a = sx * this.th * d, b = sy * this.tv * d; return [0, 1, 2].map(i => [this.c.x, this.c.y, this.c.z][i] + this.R[i] * a + this.U[i] * b + this.F[i] * d); } // screen position (-1..1) at a distance
  ndc(x, y, z) { const m = this.VP, w = m[3] * x + m[7] * y + m[11] * z + m[15]; return [(m[0] * x + m[4] * y + m[8] * z + m[12]) / w, (m[1] * x + m[5] * y + m[9] * z + m[13]) / w, w]; }

  /* o: t texture, x y z, w (units) or k (units per art pixel), ax ay anchor 0..1 from the bottom left, ry rx rz, sway, fold, a, tint, lit, glow, refl, bias */
  card(o) { const t = this.T[o.t]; if (!t || o.a === 0) return; o.T = t; o.d = this.depth(o.x, o.y, o.z) - (o.near || 0); if (o.d < .25 || o.d > (o.far || 170)) return; o.w ??= t.w * o.k; o.h ??= o.w * t.h / t.w; const s = (o.x - this.c.x) * this.R[0] + (o.y - this.c.y) * this.R[1] + (o.z - this.c.z) * this.R[2]; if (Math.abs(s) - Math.max(o.w, o.h) * 1.05 > this.th * o.d + .4) return; this.list.push(o); }
  sky({ a, b, c, sun, sunC, glow = 1, disc = 1, stars = 0, time = 0 }) { const gl = this.gl, { p, u } = this.ps, far = this.ndc(this.c.x + this.F[0] * 300, this.c.y, this.c.z + this.F[2] * 300); this.hz = far[1]; gl.viewport(0, 0, this.W, this.H); gl.bindVertexArray(this.vao); gl.useProgram(p); gl.blendFunc(gl.ONE, gl.ZERO); gl.uniform3fv(u.uA, a); gl.uniform3fv(u.uB, b); gl.uniform3fv(u.uC, c); gl.uniform3fv(u.uSunC, sunC); gl.uniform4f(u.uSun, sun[0], sun[1], glow, disc); gl.uniform4f(u.uK, this.hz, this.asp, time, stars); gl.drawArrays(gl.TRIANGLES, 0, this.n); }
  draw(o, flip, env) {
    const gl = this.gl, u = this.pc.u, { focus, dof } = this.c, blur = o.bias ?? Math.min(2.6, Math.abs(1 / Math.max(o.d, .5) - 1 / focus) * 9 * dof) * (o.d > focus ? .55 : 1);
    gl.bindTexture(gl.TEXTURE_2D, o.T.t); gl.uniform3f(u.uPos, o.x, o.y, o.z); gl.uniform3f(u.uRot, o.rx || 0, o.ry ?? -this.c.yaw, o.rz || 0); gl.uniform4f(u.uSize, o.w * (o.fx || 1), o.h, o.ax ?? .5, o.ay ?? 0); gl.uniform4f(u.uFx, o.sway || 0, o.fold || 0, 0, o.curl || 0); gl.uniform1f(u.uFlip, flip ? 1 : 0); gl.uniform1f(u.uWY, env.wy); const t = o.tint || env.light; gl.uniform4f(u.uTint, t[0], t[1], t[2], (o.a ?? 1) * (flip ? .72 : 1)); gl.uniform4f(u.uFog, ...env.fog, o.nofog ? 0 : env.dens); gl.uniform4f(u.uM, blur + (flip ? 1.2 : 0), o.glow || 0, o.lit || 0, flip ? .008 : 0); const g = o.glow ? 1 : 0; if (g !== this.gm) { gl.blendFunc(gl.ONE, g ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA); this.gm = g; } gl.drawArrays(gl.TRIANGLES, 0, this.n);
  }
  flush(env, flip) { const gl = this.gl; gl.useProgram(this.pc.p); gl.bindVertexArray(this.vao); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(this.pc.u.uT, 0); gl.uniformMatrix4fv(this.pc.u.uVP, false, this.VP); gl.uniform1f(this.pc.u.uTime, env.time); this.gm = -1; for (const o of this.list) if (!flip || o.refl) this.draw(o, flip, env); }
  water(env) { const gl = this.gl, { p, u } = this.pw; gl.useProgram(p); gl.bindVertexArray(this.vao); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.uniformMatrix4fv(u.uVP, false, this.VP); const z0 = env.shore ?? this.c.z + 1; gl.uniform4f(u.uArea, this.c.x - 170, this.c.x + 170, z0, this.c.z - 230); gl.uniform1f(u.uWY, env.wy); gl.uniform3fv(u.uDeep, env.deep); gl.uniform3fv(u.uC, env.fog); gl.uniform3fv(u.uSunC, env.sunC); gl.uniform4f(u.uK, env.time, env.flakes ?? 1, env.sunX || 0, this.c.z); gl.uniform4f(u.uL, ...env.light, env.path ?? 1); gl.uniform4f(u.uFog, ...env.fog, env.dens); gl.drawArrays(gl.TRIANGLES, 0, this.n); }
  /* shells: { x, y, z, t, r, kind, seed, life, c1, c2, bx, by } */
  sparks(shells, env, flip) { if (!shells.length) return; const gl = this.gl, { p, u } = this.pp; gl.useProgram(p); gl.bindVertexArray(this.none); gl.blendFunc(gl.ONE, gl.ONE); gl.uniformMatrix4fv(u.uVP, false, this.VP); gl.uniform1f(u.uPx, this.H * (flip ? 1.1 : .92) * (.424 / this.tv) ** .5); gl.uniform1f(u.uFlip, flip ? 1 : 0); gl.uniform1f(u.uWY, env.wy); for (const s of shells) { gl.uniform4f(u.uO, s.x, s.y, s.z, s.t); gl.uniform4f(u.uP, s.r, s.kind, s.seed, s.life); gl.uniform4f(u.uB, s.bx, s.by, flip ? .34 : 1, s.kind === 3 ? .075 : .04); gl.uniform3fv(u.uC1, s.c1); gl.uniform3fv(u.uC2, s.c2); gl.drawArrays(gl.POINTS, 0, (s.t < 0 ? 4 : s.n || 230) * 8); } }
  veil(color, a, vig = .5) { const gl = this.gl, { p, u } = this.po; gl.useProgram(p); gl.bindVertexArray(this.vao); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.uniform4f(u.uC, ...color, a); gl.uniform1f(u.uK, vig); gl.drawArrays(gl.TRIANGLES, 0, this.n); }
  render(env, shells = []) { this.list.sort((a, b) => b.d - a.d); if (env.wy > -90) { this.flush(env, true); this.sparks(shells, env, true); this.water(env); } this.sparks(shells, env, false); this.flush(env, false); }
}
