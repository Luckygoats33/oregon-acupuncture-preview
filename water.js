// The gold line and the ripples. The line starts at the needle and unwinds down the page; water moves only when something touches it.
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, NS = 'http://www.w3.org/2000/svg', RAD = Math.PI / 180;
const phone = matchMedia('(max-width: 60rem)');
const at = (el) => { const r = el.getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height }; };

/* where the needle meets the water, in page pixels, for a picture that covers its box */
const tipOf = (img) => {
  let [tx, ty] = img.dataset.tip.split(',').map(Number); const b = at(img), small = (img.currentSrc || '').includes('-s.');
  if (small) tx = (tx - 0.497) / 0.503;
  const nw = img.naturalWidth || 16, nh = img.naturalHeight || 7, k = Math.max(b.w / nw, b.h / nh);
  const p = getComputedStyle(img).objectPosition.split(' ').map((v) => parseFloat(v) / 100);
  return { x: Math.min(b.x + (b.w - nw * k) * p[0] + tx * nw * k, b.x + b.w + 4), y: Math.min(b.y + (b.h - nh * k) * p[1] + ty * nh * k, b.y + b.h), spiral: tx < 1 && ty < 0.95, small };
};

/* ---------- the line */
const svg = document.createElementNS(NS, 'svg'), line = document.createElementNS(NS, 'path'), paint = document.createElementNS(NS, 'linearGradient');
svg.setAttribute('class', 'thread'); svg.setAttribute('aria-hidden', 'true'); paint.id = 'thread-paint'; paint.setAttribute('gradientUnits', 'userSpaceOnUse'); line.setAttribute('stroke', 'url(#thread-paint)');
svg.append(paint, line); document.body.append(svg);
let total = 0, reach = [], shown = 0, raf = 0;

const build = () => {
  const m = phone.matches, W = document.documentElement.clientWidth, H = document.body.offsetHeight, out = []; let last = null;
  const f = (v) => v.toFixed(1);
  const join = (x, y, dx, dy) => {
    if (!last) out.push(`M${f(x)} ${f(y)}`);
    else { const d = Math.hypot(x - last.x, y - last.y), k = Math.min(d * 0.5, Math.max(Math.abs(y - last.y) * 0.75, 90)); out.push(`C${f(last.x + last.dx * k)} ${f(last.y + last.dy * k)} ${f(x - dx * k)} ${f(y - dy * k)} ${f(x)} ${f(y)}`); }
    last = { x, y, dx, dy };
  };
  const loop = (cx, cy, r0, r1, from, turns, dir, flat = 1) => {
    const n = Math.ceil(turns * 72); let p;
    for (let i = 0; i <= n; i++) {
      const a = (from + dir * 360 * turns * i / n) * RAD, r = r0 + (r1 - r0) * i / n, x = cx + r * Math.cos(a), y = cy + r * Math.sin(a) * flat;
      if (i === 0) join(x, y, -Math.sin(a) * dir, Math.cos(a) * dir); else out.push(`L${f(x)} ${f(y)}`);
      p = { x, y, dx: -Math.sin(a) * dir, dy: Math.cos(a) * dir };
    }
    last = p;
  };
  const start = document.querySelector('[data-tip]');
  if (start) {
    const t = tipOf(start), s = t.small || m ? 0.5 : Math.min(1, Math.max(0.5, (W - 800) / 640));
    const inner = m && start.closest('.head'), b = at(start), edge = W - parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--gutter')) / 2;
    if (t.spiral) { loop(t.x, t.y, 3, 170 * s, -90, 3.25, 1, 0.4); last = { ...last, dx: 0, dy: 1 }; } else if (!inner && t.x < W) join(t.x, t.y, 0, 1);
    if (inner) join(edge, b.y + b.h - 6, 0, 1);
  }
  document.querySelectorAll('[data-knot], [data-knot-m], main > section:not(.head, .hero, .still, .first, .near), main > form').forEach((el) => {
    const b = at(el); if (!b.w && !b.h) return;
    const [kind, ...v] = ((m && el.dataset.knotM) || el.dataset.knot || (el.dataset.knotM ? '' : 'right')).split(' '), g = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--gutter'));
    const side = Math.max(0, (W - 1440) / 2) + g / 2;
    if (kind === 'dot') join(b.x + b.w / 2, b.y + b.h / 2, 0, 1);
    if (kind === 'left' || kind === 'right') { const x = kind === 'left' ? side : W - side; join(x, b.y + Math.min(60, b.h / 4), 0, 1); join(x, b.y + b.h - Math.min(40, b.h / 4), 0, 1); }
    if (kind === 'ring') { const [from, turns, dir] = v.map(Number), r = b.w / 2 + 7; loop(b.x + b.w / 2, b.y + b.h / 2, r, r + (m ? 5 : 15) * turns, from, turns, dir); }
    if (kind === 'mark') {
      const r = b.w / 2, cx = b.x + r, cy = b.y + b.h / 2, tx = Math.sin(15 * RAD), ty = -Math.cos(15 * RAD);
      join(cx + tx * r * 2, cy + ty * r * 2, -tx, -ty); out.push(`L${f(cx)} ${f(cy)}`); last = null;
      const n = 216; for (let i = 0; i <= n; i++) { const a = (90 + 1080 * i / n) * RAD, q = r * i / n; out.push(`L${f(cx + q * Math.cos(a))} ${f(cy + q * Math.sin(a))}`); }
    }
  });
  svg.setAttribute('width', W); svg.setAttribute('height', H); svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  line.setAttribute('d', out.join('')); total = line.getTotalLength();
  paint.setAttribute('x1', 0); paint.setAttribute('x2', 0); paint.setAttribute('y1', 0); paint.setAttribute('y2', H); paint.replaceChildren();
  document.querySelectorAll('main > section, main > .sky, .foot').forEach((s) => {
    const b = at(s), c = getComputedStyle(s), stop = (y, color) => { const e = document.createElementNS(NS, 'stop'); e.setAttribute('offset', Math.min(1, y / H)); e.style.stopColor = color; paint.append(e); };
    if (s.matches('.sky')) { stop(b.y + b.h * 0.2, c.getPropertyValue('--line-top')); stop(b.y + b.h * 0.36, c.getPropertyValue('--line-end')); } else { stop(b.y, c.getPropertyValue('--line')); stop(b.y + b.h, c.getPropertyValue('--line')); }
  });
  reach = []; let deep = 0; const steps = Math.ceil(total / 90);
  for (let i = 0; i <= steps; i++) { const l = total * i / steps; deep = Math.max(deep, line.getPointAtLength(l).y); reach.push([deep, l]); }
  line.style.strokeDasharray = `${total} ${total}`; shown = Math.min(shown, total); draw();
};
const goal = () => {
  if (calm) return total; const y = scrollY + innerHeight * 0.72; if (scrollY + innerHeight > document.body.offsetHeight - 40) return total;
  let a = 0, b = reach.length - 1; while (a < b) { const c = (a + b) >> 1; if (reach[c][0] < y) a = c + 1; else b = c; } if (!reach[a]) return 0; if (!a) return reach[0][1]; const [y0, l0] = reach[a - 1], [y1, l1] = reach[a]; return y1 > y0 ? l0 + (l1 - l0) * Math.min(1, Math.max(0, (y - y0) / (y1 - y0))) : l1;
};
const draw = () => { line.style.strokeDashoffset = total - shown; };
const move = () => {
  const d = goal() - shown; if (calm) { shown = total; draw(); raf = 0; return; }
  if (Math.abs(d) < 1) { raf = 0; return; }
  shown += Math.sign(d) * Math.min(Math.abs(d), Math.max(3, Math.abs(d) * 0.055)); draw(); raf = requestAnimationFrame(move);
};
const wake = () => { if (!raf) raf = requestAnimationFrame(move); };
let timer; const rebuild = () => { clearTimeout(timer); timer = setTimeout(() => { build(); wake(); }, 60); };
addEventListener('scroll', wake, { passive: true });
new ResizeObserver(rebuild).observe(document.body); document.fonts.ready.then(rebuild);
document.querySelectorAll('[data-tip]').forEach((i) => i.addEventListener('load', rebuild));

/* ---------- the ripples */
if (!calm) {
  const LIFE = 4.5, MAX = 6, canvas = document.createElement('canvas'); canvas.className = 'water'; canvas.setAttribute('aria-hidden', 'true');
  let gl, uni, drops = [], run = 0;
  const FRAG = `#version 300 es
precision mediump float; uniform vec2 box; uniform vec3 drop[${MAX}]; uniform float size[${MAX}]; uniform int count; out vec4 o;
void main(){ vec2 p=vec2(gl_FragCoord.x,box.y-gl_FragCoord.y); float s=0.;
  for(int i=0;i<count;i++){ vec2 d=p-drop[i].xy; float l=length(d)+1e-3, t=drop[i].z, front=t*size[i]*.34, wide=size[i]*.42;
    float env=(1.-smoothstep(front-14.,front,l))*smoothstep(front-wide,front,l)*exp(-t*.38)*(1.-smoothstep(${(LIFE - 1.5).toFixed(1)},${LIFE.toFixed(1)},t))*smoothstep(0.,.25,t);
    s+=sin((l-front)*.19)*env*(.45+.55*dot(d/l,vec2(-.5,-.86))); }
  float a=clamp(abs(s),0.,1.)*(s>0.?.6:.5); vec3 c=s>0.?vec3(1.,.95,.88):vec3(.0,.16,.18); o=vec4(c*a,a); }`;
  const setup = () => {
    gl = canvas.getContext('webgl2', { alpha: true, antialias: false }); if (!gl) return false;
    const g = gl.createProgram(), add = (type, src) => { const x = gl.createShader(type); gl.shaderSource(x, src); gl.compileShader(x); gl.attachShader(g, x); };
    add(gl.VERTEX_SHADER, '#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'); add(gl.FRAGMENT_SHADER, FRAG); gl.bindAttribLocation(g, 0, 'p'); gl.linkProgram(g);
    if (!gl.getProgramParameter(g, gl.LINK_STATUS)) { gl = null; return false; }
    gl.useProgram(g); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    uni = Object.fromEntries(['box', 'drop', 'size', 'count'].map((n) => [n, gl.getUniformLocation(g, n)])); document.body.append(canvas); return true;
  };
  const paintWater = (now) => {
    drops = drops.filter((d) => now - d.at < LIFE * 1000); const w = canvas.clientWidth, h = canvas.clientHeight;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); if (!drops.length) { run = 0; return; }
    const pos = new Float32Array(MAX * 3), size = new Float32Array(MAX); drops.forEach((d, i) => { pos.set([d.x - scrollX, d.y - scrollY, (now - d.at) / 1000], i * 3); size[i] = d.size; });
    gl.uniform2f(uni.box, w, h); gl.uniform3fv(uni.drop, pos); gl.uniform1fv(uni.size, size); gl.uniform1i(uni.count, drops.length); gl.drawArrays(gl.TRIANGLES, 0, 3); run = requestAnimationFrame(paintWater);
  };
  const touch = (x, y, size) => { if (!gl && !setup()) return; drops = [...drops, { x, y, size, at: performance.now() }].slice(-MAX); if (!run) run = requestAnimationFrame(paintWater); };
  const seen = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) return; seen.unobserve(e.target); const b = at(e.target); touch(b.x + b.w / 2, b.y + b.h / 2, +e.target.dataset.drop); }), { rootMargin: '0px 0px -28% 0px' });
  document.querySelectorAll('[data-drop]').forEach((el) => seen.observe(el));
  document.addEventListener('click', (e) => { if (e.detail && !e.target.closest('a, button, input, label, textarea, summary, details, form, .hero, .nav') && !String(getSelection())) touch(e.pageX, e.pageY, 420); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) drops = []; });
}
