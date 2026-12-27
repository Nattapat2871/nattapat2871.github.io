// Author: nattapat2871 (https://nattapat2871.me)
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const root = document.documentElement, still = false; // The owner's decision: every visitor sees the full motion, whatever the device setting says. The media query prefers-reduced-motion here would respect it again.
const API = 'https://ame-api.nattapat2871.me', STATUS = 'https://status.nattapat2871.me', DISCORD = '1007237437627572275', SITE = 'nattapat2871.me';
const say = (th, en) => root.lang === 'th' ? th : en;
// Share of the remaining distance to cover this frame; the same speed on 60 Hz and 144 Hz screens.
const follow = (dt, lag) => 1 - Math.exp(-dt / lag);
const mod = (n, by) => ((n % by) + by) % by;
// Where a throw is measured from: the first point of its last 90 ms. A slow computer may have only one there; then the point before it counts too.
// No point in that time means the hand had stopped.
const from90 = (trail, now) => { const i = trail.findIndex(t => now - t[0] < 90); return i > 0 && i === trail.length - 1 && now - trail[i - 1][0] < 200 ? trail[i - 1] : trail[i]; };

/* Language: the words change while the pages cover the window. */
const redraw = []; // Live texts written by script, run again in the new language.
function setLang(lang) {
  root.lang = lang;
  try { localStorage.setItem('lang', lang); } catch { /* private mode: the choice lasts for this visit */ }
  $$('[data-lang]').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === lang));
  redraw.forEach(f => f());
}
const turn = $('#turn');
const turnOver = (words, change) => {
  if (!turn.hidden) return;
  if (still) return change();
  turn.querySelector('p').replaceChildren(words);
  turn.hidden = false;
  // 51% of the 1.5s in style.css (plus the second sheet's delay): both pages lie flat then.
  setTimeout(change, 860);
  setTimeout(() => { turn.hidden = true; }, 1620);
};
$$('[data-lang]').forEach(b => b.addEventListener('click', () => { if (b.dataset.lang !== root.lang) turnOver(b.dataset.lang === 'th' ? 'สวัสดี' : 'Hello', () => setLang(b.dataset.lang)); }));

/* Theme: the script in <head> follows the device until this button is pressed; from then on the choice is kept. */
const lamp = $('.lamp'), isDark = () => root.dataset.theme === 'dark';
const lit = () => lamp.setAttribute('aria-pressed', isDark());
new MutationObserver(lit).observe(root, { attributeFilter: ['data-theme'] }); lit();
lamp.addEventListener('click', () => {
  const next = isDark() ? 'light' : 'dark';
  turnOver($(next === 'dark' ? '.lamp .faMoon' : '.lamp .faSun').cloneNode(true), () => { try { localStorage.setItem('theme', next); } catch { /* private mode: the choice lasts for this visit */ } setTheme(next); });
});
// What the canvases paint with; everything else takes its colours from style.css.
const PAINT = {
  light: { sheets: ['#a56eff', '#c4a5fb', '#8a63dd', '#d9c7fb', '#6f42cf', '#c4a5fb'], line: 'rgb(255 255 255 / 75%)', tile: '#121317', bed: '#e6dafc', back: '#f4effe', leaf: '#f4effe', piece: '#fff', edge: 'rgb(111 66 207 / 30%)' },
  dark: { sheets: ['#8f63e6', '#6c52ab', '#7a55cc', '#54418a', '#a98bf5', '#6c52ab'], line: 'rgb(255 255 255 / 55%)', tile: '#d6d3e2', bed: '#38295f', back: '#38295f', leaf: '#cdbdf3', piece: '#181128', edge: 'rgb(189 159 255 / 65%)' },
};
const ink = () => PAINT[isDark() ? 'dark' : 'light'];

/* Pictures, and links that hold one, cannot be pulled out of the page. Selected text still can. */
addEventListener('dragstart', e => { const el = e.target; if (el.nodeType === 1 && el.closest('img, svg, a, button')) e.preventDefault(); });

/* Header, menu, current section */
const onScroll = () => root.classList.toggle('moved', scrollY > 40);
addEventListener('scroll', onScroll, { passive: true }); onScroll();
$$('#menu a:not([data-find])').forEach(a => a.addEventListener('click', () => $('#menu').hidePopover()));
const spy = new IntersectionObserver(es => es.forEach(e => {
  const a = $(`.bar nav a[href="#${e.target.id}"]`);
  if (e.isIntersecting) a?.setAttribute('aria-current', 'true'); else a?.removeAttribute('aria-current');
}), { rootMargin: '-45% 0px -54%' });
$$('main section').forEach(s => spy.observe(s));

/* Motion that follows the scroll, forwards and backwards, the same in every browser.
   [elements, first state, last state or null for the normal look, start, end, measured on another element].
   A place is [edge, share]: 'in' runs while the element enters the window, 'on' until it has left at the top. */
let speed = 0; // Scroll speed from -1 to 1, smoothed; it ends at exactly 0.
const swayers = [];
{
  const steps = (s, first, start, end, by) => $$(s).map(el => [el, first, null, start, [end[0], end[1] + [...el.parentElement.children].indexOf(el) % 3 * by]]);
  const all = (s, ...rest) => $$(s).map(el => [el, ...rest]);
  const list = [
    ...all('.hero-in', {}, { scale: 0.86, opacity: 0.15 }, ['top', 0], ['top', 0.95]),
    ...all('.portrait', {}, { translate: '12vw -34vh', rotate: '38deg' }, ['top', 0], ['top', 0.9]),
    // Titles come out from under an edge. The mask leaves room for Thai vowels.
    ...all('.big', { translate: '0 100%', clipPath: 'inset(-0.2em -1em calc(100% - 0.15em) -1em)' }, { translate: '0 0%', clipPath: 'inset(-0.2em -1em calc(0% - 0.15em) -1em)' }, ['in', 0.2], ['on', 0.2]),
    // The first project lies flat, stands up, and turns its pages.
    ...all('.lead', { transform: 'perspective(1400px) rotateX(24deg) scale(0.84)' }, null, ['in', 0], ['on', 0.45]),
    ...all('.lead .lead-page img', {}, { transform: 'translateY(calc(-100% + 100cqh))' }, ['on', 0.42], ['on', 0.92], '.lead'),
    ...all('.face', { transform: 'perspective(500px) rotateY(-100deg) scale(0.7)' }, null, ['in', 0.4], ['on', 0.26]),
    ...$$('.w').map(el => { const w = +el.style.getPropertyValue('--w') * 0.3; return [el, { color: 'var(--word)' }, null, ['on', 0.18 + w], ['on', 0.26 + w], '.quote']; }),
    ...steps('.path .chip, .slips li, .steps li, .social li, .games li', { translate: '0 1.75rem', rotate: '4deg' }, ['in', 0], ['on', 0.18], 0.05),
    ...all('.entry', { transform: 'perspective(1100px) rotateX(-28deg)', opacity: 0.5 }, null, ['in', 0], ['on', 0.14]),
    ...steps('.id-facts > div, .matrix > div', { transform: 'perspective(700px) rotateX(-80deg)', opacity: 0 }, ['in', 0], ['on', 0.12], 0.02),
    // Below 1080px the projects show their pictures in the list; wider, .peek is only a round button.
    ...all(innerWidth < 1080 ? '.past, .item .peek, .dc' : '.past, .dc', { transform: 'perspective(800px) rotateY(-62deg) scale(0.86)' }, null, ['in', 0], ['on', 0.24]),
    // The big number is uncovered by the end of the page.
    ...all('.mark', { transform: 'translateY(-48%)' }, null, ['in', 0], ['in', 1], 'footer'),
  ].map(([el, first, last, start, end, on]) => { const run = el.animate([{ ...first, offset: 0 }, ...(last ? [{ ...last, offset: 1 }] : [])], { duration: 1000, fill: 'both' }); run.pause(); return { el: on ? $(on) : el, run, start, end }; });
  let y = scrollY, soft = scrollY, id = 0, last = 0;
  const play = () => list.forEach(m => { const p = Math.max(0, Math.min(1, (soft - m.from) / (m.to - m.from))) * 1000; if (p !== m.now) m.run.currentTime = m.now = p; });
  // Places from the layout alone, so the motion itself never moves them.
  const place = () => {
    const vh = innerHeight, most = root.scrollHeight - vh, seen = new Map();
    const at = ({ top, h }, [edge, share]) => edge === 'top' ? vh * share : top - vh + share * (edge === 'in' ? Math.min(h, vh) : vh + h);
    list.forEach(m => {
      if (!seen.has(m.el)) { let top = 0; for (let e = m.el; e; e = e.offsetParent) top += e.offsetTop; seen.set(m.el, { top, h: m.el.offsetHeight }); }
      // Whatever ends below the last scroll position is finished there.
      const box = seen.get(m.el); m.to = Math.min(most, at(box, m.end)); m.from = Math.min(m.to - 1, at(box, m.start));
    });
    play();
  };
  const tick = ms => {
    const dt = last ? Math.min(0.05, Math.max(0.001, (ms - last) / 1000)) : 0.016, now = scrollY; last = ms;
    speed += (Math.max(-1, Math.min(1, (now - y) / dt / 3200)) - speed) * follow(dt, 0.13); y = now;
    soft += (now - soft) * follow(dt, 0.09); if (Math.abs(now - soft) < 0.4) soft = now;
    if (Math.abs(speed) < 0.002) speed = 0;
    play(); swayers.forEach(f => f()); id = speed || soft !== now ? requestAnimationFrame(tick) : 0;
  };
  addEventListener('scroll', () => { if (!id) { last = 0; id = requestAnimationFrame(tick); } }, { passive: true });
  new ResizeObserver(place).observe(document.body); addEventListener('resize', place); place();
  swayers.push(() => $('.reel').style.setProperty('--v', speed.toFixed(3)));
}

/* The hero stays while the next sheet slides over it. A hero taller than the window first scrolls to its end. */
{
  const hero = $('.hero'), fit = () => { hero.style.top = `${Math.min(0, innerHeight - hero.offsetHeight)}px`; };
  new ResizeObserver(fit).observe(hero); addEventListener('resize', fit);
  // It is still "on screen" for the browser when covered, so the keyboard would focus links nobody can see.
  hero.addEventListener('focusin', () => { if (scrollY > 40) scrollTo({ top: 0, behavior: 'instant' }); });
}

/* Runs frame(ctx, w, h, seconds, pointer, dt) while the canvas is on screen; one still frame with reduced motion. */
function field(canvas, frame) {
  const ctx = canvas.getContext('2d'), host = canvas.parentElement;
  let id = 0, last = 0, seconds = 0, w = 0, h = 0, pointer = null;
  const paint = (at, dt) => { ctx.clearRect(0, 0, w, h); frame(ctx, w, h, at, pointer, dt); };
  const tick = ms => { const dt = last ? Math.min(0.05, (ms - last) / 1000) : 0; last = ms; seconds += dt; paint(seconds, dt); id = requestAnimationFrame(tick); };
  new ResizeObserver(() => {
    const ratio = Math.min(devicePixelRatio, 2);
    w = canvas.clientWidth; h = canvas.clientHeight; canvas.width = w * ratio; canvas.height = h * ratio; ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    if (still && w && h) paint(60, 0);
  }).observe(canvas);
  new IntersectionObserver(([e]) => { cancelAnimationFrame(id); last = 0; if (e.isIntersecting && !still) id = requestAnimationFrame(tick); }).observe(canvas);
  host.addEventListener('pointermove', e => { const b = canvas.getBoundingClientRect(); pointer = { x: e.clientX - b.left, y: e.clientY - b.top }; });
  host.addEventListener('pointerleave', () => { pointer = null; });
}

/* Paper in 3D. One unit is one pixel at depth 0, so a thing can be pinned to a place on the page and still have real depth.
   Every folded shape is made of the same square sheet: [point: [u, v on the sheet, x, y, z folded], ...] and its faces. y goes down, z toward the reader.
   Any shape can open into the flat sheet and close into another one. */
const FOLDS = (() => {
  const both = (pts, faces) => { // The far half is the near half in a mirror.
    const p = { ...pts }, f = [...faces]; for (const [k, [u, v, x, y, z]] of Object.entries(pts)) p[`${k}'`] = [u, -v, x, y, -z];
    for (const t of faces) f.push([...t].reverse().map(k => `${k}'`)); return [p, f];
  };
  // A round shape: a ring of [x, y] with one point in front and one behind; both layers open to the same sheet.
  const puffy = (ring, front, back) => {
    const p = { a: [0, 0, ...front], b: [0, 0, ...back] }, f = [], n = ring.length;
    ring.forEach(([x, y], i) => { const turn = i / n * 8 - 2, a = (Math.abs(turn - Math.round(turn)) < 0.21 && Math.round(turn) % 2 ? Math.round(turn) : turn) * Math.PI / 4, m = 0.5 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))); p[i] = [Math.cos(a) * m, Math.sin(a) * m, x, y, 0]; f.push(['a', i, (i + 1) % n], ['b', (i + 1) % n, i]); });
    return [p, f];
  };
  const shapes = {
    plane: both({ N: [0.5, 0, 1, 0, 0], B: [-0.5, 0, -0.85, 0.36, 0], A: [-0.5, 0.14, -0.9, -0.02, 0.07], W: [-0.5, 0.5, -0.95, -0.1, 0.78], C: [0.5, 0.5, -0.3, 0.05, 0.16] }, [['N', 'B', 'A'], ['N', 'A', 'W'], ['N', 'W', 'C']]),
    crane: both({ O: [0, 0, 0, -0.2, 0], N: [0.17, 0.17, 0.3, -0.02, 0], H: [0.36, 0.36, 0.72, -0.86, 0], K: [0.5, 0.5, 1.04, -0.64, 0], T: [-0.5, -0.5, -1.02, -0.72, 0], R: [-0.17, -0.17, -0.3, 0, 0], E: [0, 0.5, 0.2, 0.36, 0.05], G: [0.32, 0.5, 0.74, -0.68, 0.035], F: [-0.5, 0, -0.2, 0.36, 0.05], W: [-0.5, 0.5, 0.02, -0.52, 1.12], Q: [-0.12, 0.12, 0, -0.06, 0.13] }, []),
    boat: both({ P: [-0.5, 0.5, -1.05, -0.12, 0], F: [0, 0.5, 0, 0.06, 0.42], S: [0.5, 0.5, 1.05, -0.12, 0], J: [-0.5, 0.17, -0.52, 0.46, 0.1], K: [0.5, 0.17, 0.52, 0.46, 0.1], M: [0, 0.17, 0, 0.5, 0.2], T: [0, 0, 0, -0.86, 0], L: [-0.5, 0, -0.3, 0.1, 0], R: [0.5, 0, 0.3, 0.1, 0] }, [['P', 'J', 'F'], ['F', 'J', 'M'], ['F', 'M', 'K'], ['F', 'K', 'S'], ['J', 'T', 'M'], ['M', 'T', 'K'], ['J', 'L', 'T'], ['K', 'T', 'R']]),
    star: puffy(Array.from({ length: 10 }, (_, i) => { const a = i / 10 * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 0.46 : 1; return [Math.cos(a) * r, Math.sin(a) * r]; }), [0, 0, 0.36], [0, 0, -0.36]),
  };
  // The crane is folded along the diagonal, so its mirror swaps u and v.
  { const [p] = shapes.crane, half = ['O', 'N', 'H', 'K', 'T', 'R', 'E', 'G', 'F', 'W', 'Q'], q = {}; half.forEach(k => { q[k] = p[k]; const [u, v, x, y, z] = p[k]; q[`${k}'`] = [v, u, x, y, -z]; });
    const f = [['O', 'Q', 'N'], ['Q', 'E', 'N'], ['N', 'E', 'G'], ['N', 'G', 'H'], ['H', 'G', 'K'], ['O', 'R', 'Q'], ['R', 'F', 'Q'], ['R', 'T', 'F'], ['Q', 'F', 'W'], ['Q', 'W', 'E']]; shapes.crane = [q, [...f, ...f.map(t => [...t].reverse().map(k => `${k}'`))]]; }
  // The windmill: four corners come to the middle, each vane shows both sides of the paper.
  { const p = { C: [0, 0, 0, 0, 0] }, f = []; for (let i = 0; i < 4; i++) { const c = Math.cos(i * Math.PI / 2), s = Math.sin(i * Math.PI / 2), put = (k, u, v, x, y, z) => { p[k + i] = [u * c - v * s, u * s + v * c, x * c - y * s, x * s + y * c, z]; };
    put('c', 0.5, -0.5, 0.98, -0.98, -0.02); put('m', 0.5, 0, 0.98, 0.06, 0.2); put('d', 0.25, 0.25, 0.5, 0.5, 0.3); put('e', 0.5, 0.5, 0.02, 0.02, 0.22); f.push([`c${i}`, `m${i}`, 'C'], [`m${i}`, `d${i}`, 'C'], [`m${i}`, `e${i}`, `d${i}`]); } shapes.mill = [p, f]; }
  // The fox: ears, cheeks and a nose that comes forward.
  { const p = { F: [0, -0.24, 0, -0.28, 0.32], N: [0, 0.5, 0, 0.86, 0.52], M: [0, -0.5, 0, -0.1, -0.06], X: [0, 0.12, 0, 0.16, 0.44] }, f = [];
    for (const [k, s] of [['r', 1], ['l', -1]]) { Object.assign(p, { [`e${k}`]: [0.5 * s, -0.5, 0.68 * s, -1.08, 0.04], [`i${k}`]: [0.2 * s, -0.34, 0.2 * s, -0.38, 0.2], [`j${k}`]: [0.5 * s, -0.2, 0.76 * s, -0.24, -0.02], [`c${k}`]: [0.5 * s, 0.1, 0.98 * s, 0.16, -0.14], [`b${k}`]: [0.5 * s, 0.5, 0.36 * s, 0.6, 0.14] });
      const t = [['M', 'F', `i${k}`], ['M', `i${k}`, `e${k}`], [`e${k}`, `i${k}`, `j${k}`], ['F', 'X', `i${k}`], [`i${k}`, 'X', `j${k}`], [`j${k}`, 'X', `c${k}`], ['X', `b${k}`, `c${k}`], ['X', 'N', `b${k}`]]; f.push(...(s > 0 ? t : t.map(x => [...x].reverse()))); }
    shapes.fox = [p, f]; }
  const out = {};
  for (const [name, [p, faces]] of Object.entries(shapes)) out[name] = new Float32Array(faces.flatMap(t => t.flatMap(k => p[k])));
  // A sheet with enough lines across to bend; its folded state is a small tube, for what is rolled up.
  const g = []; for (let i = 0; i < 10; i++) for (let j = 0; j < 6; j++) { const q = (a, b) => [a / 10 - 0.5, b / 6 - 0.5, 0, 0, 0]; g.push(...q(i, j), ...q(i + 1, j + 1), ...q(i + 1, j), ...q(i, j), ...q(i, j + 1), ...q(i + 1, j + 1)); }
  out.sheet = new Float32Array(g); return out;
})();
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
// Turns: first around the thing's own length (x), then up and down (z), then left and right (y), last in the plane of the page.
const pose = (x, z, y, w = 0, above = 0) => { const m = (a, b) => Array.from({ length: 9 }, (_, i) => a[i % 3] * b[3 * (i / 3 | 0)] + a[i % 3 + 3] * b[3 * (i / 3 | 0) + 1] + a[i % 3 + 6] * b[3 * (i / 3 | 0) + 2]), c = Math.cos, s = Math.sin;
  return m(m([1, 0, 0, 0, c(above), -s(above), 0, s(above), c(above)], [c(w), s(w), 0, -s(w), c(w), 0, 0, 0, 1]), m([c(y), 0, -s(y), 0, 1, 0, s(y), 0, c(y)], m([c(z), s(z), 0, -s(z), c(z), 0, 0, 0, 1], [1, 0, 0, 0, c(x), s(x), 0, -s(x), c(x)]))); };
function press(canvas, shadows) {
  const g = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true, powerPreference: 'low-power' }); if (!g) return null;
  const program = (vs, fs, names) => { const p = g.createProgram(); for (const [k, s] of [[g.VERTEX_SHADER, vs], [g.FRAGMENT_SHADER, fs]]) { const x = g.createShader(k); g.shaderSource(x, `#version 300 es\nprecision highp float;\n${s}`); g.compileShader(x); g.attachShader(p, x); } g.bindAttribLocation(p, 0, 'f'); g.bindAttribLocation(p, 1, 'o'); g.linkProgram(p); const u = { p }; for (const n of names.split(' ')) u[n] = g.getUniformLocation(p, n); return u; };
  const S = program(`in vec2 f; in vec3 o; uniform mat3 M; uniform vec3 at; uniform vec2 win, eye, size, sway; uniform float scale, fold, flap, lay; out vec3 v, bent;
void main(){ vec3 flat3 = vec3(f * size, 0.); float wave = f.x * 4. + f.y * 3.; flat3.z = (sway.x * (4. * f.x * f.x - .33) + sway.y * sin(wave)) * size.x * .5;
  bent = M * vec3(-(sway.x * 8. * f.x + sway.y * 4. * cos(wave)) * .5, -sway.y * 3. * cos(wave) * .5 * size.x / size.y, 1);
  vec3 p = mix(flat3, o, fold); p.y -= flap * fold * abs(o.z); p = M * (p * scale) + at;
  if (lay > 0.) { float h = max(0., p.z + lay); p = vec3(p.xy + vec2(.2, .62) * h, 0.); }
  v = p; float w = (1500. - p.z) / 1500.; gl_Position = vec4((eye * w + p.xy - eye - win * .5 * w) / (win * .5) * vec2(1, -1), -p.z / 4000. * w, w); }`,
  `in vec3 v, bent; uniform float fold; uniform vec3 A, B; uniform float alpha, night, lay; out vec4 c;
void main(){ if (lay > 0.) { c = vec4(1); return; }
  vec3 n = normalize(fold > 0. ? cross(dFdx(v), dFdy(v)) : bent); n *= n.z < 0. ? -1. : 1.; vec3 L = normalize(vec3(-.5, -.8, .75)); float l = dot(n, L) * .5 + .5, s = pow(max(dot(n, normalize(L + vec3(0, 0, 1))), 0.), 40.);
  vec3 k = gl_FrontFacing ? A : B;
  k = mix(k * mix(vec3(.62, .55, .8), vec3(.42, .38, .6), night), k, smoothstep(.35, .95, l)) + s * mix(.1, .05, night); c = vec4(k, 1) * alpha; }`, 'M at win eye size sway scale fold flap lay A B alpha night');
  // Shadows: every thing flattened onto the page in a small picture, made soft twice, then laid under the things.
  const Q = shadows && program('in vec2 f; out vec2 uv; void main(){ uv = f + .5; gl_Position = vec4(f * 2., 0, 1); }', `in vec2 uv; uniform sampler2D pic; uniform vec2 step2; uniform vec4 tint; out vec4 c;
void main(){ float a = 0.; for (int i = -4; i <= 4; i++) a += texture(pic, uv + step2 * float(i)).a * (5. - abs(float(i))) / 25.; c = tint * a; }`, 'pic step2 tint');
  const buffers = {}, mesh = name => buffers[name] ??= (() => { const a = g.createVertexArray(), b = g.createBuffer(), d = FOLDS[name] ?? new Float32Array([-0.5, -0.5, 1.5, -0.5, -0.5, 1.5]); g.bindVertexArray(a); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, d, g.STATIC_DRAW); const wide = FOLDS[name] ? 20 : 8; g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, wide, 0); if (FOLDS[name]) { g.enableVertexAttribArray(1); g.vertexAttribPointer(1, 3, g.FLOAT, false, wide, 8); } return [a, d.length / (wide / 4)]; })();
  const texture = (w, h) => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); if (w) g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, w, h, 0, g.RGBA, g.UNSIGNED_BYTE, null); for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v); return t; };
  let W = 0, H = 0, ox = 0, oy = 0, ratio = Math.min(devicePixelRatio, 2), soft = [], slow = 0, n = 0;
  const fit = () => {
    W = canvas.clientWidth; H = canvas.clientHeight; canvas.width = Math.max(1, W * ratio); canvas.height = Math.max(1, H * ratio);
    if (shadows) { soft.forEach(s => { g.deleteTexture(s.t); g.deleteFramebuffer(s.f); }); soft = [0, 1].map(() => { const t = texture(Math.ceil(W / 4) || 1, Math.ceil(H / 4) || 1), f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0); return { t, f }; }); g.bindFramebuffer(g.FRAMEBUFFER, null); }
  };
  new ResizeObserver(fit).observe(canvas); fit();
  const put = (things, lay) => { for (const t of things) { if (lay && t.quiet) continue; const [a, count] = mesh(t.shape); g.bindVertexArray(a); g.uniformMatrix3fv(S.M, false, t.turn); g.uniform3f(S.at, t.x - ox, t.y - oy, t.z ?? 0); g.uniform2f(S.size, ...(t.size ?? [1.5, 1.5])); g.uniform2f(S.sway, ...(t.sway ?? [0, 0])); g.uniform1f(S.scale, t.scale); g.uniform1f(S.fold, t.fold ?? 0); g.uniform1f(S.flap, t.flap ?? 0); if (!lay) { g.uniform3fv(S.A, t.front); g.uniform3fv(S.B, t.back); g.uniform1f(S.alpha, t.alpha ?? 1); } g.drawArrays(g.TRIANGLES, 0, count); } };
  // x and y: where the picture's corner is in the window.
  const draw = (things, dt = 0, x = 0, y = 0) => {
    ox = x; oy = y;
    if (!W || g.isContextLost()) return;
    // A computer that cannot keep up gets fewer pixels, not fewer frames.
    slow += dt; if (++n === 45) { if (slow / n > 0.026 && ratio > 0.8) { ratio = Math.max(0.8, ratio * 0.75); fit(); } slow = n = 0; }
    const night = isDark() ? 1 : 0, set = (w, h, lay) => { g.useProgram(S.p); g.viewport(0, 0, w, h); g.uniform2f(S.win, W, H); g.uniform2f(S.eye, innerWidth / 2 - ox, innerHeight / 2 - oy); g.uniform1f(S.lay, lay); g.uniform1f(S.night, night); };
    g.disable(g.CULL_FACE); g.activeTexture(g.TEXTURE0);
    if (shadows) {
      const w = Math.ceil(W / 4), h = Math.ceil(H / 4); g.disable(g.DEPTH_TEST); g.disable(g.BLEND); g.clearColor(0, 0, 0, 0);
      g.bindFramebuffer(g.FRAMEBUFFER, soft[0].f); g.bindTexture(g.TEXTURE_2D, null); set(w, h, 40); g.clear(g.COLOR_BUFFER_BIT); put(things, true);
      const pass = (to, from, x, y, tint) => { g.bindFramebuffer(g.FRAMEBUFFER, to); g.bindTexture(g.TEXTURE_2D, from); g.useProgram(Q.p); g.uniform2f(Q.step2, x / w, y / h); g.uniform4f(Q.tint, ...tint); const [a, c] = mesh('all'); g.bindVertexArray(a); g.drawArrays(g.TRIANGLES, 0, c); };
      pass(soft[1].f, soft[0].t, 1.5, 0, [1, 1, 1, 1]); pass(soft[0].f, soft[1].t, 0, 1.5, [1, 1, 1, 1]);
      g.viewport(0, 0, canvas.width, canvas.height); g.bindFramebuffer(g.FRAMEBUFFER, null); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); const deep = night ? 0.36 : 0.17; pass(null, soft[0].t, 0, 0, night ? [0, 0, 0.02, deep] : [0.2 * deep, 0.1 * deep, 0.42 * deep, deep]);
    } else { g.clearColor(0, 0, 0, 0); g.viewport(0, 0, canvas.width, canvas.height); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); }
    g.enable(g.DEPTH_TEST); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); set(canvas.width, canvas.height, 0); put(things, false);
  };
  return { draw, fit, get w() { return W; }, get h() { return H; } };
}
// Calls frame(dt, seconds) while the element is on screen.
const awake = (el, frame) => { let id = 0, last = 0, s = 0; const tick = ms => { const dt = last ? Math.min(0.05, (ms - last) / 1000) : 0.016; last = ms; s += dt; id = requestAnimationFrame(tick); frame(dt, s); }; new IntersectionObserver(([e]) => { cancelAnimationFrame(id); last = 0; if (e.isIntersecting) id = requestAnimationFrame(tick); }).observe(el); };

/* Hero: small blank sheets drift above the name; the pointer leans them, a press sends a ring of wind through them. */
{
  const hero = $('.hero'), name = $('.hero h1'), air = press($('[data-field=pages]'), false);
  const dust = Array.from({ length: 64 }, (_, i) => ({ angle: i * 2.39996, ring: Math.sqrt((i + 0.5) / 64), size: 0.5 + Math.random() * 0.9, a: Math.random() * 6.28, b: Math.random() * 6.28, pace: 0.2 + Math.random() * 0.4, deep: Math.random(), tone: [1, 3, 5][i % 3] }));
  let gusts = [], clock = 0, blow = 0, pointer = null; const lean = { x: 0, y: 0 };
  hero.addEventListener('pointerdown', e => { if (e.target.closest('a, button')) return; const b = hero.getBoundingClientRect(); gusts = [...gusts.slice(-3), { x: e.clientX - b.left, y: e.clientY - b.top, at: clock }]; });
  hero.addEventListener('pointermove', e => { pointer = { x: e.clientX / innerWidth * 2 - 1, y: e.clientY / innerHeight * 2 - 1 }; }); hero.addEventListener('pointerleave', () => { pointer = null; });
  if (air) awake(hero, (dt, s) => {
    const w = air.w, h = hero.offsetHeight; clock = s; if (scrollY > h * 0.8) return; // Nearly covered by the next sheet.
    blow += (speed - blow) * follow(dt, 0.25); gusts = gusts.filter(g => s - g.at < 2.4);
    const k = follow(dt, 0.5); lean.x += ((pointer?.x ?? 0) - lean.x) * k; lean.y += ((pointer?.y ?? 0) - lean.y) * k;
    const pushed = t => { for (const g of gusts) { const gx = t.x - g.x, gy = t.y - g.y, far = Math.hypot(gx, gy) || 1, age = s - g.at, push = 95 * Math.exp(-(((far - age * 620) / 130) ** 2)) * Math.exp(-age * 1.1); t.x += gx / far * push; t.y += gy / far * push; t.kick = (t.kick ?? 0) + push * 0.02; } return t; };
    const paint = ink(), tones = paint.sheets.map(rgb), white = rgb(paint.back), things = [], start = 1 - Math.exp(-s * 1.5);
    // Nothing drifts behind the words: the sheets are gone before the name begins.
    const top = name.offsetTop, quiet = y => Math.max(0, Math.min(1, (top - y) / (h * 0.1), (y - 64) / 50)); // nor behind the menu
    const x0 = w / 2, y0 = h * 0.44, reach = Math.hypot(w, h) * 0.6 * (0.15 + 0.85 * start), unit = Math.max(12, Math.min(25, w * 0.017));
    for (const p of dust) {
      const angle = p.angle + s * 0.008 + (1 - start) * 2, radius = 60 + p.ring * reach, t = pushed({ x: x0 + Math.cos(angle) * radius - lean.x * 60 * p.deep, y: y0 + Math.sin(angle) * radius - lean.y * 40 * p.deep + Math.sin(s * 0.3 + p.a) * 14 - blow * p.size * 260 }), kick = (t.kick ?? 0) + blow * 5, scale = unit * p.size * (0.6 + p.deep) * Math.min(1, s) * quiet(t.y); if (scale < 1) continue;
      things.push({ shape: 'sheet', x: t.x, y: t.y, z: -620 + p.deep * 420, size: [0.8, 1.04], scale, sway: [0.35 * Math.sin(s * p.pace * 2 + p.a), 0.1], turn: pose(p.a + s * p.pace + kick, 0, p.b + s * p.pace * 0.7 + kick, p.a), front: tones[p.tone], back: white });
    }
    air.draw(things, dt);
  });
}

/* The name: every letter is cut from two sheets. Near the pointer the upper one lifts from its foot and shows the violet one below; a press sends a wave through the word. */
document.fonts.load('500 100px "Google Sans"', 'Nattapat2871').then(() => {
  const name = $('.hero h1'), word = name.textContent, em = parseFloat(getComputedStyle(name).fontSize), range = document.createRange();
  // Letters in boxes of their own lose the font's kerning, so each keeps the place it had in the word.
  const at = [...word].map((_, i) => { range.setStart(name.firstChild, i); range.setEnd(name.firstChild, i + 1); return range.getBoundingClientRect().left; });
  name.setAttribute('aria-label', word); name.innerHTML = [...word].map(c => `<i data-l="${c}" aria-hidden="true"><b>${c}</b></i>`).join('');
  const all = [...name.children].map(el => ({ el, up: 0, v: 0, side: 0 })), now = all.map(l => l.el.getBoundingClientRect().left);
  all.forEach((l, i) => { if (i) l.el.style.marginLeft = `${((at[i] - at[i - 1] - now[i] + now[i - 1]) / em).toFixed(4)}em`; });
  let mouse = null, waves = [{ from: -8, at: 1 }], clock = 0; // One wave on arrival shows that the name can be played with.
  const hero = $('.hero'); hero.addEventListener('pointermove', e => { mouse = e; }); hero.addEventListener('pointerleave', () => { mouse = null; });
  name.addEventListener('pointerdown', e => { waves = [...waves.slice(-2), { from: Math.max(0, all.findIndex(l => l.el === e.target.closest('i'))), at: clock }]; });
  awake(name, (dt, s) => {
    clock = s; waves = waves.filter(w => s - w.at < 2.5);
    const box = mouse && name.getBoundingClientRect(), size = box ? box.height : 1, near = box ? Math.max(0, 1 - Math.max(0, box.top - mouse.clientY, mouse.clientY - box.bottom) / (size * 0.35)) : 0;
    const from = all.map(l => near ? (mouse.clientX - box.left - l.el.offsetLeft + name.offsetLeft - l.el.offsetWidth / 2) / size : 9); // read all, then write all
    all.forEach((l, i) => {
      let goal = near * Math.exp(-((from[i] / 0.55) ** 2)); for (const w of waves) { const t = (s - w.at - Math.abs(i - w.from) * 0.055) / 0.5; if (t > 0 && t < 1) goal = Math.max(goal, Math.sin(t * Math.PI)); }
      if (!goal && Math.abs(l.up) + Math.abs(l.v) < 0.004) { if (l.up) { l.up = l.v = 0; l.el.firstChild.style.transform = ''; l.el.style.setProperty('--up', 0); } return; }
      l.v += ((goal - l.up) * 170 - l.v * 17) * dt; l.up += l.v * dt; l.side += ((near ? Math.max(-1, Math.min(1, from[i] * 1.6)) : 0) - l.side) * follow(dt, 0.12);
      l.el.firstChild.style.transform = `perspective(3.4em) rotateX(${(l.up * -34).toFixed(2)}deg) rotateY(${(l.side * l.up * 16).toFixed(2)}deg)`; l.el.style.setProperty('--up', Math.max(0, l.up).toFixed(3));
    });
  });
});

/* Footer: "2871" built of small sheets that turn over in a slow wave, and under the pointer. */
document.fonts.load('600 100px "Google Sans"', '2871').then(found => {
  if (!found.length) return; // Without the font the plain text stays.
  const canvas = $('[data-field=mark]'), box = canvas.parentElement, tones = ['#6f42cf', '#8a5ce6', '#a56eff', '#7c4fd9'];
  let heat = [], cols = 0, inside = null, came = -1;
  // The number stands empty until it is in view; then its sheets fly in and take their places, once.
  const chance = (i, j) => { const r = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return r - Math.floor(r); };
  box.classList.add('drawn');
  field(canvas, (ctx, w, h, s, pointer, dt) => {
    if (!w || !h) return;
    const style = getComputedStyle(box), em = parseFloat(style.fontSize), step = em / 15;
    ctx.font = `600 ${em}px "Google Sans"`; ctx.letterSpacing = style.letterSpacing; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    const m = ctx.measureText('2871'), x0 = (w - m.width) / 2, cap = m.actualBoundingBoxAscent, base = (h + cap) / 2;
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.fillStyle = ink().bed; ctx.fillText('2871', x0, base);
    ctx.globalCompositeOperation = 'source-atop';
    const c = Math.ceil(w / step), r = Math.ceil(h / step);
    if (cols !== c || heat.length !== c * r) { cols = c; heat = new Float32Array(c * r); inside = null; }
    // Which sheets lie on the number: read once from the empty number just painted.
    if (!inside) { const k = canvas.width / w, all = ctx.getImageData(0, 0, canvas.width, canvas.height).data; inside = heat.map((_, n) => { const px = Math.min(canvas.width - 1, Math.round((n % c + 0.5) * step * k)), py = Math.min(canvas.height - 1, Math.round((Math.floor(n / c) + 0.5) * step * k)); return all[(py * canvas.width + px) * 4 + 3] > 99 ? 1 : 0; }); }
    if (came < 0) { const b = canvas.getBoundingClientRect(); if (b.bottom - box.clientHeight * 0.55 < innerHeight) came = s; }
    const flying = [];
    for (let j = 0; j < r; j++) for (let i = 0; i < c; i++) {
      const n = j * c + i, x = (i + 0.5) * step, y = (j + 0.5) * step, late = i / c * 0.9 + chance(i, j) * 0.7, k = came < 0 ? 0 : Math.max(0, Math.min(1, (s - came - late) / 1.1));
      if (k < 1) { if (k > 0 && inside[n]) flying.push([x, y, k, i, j]); continue; }
      const close = pointer ? Math.exp(-((x - pointer.x) ** 2 + (y - pointer.y) ** 2) / (step * 2.6) ** 2) : 0;
      heat[n] += (close - heat[n]) * follow(dt, close > heat[n] ? 0.12 : 0.9);
      // One front crosses the word every 11 seconds; each sheet goes over and comes back.
      const at = mod(s / 11 - (i + j * 0.7) / (c + r * 0.7) * 0.62 - 0.02, 1), over = at < 0.34 ? Math.sin(at / 0.34 * Math.PI) ** 2 : 0;
      const flip = Math.cos(Math.min(1, over + heat[n] * 1.1) * Math.PI), wide = Math.max(0.05, Math.abs(flip)) * step * 0.93;
      ctx.fillStyle = flip > 0 ? ink().tile : tones[(i * 7 + j * 3) % 4];
      ctx.beginPath(); ctx.roundRect(x - wide / 2, y - step * 0.465, wide, step * 0.93, Math.min(wide / 2, step * 0.16)); ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
    for (const [x, y, k, i, j] of flying) {
      const left = (1 - k) ** 3, r = chance(j, i), flip = Math.cos((1 - k) * (5 + r * 6)), big = step * 0.93 * Math.min(1, k * 5) * (1 + left * 0.8), wide = Math.max(0.06, Math.abs(flip)) * big;
      ctx.save(); ctx.globalAlpha = Math.min(1, k * 5); ctx.translate(x + left * (Math.min(w - step, x + w * (0.2 + r * 0.6)) - x), y + left * (step + r * (h - step * 2) - y) + Math.sin(k * Math.PI) * left * step * (r - 0.5) * 4); ctx.rotate(left * (r - 0.5) * 5);
      ctx.fillStyle = flip > 0 ? ink().tile : tones[(i * 7 + j * 3) % 4]; ctx.beginPath(); ctx.roundRect(-wide / 2, -big / 2, wide, big, Math.min(wide / 2, big * 0.17)); ctx.fill(); ctx.restore();
    }
  });
}, () => {});

/* Pictures lean toward the pointer. */
$$('.past, .lead, .studio > .lead-shot').forEach(el => {
  const page = el.querySelector('.lead-page') ?? el.querySelector('img'), to = v => Math.max(-1, Math.min(1, v)); let x = 0, y = 0, tx = 0, ty = 0, id = 0, last = 0;
  const tick = ms => { const dt = last ? Math.min(0.05, (ms - last) / 1000) : 0.016, k = follow(dt, 0.12); last = ms; x += (tx - x) * k; y += (ty - y) * k; page.style.setProperty('--ry', `${x}deg`); page.style.setProperty('--rx', `${y}deg`); id = Math.abs(tx - x) + Math.abs(ty - y) > 0.02 ? requestAnimationFrame(tick) : 0; };
  const go = (a, b) => { tx = a; ty = b; if (!id) { last = 0; id = requestAnimationFrame(tick); } };
  el.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const b = page.parentElement.getBoundingClientRect(); go(to((e.clientX - b.x) / b.width * 2 - 1) * 13, to((e.clientY - b.y) / b.height * 2 - 1) * -10); }); el.addEventListener('pointerleave', () => go(0, 0));
});

/* A project's long picture in a frame; it rolls down the page and back once. */
const shot = name => window.SHOTS?.[name] ?? `assets/shot/${name}.webp`;
function roll(name) {
  const frame = document.createElement('div'), img = new Image();
  frame.className = name.endsWith('-m') ? 'leaf-phone' : 'leaf-page'; img.alt = '';
  img.onload = () => { img.style.setProperty('--long', `${Math.max(3, img.naturalHeight / img.naturalWidth * 5)}s`); img.dataset.ready = ''; };
  img.src = shot(name); frame.append(img);
  return frame;
}

/* Projects: the open page turns to the row under the pointer, the focus, or the middle of the window. */
{
  const book = $('.book'), rows = $$('.row[data-shot]'), wide = matchMedia('(min-width: 1080px)');
  let now = '', pointed = false;
  const open = row => {
    const name = row.dataset.shot || 'none';
    if (!wide.matches || name === now) return;
    now = name;
    const old = book.querySelectorAll('.leaf:not([data-out])'), leaf = document.createElement('div');
    leaf.className = 'leaf'; leaf.dataset.name = name;
    if (row.dataset.shot) leaf.append(roll(name), roll(`${name}-m`));
    else leaf.append(Object.assign(document.createElement('div'), { className: 'leaf-page leaf-icon' })), leaf.firstChild.append(row.querySelector('.i').cloneNode(true));
    book.prepend(leaf);
    old.forEach(o => { if (still) o.remove(); else { o.dataset.out = ''; o.addEventListener('animationend', () => o.remove()); } });
  };
  rows.forEach(r => { r.addEventListener('pointerenter', () => { pointed = true; open(r); }); r.addEventListener('pointerleave', () => { pointed = false; }); r.addEventListener('focus', () => open(r)); });
  const middle = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && !pointed) open(e.target); }), { rootMargin: '-48% 0px -48%' });
  rows.forEach(r => middle.observe(r));
  open(rows[0]);
  wide.addEventListener('change', () => open(rows[0]));
}

/* The photo: it leans toward the pointer, is pulled on a spring with two sheets trailing behind, and a press turns it over. */
{
  const box = $('.portrait'), [far, near, photo] = box.children, p = { x: 0, y: 0, vx: 0, vy: 0 }, tail = [{ x: 0, y: 0 }, { x: 0, y: 0 }], aim = { x: 0, y: 0 }, lean = { x: 0, y: 0 };
  let held = null, moved = false, open = 0, side = 0, turn = 0, id = 0, last = 0, clock = 0;
  const put = (el, x, y, px, py) => { el.style.translate = `calc(${px}% + ${x}px) calc(${py}% + ${y}px)`; };
  const tick = ms => {
    const dt = last ? Math.min(0.025, (ms - last) / 1000) : 0.016; last = ms; clock += dt;
    if (scrollY < innerHeight) {
      if (!held) { p.vx += (-150 * p.x - 9 * p.vx) * dt; p.vy += (-150 * p.y - 9 * p.vy) * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
      tail.forEach((t, i) => { const lead = i ? tail[0] : p, k = follow(dt, 0.1 + i * 0.05); t.x += (lead.x * 0.8 - t.x) * k; t.y += (lead.y * 0.8 - t.y) * k; });
      open += ((held || box.matches(':hover') ? 1 : 0) - open) * follow(dt, 0.16); turn += (side - turn) * follow(dt, 0.17);
      lean.x += (aim.x - lean.x) * follow(dt, 0.18); lean.y += (aim.y - lean.y) * follow(dt, 0.18);
      const float = Math.sin(clock * 1.1) * 6, hop = Math.sin(mod(turn, 1) * Math.PI) * -46;
      put(photo, p.x, p.y + float + hop, 7 * open, -2 * open); put(near, tail[0].x, tail[0].y + float * 0.6, -4 - 5 * open, 1); put(far, tail[1].x, tail[1].y + float * 0.3, -9 - 11 * open, 3 + 2 * open);
      photo.style.transform = `perspective(900px) rotateX(${lean.y * -20 + Math.sin(clock * 0.8) * 3}deg) rotateY(${lean.x * 26 + Math.sin(clock * 0.6) * 5 + turn * 180}deg)`;
    }
    id = requestAnimationFrame(tick);
  };
  new IntersectionObserver(([e]) => { cancelAnimationFrame(id); last = 0; if (e.isIntersecting) id = requestAnimationFrame(tick); }).observe($('.hero'));
  $('.hero').addEventListener('pointermove', e => { const b = box.getBoundingClientRect(), to = v => Math.max(-1, Math.min(1, v)); aim.x = to((e.clientX - b.x - b.width / 2) / innerWidth * 2); aim.y = to((e.clientY - b.y - b.height / 2) / innerHeight * 2); });
  $('.hero').addEventListener('pointerleave', () => { aim.x = aim.y = 0; });
  box.addEventListener('pointerdown', e => { if (e.button) return; held = { x: e.clientX - p.x, y: e.clientY - p.y, sx: e.clientX, sy: e.clientY, at: e.timeStamp }; moved = false; box.setPointerCapture(e.pointerId); box.dataset.held = ''; });
  box.addEventListener('pointermove', e => {
    if (!held) return; if (!moved && Math.hypot(e.clientX - held.sx, e.clientY - held.sy) < 6) return; moved = true;
    const x = e.clientX - held.x, y = e.clientY - held.y, dt = Math.max(0.008, (e.timeStamp - held.at) / 1000); held.at = e.timeStamp;
    p.vx = p.vx * 0.6 + (x - p.x) / dt * 0.4; p.vy = p.vy * 0.6 + (y - p.y) / dt * 0.4; p.x = x; p.y = y;
  });
  const drop = () => { if (!held) return; held = null; delete box.dataset.held; const cap = v => Math.max(-2200, Math.min(2200, v)); p.vx = moved ? cap(p.vx) : 0; p.vy = moved ? cap(p.vy) : 0; };
  box.addEventListener('pointerup', drop); box.addEventListener('pointercancel', drop);
  box.addEventListener('click', e => { if (moved && e.detail) return; side++; const b = box.getBoundingClientRect(); burst(b.x + b.width / 2, b.y + b.height / 2, 30); });
}

/* Every product on two endless strips: they drift, follow the scroll, can be pulled and thrown, and a press opens the large picture. */
{
  const reel = $('.reel'), rows = [...reel.children].map((el, i) => { const n = el.children.length; [...el.children].forEach(b => el.append(b.cloneNode(true))); return { el, n, way: i ? 1 : -1, x: 0, v: 0, set: 1, at: [] }; });
  let held = null, over = false, moved = false, id = 0, last = 0, was = scrollY;
  // Names for the tooltip come from the project list, in the language of the moment.
  reel.querySelectorAll('button').forEach(b => { b.dataset.tip = b.dataset.reel; b.addEventListener('pointerenter', () => { b.dataset.tip = ($(`.row[data-shot="${b.dataset.reel}"] .row-name`) ?? $('.lead-name')).innerText; }); });
  // The strip clips its own pictures, so the browser would load each one only when it is already in view.
  const near = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; near.disconnect(); reel.querySelectorAll('img').forEach(i => { i.loading = 'eager'; }); }, { rootMargin: '1200px' }); near.observe(reel);
  const pull = (row, d) => rows.forEach(r => { r.x += r === row ? d : -d * 0.45; });
  const tick = ms => {
    const dt = last ? Math.min(0.05, (ms - last) / 1000) : 0.016, d = scrollY - was; last = ms; was = scrollY;
    rows.forEach(r => {
      r.x += r.way * (d * 0.35 + (over || held ? 0 : 22 * dt)) + (held ? 0 : r.v * dt); r.v *= Math.exp(-dt * 2.2);
      const x = mod(r.x, r.set) - r.set - 80, half = innerWidth / 2, R = half / 0.8; r.el.style.setProperty('--x', `${x}px`);
      r.at.forEach(b => { const t = (b.mid + x - half) / half; if (Math.abs(t) > 1.6) { if (b.on) { b.on = false; b.el.style.visibility = 'hidden'; } return; } if (!b.on) { b.on = true; b.el.style.visibility = ''; } const a = t * 0.8; b.el.style.transform = `translate3d(${R * Math.sin(a) - t * half}px, 0, ${R * (1 - Math.cos(a)) * 0.9}px) rotateY(${-a}rad)`; });
    });
    id = requestAnimationFrame(tick);
  };
  new ResizeObserver(() => rows.forEach(r => { r.set = r.el.children[r.n].offsetLeft - r.el.children[0].offsetLeft; r.at = [...r.el.children].map(el => ({ el, mid: el.offsetLeft + el.offsetWidth / 2, on: true })); })).observe(reel);
  new IntersectionObserver(([e]) => { cancelAnimationFrame(id); last = 0; was = scrollY; if (e.isIntersecting) id = requestAnimationFrame(tick); }).observe(reel);
  reel.addEventListener('pointerenter', e => { over = e.pointerType === 'mouse'; }); reel.addEventListener('pointerleave', () => { over = false; });
  reel.addEventListener('pointerdown', e => { const row = rows.find(r => r.el.contains(e.target)); if (e.button || !row) return; rows.forEach(r => { r.v = 0; }); held = { row, x: e.clientX, from: e.clientX, trail: [[e.timeStamp, e.clientX]] }; moved = false; });
  reel.addEventListener('pointermove', e => {
    if (!held) return; if (!moved && Math.abs(e.clientX - held.from) < 6) return;
    if (!moved) { moved = true; reel.setPointerCapture(e.pointerId); reel.dataset.held = ''; }
    pull(held.row, e.clientX - held.x); held.x = e.clientX; held.trail.push([e.timeStamp, e.clientX]); if (held.trail.length > 20) held.trail.shift();
  });
  const drop = e => {
    if (!held) return; const from = from90(held.trail, e.timeStamp), v = moved && from ? (e.clientX - from[1]) / Math.max(0.016, (e.timeStamp - from[0]) / 1000) : 0;
    rows.forEach(r => { r.v = Math.max(-2600, Math.min(2600, v)) * (r === held.row ? 1 : -0.45); }); held = null; delete reel.dataset.held;
  };
  addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
  reel.addEventListener('wheel', e => { if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; e.preventDefault(); const row = rows.find(r => r.el.contains(e.target)); if (row) pull(row, -e.deltaX); }, { passive: false });
  reel.addEventListener('click', e => { const b = e.target.closest('button'); if (b && !moved) peek(b.dataset.reel, b.dataset.view && b.firstElementChild.src); });
}

/* Skills: the cards are dealt onto the desk, slide with weight, and can be carried to any place on the page. */
{
  const desk = $('.desk'), tidy = $('#tidy');
  const sheets = $$('.sheet').map((el, i) => ({ el, x: 0, y: 0, a: 0, vx: 0, vy: 0, va: 0, i, goal: null, z: i, big: 1 }));
  let W = 0, H = 0, sw = 0, sh = 0, frame = 0, last = 0, held = null, top = sheets.length, neat = false, dealt = still, grip = null, moved = false, room = null;
  const tip = v => Math.max(-34, Math.min(34, v / 45)); // A sliding card leans into its way.
  // Loose paper: each card leans its own way while the page moves.
  const draw = s => { const sway = s === held ? 0 : speed * Math.sin(s.i * 7.3 + 1); s.el.style.transform = `translate3d(${s.x}px, ${s.y - sway * 26}px, 0) perspective(700px) rotateX(${tip(-s.vy) + sway * 26}deg) rotateY(${tip(s.vx)}deg) rotate(${s.a + sway * 0.32}rad) scale(${s.big})`; s.el.style.zIndex = s.z; };
  const spots = () => {
    const gap = W < 640 ? 10 : 18, cols = Math.min(sheets.length, Math.max(1, Math.floor((W - gap) / (sw + gap))));
    if (neat) return sheets.map((s, i) => { const row = Math.floor(i / cols), inRow = Math.min(cols, sheets.length - row * cols), rows = Math.ceil(sheets.length / cols); return { x: (W - inRow * (sw + gap) + gap) / 2 + (i % cols) * (sw + gap), y: (H - rows * (sh + gap) + gap) / 2 + row * (sh + gap), a: 0 }; });
    // Loose, but the same every time: a grid nudged by the sheet's own number.
    const c = Math.max(3, Math.min(8, Math.floor(W / (sw + 24)))), rows = Math.ceil(sheets.length / c), noise = (i, k) => Math.sin(i * 12.9898 + k * 78.233) * 0.5;
    return sheets.map((s, i) => { const row = Math.floor(i / c), inRow = Math.min(c, sheets.length - row * c); if (W < 640) return { x: 14 + (W - sw - 28) * (i % c + (c - inRow) / 2) / (c - 1), y: 18 + (H - sh - 36) * row / (rows - 1) + noise(i, 2) * 14, a: noise(i, 3) * 0.24 }; return { x: (W - sw) * ((i % c + 0.5) / inRow) + noise(i, 1) * sw * 0.3, y: (H - sh) * ((row + 0.5) / rows) + noise(i, 2) * sh * 0.2, a: noise(i, 3) * 0.5 }; });
  };
  swayers.push(() => sheets.forEach(draw));
  // The whole page, measured from the desk.
  const measure = () => { const d = desk.getBoundingClientRect(), y = d.top + scrollY; room = { l: 8 - d.left, r: root.clientWidth - d.left - sw - 8, t: 8 - y, b: document.body.offsetHeight - y - sh - 8 }; };
  const keep = s => { s.x = Math.max(room.l, Math.min(room.r, s.x)); s.y = Math.max(room.t, Math.min(room.b, s.y)); };
  // Where the hand is on the page, so a held card also follows the wheel.
  const carry = () => { const d = desk.getBoundingClientRect(); held.x = grip.at[0] - grip.x - d.left; held.y = grip.at[1] - grip.y - d.top; keep(held); };
  const settle = jump => { spots().forEach((g, i) => { const s = sheets[i], to = { ...g }; to.x = Math.max(8, Math.min(W - sw - 8, to.x)); to.y = Math.max(8, Math.min(H - sh - 8, to.y)); if (jump || still) { Object.assign(s, to, { vx: 0, vy: 0, va: 0, goal: null }); draw(s); } else { s.goal = to; s.wait = 0; } }); if (!jump) wake(); };
  // Before the desk is seen the cards wait in one pile; then they are dealt one by one.
  const pile = () => sheets.forEach(s => { Object.assign(s, { x: (W - sw) / 2 + s.i * 0.6, y: Math.min(H - sh, 520) / 2 - s.i * 0.8, a: Math.sin(s.i * 4.1) * 0.09 }); draw(s); });
  const dealOut = () => { dealt = true; settle(); sheets.forEach(s => { s.wait = (sheets.length - 1 - s.i) * 0.035; }); };
  if (!still) new IntersectionObserver(([e], me) => { if (e.isIntersecting) { me.disconnect(); if (!dealt) dealOut(); } }, { rootMargin: '0px 0px -35%' }).observe(desk);
  const tick = ms => {
    const dt = last ? Math.min(0.033, (ms - last) / 1000) : 0.016; last = ms;
    let busy = false;
    measure();
    if (held && moved) {
      // Near the top or the bottom edge the page moves along.
      const y = grip.at[1], up = Math.max(0, 1 - y / 110), down = Math.max(0, 1 - (innerHeight - y) / 90);
      if (up || down) scrollBy({ top: (down * down - up * up) * 1500 * dt, behavior: 'instant' });
      carry();
    }
    for (const s of sheets) {
      // A lifted card is a little larger.
      const size = s === held && grip.lifted ? 1.07 : 1, grows = Math.abs(size - s.big) > 0.001; s.big = grows ? s.big + (size - s.big) * follow(dt, 0.06) : size; busy ||= grows;
      if (s === held) { s.a += (s.lean - s.a) * follow(dt, 0.12); busy = true; }
      else if (s.goal && s.wait > 0) { s.wait -= dt; busy = true; }
      else if (s.goal) {
        const k = follow(dt, 0.16 + s.i * 0.012);
        s.x += (s.goal.x - s.x) * k; s.y += (s.goal.y - s.y) * k; s.a += (s.goal.a - s.a) * k;
        if (Math.hypot(s.goal.x - s.x, s.goal.y - s.y) < 0.3) s.goal = null; else busy = true;
      } else if (Math.hypot(s.vx, s.vy) > 6 || Math.abs(s.va) > 0.02) {
        const slow = Math.exp(-dt * 2.7);
        s.vx *= slow; s.vy *= slow; s.va *= slow; s.x += s.vx * dt; s.y += s.vy * dt; s.a += s.va * dt;
        if (s.x < room.l || s.x > room.r) { s.vx *= -0.55; s.va *= -0.6; }
        if (s.y < room.t || s.y > room.b) { s.vy *= -0.55; s.va *= -0.6; }
        keep(s); busy = true;
      } else if (!grows) continue;
      draw(s);
    }
    frame = busy ? requestAnimationFrame(tick) : 0;
  };
  const wake = () => { if (!frame) { last = 0; frame = requestAnimationFrame(tick); } };
  const label = () => { tidy.setAttribute('aria-pressed', neat); tidy.lastElementChild && (tidy.querySelector('span[lang=th]').textContent = neat ? 'กระจาย' : 'จัดเรียง', tidy.querySelector('span[lang=en]').textContent = neat ? 'Scatter' : 'Tidy up'); };
  addEventListener('scroll', () => { if (held && moved) { carry(); draw(held); } }, { passive: true });
  sheets.forEach(s => {
    s.el.addEventListener('pointerdown', e => {
      if (held || e.button) return;
      held = s; moved = false; const goal = s.goal; s.goal = null; s.z = ++top; s.vx = s.vy = s.va = 0; s.lean = s.a;
      measure(); s.el.setPointerCapture(e.pointerId);
      // A finger lifts the card by holding it for a moment; before that an up or down swipe still scrolls the page.
      const finger = e.pointerType !== 'mouse', lift = () => { s.el.dataset.held = ''; if (grip) grip.lifted = true; wake(); };
      const d = desk.getBoundingClientRect();
      grip = { x: e.clientX - s.x - d.left, y: e.clientY - s.y - d.top, at: [e.clientX, e.clientY], lifted: false, timer: finger ? setTimeout(() => { lift(); navigator.vibrate?.(12); }, 260) : 0, goal, from: [e.clientX, e.clientY], arm: (e.clientX - s.el.getBoundingClientRect().left) / sw - 0.5, trail: [[e.timeStamp, e.clientX, e.clientY]] };
      if (!finger) lift();
      draw(s);
    });
    s.el.addEventListener('touchmove', e => { if (held === s && grip.lifted) e.preventDefault(); }, { passive: false });
    s.el.addEventListener('contextmenu', e => { if (held === s) e.preventDefault(); });
    s.el.addEventListener('pointermove', e => {
      if (held !== s) return;
      const dx = e.clientX - grip.from[0], dy = e.clientY - grip.from[1];
      if (!moved && Math.hypot(dx, dy) < 6) return;
      if (!grip.lifted) { clearTimeout(grip.timer); if (Math.abs(dy) >= Math.abs(dx)) return; grip.lifted = true; s.el.dataset.held = ''; }
      moved = true; grip.at = [e.clientX, e.clientY];
      const before = s.x; carry();
      s.lean = Math.max(-0.45, Math.min(0.45, s.lean * 0.9 + (s.x - before) * 0.012));
      grip.trail.push([e.timeStamp, e.clientX, e.clientY]); if (grip.trail.length > 30) grip.trail.shift();
      wake();
    });
    const drop = e => {
      if (held !== s) return;
      clearTimeout(grip.timer); held = null; delete s.el.dataset.held;
      if (!moved) { s.goal = grip.goal; return wake(); }
      // Speed over the last 90 ms, so a sheet held still first simply stays.
      const from = from90(grip.trail, e.timeStamp) ?? [e.timeStamp, e.clientX, e.clientY], span = Math.max(0.016, (e.timeStamp - from[0]) / 1000), cap = v => Math.max(-2000, Math.min(2000, v));
      if (!still && e.type === 'pointerup') { s.vx = cap((e.clientX - from[1]) / span); s.vy = cap((e.clientY - from[2]) / span); s.va = (s.vx * -0.0012) + s.vy * grip.arm * 0.004; }
      if (neat) { neat = false; label(); }
      wake();
    };
    s.el.addEventListener('pointerup', drop); s.el.addEventListener('pointercancel', drop);
    s.el.addEventListener('focusin', () => {
      s.z = ++top;
      // A card reached by keyboard lands at once: the browser would scroll to where it was while it still flies.
      const keys = s.el.matches(':has(:focus-visible)');
      if (keys && !dealt) dealOut();
      if (keys && s.goal) { Object.assign(s, s.goal, { goal: null }); }
      draw(s); if (keys) s.el.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    });
    // A drag ends with a click too; the keyboard's click has no detail.
    s.el.addEventListener('click', e => { if (!moved || !e.detail) pick(s.i); });
  });

  // Picking: the card leaves the desk, turns over in the middle of the window and tells about the skill.
  const box = $('#draw'), card = $('.draw-card'), inner = $('.draw-in'), part = q => card.querySelector(q), arrive = { duration: 950, easing: 'cubic-bezier(0.35, 0.5, 0.15, 1)' };
  let at = -1, leaving = false;
  const onDesk = s => { const a = s.el.getBoundingClientRect(); return `translate(${a.x + a.width / 2 - card.offsetLeft - card.offsetWidth / 2}px, ${a.y + a.height / 2 - card.offsetTop - card.offsetHeight / 2}px) rotate(${s.a}rad) scale(${sw / card.offsetWidth}, ${sh / card.offsetHeight})`; };
  const back = (el, s, done) => {
    const home = onDesk(s), end = () => { if (leaving || s !== sheets[at]) s.el.style.opacity = ''; done(); };
    if (still) return end();
    el.querySelector('.draw-in').animate([{ transform: 'rotateX(0deg) rotateY(-180deg)' }], { duration: 460, easing: 'ease-in-out', fill: 'forwards' });
    el.animate({ transform: ['none', home] }, { duration: 460, easing: 'cubic-bezier(0.5, 0, 0.2, 1)', fill: 'forwards' }).onfinish = end;
  };
  const deal = i => {
    at = mod(i, sheets.length);
    const s = sheets[at], [icon, name] = [s.el.querySelector('.i'), s.el.querySelector('span')];
    for (const n of ['--c', '--d']) card.style.setProperty(n, s.el.style.getPropertyValue(n)); box.setAttribute('aria-label', name.innerText);
    part('.draw-front').replaceChildren(icon.cloneNode(true), Object.assign(document.createElement('span'), { innerHTML: name.innerHTML }));
    card.querySelectorAll('.pip, .draw-art').forEach(p => p.replaceChildren(icon.cloneNode(true)));
    part('.draw-text h2').innerHTML = name.innerHTML; part('.draw-about').replaceChildren(s.el.querySelector('template').content.cloneNode(true));
    part('.draw-text').scrollTop = 0; $('#draw-at').textContent = `${at + 1} / ${sheets.length}`;
    if (!box.contains(document.activeElement)) box.querySelector('[autofocus]').focus();
    [card, inner].forEach(el => el.getAnimations().forEach(a => a.cancel()));
    const from = onDesk(s); s.el.style.opacity = 0;
    if (still) return;
    card.animate({ transform: [from, 'none'] }, arrive); inner.animate([{ transform: 'rotateX(0deg) rotateY(-180deg)', offset: 0 }], arrive);
  };
  const pick = i => { if (box.open) return; delete box.dataset.away; box.showModal(); deal(i); };
  // The old card goes back as a copy, so the arrows never have to wait for it.
  const step = way => {
    if (leaving) return;
    const old = sheets[at], ghost = card.cloneNode(true); ghost.classList.add('ghost'); ghost.inert = true; Object.assign(ghost.style, { left: `${card.offsetLeft}px`, top: `${card.offsetTop}px`, width: `${card.offsetWidth}px` });
    box.prepend(ghost); deal(at + way); back(ghost, old, () => ghost.remove());
  };
  const put = () => { if (leaving || !box.open) return; leaving = true; box.dataset.away = ''; back(card, sheets[at], () => { leaving = false; box.close(); }); };
  // Also reached when the browser closes the window by itself.
  box.addEventListener('close', () => { leaving = false; sheets.forEach(s => { s.el.style.opacity = ''; }); box.querySelectorAll('.ghost').forEach(g => g.remove()); [card, inner].forEach(el => el.getAnimations().forEach(a => a.cancel())); sheets[at].el.firstElementChild.focus({ preventScroll: true }); });
  box.addEventListener('cancel', e => { e.preventDefault(); put(); });
  box.addEventListener('click', e => {
    const way = e.target.closest('[data-step]'); if (way) return step(+way.dataset.step);
    if (e.target.closest('[data-close]') || !e.target.closest('.draw-card, .draw-nav')) put();
  });
  box.addEventListener('keydown', e => { const way = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (way) step(way); });
  let swipe = null;
  card.addEventListener('pointerdown', e => { swipe = e.pointerType === 'mouse' ? null : e.clientX; });
  card.addEventListener('pointerup', e => { if (swipe === null) return; const d = e.clientX - swipe; swipe = null; if (Math.abs(d) > 40) step(-Math.sign(d)); });
  card.addEventListener('pointercancel', () => { swipe = null; });
  box.addEventListener('pointermove', e => { if (still || e.pointerType !== 'mouse') return; card.style.setProperty('--ry', `${(e.clientX / innerWidth - 0.5) * 16}deg`); card.style.setProperty('--rx', `${(0.5 - e.clientY / innerHeight) * 12}deg`); });
  tidy.addEventListener('click', () => { neat = !neat; label(); settle(); });
  var gather = () => { neat = true; label(); settle(); desk.scrollIntoView({ block: 'center' }); };
  new ResizeObserver(() => { if (desk.clientWidth === W && desk.clientHeight === H) return; W = desk.clientWidth; H = desk.clientHeight; sw = sheets[0].el.offsetWidth; sh = sheets[0].el.offsetHeight; measure(); if (dealt) settle(true); else pile(); }).observe(desk);
}

/* Years: the line follows the scroll; a sheet turns over when the line reaches it. */
{
  const path = $('.path'), items = [...path.children];
  const go = () => {
    const b = path.getBoundingClientRect(), p = still ? 1 : Math.max(0, Math.min(1, (innerHeight * 0.65 - b.top) / b.height));
    path.style.setProperty('--p', p);
    items.forEach(li => li.classList.toggle('on', p > 0 && p >= li.offsetTop / b.height));
  };
  addEventListener('scroll', go, { passive: true }); addEventListener('resize', go); go();
}

/* Tooltip: one capsule that glides from icon to icon. */
{
  const tip = $('#tip');
  let on = null;
  const show = el => {
    if (!el.dataset.tip) return;
    on = el;
    tip.textContent = el.dataset.tip;
    const b = el.getBoundingClientRect(), x = Math.max(8, Math.min(innerWidth - tip.offsetWidth - 8, b.left + b.width / 2 - tip.offsetWidth / 2));
    if (!('open' in tip.dataset)) { tip.style.transition = 'opacity 0.2s'; tip.style.transform = `translate(${x}px, ${b.top - tip.offsetHeight - 10}px)`; tip.offsetWidth; tip.style.transition = ''; }
    tip.style.transform = `translate(${x}px, ${b.top - tip.offsetHeight - 10}px)`; tip.dataset.open = '';
  };
  const hide = () => { on = null; delete tip.dataset.open; };
  var tips = el => { el.addEventListener('pointerenter', () => show(el)); el.addEventListener('focus', () => show(el)); el.addEventListener('pointerleave', hide); el.addEventListener('blur', hide); };
  $$('[data-tip]').forEach(tips);
  addEventListener('scroll', () => on && show(on), { passive: true });
}

/* Live data. Every block states plainly when its service does not answer. */
// Swaps a picture only once the new one has arrived, so a dead link never leaves a broken frame.
const swap = (img, src) => { if (img.dataset.want === src) return; img.dataset.want = src; const next = new Image(); next.onload = () => { if (img.dataset.want === src) { img.src = src; img.hidden = false; } }; next.src = src; };
const json = url => fetch(url).then(r => { if (!r.ok) throw new Error(`${url} ${r.status}`); return r.json(); });

// Visits and likes. Only the real site counts them; a copy on another address just reads. A visit counts once in 12 hours.
{
  const real = location.hostname === SITE, has = name => document.cookie.split('; ').includes(`${name}_${SITE}=true`), keep = (name, age) => { document.cookie = `${name}_${SITE}=true;max-age=${age};path=/;SameSite=Lax`; }, send = path => fetch(`${API}/api/${path}`, { method: 'POST' }).catch(() => {});
  // The number that came from the API already holds this visitor's own like.
  const before = real && has('liked'); let views = null, likes = null, liked = before;
  $('#like').setAttribute('aria-pressed', liked);
  const show = () => { $('#likes').textContent = likes === null ? '-' : Math.max(0, likes + liked - before).toLocaleString(); };
  $('#like').addEventListener('click', () => { liked = !liked; $('#like').setAttribute('aria-pressed', liked); show(); if (real) { keep('liked', liked ? 34e6 : 0); send(`like?site=${SITE}&action=${liked ? 'like' : 'unlike'}`); } if (liked) { const b = $('#like .i').getBoundingClientRect(); burst(b.left + b.width / 2, b.top + b.height / 2, 26); } });
  json(`${API}/api/page-stats?site=${SITE}`).then(d => {
    views = Number(d.view_count) || 0; likes = Number(d.like_count) || 0; show();
    if (real && !has('viewed')) { keep('viewed', 43200); send(`view?site=${SITE}`); views++; }
    const el = $('#views'), from = performance.now(), step = ms => { const p = Math.min(1, Math.max(0, ms - from) / 2200); el.textContent = Math.round(views * (1 - (1 - p) ** 4)).toLocaleString(); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }, () => {});
}

{
  let data = null, failed = false;
  const show = () => {
    $('#svc-dot').style.setProperty('--dot', failed ? '#ea540c' : !data ? '#80848e' : data.status === 'normal' ? '#1f9d55' : '#f0a500');
    const down = data ? data.services_down.length : 0;
    $('#svc-text').textContent = failed ? say('ไม่สามารถเชื่อมต่อหน้าสถานะได้', 'The status page did not answer') : !data ? say('กำลังโหลดสถานะ', 'Loading status')
      : down ? say(`ใช้งานได้ ${data.services_total - down} จาก ${data.services_total} บริการ`, `${data.services_total - down} of ${data.services_total} services online`) : say(`ใช้งานได้ครบ ${data.services_total} บริการ`, `All ${data.services_total} services online`);
  };
  const load = () => json(`${STATUS}/api/summary`).then(d => { data = d; failed = false; }, () => { failed = true; }).then(show);
  redraw.push(show); show(); load(); setInterval(() => document.hidden || load(), 60000);
}

// The Discord card. It starts from the profile kept in the page; the live one replaces it, and only the live one knows the status and activities.
{
  const last = JSON.parse($('#dc-last').textContent), cdn = 'https://cdn.discordapp.com', pic = u => last.pics[u] ?? u, use = n => `<svg class="i" aria-hidden="true"><use href="#${n}"/></svg>`;
  let me = last.ame, live = false, open = false, first = null; // first: the activity the reader brought forward
  const dots = { online: '#23a55a', idle: '#f0b232', dnd: '#f23f43', offline: '#80848e' };
  const words = { online: ['ออนไลน์', 'Online'], idle: ['ไม่อยู่ที่หน้าจอ', 'Idle'], dnd: ['ห้ามรบกวน', 'Do not disturb'], offline: ['ออฟไลน์', 'Offline'] };
  const kinds = { 0: ['กำลังเล่น', 'Playing'], 1: ['กำลังสตรีม', 'Streaming'], 2: ['กำลังฟัง', 'Listening to'], 3: ['กำลังรับชม', 'Watching'], 5: ['กำลังแข่งขัน', 'Competing in'] };
  const badge = { premium_tenure: 'สมาชิก Nitro ตั้งแต่', guild_booster: 'บูสต์เซิร์ฟเวอร์ตั้งแต่', legacy_username: 'ชื่อเดิม', quest_completed: 'ทำ Quest สำเร็จ', orb_profile: 'ตราสะสม Orb', account_age: 'อายุบัญชี', game_time: 'เวลาเล่นเกม', game_variety: 'ความหลากหลายของเกม', streaming: 'การสตรีม', april_fools: 'ถึงระดับ 100' };
  const homes = { github: ['faGithub', a => `https://github.com/${a.name}`], spotify: ['faSpotify', a => `https://open.spotify.com/user/${a.id}`], tiktok: ['faTiktok', a => `https://www.tiktok.com/@${a.name}`], domain: ['faGlobe', a => `https://${a.name}`], roblox: ['faGamepad', a => `https://www.roblox.com/users/${a.id}/profile`], steam: ['faSteam', a => `https://steamcommunity.com/profiles/${a.id}`], epicgames: ['faGamepad'] };
  const art = (a, key) => !key ? '' : key.startsWith('http') ? key : key.startsWith('mp:') ? key.replace('mp:', 'https://media.discordapp.net/') : key.startsWith('spotify:') ? key.replace('spotify:', 'https://i.scdn.co/image/') : `${cdn}/app-assets/${a.application_id}/${key}.png`;
  const hex = n => `#${n.toString(16).padStart(6, '0')}`, date = v => new Date(v).toLocaleDateString(say('th-TH-u-ca-gregory', 'en-GB'), { day: 'numeric', month: 'long', year: 'numeric' });
  const clock = ms => { const s = Math.max(0, Math.floor(ms / 1000)), p = n => String(n).padStart(2, '0'); return `${s >= 3600 ? `${Math.floor(s / 3600)}:` : ''}${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`; };
  // Where a press on an activity leads: the link that came with it. Discord hides a YouTube video's address from bots, so its title and channel are searched on YouTube.
  const hunt = { youtube: 'https://www.youtube.com/results?search_query=', 'youtube music': 'https://music.youtube.com/search?q=' };
  const link = a => [a.details_url, a.url, a.assets?.large_url, a.state_url].find(u => /^https:\/\//.test(u ?? '')) ?? (/^spotify$/i.test(a.name) && a.sync_id ? `https://open.spotify.com/track/${encodeURIComponent(a.sync_id)}` : a.details && a.state && hunt[a.name.toLowerCase()] ? hunt[a.name.toLowerCase()] + encodeURIComponent(`${a.details} ${a.state}`) : '');
  const put = (img, src) => { if (img.dataset.want !== src) img.hidden = true; if (src) swap(img, src); else delete img.dataset.want; };
  const same = (a, b) => a && b && a.name === b.name && a.type === b.type;
  const profile = () => {
    const u = me.user, p = me.user_profile ?? {}, name = $('#dc-name'), tag = u.primary_guild, two = u.display_name_styles?.colors, [a, b] = p.theme_colors ?? [];
    name.textContent = u.global_name || u.username; $('#dc-user').textContent = u.username; $('#dc-pro').textContent = p.pronouns ? ` · ${p.pronouns}` : '';
    name.toggleAttribute('data-two', !!two?.length); if (two?.length) { name.style.setProperty('--n1', hex(two[0])); name.style.setProperty('--n2', hex(two[1] ?? two[0])); }
    if (a !== undefined) { $('#dc').style.setProperty('--a', hex(a)); $('#dc').style.setProperty('--b', hex(b ?? a)); }
    if (u.avatar) swap($('#dc-avatar'), pic(`${cdn}/avatars/${u.id}/${u.avatar}.webp?size=160&animated=true`));
    if (p.banner) swap($('#dc-banner'), `${cdn}/banners/${u.id}/${p.banner}.webp?size=600&animated=true`);
    put($('#dc-frame'), u.avatar_decoration_data ? pic(`${cdn}/avatar-decoration-presets/${u.avatar_decoration_data.asset}.png?size=160&passthrough=true`) : '');
    $('#dc-tag').hidden = !tag?.identity_enabled; if (tag?.identity_enabled) { $('#dc-tag b').textContent = tag.tag; put($('#dc-tag img'), pic(`${cdn}/clan-badges/${tag.identity_guild_id}/${tag.badge}.png?size=32`)); }
    $('#dc-badges').hidden = !me.badges?.length;
    $('#dc-badges').replaceChildren(...(me.badges ?? []).map(x => {
      const li = document.createElement('li'), img = new Image(22, 22), th = Object.entries(badge).find(([k]) => x.id.startsWith(k))?.[1], more = x.description.match(/\d+\/\d+\/\d+|\S+#\d{4}/)?.[0] ?? '';
      img.alt = li.dataset.tip = say(th ? `${th} ${more}`.trim() : x.description, x.description); img.src = pic(`${cdn}/badge-icons/${x.icon}.png`); img.onerror = () => li.remove(); li.append(img); tips(li); return li;
    }));
    // The bio is Discord's own markup: links and times are drawn, the rest stays plain text.
    const ago = s => { const days = (s * 1000 - Date.now()) / 864e5, [n, unit] = Math.abs(days) >= 365 ? [days / 365, 'year'] : Math.abs(days) >= 30 ? [days / 30, 'month'] : [days, 'day']; return new Intl.RelativeTimeFormat(root.lang, { numeric: 'auto' }).format(Math.trunc(n), unit); };
    $('#dc-bio').replaceChildren(...(p.bio ?? '').replace(/\*\*|__|\|\||<a?:\w+:\d+>/g, '').split(/(https?:\/\/[^\s<>]+|<t:\d+(?::\w)?>)/).map(x => x.startsWith('http') ? Object.assign(document.createElement('a'), { href: x, textContent: x, target: '_blank', rel: 'noopener' }) : x.startsWith('<t:') ? ago(+x.slice(3).match(/\d+/)[0]) : x));
    $('#dc-since').replaceChildren(...[['Discord', Number((BigInt(u.id) >> 22n) + 1420070400000n)], ['Nitro', me.premium_since], [say('บูสต์เซิร์ฟเวอร์', 'Server boost'), me.premium_guild_since]].filter(x => x[1]).flatMap(([k, v]) => [Object.assign(document.createElement('dt'), { textContent: k }), Object.assign(document.createElement('dd'), { textContent: date(v) })]));
    $('#dc-links').replaceChildren(...(me.connected_accounts ?? []).map(x => { const [ic, to] = homes[x.type] ?? ['faLink'], li = document.createElement('li'), el = document.createElement(to ? 'a' : 'span'); el.className = 'chip'; if (to) Object.assign(el, { href: to(x), target: '_blank', rel: 'noopener' }); el.innerHTML = use(ic); el.append(x.name); el.dataset.tip = { epicgames: 'Epic Games', crunchyroll: 'Crunchyroll', domain: say('โดเมน', 'Domain'), github: 'GitHub', tiktok: 'TikTok' }[x.type] ?? x.type[0].toUpperCase() + x.type.slice(1); tips(el); li.append(el); return li; }));
  };
  const time = () => {
    const t = $('#dc-act-time'), a = t.act?.timestamps, start = a?.start, end = a?.end; t.hidden = !start && !end; if (t.hidden) return;
    const [x, bar, y] = t.children, gone = Date.now() - start; bar.hidden = y.hidden = !(start && end);
    x.textContent = start && end ? clock(Math.min(gone, end - start)) : start ? say(`ผ่านไป ${clock(gone)}`, `${clock(gone)} elapsed`) : say(`เหลือ ${clock(end - Date.now())}`, `${clock(end - Date.now())} left`);
    if (start && end) { y.textContent = clock(end - start); bar.firstElementChild.style.setProperty('--w', `${Math.min(100, gone / (end - start) * 100)}%`); }
  };
  const show = () => {
    const on = live && open, status = on ? me.discord_status || 'offline' : 'offline', dot = dots[status] ?? dots.offline, word = say(...(words[status] ?? words.offline));
    $('#dc-dot').style.setProperty('--dot', dot); $('#card-dot').style.setProperty('--dot', dot); $('#card-text').textContent = word;
    const all = on ? me.activities ?? [] : [], mood = all.find(a => a.type === 4), acts = all.filter(a => a.type !== 4), act = acts.find(a => same(a, first)) ?? acts[0];
    $('#dc-text').textContent = on ? acts.length ? word : `${word} · ${say('ไม่มีกิจกรรมในขณะนี้', 'No activity right now')}` : open ? say('กำลังโหลด', 'Loading') : say('ไม่สามารถเชื่อมต่อได้ในขณะนี้', 'Not connected right now');
    $('#dc-on').innerHTML = on ? [['desktop', 'faDesktop'], ['mobile', 'faMobileScreen'], ['web', 'faGlobe']].filter(([k]) => me[`active_on_discord_${k}`]).map(x => use(x[1])).join('') : '';
    $('#dc-say').hidden = !(mood?.state || mood?.emoji); if (mood) $('#dc-say').textContent = [mood.emoji && !mood.emoji.id && mood.emoji.name, mood.state].filter(Boolean).join(' ');
    $('#dc-act').hidden = !act; $('#dc-act-time').act = act; time();
    if (act) {
      $('#dc-act-kind').textContent = say(...(kinds[act.type] ?? kinds[0])); $('#dc-act-name').textContent = act.name;
      $('#dc-act-text').textContent = act.details ?? ''; $('#dc-act-more').textContent = act.state ?? '';
      const go = $('#dc-act-go'), to = link(act); go.classList.toggle('dc-link', !!to);
      if (to) { Object.assign(go, { href: to, target: '_blank', rel: 'noopener' }); go.dataset.tip = Object.values(hunt).some(x => to.startsWith(x)) ? say(`ค้นหาใน ${act.name}`, `Search on ${act.name}`) : say(`เปิดใน ${act.name}`, `Open in ${act.name}`); } else { go.removeAttribute('href'); go.dataset.tip = ''; }
      put($('#dc-act-img'), art(act, act.assets?.large_image)); put($('#dc-act-small'), art(act, act.assets?.small_image));
    }
    const rest = acts.filter(a => a !== act); $('#dc-rest').hidden = !rest.length;
    $('#dc-rest').replaceChildren(...rest.map(a => {
      const b = document.createElement('button'), src = art(a, a.assets?.large_image), text = document.createElement('span'); b.type = 'button'; b.innerHTML = use('faGamepad');
      if (src) { const img = new Image(35, 35); img.alt = ''; img.onload = () => b.firstElementChild.replaceWith(img); img.src = src; }
      text.textContent = `${say(...(kinds[a.type] ?? kinds[0]))} ${a.name}`; b.append(text);
      b.addEventListener('click', () => { first = a; show(); $('#dc-act').animate([{ transform: 'translateY(18px) scale(0.97)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 480, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }); $('#dc-rest button')?.focus({ preventScroll: true }); });
      return b;
    }));
    $('#dc-open span').textContent = $('#dc-open').getAttribute('aria-expanded') === 'true' ? say('แสดงน้อยลง', 'Show less') : say('ดูโปรไฟล์ทั้งหมด', 'View full profile');
  };
  $('#dc-open').addEventListener('click', e => { const b = e.currentTarget; b.setAttribute('aria-expanded', b.getAttribute('aria-expanded') !== 'true'); show(); });
  tips($('#dc-act-go'));
  const lean = $('#dc'), inner = lean.firstElementChild;
  lean.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const b = lean.getBoundingClientRect(); inner.style.setProperty('--ry', `${((e.clientX - b.x) / b.width - 0.5) * 9}deg`); inner.style.setProperty('--rx', `${(0.5 - (e.clientY - b.y) / b.height) * 7}deg`); });
  lean.addEventListener('pointerleave', () => { inner.style.removeProperty('--ry'); inner.style.removeProperty('--rx'); });
  const connect = () => {
    let ws; try { ws = new WebSocket(`${API.replace('https', 'wss')}/ws/v1/user/${DISCORD}`); } catch { return; }
    ws.onopen = () => { open = true; show(); };
    ws.onmessage = e => {
      let ame; try { ame = JSON.parse(e.data).ame; } catch { return; }
      if (!ame?.user) return;
      const before = JSON.stringify([me.user, me.user_profile, me.badges, me.connected_accounts]); me = ame; live = true;
      if (JSON.stringify([me.user, me.user_profile, me.badges, me.connected_accounts]) !== before) profile();
      show();
    };
    ws.onclose = () => { open = live = false; show(); setTimeout(connect, 5000); };
  };
  setInterval(() => document.hidden || time(), 1000);
  redraw.push(profile, show); profile(); show(); connect();
}

{
  let box = null, failed = false;
  const number = v => Number(v) || 0;
  const lane = (el, percent, free, total) => {
    const p = Math.max(0, Math.min(100, number(percent))), bar = el.querySelector('.track i');
    el.querySelector('.lane-value').textContent = `${Math.round(p)}% · ${say('ว่าง', 'free')} ${free || '-'} / ${total || '-'}`;
    bar.style.setProperty('--w', `${p}%`); bar.toggleAttribute('data-high', p > 90);
  };
  const show = () => {
    const d = box?.data;
    if (!d) { $('#pc-state').textContent = failed ? say('ไม่สามารถเชื่อมต่อได้ในขณะนี้', 'Not connected right now') : say('กำลังโหลด', 'Loading'); return; }
    const ago = Math.max(0, Math.round((Date.now() - new Date(`${box.last_updated.replace(' ', 'T')}+07:00`)) / 60000)), on = ago <= 2 && !failed;
    $('#pc-state').textContent = on ? say('ออนไลน์', 'Online') : say(`ออฟไลน์ อัปเดตล่าสุด ${ago} นาทีที่แล้ว`, `Offline, last update ${ago} min ago`);
    $('#pc-spec').textContent = [d.computer_detail?.os, d.cpu?.[0]?.split('@')[0].replace(/\((R|TM)\)/g, '').trim(), ...(d.gpu ?? []).map(g => g.replace(/\((R|TM)\)/g, ''))].filter(Boolean).join(', ');
    if (d.ram) lane($('#pc-ram'), d.ram.percent_used, d.ram.available, d.ram.total);
    const disks = $('#pc-disks'), list = d.disks ?? [];
    while (disks.children.length < list.length) { const c = $('#pc-ram').cloneNode(true); c.removeAttribute('id'); c.querySelector('use').setAttribute('href', `#${disks.dataset.icon}`); disks.append(c); }
    list.forEach((k, i) => { const el = disks.children[i]; el.firstElementChild.lastChild.textContent = `${say('ดิสก์', 'Disk')} ${k.device.replace('\\', '')}`; lane(el, k.percent, k.free, k.total); });
    const net = $$('#pc-net span'), n = d.network ?? {};
    net[0].textContent = `${number(n.speed_in_mbps).toFixed(2)} Mbps`; net[1].textContent = `${number(n.speed_out_mbps).toFixed(2)} Mbps`; net[2].textContent = `${n.ping_ms ?? '-'} ms`;
  };
  const load = () => json(`${API}/api/view-stats/nattapat2871`).then(r => { box = Object.values(r)[0] ?? null; failed = !box; }, () => { failed = true; }).then(show);
  redraw.push(show); show(); load(); setInterval(() => document.hidden || load(), 10000);
}
/* Paper in the air, over the whole window: a burst, a storm, and a plane that carries the copied address. */
const { burst, storm, plane } = (() => {
  const canvas = $('#fx'), ctx = canvas.getContext('2d'), tones = ['#a56eff', '#c4a5fb', '#6f42cf', '#d9c7fb', '#8a63dd'];
  let bits = [], planes = [], id = 0, last = 0;
  const tick = ms => {
    const dt = last ? Math.min(0.033, (ms - last) / 1000) : 0.016, w = innerWidth, h = innerHeight; last = ms;
    const ratio = Math.min(devicePixelRatio, 2);
    if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) { canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio); }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0); ctx.clearRect(0, 0, w, h);
    for (const b of bits) {
      b.age += dt; if (b.age < 0) continue;
      const slow = Math.exp(-dt * b.drag); b.vx = b.vx * slow + b.wind * dt; b.vy = b.vy * slow + (b.fall + Math.sin(b.age * 3 + b.turn) * b.lift) * dt;
      b.x += b.vx * dt; b.y += b.vy * dt; b.turn += b.spin * dt;
      const flat = Math.cos(b.turn), z = b.size;
      ctx.save(); ctx.globalAlpha = Math.min(1, (b.life - b.age) * 2); ctx.translate(b.x, b.y); ctx.rotate(b.lean + b.turn * 0.3); ctx.scale(Math.max(0.08, Math.abs(flat)), 1);
      ctx.beginPath(); ctx.roundRect(-z * 0.4, -z * 0.52, z * 0.8, z * 1.04, z * 0.14); ctx.fillStyle = flat > 0 ? b.tone : ink().back; ctx.fill();
      if (flat > 0 && z > 16) { ctx.fillStyle = ink().line; for (const [row, long] of [[-0.24, 0.48], [-0.04, 0.48], [0.16, 0.28]]) ctx.fillRect(-z * 0.24, z * row, z * long, z * 0.07); }
      ctx.restore();
    }
    for (const p of planes) {
      p.age += dt;
      // One loop on the way out, then off the right edge.
      const at = u => { const across = (w - p.x + 120) * u, ring = Math.max(0, Math.min(1, (u - 0.28) / 0.34)) * Math.PI * 2, size = Math.min(110, w * 0.14); return [p.x + across + Math.sin(ring) * size, p.y - u * h * 0.42 - (1 - Math.cos(ring)) * size]; };
      const u = Math.min(1, p.age / 2.6), [x, y] = at(u), [x2, y2] = at(u + 0.004);
      ctx.strokeStyle = '#c4a5fb'; ctx.lineWidth = 2; ctx.setLineDash([2, 9]); ctx.lineCap = 'round'; ctx.globalAlpha = 1 - u ** 4; ctx.beginPath();
      for (let k = Math.max(0, u - 0.45); k < u; k += 0.008) ctx.lineTo(...at(k)); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(y2 - y, x2 - x)); ctx.scale(1.25, 1.25);
      for (const [tone, ...pts] of [['#a56eff', 22, 0, -18, -15, -9, -1], ['#6f42cf', 22, 0, -9, -1, -13, 9], ['#c4a5fb', 22, 0, -9, -1, -18, 14]]) { ctx.fillStyle = tone; ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); ctx.lineTo(pts[2], pts[3]); ctx.lineTo(pts[4], pts[5]); ctx.fill(); }
      ctx.restore();
    }
    bits = bits.filter(b => b.age < b.life && b.y < h + 60 && b.x < w + 80); planes = planes.filter(p => p.age < 2.6);
    if (bits.length || planes.length) id = requestAnimationFrame(tick); else { id = 0; ctx.clearRect(0, 0, w, h); }
  };
  const go = () => { if (!id) { last = 0; id = requestAnimationFrame(tick); } }, any = (a, b) => a + Math.random() * (b - a);
  const bit = o => ({ age: 0, life: 3, wind: 0, fall: 420, lift: 0, drag: 1.4, turn: any(0, 6), spin: any(-9, 9), lean: any(0, 6), size: any(9, 18), tone: tones[Math.floor(any(0, 5))], ...o });
  return {
    burst(x, y, n) { if (still) return; for (let i = 0; i < n; i++) { const a = any(-Math.PI, 0), v = any(180, 520); bits.push(bit({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: any(1.2, 2) })); } go(); },
    storm() { if (still || bits.length > 260) return; for (let i = 0; i < 150; i++) bits.push(bit({ x: any(-120, -30), y: any(-0.1, 0.9) * innerHeight, vx: any(500, 1100), vy: any(-160, 120), wind: any(500, 1100), fall: 60, lift: 520, drag: 0.9, life: 6, age: -any(0, 2.4), size: any(14, 38) })); go(); },
    plane(x, y) { if (still) return; planes.push({ x, y, age: 0 }); go(); },
  };
})();
{ // Typing 2871 anywhere, or pressing the big number, starts the storm.
  let keys = '';
  addEventListener('keydown', e => { if (e.key.length !== 1 || e.target.matches('input')) return; keys = (keys + e.key).slice(-4); if (keys === '2871') storm(); });
  $('.mark').addEventListener('click', storm);
}
async function copyMail() {
  const b = $('#copy'), text = b.querySelector('[aria-live]'), box = b.getBoundingClientRect(), was = text.dataset.was ??= text.innerHTML;
  let done = true; try { await navigator.clipboard.writeText('me@nattapat2871.me'); } catch { done = false; }
  text.textContent = done ? say('คัดลอกแล้ว', 'Copied') : say('คัดลอกไม่สำเร็จ', 'Could not copy');
  if (done) plane(box.left + 24, box.top + box.height / 2);
  clearTimeout(copyMail.back); copyMail.back = setTimeout(() => { text.innerHTML = was; }, 2600);
}
$('#copy').addEventListener('click', copyMail);

/* The name card hangs from a cord: it swings, can be pulled and let go, and a press turns it over. */
{
  const hang = $('.hang'), card = $('.card'), inner = $('.card-in'), cords = $$('.cord path');
  let L = 0, w = 0, x = 0, y = 0, vx = 0, vy = 0, a = 0, va = 0, face = 0, side = 0, held = null, moved = false, trail = [], id = 0, last = 0, seen = false;
  const draw = () => {
    card.style.transform = `translate(${x}px, ${y}px) rotate(${a}rad)`; inner.style.transform = `rotateY(${face * 180}deg)`;
    const slack = Math.max(0, L - Math.hypot(x, y));
    cords.forEach((c, i) => { const d = i ? 11 : -11; c.setAttribute('d', `M${w / 2 + d} 0Q${w / 2 + d + x / 2} ${y / 2 + slack} ${w / 2 + x} ${y + 8}`); });
  };
  const tick = ms => {
    const dt = last ? Math.min(0.025, (ms - last) / 1000) : 0.016; last = ms;
    if (!held) {
      vy += 2600 * dt; const slow = Math.exp(-dt * 1.1); vx *= slow; vy *= slow; x += vx * dt; y += vy * dt;
      const d = Math.hypot(x, y) || 1;
      if (d > L) { const nx = x / d, ny = y / d, out = vx * nx + vy * ny, to = L + (d - L) * Math.exp(-dt * 30); if (out > 0) { vx -= nx * out * 1.15; vy -= ny * out * 1.15; } x = nx * to; y = ny * to; }
    }
    va += ((-Math.atan2(x, Math.max(y, 1)) - a) * 110 - va * 7) * dt; a += va * dt;
    face += (side - face) * follow(dt, 0.13);
    draw();
    const rest = !held && Math.abs(vx) + Math.abs(x) < 0.6 && Math.abs(va) < 0.01 && Math.abs(side - face) < 0.002;
    id = rest || !seen ? 0 : requestAnimationFrame(tick);
  };
  const wake = () => { if (!id && !still && seen) { last = 0; id = requestAnimationFrame(tick); } };
  new ResizeObserver(() => { w = hang.clientWidth; const l = parseFloat(getComputedStyle(hang).getPropertyValue('--cord')) * parseFloat(getComputedStyle(root).fontSize); if (l === L) return draw(); L = l; x = 0; y = L; draw(); }).observe(hang);
  let first = true;
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (!seen) return; if (first && !still) { first = false; x = -L * 0.25; y = L * 0.97; } wake(); }, { threshold: 0.15 }).observe(hang);
  let was = scrollY; addEventListener('scroll', () => { const d = scrollY - was; was = scrollY; if (!held && seen) { vx += Math.max(-60, Math.min(60, d * 0.5)); wake(); } }, { passive: true });
  card.addEventListener('pointerdown', e => { if (still || e.button) return; held = { x: e.clientX - x, y: e.clientY - y, sx: e.clientX, sy: e.clientY }; moved = false; trail = [[e.timeStamp, e.clientX, e.clientY]]; card.setPointerCapture(e.pointerId); card.dataset.held = ''; wake(); });
  card.addEventListener('pointermove', e => {
    if (!held) return;
    x = e.clientX - held.x; y = e.clientY - held.y; if (Math.hypot(e.clientX - held.sx, e.clientY - held.sy) > 6) moved = true;
    const d = Math.hypot(x, y), most = L * 1.3; if (d > most) { x *= most / d; y *= most / d; }
    trail.push([e.timeStamp, e.clientX, e.clientY]); if (trail.length > 20) trail.shift();
  });
  const drop = e => {
    if (!held) return; held = null; delete card.dataset.held;
    const from = from90(trail, e.timeStamp), span = from && Math.max(0.016, (e.timeStamp - from[0]) / 1000), cap = v => Math.max(-2200, Math.min(2200, v));
    vx = from && moved ? cap((e.clientX - from[1]) / span) : 0; vy = from && moved ? cap((e.clientY - from[2]) / span) : 0; wake();
  };
  card.addEventListener('pointerup', drop); card.addEventListener('pointercancel', drop);
  card.addEventListener('click', () => { if (moved) { moved = false; return; } side = 1 - side; card.dataset.side = side; if (still) { face = side; draw(); } else wake(); });
}

/* The detail window: a project's whole page, on a computer and a phone, turned with the arrows. */
{
  const box = $('#peek'), page = $('.peek-page'), view = $('.peek-view'), names = $$('[data-peek]').map(b => b.dataset.peek);
  let at = 0, id = 0, y = 0, last = 0;
  const stop = () => { cancelAnimationFrame(id); id = 0; };
  const drift = ms => { const dt = last ? Math.min(0.05, (ms - last) / 1000) : 0; last = ms; y += dt * 70; page.scrollTop = y; id = y < page.scrollHeight - page.clientHeight ? requestAnimationFrame(drift) : 0; };
  const show = (i, way = 0, view1 = null) => {
    stop(); at = mod(i, names.length);
    const name = names[at], from = $(`.row[data-shot="${name}"]`) ?? $('.lead'), part = s => from.querySelector(s).innerHTML;
    $('#peek-name').innerHTML = part('.row-name, .lead-name'); $('#peek-cat').innerHTML = part('.row-cat, .lead-cat'); $('#peek-desc').innerHTML = part('.row-desc, .soft'); $('#peek-go').href = from.href;
    $('#peek-points').replaceChildren($(`[data-points="${name}"]`)?.cloneNode(true) ?? ''); $('#peek-at').textContent = `${at + 1} / ${names.length}`;
    const [scene, big, small] = [...page.children, $('.peek-phone img')]; page.setAttribute('aria-label', from.querySelector('.row-name, .lead-name').textContent);
    // The view that was pressed comes first, the whole page follows. A page's own top (-1) has no data-view.
    if (view1) scene.src = view1; else scene.removeAttribute('src');
    big.src = shot(name); small.src = shot(`${name}-m`); page.scrollTop = y = last = 0;
    if (still) return;
    if (way) view.animate([{ transform: `perspective(1800px) rotateY(${way * 55}deg)`, opacity: 0 }, { transform: 'perspective(1800px)', opacity: 1 }], { duration: 650, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
    big.decode().then(() => setTimeout(() => { if (box.open && names[at] === name && !id && y === 0 && !page.scrollTop) id = requestAnimationFrame(drift); }, 1400), () => {});
  };
  var peek = (name, view1) => { show(names.indexOf(name), 0, view1); if (!box.open) box.showModal(); };
  $$('[data-peek]').forEach(b => b.addEventListener('click', () => peek(b.dataset.peek)));
  // The page moves by itself only until the reader takes over.
  ['wheel', 'pointerdown', 'keydown'].forEach(n => page.addEventListener(n, stop, { passive: true }));
  box.addEventListener('click', e => { if (e.target === box || e.target.closest('[data-close]')) return box.close(); const s = e.target.closest('[data-step]'); if (s) show(at + +s.dataset.step, +s.dataset.step); });
  box.addEventListener('keydown', e => { const way = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (way) show(at + way, way); });
  box.addEventListener('close', stop);
}

/* The older sites, from the first to the last before this one. */
{
  const box = $('#past'), img = $('#past > img'), all = $$('[data-old]').sort((a, b) => a.dataset.old.localeCompare(b.dataset.old));
  let at = 0;
  const show = (i, way = 0) => {
    at = mod(i, all.length); const from = all[at], part = s => from.querySelector(s).innerHTML;
    img.src = from.querySelector('img').src; $('#past .when').innerHTML = `${from.dataset.old.slice(0, 4)} · ${part('.when')}`; $('#past-name').innerHTML = part('strong'); $('#past .soft').innerHTML = part('.soft'); $('#past .see').href = from.querySelector('.see').href; $('#past-at').textContent = `${at + 1} / ${all.length}`;
    if (way) img.animate([{ transform: `perspective(1800px) rotateY(${way * 55}deg)`, opacity: 0 }, { transform: 'perspective(1800px)', opacity: 1 }], { duration: 650, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
  };
  all.forEach((e, i) => e.querySelector('.past').addEventListener('click', () => { show(i); box.showModal(); }));
  box.addEventListener('click', e => { if (e.target === box || e.target.closest('[data-close]')) return box.close(); const s = e.target.closest('[data-step]'); if (s) show(at + +s.dataset.step, +s.dataset.step); });
  box.addEventListener('keydown', e => { const way = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (way) show(at + way, way); });
}

/* The album: leaves turn over a spine. */
if ($('.album')) {
  const album = $('.album'), pages = [...album.children], n = pages.length;
  let at = 0;
  const show = () => { $('#album-at').textContent = at === 0 ? say('ปกหน้า', 'Front cover') : at === n ? say('ปกหลัง', 'Back cover') : say(`หน้าคู่ที่ ${at} จาก ${n - 1}`, `Spread ${at} of ${n - 1}`); };
  const set = to => {
    to = Math.max(0, Math.min(n, to)); if (to === at && album.dataset.ready) return;
    const moving = to > at ? to - 1 : to; at = to; album.dataset.ready = '';
    album.dataset.at = at === 0 ? 'front' : at === n ? 'back' : 'open';
    pages.forEach((p, i) => { p.toggleAttribute('data-over', i < at); p.style.zIndex = i === moving && !still ? 99 : i < at ? i : n - i; });
    setTimeout(() => pages.forEach((p, i) => { p.style.zIndex = i < at ? i : n - i; }), still ? 0 : 900);
    $$('[data-flip]').forEach(b => { b.disabled = +b.dataset.flip < 0 ? at === 0 : at === n; }); show();
  };
  $$('[data-flip]').forEach(b => b.addEventListener('click', () => set(at + +b.dataset.flip)));
  let from = null;
  album.addEventListener('pointerdown', e => { from = e.clientX; });
  album.addEventListener('pointerup', e => { if (from === null) return; const d = e.clientX - from, b = album.getBoundingClientRect(); from = null; set(at + (Math.abs(d) > 30 ? -Math.sign(d) : at === 0 ? 1 : at === n ? -1 : e.clientX > b.left + b.width / 2 ? 1 : -1)); });
  album.addEventListener('pointercancel', () => { from = null; });
  redraw.push(show); set(0);
}

/* Search: every section, project and link on the page, and a few actions. */
{
  const box = $('#find'), input = box.querySelector('input'), list = box.querySelector('ul');
  const span = (th, en) => `<span lang="th">${th}</span><span lang="en">${en}</span>`, items = [];
  const add = (html, kind, run, href) => {
    const li = document.createElement('li'), el = document.createElement(href ? 'a' : 'button');
    if (href) { el.href = href; if (href.startsWith('http')) { el.target = '_blank'; el.rel = 'noopener'; } } else el.type = 'button';
    el.innerHTML = `<span>${html}</span><span class="soft">${kind}</span>`; el.addEventListener('click', () => { box.close(); run?.(); });
    li.append(el); list.append(li); items.push({ li, el, text: el.textContent.toLowerCase() });
  };
  $$('.bar nav a').forEach(a => add(a.innerHTML, span('หน้า', 'Page'), null, a.getAttribute('href')));
  add('NamPayments', span('โปรเจกต์', 'Project'), () => peek('nampayments'));
  $$('.row').forEach(r => add(r.querySelector('.row-name').innerHTML, r.querySelector('.row-cat').innerHTML, r.dataset.shot ? () => peek(r.dataset.shot) : () => r.scrollIntoView({ block: 'center' })));
  add('Zuinami Studio', span('สตูดิโอ', 'Studio'), null, '#studio');
  $$('.slip').forEach(a => add(a.querySelector('strong').innerHTML, a.querySelector('.row-cat').firstElementChild.outerHTML + a.querySelector('.row-cat').children[1].outerHTML, null, a.href));
  $$('.social a').forEach(a => add(a.lastElementChild?.matches('[lang]') ? a.innerHTML.replace(/<svg.*?<\/svg>/, '') : a.textContent, span('ช่องทางติดต่อ', 'Contact'), null, a.href));
  $$('.games a').forEach(a => add(a.dataset.tip, span('โปรไฟล์เกม', 'Game profile'), null, a.href));
  add(span('คัดลอกอีเมล', 'Copy email'), span('คำสั่ง', 'Action'), () => { $('#copy').scrollIntoView({ block: 'center', behavior: 'instant' }); copyMail(); });
  add(span('เก็บการ์ดทักษะกลับเข้าที่', 'Gather the skill cards'), span('คำสั่ง', 'Action'), gather);
  add(span('พายุกระดาษ', 'Paper storm'), span('คำสั่ง', 'Action'), storm);
  const seen = () => items.filter(i => !i.li.hidden);
  const sift = () => { const words = input.value.toLowerCase().split(/\s+/).filter(Boolean); items.forEach(i => { i.li.hidden = !words.every(w => i.text.includes(w)); }); $('#find-none').hidden = seen().length > 0; list.scrollTop = 0; };
  const open = () => { if ($('dialog[open]')) return; if ($('#menu').matches(':popover-open')) $('#menu').hidePopover(); input.value = ''; sift(); box.showModal(); input.focus(); };
  input.addEventListener('input', sift);
  box.addEventListener('keydown', e => {
    const s = seen(), now = s.findIndex(i => i.el === document.activeElement);
    if (e.key === 'Enter' && e.target === input) { e.preventDefault(); s[0]?.el.click(); }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const to = now + (e.key === 'ArrowDown' ? 1 : -1); (to < 0 ? input : s[Math.min(to, s.length - 1)]?.el)?.focus(); }
  });
  box.addEventListener('click', e => { if (e.target === box || e.target.closest('[data-close]')) box.close(); });
  $$('[data-find]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); open(); }));
  addEventListener('keydown', e => { if ((e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !e.target.matches('input'))) { e.preventDefault(); open(); } });
}

/* Folded paper beside the headings: each one starts as a flat sheet and folds itself when its heading arrives. It can be pulled, thrown and turned;
   a press opens it into the sheet and folds the next shape. The plane flies with the reader and circles whatever is nearest. */
{
  // Two small pictures instead of one over the whole window, which a small graphics card pays for in every frame: one lies on the page around the nearest shape, one flies with the plane.
  const canvas = $('#fold'), air = press(canvas, true), wing = $('#wing'), sky = press(wing, false), order = ['crane', 'fox', 'mill', 'star', 'boat', 'plane'];
  // How each shape stands: turned around x, z, y; how much it sways; how fast it goes round in the plane of the page.
  const REST = { crane: [0.12, 0, -0.55, 0.5, 0], fox: [-0.12, 0, 0.2, 0.55, 0], mill: [0, 0, 0.35, 0.18, 0.7], star: [0, 0, 0.1, 0.5, 0.12], boat: [0.22, 0, 0.35, 0.3, 0], plane: [0.9, -0.15, 0.4, 0.5, 0] };
  const spots = $$('.ori').map((el, i) => ({ el, shape: el.dataset.ori, fold: 0, fv: 0, goal: 0, seen: false, x: 0, y: 0, vx: 0, vy: 0, ry: 0, rx: 0, wy: 0, wx: 0, spin: 0, i }));
  const p = { x: -80, y: 200, z: 0, vx: 300, vy: 0, vz: 0, yaw: 0, pitch: 0, roll: 0, round: 2.4 }; let trail = [], drop = 0, pointer = 0;
  addEventListener('pointermove', e => { pointer = e.clientX / innerWidth * 2 - 1; }, { passive: true });
  const place = () => spots.forEach(o => { let x = 0, y = 0; for (let e = o.el; e; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; } o.size = o.el.offsetWidth; o.px = x + o.size / 2; o.py = y + o.size / 2; });
  new ResizeObserver(place).observe(document.body); addEventListener('resize', place); place();
  let held = null;
  if (air) spots.forEach(o => {
    let trailing = [], moved = false;
    o.el.addEventListener('pointerdown', e => { if (e.button) return; held = o; moved = false; o.vx = o.vy = 0; trailing = [[e.timeStamp, e.clientX, e.clientY]]; o.grab = { x: e.clientX - o.x, y: e.clientY - o.y, sx: e.clientX, sy: e.clientY, lx: e.clientX, ly: e.clientY }; o.el.setPointerCapture(e.pointerId); });
    o.el.addEventListener('pointermove', e => {
      if (held !== o) return; const g = o.grab; if (!moved && Math.hypot(e.clientX - g.sx, e.clientY - g.sy) < 6) return; moved = true;
      o.x = e.clientX - g.x; o.y = e.clientY - g.y; o.wy = (e.clientX - g.lx) * 0.5; o.wx = (e.clientY - g.ly) * -0.5; o.ry += (e.clientX - g.lx) * 0.009; o.rx -= (e.clientY - g.ly) * 0.009; g.lx = e.clientX; g.ly = e.clientY;
      trailing.push([e.timeStamp, e.clientX, e.clientY]); if (trailing.length > 20) trailing.shift();
    });
    const drop = e => {
      if (held !== o) return; held = null; if (!moved) { if (e.type === 'pointerup') { o.goal = 0; o.next = order[(order.indexOf(o.shape) + 1) % order.length]; o.wy += 7; const b = o.el.getBoundingClientRect(); burst(b.x + o.size / 2, b.y + o.size / 2, 14); } return; }
      const from = from90(trailing, e.timeStamp), cap = v => Math.max(-2400, Math.min(2400, v)); if (from) { const t = Math.max(0.016, (e.timeStamp - from[0]) / 1000); o.vx = cap((e.clientX - from[1]) / t); o.vy = cap((e.clientY - from[2]) / t); o.wy = o.vx * 0.012; o.wx = o.vy * -0.012; }
    };
    o.el.addEventListener('pointerup', drop); o.el.addEventListener('pointercancel', drop);
  });
  let box = 0; const show = (el, on) => { const v = on ? '' : 'hidden'; if (el.style.visibility !== v) el.style.visibility = v; };
  if (air && sky) awake(document.body, (dt, s) => {
    if ($('#void') || $('dialog[open]')) { show(canvas, false); show(wing, false); return; }
    const paint = ink(), front = rgb(paint.sheets[0]), back = rgb(paint.leaf), w = innerWidth, h = innerHeight, top = scrollY, things = []; let near = null, best = h * 0.95, on = null;
    for (const o of spots) {
      const cy = o.py - top, off = Math.abs(cy - h / 2); if (off < best) { best = off; near = o; }
      if (!o.size || o !== held && (cy + o.y < -o.size * 1.5 || cy + o.y > h + o.size * 1.5)) continue;
      if (!on || o === held || on !== held && off < Math.abs(on.py - top - h / 2)) on = o;
      if (!o.seen && cy < h * 0.86 && cy > 0) { o.seen = true; o.goal = 1; o.wy = 5; }
      if (o.next && o.fold < 0.03) { o.shape = o.el.dataset.ori = o.next; o.next = null; o.goal = 1; }
      // Folding is a little springy, opening is not.
      o.fv += ((o.goal - o.fold) * (o.goal ? 46 : 90) - o.fv * (o.goal ? 9.5 : 17)) * dt; o.fold = Math.max(0, o.fold + o.fv * dt);
      if (held !== o) { o.vx += (-26 * o.x - 3.4 * o.vx) * dt; o.vy += (-26 * o.y - 3.4 * o.vy) * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.ry += o.wy * dt; o.rx += o.wx * dt; o.wy *= Math.exp(-dt * 1.5); o.wx *= Math.exp(-dt * 1.5);
        // Whatever way it was turned, it finds its own pose again by the shortest way.
        const back = (a, k) => { const r = mod(a + Math.PI, Math.PI * 2) - Math.PI; return a - r * follow(dt, k); }; if (Math.abs(o.wy) < 2) o.ry = back(o.ry, 0.9); if (Math.abs(o.wx) < 2) o.rx = back(o.rx, 0.9); }
      const put = `${Math.round(o.x)}px ${Math.round(o.y)}px`; if (put !== o.put) o.el.style.translate = o.put = put; // The hand can catch it in the air.
      const [x, z, y, sway, round] = REST[o.shape], u = s + o.i * 1.9; o.spin += (round + (round > 0.5 ? speed * 16 : speed * 2)) * dt;
      things.push({ shape: o.shape, x: o.px + o.x, y: cy + o.y + Math.sin(u * 0.9) * o.size * 0.035 - speed * o.size * 0.45, z: 50, scale: o.size * 0.42, fold: o.fold, flap: o.shape === 'crane' ? 0.12 + Math.sin(u * 2.6) * 0.3 : 0,
        turn: pose(x + o.rx + Math.sin(u * 0.7) * 0.1 + speed * 0.7, z + Math.sin(u * 1.1) * (o.shape === 'boat' ? 0.12 : 0.04), y + o.ry + Math.sin(u * 0.55) * sway + pointer * 0.25, o.shape === 'mill' || o.shape === 'star' ? o.spin : 0), front, back });
    }
    // The plane: it steers toward a circle around the nearest shape; in the first screen the circle lies over the empty top.
    p.round += dt * 1.15; const open = top < h * 0.6, r = near && !open ? near.size : 0, c = open ? { x: w * 0.42, y: h * 0.2 + top * 0.2, rx: w * 0.2, rz: 160 } : near ? { x: near.px + near.x * 0.5, y: near.py - top + near.y * 0.5, rx: r * 0.92, rz: r * 0.8 } : { x: w * 1.05, y: h * 0.3, rx: 60, rz: 60 };
    const goal = { x: c.x + Math.cos(p.round) * c.rx, y: c.y - top * 0 + Math.sin(p.round * 2) * (r ? r * 0.12 : h * 0.03), z: Math.sin(p.round) * c.rz + 40 }, dx = goal.x - p.x, dy = goal.y - (p.y - top), dz = goal.z - p.z, far = Math.hypot(dx, dy, dz), most = Math.min(1, (900 + far * 1.6) / (far * 3.4 + 1)), k = follow(dt, 0.2);
    // A long way is flown in an arc, not in a line.
    p.vx += (dx * 3.4 * most + dy * Math.min(0.9, far / 1400) - p.vx) * k; p.vy += (dy * 3.4 * most - Math.abs(dx) * Math.min(0.7, far / 1800) - p.vy) * k; p.vz += (dz * 3.4 * most - p.vz) * k; p.x += p.vx * dt; p.y += p.vy * dt; p.z = Math.max(-500, Math.min(300, p.z + p.vz * dt));
    const v = Math.hypot(p.vx, p.vy, p.vz) || 1, turnTo = mod(Math.atan2(-p.vz, p.vx) - p.yaw + Math.PI, Math.PI * 2) - Math.PI, step = turnTo * follow(dt, 0.12); p.yaw += step; p.pitch += (Math.asin(p.vy / v) - p.pitch) * follow(dt, 0.14); p.roll += (Math.max(-1.1, Math.min(1.1, step / dt * -0.32)) - p.roll) * follow(dt, 0.2);
    const y = p.y - top, big = Math.max(20, Math.min(34, w * 0.024));
    if (y > -200 && y < h + 200) things.push({ fly: true, shape: 'plane', x: p.x, y, z: p.z, scale: big, fold: 1, turn: pose(p.roll, p.pitch, p.yaw, 0, 0.55), front, back });
    drop += dt; if (drop > 0.045) { drop = 0; trail.push({ x: p.x, y: p.y, z: p.z, a: Math.atan2(p.vy, p.vx), s }); }
    trail = trail.filter(t => s - t.s < 1.3); trail.forEach((t, i) => { if (i % 2 || s - t.s < 0.09) return; const left = 1 - (s - t.s) / 1.3; things.push({ fly: true, shape: 'sheet', x: t.x, y: t.y - top, z: t.z, size: [1, 0.24], scale: 9 * left, turn: pose(0, 0, 0, t.a), front, back: front, quiet: true }); });
    // The picture around the shape scrolls with the page by itself; it only moves when the shape does.
    show(canvas, on);
    if (on) { const size = Math.round(Math.min(w, on.size * 2.9)); if (size !== box) { box = size; canvas.style.width = canvas.style.height = `${size}px`; air.fit(); } const left = Math.round(Math.max(0, Math.min(w - size, on.px + on.x - size / 2))), high = Math.round(on.py + on.y - size / 2), put = `${left}px ${high}px`; if (canvas.style.translate !== put) canvas.style.translate = put; air.draw(things, dt, left, high - top);
      on.box = p.x - 70 > left && p.x + 70 < left + size && y - 70 > high - top && y + 70 < high - top + size; }
    const alone = y > -80 && y < h + 80 && p.x > -80 && p.x < w + 80 && !(on && on.box); show(wing, alone);
    if (alone) { const half = sky.w / 2, left = Math.round(p.x - half), high = Math.round(y - half); wing.style.translate = `${left}px ${high}px`; sky.draw(things.filter(t => t.fly).map(t => t.quiet ? { ...t, scale: t.scale * Math.max(0, Math.min(1, (half - Math.hypot(t.x - p.x, t.y - y)) / 60)) } : t), dt, left, high); }
  });
}

/* The folded corner: page number of this section; a press turns to the next one. */
{
  const corner = $('.corner'), text = corner.firstElementChild, parts = $$('main section');
  let at = 0;
  const show = () => { text.textContent = at + 1; corner.setAttribute('aria-label', at === parts.length - 1 ? say('กลับไปหน้าแรก', 'Back to the first page') : say(`หน้า ${at + 1} จาก ${parts.length} ไปหน้าถัดไป`, `Page ${at + 1} of ${parts.length}, go to the next`)); };
  const look = () => { const now = Math.max(0, parts.findLastIndex(s => s.getBoundingClientRect().top < innerHeight * 0.5)); if (now === at) return; at = now; show(); if (!still) text.animate([{ transform: 'translateY(60%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 350, easing: 'ease-out' }); };
  addEventListener('scroll', look, { passive: true }); corner.addEventListener('click', () => { const next = (at + 1) % parts.length; if (next) parts[next].scrollIntoView(); else scrollTo(0, 0); });
  redraw.push(show); show(); look();
}

/* The mouse is a drop: round at rest, longer the faster it goes, the colours under it turned around.
   Over a small button it becomes the button; over a picture or a card it says what a press does. Touch screens never see it. */
if (HTMLElement.prototype.showPopover) {
  const dot = $('#dot'), drop = dot.firstElementChild, rest = 20, m = { x: 0, y: 0 }, now = { x: 0, y: 0, w: rest, h: rest, r: rest / 2, press: 1, stretch: 0, turn: 0, wob: 0, wv: 0 };
  let on = false, over = null, as = '', frame = 0, last = 0, down = false;
  const pictures = '.reel button, .past, .peek-page', loose = '.orb, .ori, .portrait, .card, .sheet, .desk, .album, .mark';
  const kind = el => {
    if (!el || el.closest('input')) return el ? 'caret' : '';
    if (el.closest(pictures)) return 'zoom';
    if (el.closest(loose)) return el.closest('.desk') && !el.closest('.sheet') ? '' : 'grab';
    const hit = el.closest('a[href], button, [role=button]'); if (!hit || hit.disabled) return '';
    const b = hit.getBoundingClientRect(); if (hit.matches('.corner')) return 'go'; if (b.width > 340 || b.height > 84) return 'lens'; // text stays readable through a larger drop
    // A logo keeps its colours: the drop is only a ring around it.
    return hit.querySelector('img') || hit.closest('.social, .games') ? 'ring' : 'fill';
  };
  const look = () => {
    const el = document.elementFromPoint(m.x, m.y), next = kind(el);
    over = next === 'fill' || next === 'ring' ? el.closest('a[href], button, [role=button]') : next === 'caret' ? el.closest('input') : null;
    if (next !== as) { as = next; dot.dataset.as = as; }
  };
  const tick = ms => {
    const dt = last ? Math.min(0.05, (ms - last) / 1000) : 0.016; last = ms;
    const size = dot.dataset.aura ? 30 : rest; let to = { x: m.x, y: m.y, w: size, h: size, r: size / 2 };
    if (over?.isConnected && as !== 'caret') {
      const b = over.getBoundingClientRect(), pad = as === 'ring' ? 5 : 3, w = b.width + pad * 2, h = b.height + pad * 2, cx = b.x + b.width / 2, cy = b.y + b.height / 2;
      to = { x: cx + (m.x - cx) * 0.06, y: cy + (m.y - cy) * 0.06, w, h, r: Math.min(w / 2, h / 2, (parseFloat(getComputedStyle(over).borderTopLeftRadius) || 10) + pad) };
    } else if (as === 'caret') to = { ...to, w: 3, h: 30, r: 1.5 };
    else if (as) to = { ...to, w: 52, h: 52, r: 26 };
    const px = now.x, py = now.y, k = follow(dt, over ? 0.07 : 0.035), s = follow(dt, 0.075);
    now.x += (to.x - now.x) * k; now.y += (to.y - now.y) * k; for (const n of ['w', 'h', 'r']) now[n] += (to[n] - now[n]) * s;
    now.press += ((down ? 0.88 : 1) - now.press) * follow(dt, 0.05);
    // A press shakes it like jelly: wider then taller, until it is round again.
    now.wv += (-560 * now.wob - 11 * now.wv) * dt; now.wob += now.wv * dt; const wob = now.wob * Math.min(1, 52 / Math.max(now.w, now.h));
    // The drop: up to 60% longer along its way, thinner across.
    const vx = (now.x - px) / dt, vy = (now.y - py) / dt, v = Math.hypot(vx, vy); if (v > 40) now.turn = Math.atan2(vy, vx);
    now.stretch += ((as ? 0 : Math.min(0.6, v / 3200)) - now.stretch) * follow(dt, 0.06);
    drop.style.width = `${now.w}px`; drop.style.height = `${now.h}px`; drop.style.borderRadius = `${now.r}px`;
    drop.style.transform = `translate(${now.x - now.w / 2}px, ${now.y - now.h / 2}px) rotate(${now.turn}rad) scale(${now.press * (1 + now.stretch)}, ${now.press / (1 + now.stretch * 0.7)}) rotate(${-now.turn}rad) scale(${1 + wob}, ${1 - wob})`;
    const busy = over || Math.abs(to.x - now.x) + Math.abs(to.y - now.y) + Math.abs(to.w - now.w) + Math.abs(to.h - now.h) > 0.2 || now.stretch > 0.005 || Math.abs((down ? 0.88 : 1) - now.press) > 0.003 || Math.abs(now.wob) + Math.abs(now.wv) / 24 > 0.004;
    frame = busy ? requestAnimationFrame(tick) : 0;
  };
  const wake = () => { if (!frame) { last = 0; frame = requestAnimationFrame(tick); } };
  const hide = () => { on = false; root.classList.remove('dot'); dot.dataset.off = ''; };
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return hide();
    m.x = e.clientX; m.y = e.clientY;
    if (!on) { on = true; if (!dot.matches(':popover-open')) dot.showPopover(); now.x = m.x; now.y = m.y; root.classList.add('dot'); delete dot.dataset.off; }
    if (!down) look(); wake();
  }, { passive: true, capture: true });
  addEventListener('scroll', () => { if (on && !down) { look(); wake(); } }, { passive: true, capture: true });
  addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse') return hide(); down = true; wake();
    now.wv += 8;
    for (const late of [0, 130]) { const ring = document.createElement('i'); ring.style.left = `${e.clientX}px`; ring.style.top = `${e.clientY}px`; dot.append(ring); ring.animate([{ scale: 0.15, opacity: 0.8 }, { scale: 1, opacity: 0 }], { duration: 750, delay: late, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)' }).onfinish = () => ring.remove(); }
  }, { passive: true, capture: true });
  ['pointerup', 'pointercancel', 'dragend'].forEach(n => addEventListener(n, () => { if (down && on) now.wv -= 5; down = false; if (on) { look(); wake(); } }, { passive: true, capture: true }));
  root.addEventListener('pointerleave', hide);
  // A window that opens later lies above everything, so the drop is lifted over it again.
  const lift = new MutationObserver(() => { if (dot.matches(':popover-open')) { dot.hidePopover(); dot.showPopover(); } if (on) { look(); wake(); } });
  $$('dialog').forEach(d => lift.observe(d, { attributeFilter: ['open'] })); $('#menu').addEventListener('toggle', () => { if (dot.matches(':popover-open')) { dot.hidePopover(); dot.showPopover(); } });
}

/* Ao + aka = murasaki. One ball at a time drifts by; a press gives the drop its colour. Both colours together level the page; a reload brings it back.
   Scripted browsers (the checks) see it only when they ask with window.ORB. */
if (!navigator.webdriver || window.ORB) {
  const any = (a, b) => a + Math.random() * (b - a), wait = ms => new Promise(f => setTimeout(f, ms)), file = n => `assets/gojo/${n}`, sounds = {}, dot = $('#dot');
  const sound = n => sounds[n] ??= Object.assign(new Audio(file(`${n}.mp3`)), { preload: 'auto', volume: 0.28 }), play = n => sound(n).play().catch(() => {});
  const ball = (tag, cls, hue) => { const el = document.createElement(tag); el.className = cls; el.dataset.aura = hue; return el; };
  let held = '';
  const next = ms => setTimeout(float, window.ORB ?? ms);
  const float = () => {
    if (document.hidden || $('dialog[open]')) return next(3000);
    const hue = held ? { blue: 'red', red: 'blue' }[held] : Math.random() < 0.5 ? 'blue' : 'red', orb = ball('button', 'orb', hue), way = Math.random() < 0.5; orb.type = 'button'; orb.tabIndex = -1; orb.setAttribute('aria-hidden', 'true'); orb.append(document.createElement('i')); document.body.append(orb); sound(hue); if (held) { sound('purple'); css().catch(() => {}); }
    const size = orb.offsetWidth, path = [0, 1, 2, 3, 4].map(i => `translate(${(way ? i : 4 - i) / 4 * (innerWidth + size * 3) - size * 2}px, ${any(0.14, 0.76) * innerHeight}px)`);
    const trip = orb.animate(path.map(transform => ({ transform })), { duration: 15000, easing: 'linear' }); trip.onfinish = () => { orb.remove(); next(any(8000, 20000)); };
    orb.addEventListener('click', () => {
      const b = orb.getBoundingClientRect(), at = { x: b.x + b.width / 2, y: b.y + b.height / 2 }; trip.pause(); orb.disabled = true;
      if (held) { orb.remove(); return murasaki(held, hue, at); }
      held = hue; paint(); play(hue); dot.dataset.aura = hue;
      const mark = ball('span', 'orb', hue); mark.dataset.held = ''; mark.append(document.createElement('i')); document.body.append(mark);
      // Blue pulls in, red pushes away.
      orb.firstElementChild.animate(hue === 'blue' ? [{ scale: 1 }, { scale: 1.5, offset: 0.25 }, { scale: 0 }] : [{ scale: 1, opacity: 1 }, { scale: 0.6, offset: 0.25 }, { scale: 5, opacity: 0 }], { duration: 650, easing: 'cubic-bezier(0.3, 0, 0.2, 1)', fill: 'forwards' }).onfinish = () => orb.remove();
      next(any(4000, 8000));
    });
  };
  // The balls are drawn in 3D by the graphics card: turning plasma, a tilted ring, lightning and a shock wave.
  const FRAG = `#version 300 es
precision highp float; out vec4 color; uniform sampler2D N; uniform vec2 R; uniform float t, wave, streak; uniform vec4 A, B; uniform vec3 ca, da, cb, db;
float h(vec3 p){ p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
#define T(q) texelFetch(N, (q) & 255, 0).yx
float n(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); ivec2 q = ivec2(i.xy + vec2(37, 17) * i.z), o = ivec2(1, 0); vec2 g = mix(mix(T(q), T(q + o), f.x), mix(T(q + o.yx), T(q + o.xx), f.x), f.y); return mix(g.x, g.y, f.z); }
float fbm(vec3 p){ float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * n(p); p = p * 2.03 + 7.; a *= .5; } return s; }
void ball(vec2 u, vec4 b, vec3 hue, vec3 deep, inout vec4 o){
  if (b.z < .002) return; vec2 p = (u - b.xy) / b.z; float d = length(p), g = b.w; if (d > 3.4) return;
  vec3 lit = mix(hue, vec3(1), .62);
  // The ring lies on a tilted plane: its far half passes behind the ball, its near half in front.
  float s = sin(-.38), c = cos(-.38); vec2 q = vec2(c * p.x - s * p.y, (s * p.x + c * p.y) / .3); float r = length(q), a = atan(q.y, q.x);
  float band = smoothstep(1.2, 1.45, r) * smoothstep(2.7, 1.6, r), swirl = band > .01 ? fbm(vec3(cos(a + t * 2.2 - r * 1.6) * 3., sin(a + t * 2.2 - r * 1.6) * 3., r * 5.)) : 0.; vec3 ring = mix(hue, vec3(1), pow(swirl, 1.6)) * band * pow(swirl, 2.) * 5. * g; float near = step(q.y, 0.);
  float glow = exp(-max(d - 1., 0.) * 2.1) * .85 * smoothstep(3.4, 2.4, d), flame = d > .75 ? fbm(vec3(p / d * 2.6, d * 1.6 - t * 1.7)) : 0.; vec3 add = hue * glow * (.45 + flame) * smoothstep(1. - .012 / max(b.z, .05), 1., d);
  if (d > .85 && d < 2.6) for (int i = 0; i < 5; i++) { float f = float(i), k = floor(t * 9. + f * 3.7), at = h(vec3(k, f, 1.)) * 6.283, w = (n(vec3(d * 5., k, f)) - .5) * .8 + (n(vec3(d * 17., k, f + 9.)) - .5) * .25, e = abs(mod(atan(p.y, p.x) - at - w * (d - .6) + 3.1416, 6.2832) - 3.1416) * d; add += mix(lit, vec3(1), .6) * .012 / (e + .006) * smoothstep(2.6, .9, d) * smoothstep(.85, 1., d) * g * .55; }
  vec4 far = vec4(add + ring * (1. - near), clamp(glow * .5 + band * swirl * (1. - near) * g, 0., 1.)); o.rgb = o.rgb * (1. - far.a * .6) + far.rgb; o.a = max(o.a, far.a);
  float edge = smoothstep(1., 1. - .012 / max(b.z, .05), d);
  if (edge > 0.) { float z = sqrt(max(0., 1. - d * d)); vec3 v = vec3(p, z); float y = t * .9; v.xz = mat2(cos(y), -sin(y), sin(y), cos(y)) * v.xz; vec3 k = v * 2.3; float w = fbm(k + t * .35), m = fbm(k + w * 2.4 - t * .25), vein = pow(1. - abs(2. * n(k * 1.7 + m * 2.5) - 1.), 7.);
    vec3 col = mix(deep * .35, hue, smoothstep(.2, .75, m)) + lit * vein * 1.1 + lit * pow(1. - z, 2.6) * 1.5 + vec3(1) * pow(z, 5.) * (.25 + g * .75) + vec3(1) * pow(max(dot(vec3(p, z), normalize(vec3(-.45, .55, .7))), 0.), 34.) * .8; o = mix(o, vec4(col, 1.), edge); }
  o.rgb += ring * near; o.a = max(o.a, clamp(band * swirl * near * g * 1.4, 0., 1.)); }
void main(){ vec2 u = (gl_FragCoord.xy - .5 * R) / R.y; vec4 o = vec4(0); float d = length(u), a = atan(u.y, u.x);
  if (streak > 0.) { float l = pow(n(vec3(cos(a) * 26., sin(a) * 26., d * 2.5 + t * 7.)), 9.) * smoothstep(.12, .7, d) * streak; o += vec4(vec3(.8, .62, 1.) * l * 2.4, l); }
  ball(u, A, ca, da, o); ball(u, B, cb, db, o);
  if (wave > 0.) { float e = exp(-pow((d - wave) * 15., 2.)) * smoothstep(2.4, .4, wave); o += vec4(vec3(.93, .8, 1.) * e * 1.6, e); }
  color = clamp(o, 0., 1.); }`;
  let art; const paint = () => art ??= (() => {
    const cv = document.createElement('canvas'), g = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false }), rgb = { blue: [[0.1, 0.45, 1], [0.01, 0.1, 0.6]], red: [[1, 0.1, 0.16], [0.5, 0, 0.05]], purple: [[0.62, 0.16, 1], [0.2, 0.01, 0.55]] };
    if (!g) return { cv, draw() {} };
    // Some graphics cards need seconds for the program: it is built beside the page, and nothing asks for it before it is done.
    const p = g.createProgram(), beside = g.getExtension('KHR_parallel_shader_compile'); for (const [k, s] of [[g.VERTEX_SHADER, '#version 300 es\nin vec2 p; void main(){ gl_Position = vec4(p, 0, 1); }'], [g.FRAGMENT_SHADER, FRAG]]) { const x = g.createShader(k); g.shaderSource(x, s); g.compileShader(x); g.attachShader(p, x); } g.bindAttribLocation(p, 0, 'p'); g.linkProgram(p);
    let at = null, k = Math.min(1.5, devicePixelRatio, Math.sqrt(1.6e6 / innerWidth / innerHeight)), slow = 0, last = 0;
    const size = () => { cv.width = innerWidth * k; cv.height = innerHeight * k; g.viewport(0, 0, cv.width, cv.height); };
    const draw = (ms, balls, wave = 0, streak = 0) => {
      if (!at) return;
      // A slow graphics card gets fewer pixels, not fewer effects.
      slow = last && ms - last > 21 ? slow + 1 : 0; last = ms; if (slow > 3 && k > 0.4) { k *= 0.7; slow = 0; size(); }
      g.uniform2f(at.R, cv.width, cv.height); g.uniform1f(at.t, ms / 1000 % 100); g.uniform1f(at.wave, wave); g.uniform1f(at.streak, streak);
      [['A', 'ca', 'da'], ['B', 'cb', 'db']].forEach(([a, c, d], i) => { const [hue, x, y, r, power] = balls[i] ?? ['purple', 0, 0, 0, 0]; g.uniform4f(at[a], x, y, r, power); g.uniform3fv(at[c], rgb[hue][0]); g.uniform3fv(at[d], rgb[hue][1]); }); g.drawArrays(g.TRIANGLES, 0, 3);
    };
    const ready = () => {
      if (beside && !g.getProgramParameter(p, beside.COMPLETION_STATUS_KHR)) return setTimeout(ready, 60);
      g.useProgram(p); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
      const dots = new Uint8Array(65536 * 2); for (let i = 0; i < 65536; i++) dots[i * 2] = Math.random() * 256; for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) dots[(y * 256 + x) * 2 + 1] = dots[(((y - 17) & 255) * 256 + ((x - 37) & 255)) * 2];
      g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.texImage2D(g.TEXTURE_2D, 0, g.RG8, 256, 256, 0, g.RG, g.UNSIGNED_BYTE, dots); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
      at = Object.fromEntries(['R', 't', 'wave', 'streak', 'A', 'B', 'ca', 'da', 'cb', 'db'].map(n => [n, g.getUniformLocation(p, n)])); size(); draw(0, []); last = 0;
    };
    setTimeout(ready, 60); return { cv, draw };
  })();
  const run = (time, step) => new Promise(done => { const from = performance.now(), go = ms => { const p = Math.min(1, Math.max(0, ms - from) / time); step(p, ms); if (p < 1) requestAnimationFrame(go); else done(); }; requestAnimationFrame(go); });
  // One sharp picture of the real page as it stands on the screen. The page is copied once, so the break stays smooth.
  const inline = async src => { try { const b = await (await fetch(src)).blob(); return await new Promise(f => { const r = new FileReader(); r.onload = () => f(r.result); r.readAsDataURL(b); }); } catch { return ''; } };
  let sheet; const css = () => sheet ??= (async () => { const text = await (await fetch($('link[rel=stylesheet]').href)).text(), files = [...new Set([...text.matchAll(/url\((assets\/[^)]+)\)/g)].map(m => m[1]))], data = await Promise.all(files.map(inline)); return files.reduce((t, f, i) => t.replaceAll(`url(${f})`, `url(${data[i]})`), text); })();
  const photo = async (W, H, k) => {
    const main = $('main'), html = document.createElement('html'), body = document.createElement('body'), style = document.createElement('style'), hold = main.cloneNode(false), show = e => { const b = e.getBoundingClientRect(); return b.width && b.bottom > 0 && b.top < H && b.right > 0 && b.left < W; }, moving = new Set(document.getAnimations().map(a => a.effect?.target)), jobs = [];
    const copy = from => {
      const to = from.cloneNode(true), own = [from, ...from.querySelectorAll('*')];
      [to, ...to.querySelectorAll('*')].forEach((e, i) => {
        if (moving.has(own[i])) { const c = getComputedStyle(own[i]); for (const n of ['transform', 'translate', 'rotate', 'scale', 'opacity', 'color']) e.style[n] = c[n]; }
        if (own[i].matches('.photo > *, .card-face') && [own[i], own[i].parentElement].reduce((n, x) => n * new DOMMatrix(getComputedStyle(x).transform).m11, 1) < 0) e.style.visibility = 'hidden';
        if (e.tagName === 'IMG') { const src = own[i].currentSrc; e.removeAttribute('src'); e.removeAttribute('srcset'); e.removeAttribute('loading'); if (src && show(own[i])) jobs.push(inline(src).then(d => { if (d) e.src = d; })); }
      });
      to.querySelectorAll('script, canvas, video, iframe').forEach(e => e.remove()); return to;
    };
    html.className = root.className; html.lang = root.lang; body.className = 'snap'; body.append(hold);
    for (const s of $$('main section').filter(show)) { const b = s.getBoundingClientRect(); let e = copy(s); Object.assign(e.style, { position: 'absolute', margin: 0, left: `${b.left}px`, top: `${b.top}px`, width: `${b.width}px`, height: `${b.height}px` }); for (let up = s.parentElement; up !== main; up = up.parentElement) { const w = up.cloneNode(false); w.classList.add('shell-off'); w.append(e); e = w; } hold.append(e); }
    for (const e of $$('.bar, .count, .corner').filter(show)) body.append(copy(e));
    const icons = new Set([...body.querySelectorAll('use')].map(u => u.getAttribute('href'))), drawn = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); drawn.style.display = 'none'; icons.forEach(i => { const e = i && document.getElementById(i.slice(1)); if (e) drawn.append(e.cloneNode(true)); }); body.append(drawn);
    style.textContent = await css(); await Promise.all(jobs); html.append(style, body);
    const img = new Image(), url = URL.createObjectURL(new Blob([`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" data-theme="${root.dataset.theme}" style="font-size:${getComputedStyle(root).fontSize}"><foreignObject width="100%" height="100%">${new XMLSerializer().serializeToString(html)}</foreignObject></svg>`], { type: 'image/svg+xml' }));
    img.src = url; await img.decode(); return () => { const c = document.createElement('canvas'); c.width = W * k; c.height = H * k; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); return c; };
  };
  const PAD = 16;
  const shatter = (W, H, k, page) => {
    const many = W > 700 ? 60 : 32, cols = Math.max(3, Math.round(Math.sqrt(many * W / H))), rows = Math.max(3, Math.round(many / cols)), out = [], marks = $$('main :is(h1, h2, h3, p, img, .pill, .chip, .svc), .bar :is(a, button), .count').map(e => e.getBoundingClientRect()).filter(b => b.width && b.bottom > 0 && b.top < H), grid = Array.from({ length: rows + 1 }, (_, j) => Array.from({ length: cols + 1 }, (_, i) => [(i + (i && i < cols ? any(-0.36, 0.36) : 0)) * W / cols, (j + (j && j < rows ? any(-0.36, 0.36) : 0)) * H / rows]));
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const q = [grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]], x = Math.min(...q.map(v => v[0])), y = Math.min(...q.map(v => v[1])), w = Math.max(...q.map(v => v[0])) - x, h = Math.max(...q.map(v => v[1])) - y, el = document.createElement('canvas'), c = el.getContext('2d');
      el.className = 'shard'; el.width = (w + PAD * 2) * k; el.height = (h + PAD * 2) * k; Object.assign(el.style, { left: `${x - PAD}px`, top: `${y - PAD}px`, width: `${w + PAD * 2}px`, height: `${h + PAD * 2}px` });
      c.scale(k, k); c.translate(PAD - x, PAD - y); c.beginPath(); q.forEach(v => c.lineTo(...v)); c.closePath();
      // The shadow is painted into the piece: a filter on each moving piece would cost every frame.
      c.shadowColor = 'rgb(18 10 40 / 42%)'; c.shadowBlur = 11 * k; c.shadowOffsetY = 4 * k; c.fillStyle = ink().piece; c.fill(); c.shadowColor = 'transparent';
      c.save(); c.clip(); if (page) c.drawImage(page, x * k, y * k, w * k, h * k, x, y, w, h); c.restore(); c.strokeStyle = ink().edge; c.lineWidth = 1; c.stroke();
      // How much of the piece is words and pictures: full pieces end in front, empty ones behind them.
      const full = Math.min(1, marks.reduce((n, b) => n + Math.max(0, Math.min(b.right, x + w) - Math.max(b.left, x)) * Math.max(0, Math.min(b.bottom, y + h) - Math.max(b.top, y)), 0) / (w * h) * 1.6); el.style.zIndex = Math.round(full * 9); out.push({ el, x: x + w / 2 - W / 2, y: y + h / 2 - H / 2, w, h, full });
    }
    return out;
  };
  const LEVEL = 4600, IN = 0.1, OUT = 0.33, GONE = 0.6, FALL = 0.66;
  const murasaki = async (first, second, at) => {
    const box = Object.assign(document.createElement('div'), { id: 'void' }), W = innerWidth, H = innerHeight; if (box.showPopover) box.popover = 'manual'; document.body.append(box); box.showPopover?.();
    const clip = (n, loop) => Object.assign(document.createElement('video'), { src: file(n), muted: true, playsInline: true, loop, preload: 'auto' });
    const cut = (video, sign, words) => { const c = document.createElement('div'), b = document.createElement('b'), p = document.createElement('p'); c.className = 'cut'; b.lang = 'ja'; b.textContent = sign; p.textContent = words; c.append(video, b, p); return c; };
    const both = clip('both.mp4', true), flick = clip('flick.mp4', false), meme = clip('meme.mp4', true); [both, flick, meme].forEach(v => v.load());
    const rest = $$('body > :not(#void, #dot, script)'); rest.forEach(e => { e.inert = true; }); root.style.overflow = 'hidden'; dot.dataset.off = ''; $$('.orb').forEach(e => e.remove());
    // The two balls circle each other, closer and closer, while the second name is spoken.
    sounds[first]?.pause(); play(second); sound('purple'); const dark = box.animate([{ backgroundColor: 'transparent' }, { backgroundColor: 'rgb(5 1 12 / 82%)' }], { duration: 2000, fill: 'forwards' }), art = paint(), k = Math.min(2, Math.max(1.5, devicePixelRatio), Math.sqrt(6e6 / W / H)), shot = photo(W, H, k).catch(() => null); box.append(art.cv);
    const sx = (at.x - W / 2) / H, sy = (H / 2 - at.y) / H, start = Math.hypot(sx, sy), turn = Math.atan2(sy, sx), far = Math.min(0.34, W / H * 0.32), r = Math.min(0.095, W / H * 0.15);
    await run(2600, (p, ms) => { const d = (start + (far - start) * Math.min(1, p * 3)) * (1 - p ** 3), a = turn + p ** 2 * 17, z = i => 1 + 0.35 * Math.sin(a + i) * (1 - p); art.draw(ms, [[second, Math.cos(a) * d, Math.sin(a) * d, r * z(0), p], [first, -Math.cos(a) * d, -Math.sin(a) * d, r * z(3.14) * Math.min(1, p * 4), p]], 0, p ** 2); });
    play('purple'); const one = cut(both, '虚式', say('อาโอะ + อากะ', 'Ao + Aka')); box.append(one); both.play().catch(() => {});
    // The pieces are laid out behind the picture, so the break itself starts without a wait.
    const back = document.createElement('div'), front = document.createElement('div'); back.className = front.className = 'depth'; const began = performance.now(), page = (await shot)?.(); await wait(60); const pieces = shatter(W, H, k, page); pieces.forEach((s, i) => (i % 3 ? back : front).append(s.el)); art.cv.before(back); art.cv.after(front); await wait(Math.max(200, 1250 - performance.now() + began));
    const two = cut(flick, '茈', say('มุราซากิ', 'Murasaki')); one.replaceWith(two); flick.play().catch(() => {}); await wait(1050);
    rest.forEach(e => { e.style.display = 'none'; }); dark.cancel(); box.classList.add('deep'); two.animate([{ opacity: 1, scale: 1 }, { opacity: 0, scale: 1.5 }], { duration: 260, fill: 'forwards', easing: 'ease-in' }).onfinish = () => two.remove();
    pieces.forEach(s => s.el.animate(fly(s, W, H), { duration: LEVEL, fill: 'both' }));
    box.animate(Array.from({ length: 40 }, (_, i) => { const k = i > 3 && i < 26 ? 10 : 0; return { translate: `${any(-k, k)}px ${any(-k, k)}px` }; }), { duration: LEVEL * GONE });
    const flash = document.createElement('div'); flash.className = 'flash'; box.append(flash); flash.animate([{ opacity: 0, offset: 0 }, { opacity: 0, offset: GONE + 0.02 }, { opacity: 1, offset: FALL - 0.01 }, { opacity: 1, offset: FALL + 0.02 }, { opacity: 0, offset: 0.8 }, { opacity: 0, offset: 1 }], { duration: LEVEL, fill: 'both' });
    const big = Math.min(0.2, W / H * 0.32), ease = x => 1 - (1 - x) ** 3; let fallen = false;
    await run(LEVEL, (p, ms) => {
      const size = p < IN ? 0.012 + 0.06 * (p / IN) ** 3 : p < OUT ? 0.072 + (big - 0.072) * ease((p - IN) / (OUT - IN)) : p < GONE ? big * (1 + 0.22 * ((p - OUT) / (GONE - OUT)) ** 2 + 0.02 * Math.sin(ms / 28)) : p < FALL ? big * 1.22 * Math.max(0, 1 - ((p - GONE) / (FALL - GONE - 0.015)) ** 2) : 0;
      const boom = p > IN && p < 0.36 ? (p - IN) * 6 : p > FALL - 0.02 ? (p - FALL + 0.02) * 7 : 0; art.draw(ms, [['purple', 0, 0, size, Math.min(1, p / IN)]], boom, p > OUT && p < FALL ? 1.3 : p < IN ? p / IN : 0);
      if (p > FALL && !fallen) { fallen = true; box.classList.replace('deep', 'ruined'); ruin(box, meme); }
    });
    art.cv.remove();
  };
  // One piece: it cracks, flies at the visitor, is swallowed by the ball, then falls to the ground with its bit of the page face up.
  const fly = ({ x, y, w, full }, W, H) => {
    const spin = [any(-260, 260), any(-260, 260), any(-200, 200)], push = any(0.9, 1.7), ox = x * push + any(-60, 60), oy = y * push + any(-60, 60), oz = any(60, 640), a0 = Math.atan2(oy, ox), r0 = Math.hypot(ox, oy), row = full > 0.12 ? any(0.3, 1) : any(0, 0.45), gx = any(-0.54, 0.54) * W * (0.72 + row * 0.4), gy = H * (0.17 + row * 0.27), up = full > 0.12 && Math.random() < 0.75, size = (full > 0.12 ? 0.85 + row * 0.35 : 0.5) * Math.min(1.25, 230 / w), hit = any(FALL + 0.08, 0.95);
    const pose = (tx, ty, tz, rx, ry, rz, s) => `translate3d(${tx}px, ${ty}px, ${tz}px) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg) scale(${s})`, end = [up ? any(16, 42) : any(58, 72), up ? any(-20, 20) : 0, up ? any(-18, 18) : any(-32, 32)];
    const away = Array.from({ length: 9 }, (_, i) => { const f = (i + 1) / 9, a = a0 + f ** 1.4 * 4.4, r = r0 * (1 - f ** 1.7); return { offset: OUT + (GONE - OUT) * f, transform: pose(Math.cos(a) * r - x, Math.sin(a) * r - y, oz * (1 - f), spin[0] * (1 + f), spin[1] * (1 + f), spin[2] * (1 + f), Math.max(0.01, 1 - f ** 1.6)) }; });
    return [{ offset: 0, transform: pose(0, 0, 0, 0, 0, 0, 1) }, { offset: IN * 0.9, transform: pose(x * 0.035, y * 0.035, any(0, 50), any(-7, 7), any(-7, 7), any(-3, 3), 1), easing: 'cubic-bezier(0.1, 0.7, 0.3, 1)' }, { offset: OUT, transform: pose(ox - x, oy - y, oz, ...spin, 1) }, ...away,
      { offset: FALL, transform: pose(gx - x, -H * any(0.7, 1.3) - y, 0, end[0] + any(-240, 240), end[1] + any(-200, 200), end[2] + any(-160, 160), size), easing: 'cubic-bezier(0.45, 0, 0.9, 0.55)' }, { offset: hit, transform: pose(gx - x, gy - y, 0, ...end, size), easing: 'ease-out' }, { offset: Math.min(0.975, hit + 0.02), transform: pose(gx - x, gy - y - 14, 0, end[0] - 7, end[1], end[2] + 2, size), easing: 'ease-in' }, { offset: 1, transform: pose(gx - x, gy - y, 0, ...end, size) }];
  };
  const ruin = (box, meme) => {
    const r = document.createElement('div'), h = document.createElement('h2'), p = document.createElement('p'), b = document.createElement('button'); r.className = 'ruin'; r.setAttribute('role', 'alert');
    h.textContent = say('เว็บไซต์ถูกทำลายแล้ว', 'The website has been destroyed'); p.className = 'soft'; p.textContent = say('รีเฟรชหน้าเว็บเพื่อให้ทุกอย่างกลับมาเหมือนเดิม', 'Refresh the page to bring everything back.'); b.className = 'pill pill-ink'; b.type = 'button'; b.textContent = say('รีเฟรช', 'Refresh'); b.addEventListener('click', () => location.reload());
    r.append(meme, h, p, b); box.append(r); meme.play().catch(() => {}); r.animate([{ opacity: 0, translate: '0 1.5rem' }, { opacity: 1, translate: 'none' }], { duration: 900, delay: 900, fill: 'both', easing: 'ease-out' }); b.focus({ preventScroll: true });
    dot.dataset.aura = 'purple'; if (root.classList.contains('dot')) delete dot.dataset.off; if (dot.matches(':popover-open')) { dot.hidePopover(); dot.showPopover(); }
  };
  next(any(5000, 9000));
}
setLang(root.lang);
