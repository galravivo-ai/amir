/* הדמות בפתיחה: האיור נשאר שלם, והתנועה היא עיוות רך ורציף שלו.
   נשימה, הפניית ראש קלה ומצמוץ. בלי תנועה למי שביקש להפחית, ובלי WebGL נשארת התמונה. */
(() => {
  const fig = document.querySelector('[data-hero-fig]');
  if (!fig || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const VERT = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
  // המידות בפיקסלים של האיור המקורי: 1600 רוחב, 960 עד קו השולחן
  const FRAG = `precision highp float;
varying vec2 v; uniform sampler2D tex, lid; uniform float turn, nod, tilt, breath, lift, shut;
vec2 spin(vec2 q, vec2 c, float a){ q -= c; return vec2(q.x*cos(a)-q.y*sin(a), q.x*sin(a)+q.y*cos(a)) + c; }
void main(){
  vec2 q = v * vec2(1600., 960.);
  float body = smoothstep(330., 480., q.x) * (1. - smoothstep(560., 850., q.y));
  q.y += breath * 5. * body;
  q.x -= (q.x - 770.) * breath * .006 * body * smoothstep(400., 560., q.y);
  float arm = smoothstep(930., 1015., q.x) * (1. - smoothstep(520., 800., q.y));
  q = mix(q, spin(q, vec2(1085., 800.), lift), arm);
  float head = (1. - smoothstep(300., 450., q.y)) * (1. - smoothstep(155., 205., abs(q.x - 765.)));
  q = mix(q, spin(q, vec2(768., 420.), tilt), head);
  vec2 r = (q - vec2(765., 225.)) / vec2(165., 215.);
  float dome = max(0., 1. - dot(r, r)); dome = dome * (2. - dome);
  q -= vec2(turn * 13., nod * 9.) * dome;
  vec4 c = texture2D(tex, q / vec2(1600., 960.));
  vec2 e = (q - vec2(676., 186.)) / vec2(174., 64.);
  if (e.x > 0. && e.x < 1. && e.y > 0. && e.y < 1.) {
    vec4 l = texture2D(lid, e) * (1. - smoothstep(shut * 1.3 - .3, shut * 1.3, e.y));
    c = l + c * (1. - l.a);
  }
  gl_FragColor = c;
}`;

  const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

  const start = async () => {
    const [figure, blink] = await Promise.all([load(window.SUIT_HERO.figure), load(window.SUIT_HERO.blink)]);
    const canvas = document.createElement('canvas');
    canvas.className = 'heroc__canvas';
    const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) return;
    const prog = gl.createProgram();
    [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]].forEach(([type, src]) => {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s);
    });
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    [figure, blink].forEach((img, i) => {
      gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]].forEach(([k, val]) => gl.texParameteri(gl.TEXTURE_2D, k, val));
    });
    const u = Object.fromEntries(['turn', 'nod', 'tilt', 'breath', 'lift', 'shut', 'tex', 'lid'].map((n) => [n, gl.getUniformLocation(prog, n)]));
    gl.uniform1i(u.tex, 0); gl.uniform1i(u.lid, 1);

    // לאן הוא מביט: אל הקורא, אל המכשיר, אל הכותרת. במחשב הראש עוקב בעדינות אחרי העכבר
    const LOOKS = [[0, 0, 2600], [1, -.1, 2800], [0, 0, 3200], [.55, .45, 2000], [0, 0, 3600], [-.6, .1, 1800]];
    const now = { turn: 0, nod: 0 }, vel = { turn: 0, nod: 0 };
    let look = 0, nextLook = 0, nextBlink = 1800, blinkAt = -1e4, mouse = null, mouseAt = -1e4;
    let raf = 0, last = 0, clock = 0;
    const draw = (t) => {
      raf = requestAnimationFrame(draw);
      const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; clock += dt * 1000;
      if (clock > nextLook) { look = (look + 1) % LOOKS.length; nextLook = clock + LOOKS[look][2]; if (look % 2) nextBlink = Math.min(nextBlink, clock + 60); }
      if (clock > nextBlink) { blinkAt = clock; nextBlink = clock + 2800 + Math.random() * 2600; }
      const aim = mouse && clock - mouseAt < 2500 ? mouse : LOOKS[look];
      ['turn', 'nod'].forEach((k, i) => { vel[k] += ((aim[i] - now[k]) * 16 - vel[k] * 8) * dt; now[k] += vel[k] * dt; });
      const b = clock - blinkAt, breath = .5 - .5 * Math.cos(clock / 4400 * Math.PI * 2);
      gl.uniform1f(u.turn, now.turn); gl.uniform1f(u.nod, now.nod); gl.uniform1f(u.tilt, -now.turn * .016);
      gl.uniform1f(u.breath, breath); gl.uniform1f(u.lift, (.5 - breath) * .008 + now.turn * .006);
      gl.uniform1f(u.shut, b < 90 ? b / 90 : b < 140 ? 1 : Math.max(0, 1 - (b - 140) / 150));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const size = () => {
      const w = Math.min(1600, Math.round(fig.clientWidth * Math.min(3, devicePixelRatio || 1)));
      if (canvas.width !== w) { canvas.width = w; canvas.height = Math.round(w * .6); gl.viewport(0, 0, canvas.width, canvas.height); }
    };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; };
    fig.append(canvas); size();
    draw(performance.now());
    fig.classList.add('is-alive');
    addEventListener('resize', size);
    new IntersectionObserver(([e]) => { if (!e.isIntersecting) stop(); else if (!raf) raf = requestAnimationFrame(draw); }).observe(canvas);
    canvas.addEventListener('webglcontextlost', () => { stop(); fig.classList.remove('is-alive'); canvas.remove(); });
    if (matchMedia('(hover: hover)').matches) addEventListener('pointermove', (e) => {
      const r = canvas.getBoundingClientRect(), c = (v) => Math.max(-1, Math.min(1, v));
      mouse = [c((e.clientX - r.left - r.width * .478) / (innerWidth * .4)), c((e.clientY - r.top - r.height * .24) / (innerHeight * .6))]; mouseAt = clock;
    }, { passive: true });
  };

  const fetchTexture = () => {
    const s = document.createElement('script');
    s.src = 'scripts/hero-texture.js';
    s.onload = () => start().catch(() => {});
    document.head.append(s);
  };
  if (document.readyState === 'complete') fetchTexture(); else addEventListener('load', fetchTexture);
})();
