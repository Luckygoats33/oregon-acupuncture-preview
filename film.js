// The hero film. It plays as an ordinary video; tapping the water draws ripples through the same frames.
const film = document.querySelector('.film');
if (film) {
  const hero = film.parentElement, video = film.querySelector('video'), canvas = film.querySelector('canvas');
  const pause = hero.querySelector('.film__pause'), note = hero.querySelector('.film__note');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, saver = navigator.connection?.saveData;
  const LIFE = 6, MAX = 8; let paused = still || saver, seen = true, drops = [], raf = 0, gl, uni;

  const FRAG = `#version 300 es
precision highp float;
uniform sampler2D tex; uniform vec2 box, img, pos; uniform vec3 drop[${MAX}]; uniform int count; uniform vec3 gold; out vec4 o;
void main(){
  vec2 p=vec2(gl_FragCoord.x,box.y-gl_FragCoord.y); float k=max(box.x/img.x,box.y/img.y); vec2 off=(box-img*k)*pos;
  vec2 uv=(p-off)/(img*k); vec2 bend=vec2(0.); float crest=0.; float water=smoothstep(.1,.2,uv.y);
  for(int i=0;i<count;i++){
    vec2 d=(uv-drop[i].xy)*vec2(1.7778,1./.42*(.75+.5*(1.-uv.y))); float l=length(d)+1e-4, t=drop[i].z, front=t*.2;
    float env=smoothstep(front,front-.05,l)*smoothstep(front-.3-t*.04,front-.03,l)*exp(-t*.4)*smoothstep(${LIFE}.,${LIFE - 1.5},t);
    float w=sin((l-front)*95.); bend+=d/l*w*env*.02; crest+=max(w,0.)*env;
  }
  vec3 c=texture(tex,uv+bend*water).rgb; o=vec4(c+gold*crest*crest*.6*water,1.);
}`;
  const setup = () => {
    gl = canvas.getContext('webgl2', { alpha: false, antialias: false }); if (!gl) return false;
    const g = gl.createProgram(), add = (type, src) => { const x = gl.createShader(type); gl.shaderSource(x, src); gl.compileShader(x); gl.attachShader(g, x); };
    add(gl.VERTEX_SHADER, '#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'); add(gl.FRAGMENT_SHADER, FRAG); gl.bindAttribLocation(g, 0, 'p'); gl.linkProgram(g);
    if (!gl.getProgramParameter(g, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(g)); return false; }
    gl.useProgram(g); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    uni = Object.fromEntries(['box', 'img', 'pos', 'drop', 'count', 'gold'].map((n) => [n, gl.getUniformLocation(g, n)]));
    const c = document.createElement('canvas'); c.width = c.height = 1; const x = c.getContext('2d'); x.fillStyle = getComputedStyle(hero).getPropertyValue('--color-gold'); x.fillRect(0, 0, 1, 1); gl.uniform3fv(uni.gold, [...x.getImageData(0, 0, 1, 1).data].slice(0, 3).map((v) => v / 255));
    return true;
  };
  const position = () => getComputedStyle(video).objectPosition.split(' ').map((v) => parseFloat(v) / 100);
  const draw = (now) => {
    drops = drops.filter((d) => now - d.at < LIFE * 1000);
    if (!drops.length || !seen) { raf = 0; drops = []; film.classList.remove('is-rippling'); return; }
    raf = requestAnimationFrame(draw);
    const r = canvas.getBoundingClientRect(), q = Math.min(devicePixelRatio || 1, 1.5), w = Math.round(r.width * q), h = Math.round(r.height * q);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video);
    gl.uniform2f(uni.box, w, h); gl.uniform2f(uni.img, video.videoWidth, video.videoHeight); gl.uniform2fv(uni.pos, position());
    const data = new Float32Array(MAX * 3); drops.forEach((d, i) => data.set([d.x, d.y, (now - d.at) / 1000], i * 3)); gl.uniform3fv(uni.drop, data); gl.uniform1i(uni.count, drops.length);
    gl.drawArrays(gl.TRIANGLES, 0, 3); film.classList.add('is-rippling');
  };
  const sync = () => { if (paused || !seen || document.hidden) video.pause(); else video.play().catch(() => {}); };
  const label = () => { pause.textContent = paused ? 'Play film' : 'Pause film'; };
  const load = () => { if (!video.src) { video.src = film.dataset.film; video.addEventListener('playing', () => { film.classList.add('is-live'); note.hidden = still; }, { once: true }); } };

  pause.hidden = false; label();
  pause.addEventListener('click', () => { paused = !paused; label(); load(); sync(); });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (video.src) sync(); }).observe(hero);
  document.addEventListener('visibilitychange', () => { if (video.src) sync(); });
  hero.addEventListener('click', (e) => {
    if (e.target.closest('a, button') || still || !film.classList.contains('is-live') || (!gl && !setup())) return;
    const r = canvas.getBoundingClientRect(), k = Math.max(r.width / video.videoWidth, r.height / video.videoHeight), p = position();
    const x = (e.clientX - r.left - (r.width - video.videoWidth * k) * p[0]) / (video.videoWidth * k), y = (e.clientY - r.top - (r.height - video.videoHeight * k) * p[1]) / (video.videoHeight * k);
    if (y > 1) return; drops = [...drops, { x, y, at: performance.now() }].slice(-MAX); if (!raf) raf = requestAnimationFrame(draw);
  });
  addEventListener('scroll', () => { if (still || !film.classList.contains('is-live') || (!gl && !setup())) return; drops = [...drops, { x: 0.692, y: 0.652, at: performance.now() }].slice(-MAX); if (!raf) raf = requestAnimationFrame(draw); }, { once: true, passive: true });
  const begin = () => { if (!paused) { load(); sync(); } };
  if (document.readyState === 'complete') begin(); else addEventListener('load', begin, { once: true });
}
