// TrimangeesOS Max 1.8 — "Fluid" live wallpaper. Move the mouse over the desktop to stir glowing ink.
// Built to cost nothing when you're not looking at it:
//  • low internal resolution (the ink is soft anyway), 30 fps cap
//  • goes fully to sleep a few seconds after the ink stops moving (no frames drawn at all)
//  • never runs while a window is maximised / full screen, while locked, in Efficiency mode, or when TrimangeesOS is hidden
(function () {
  const { Settings, Bus, WM } = Tri;
  const WALL = { name: 'Fluid (live)', css: 'radial-gradient(ellipse at 25% 35%, #6b3fd0 0%, transparent 45%), radial-gradient(ellipse at 75% 65%, #1fb6a8 0%, transparent 45%), radial-gradient(ellipse at 60% 20%, #3a6be0 0%, transparent 40%), #0b0c16' };
  const reg = () => { if (window.TriWalls && !TriWalls['live:fluid']) { TriWalls['live:fluid'] = WALL; if (Settings.get('wallpaper') === 'live:fluid') Bus.emit('settings'); } };
  reg(); document.addEventListener('DOMContentLoaded', reg); setTimeout(reg, 0);

  let lastUser = -1e9, frames = 0, gl, cv, ext, prog = {}, fb = {}, running = false, sleeping = true, raf = 0, last = 0, quietSince = 0, pointer = null, autoT = 0;
  const DBG = { vort: 22, iters: 14 }; const SIM = 112, DYE = 448, FPS = 30;
  const VS = `precision highp float;attribute vec2 a;varying vec2 vUv,vL,vR,vT,vB;uniform vec2 tx;void main(){vUv=a*.5+.5;vL=vUv-vec2(tx.x,0.);vR=vUv+vec2(tx.x,0.);vT=vUv+vec2(0.,tx.y);vB=vUv-vec2(0.,tx.y);gl_Position=vec4(a,0.,1.);}`;
  const P = 'precision highp float;precision highp sampler2D;varying vec2 vUv,vL,vR,vT,vB;';
  const FS = {
    splat: P + `uniform sampler2D u;uniform float ar,r;uniform vec3 c;uniform vec2 pt;void main(){vec2 p=vUv-pt;p.x*=ar;gl_FragColor=vec4(texture2D(u,vUv).xyz+exp(-dot(p,p)/r)*c,1.);}`,
    adv: P + `uniform sampler2D v,s;uniform vec2 vt;uniform float dt,d;void main(){vec2 co=vUv-dt*texture2D(v,vUv).xy*vt;gl_FragColor=d*texture2D(s,co);gl_FragColor.a=1.;}`,
    div: P + `uniform sampler2D v;void main(){float L=texture2D(v,vL).x,R=texture2D(v,vR).x,T=texture2D(v,vT).y,B=texture2D(v,vB).y;vec2 C=texture2D(v,vUv).xy;if(vL.x<0.)L=-C.x;if(vR.x>1.)R=-C.x;if(vT.y>1.)T=-C.y;if(vB.y<0.)B=-C.y;gl_FragColor=vec4(.5*(R-L+T-B),0.,0.,1.);}`,
    curl: P + `uniform sampler2D v;void main(){gl_FragColor=vec4(.5*(texture2D(v,vR).y-texture2D(v,vL).y-texture2D(v,vT).x+texture2D(v,vB).x),0.,0.,1.);}`,
    vort: P + `uniform sampler2D v,c;uniform float k,dt;void main(){float L=texture2D(c,vL).x,R=texture2D(c,vR).x,T=texture2D(c,vT).x,B=texture2D(c,vB).x,C=texture2D(c,vUv).x;vec2 f=.5*vec2(abs(T)-abs(B),abs(R)-abs(L));f/=length(f)+1e-4;f*=k*C;f.y*=-1.;gl_FragColor=vec4(texture2D(v,vUv).xy+f*dt,0.,1.);}`,
    pres: P + `uniform sampler2D p,dv;void main(){gl_FragColor=vec4((texture2D(p,vL).x+texture2D(p,vR).x+texture2D(p,vB).x+texture2D(p,vT).x-texture2D(dv,vUv).x)*.25,0.,0.,1.);}`,
    grad: P + `uniform sampler2D p,v;void main(){vec2 g=vec2(texture2D(p,vR).x-texture2D(p,vL).x,texture2D(p,vT).x-texture2D(p,vB).x);gl_FragColor=vec4(texture2D(v,vUv).xy-g,0.,1.);}`,
    mul: P + `uniform sampler2D u;uniform float k;void main(){gl_FragColor=k*texture2D(u,vUv);}`,
    show: P + `uniform sampler2D u;uniform vec3 bg;void main(){vec3 c=texture2D(u,vUv).rgb;float a=max(c.r,max(c.g,c.b));c=bg*(1.-min(a,1.))+c;c=c/(1.+c*.35);gl_FragColor=vec4(pow(c,vec3(.92)),1.);}`
  };
  function sh(t, src) { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
  function mk(fs) { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const nm = gl.getActiveUniform(p, i).name; u[nm] = gl.getUniformLocation(p, nm); } return { p, u }; }
  function tex(w, h) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, ext.filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, ext.filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, ext.internal, w, h, 0, gl.RGBA, ext.type, null);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    return { t, f, w, h };
  }
  const dbl = (w, h) => { let a = tex(w, h), b = tex(w, h); return { get r() { return a; }, get w() { return b; }, swap() { [a, b] = [b, a]; }, W: w, H: h }; };
  function size(base) { const ar = cv.width / cv.height; return ar > 1 ? [Math.round(base * ar), base] : [base, Math.round(base / ar)]; }
  function init() {
    cv = document.createElement('canvas'); cv.id = 'fluidwall';
    const opts = { alpha: false, depth: false, stencil: false, antialias: false, powerPreference: 'low-power', preserveDrawingBuffer: false };
    gl = cv.getContext('webgl2', opts);
    if (gl) { gl.getExtension('EXT_color_buffer_float'); const lin = gl.getExtension('OES_texture_float_linear'); ext = { internal: gl.RGBA16F, type: gl.HALF_FLOAT, filter: gl.LINEAR }; void lin; }
    else { gl = cv.getContext('webgl', opts); if (!gl) return false; const hf = gl.getExtension('OES_texture_half_float'); if (!hf) return false; ext = { internal: gl.RGBA, type: hf.HALF_FLOAT_OES, filter: gl.getExtension('OES_texture_half_float_linear') ? gl.LINEAR : gl.NEAREST }; }
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.enableVertexAttribArray(0);
    try { for (const k in FS) { prog[k] = mk(FS[k]); if (!gl.getProgramParameter(prog[k].p, gl.LINK_STATUS)) throw new Error(k); } } catch { gl = null; return false; }
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); stop(); gl = null; cv.remove(); });
    return true;
  }
  function resize() {
    const s = 0.5; const W = Math.max(320, Math.round(innerWidth * s)), H = Math.max(180, Math.round(innerHeight * s));
    if (cv.width === W && cv.height === H && fb.vel) return;
    cv.width = W; cv.height = H;
    const [sw, shh] = size(SIM), [dw, dh] = size(DYE);
    fb = { vel: dbl(sw, shh), dye: dbl(dw, dh), prs: dbl(sw, shh), div: tex(sw, shh), curl: tex(sw, shh) };
  }
  function use(name, target, uniforms) {
    const pr = prog[name]; gl.useProgram(pr.p); let unit = 0;
    for (const [k, v] of Object.entries(uniforms)) {
      const loc = pr.u[k]; if (loc == null) continue;
      if (v && v.t) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v.t); gl.uniform1i(loc, unit++); }
      else if (Array.isArray(v)) (v.length === 2 ? gl.uniform2f : gl.uniform3f).call(gl, loc, ...v); else gl.uniform1f(loc, v);
    }
    if (DBG.check) { const e = gl.getError(); if (e && !DBG.bad) DBG.bad = 'uniforms ' + name + ':' + e; }
    if (target) { gl.bindFramebuffer(gl.FRAMEBUFFER, target.f); gl.viewport(0, 0, target.w, target.h); } else { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); }
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (DBG.check) { const e = gl.getError(); if (e && !DBG.bad) DBG.bad = name + ':' + e + ':' + Object.keys(uniforms).join(','); }
  }
  function palette() {
    const soft = document.body.classList.contains('soft');
    const sets = soft ? [[.55, .45, .85], [.4, .75, .62], [.42, .55, .85]] : [[.55, .2, 1], [.1, .8, .75], [.2, .45, 1], [1, .3, .6], [.35, .9, .4]];
    const c = sets[Math.floor(Math.random() * sets.length)]; const m = soft ? .12 : .3; return c.map(v => v * m);
  }
  function splat(x, y, dx, dy, color) {
    const ar = cv.width / cv.height, tx = [1 / fb.vel.W, 1 / fb.vel.H];
    use('splat', fb.vel.w, { tx, u: fb.vel.r, ar, pt: [x, y], c: [dx, dy, 0], r: 0.0028 }); fb.vel.swap();
    use('splat', fb.dye.w, { tx: [1 / fb.dye.W, 1 / fb.dye.H], u: fb.dye.r, ar, pt: [x, y], c: color, r: 0.0042 }); fb.dye.swap();
    wake();
  }
  function step(dt) {
    const tx = [1 / fb.vel.W, 1 / fb.vel.H];
    use('curl', fb.curl, { tx, v: fb.vel.r });
    use('vort', fb.vel.w, { tx, v: fb.vel.r, c: fb.curl, k: DBG.vort, dt }); fb.vel.swap();
    use('div', fb.div, { tx, v: fb.vel.r });
    use('mul', fb.prs.w, { tx, u: fb.prs.r, k: 0.8 }); fb.prs.swap();
    for (let i = 0; i < DBG.iters; i++) { use('pres', fb.prs.w, { tx, p: fb.prs.r, dv: fb.div }); fb.prs.swap(); }
    use('grad', fb.vel.w, { tx, p: fb.prs.r, v: fb.vel.r }); fb.vel.swap();
    use('adv', fb.vel.w, { tx, vt: tx, v: fb.vel.r, s: fb.vel.r, dt, d: 0.985 }); fb.vel.swap();
    use('adv', fb.dye.w, { tx, vt: tx, v: fb.vel.r, s: fb.dye.r, dt, d: 0.993 }); fb.dye.swap();
  }
  function draw() { use('show', null, { tx: [1 / cv.width, 1 / cv.height], u: fb.dye.r, bg: document.body.classList.contains('soft') ? [.09, .085, .13] : [.035, .04, .07] }); }
  function frame(t) {
    raf = 0; if (!running || sleeping) return;
    if (t - last >= 1000 / FPS - 2) {
      const dt = Math.min(0.033, (t - last) / 1000) || 0.016; last = t;
      if (pointer && pointer.moved) { pointer.moved = false; splat(pointer.x, pointer.y, pointer.dx * 5000, pointer.dy * 5000, pointer.color); }
      step(dt); draw(); frames++;
      if (t - quietSince > 6000) { sleeping = true; return; }   // ink has settled → stop drawing completely
    }
    raf = requestAnimationFrame(frame);
  }
  function wake() { quietSince = performance.now(); if (running && sleeping) { sleeping = false; last = performance.now() - 34; if (!raf) raf = requestAnimationFrame(frame); } }
  function blocked() {
    if (document.hidden || !Settings.user || Settings.get('efficiency') || document.body.classList.contains('lite')) return true;
    if (document.getElementById('lock')?.offsetParent || document.querySelector('#saver.on')) return true;
    return (WM.wins || []).some(w => w.state === 'max' && !w.el.classList.contains('asleep') && w.state !== 'min' || w.el.classList.contains('fullscreen'));
  }
  function start() { if (running) return; running = true; resize(); draw(); wake(); }
  function stop() { running = false; sleeping = true; if (raf) cancelAnimationFrame(raf); raf = 0; }
  function sync() {
    reg();
    const want = Settings.get('wallpaper') === 'live:fluid'; document.body.classList.toggle('fluid-wall', want);
    const wp = document.getElementById('wallpaper'); if (!wp) return;
    if (!want) { if (cv && cv.isConnected) { stop(); cv.remove(); } return; }
    if (!gl && !init()) return;   // no WebGL: the still gradient stays
    if (!cv.isConnected) { wp.append(cv); resize(); draw(); }
    if (blocked()) stop(); else start();
  }
  document.addEventListener('pointermove', e => {
    if (!running || e.target.closest('.win, #taskbar, .flyout, .ctx, .sys-dialog-back')) return;
    const x = e.clientX / innerWidth, y = 1 - e.clientY / innerHeight;
    if (!pointer) pointer = { x, y, dx: 0, dy: 0, color: palette() };
    pointer.dx = x - pointer.x; pointer.dy = y - pointer.y; pointer.x = x; pointer.y = y;
    if (Math.abs(pointer.dx) + Math.abs(pointer.dy) > 0.0005) { pointer.moved = true; lastUser = performance.now(); wake(); }
  }, { passive: true });
  document.addEventListener('pointerdown', e => { if (pointer && !e.target.closest('.win, #taskbar, .flyout')) pointer.color = palette(); }, { passive: true });
  // a gentle swirl every so often so it feels alive, only while you're at the desktop
  setInterval(() => { if (!running || document.hidden || performance.now() - lastUser > 120000 || (WM.wins || []).some(w => w.state !== 'min')) return; autoT++; const a = Math.random() * 6.28; splat(.2 + Math.random() * .6, .2 + Math.random() * .6, Math.cos(a) * 260, Math.sin(a) * 260, palette()); }, 20000);
  addEventListener('resize', () => { if (cv && cv.isConnected) { resize(); draw(); } });
  Bus.on('settings', sync); document.addEventListener('visibilitychange', sync); setInterval(sync, 1500);
  window.TriFluid = { sync, splat: (...a) => splat(...a), dbg: o => Object.assign(DBG, o), info: () => ({ links: Object.fromEntries(Object.entries(prog).map(([k, v]) => [k, gl.getProgramParameter(v.p, gl.LINK_STATUS) || gl.getProgramInfoLog(v.p)])), bad: DBG.bad, fbo: gl && gl.checkFramebufferStatus(gl.FRAMEBUFFER), err: gl && gl.getError(), v2: !!(gl && gl.HALF_FLOAT), filt: ext && ext.filter === gl.LINEAR }), get state() { return { running, sleeping, webgl: !!gl, frames } } };
})();
