// 1. The lines and icons start near the middle and open to the left and right as the head passes.
// 2. The head turns and looks at the cursor, blinks, and smiles when you hover over it.
const face = document.getElementById('face');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const rows = [...document.querySelectorAll('[data-flow]')].map((el) => ({
  el, x: 0, side: el.matches(':nth-child(odd)') ? -1 : 1,
}));

// How far a row must move so it follows the round shape of the head.
function flow() {
  const head = face.getBoundingClientRect();
  const middle = head.top + head.height / 2;
  const width = head.width / 2 + (innerWidth > 900 ? 22 : 4);
  const height = head.height / 2 + 40;
  for (const row of rows) {
    const box = row.el.getBoundingClientRect();
    const gap = Math.max(box.top - middle, middle - box.bottom, 0) + Math.min(box.height, 60) / 2;
    const target = gap < height ? row.side * width * Math.sqrt(1 - (gap / height) ** 2) : 0;
    row.x += (target - row.x) * (still ? 1 : 0.2);
    row.el.style.setProperty('--push', `${row.x.toFixed(1)}px`);
  }
}

// The head is one picture. This shader bends it: all positions are on a 1320 x 1320 grid.
const shader = `#version 300 es
precision highp float;
uniform sampler2D photo; uniform vec2 turn, gaze; uniform float blink, smile, brows;
in vec2 at; out vec4 color;
float bump(vec2 p, vec2 c, vec2 r) { vec2 d = (p - c) / r; return exp(-dot(d, d)); }
void eye(inout vec2 p, vec2 c) {
  vec2 d = p - c;
  float open = 1. - (d.x / 82.) * (d.x / 82.);
  if (open <= 0. || d.y < -66. || d.y > 50.) return;
  float top = -21. * open, low = 20. * open + 3., lid = mix(top, low, blink);
  if (blink > .01 && d.y < lid) { p.y = c.y - 66. + (d.y + 66.) * (top + 66.) / (lid + 66.); return; }
  float near = (1. - smoothstep(.36, 1., abs(d.x) / 82.)) * (1. - smoothstep(.75, 1.25, abs(d.y) / 24.));
  p -= gaze * vec2(19., 4.) * near;
}
void main() {
  vec2 p = at * 1320.;
  vec2 d = (p - vec2(690., 690.)) / vec2(600., 660.);
  p -= turn * vec2(20., 14.) * max(0., 1. - dot(d, d));   // a hint of depth, too small to stretch the face
  p.y += 13. * brows * (bump(p, vec2(530., 580.), vec2(150., 60.)) + bump(p, vec2(890., 588.), vec2(150., 60.)));
  float l = bump(p, vec2(575., 985.), vec2(95., 80.)), r = bump(p, vec2(860., 985.), vec2(95., 80.));
  p += smile * vec2(9. * (l - r), 20. * (l + r));
  float wide = .16 * brows;
  vec2 a = vec2(547., 677.), b = vec2(862., 689.);
  p.y -= wide * ((p.y - a.y) * bump(p, a, vec2(95., 42.)) + (p.y - b.y) * bump(p, b, vec2(95., 42.)));
  eye(p, a); eye(p, b);
  color = texture(photo, p / 1320.);
}`;

function startHead() {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false });
  if (!gl) return () => {};
  const program = gl.createProgram();
  const corners = `#version 300 es
  out vec2 at; void main() { at = vec2(gl_VertexID & 1, gl_VertexID >> 1); gl_Position = vec4(at.x * 2. - 1., 1. - at.y * 2., 0, 1); }`;
  for (const [type, code] of [[gl.VERTEX_SHADER, corners], [gl.FRAGMENT_SHADER, shader]]) {
    const part = gl.createShader(type);
    gl.shaderSource(part, code); gl.compileShader(part); gl.attachShader(program, part);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return () => {};
  gl.useProgram(program);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, face.querySelector('img'));
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
  const set = (name, ...v) => gl[`uniform${v.length}f`](gl.getUniformLocation(program, name), ...v);
  canvas.width = canvas.height = Math.round(face.offsetWidth * Math.min(devicePixelRatio, 2) * 1.25);
  gl.viewport(0, 0, canvas.width, canvas.height);
  face.append(canvas);

  const now = { x: 0, y: 0, gx: 0, gy: 0, smile: 0, brows: 0 };
  let cursor = null, lastMove = -1e4, hover = false, surprise = 0, nextBlink = 1500, speed = 0, lastScroll = scrollY;
  const clamp = (n) => Math.max(-1, Math.min(1, n));
  addEventListener('pointermove', (e) => { cursor = e; lastMove = performance.now(); }, { passive: true });
  face.addEventListener('pointerenter', () => { hover = true; });
  face.addEventListener('pointerleave', () => { hover = false; });
  face.addEventListener('pointerdown', () => { surprise = performance.now() + 900; nextBlink = surprise; });

  return (time) => {
    const box = face.getBoundingClientRect();
    if (box.bottom < 0) return;
    speed += (scrollY - lastScroll - speed) * 0.2; lastScroll = scrollY;
    let x = Math.sin(time / 1900) * 0.5, y = Math.sin(time / 2700) * 0.25;   // no cursor: look around slowly
    if (cursor && time - lastMove < 4000) {
      x = clamp((cursor.clientX - box.left - box.width / 2) / (innerWidth * 0.32));
      y = clamp((cursor.clientY - box.top - box.height / 2) / (innerHeight * 0.4));
    }
    y = clamp(y + speed / 14);                                               // follow the scroll
    const ease = (key, to, rate) => { now[key] += (to - now[key]) * rate; };
    ease('gx', x, 0.22); ease('gy', y, 0.22); ease('x', x, 0.09); ease('y', y, 0.09);
    ease('smile', hover ? 1 : Math.min(0.5, Math.abs(speed) / 20), 0.12);
    ease('brows', time < surprise ? 1 : 0, 0.2);
    if (time > nextBlink + 260) nextBlink = time + 1800 + Math.random() * 3200;
    const blink = time > nextBlink ? Math.sin(Math.PI * Math.min(1, (time - nextBlink) / 240)) : 0;
    set('turn', now.x, now.y); set('gaze', now.gx, now.gy);
    set('blink', blink); set('smile', now.smile); set('brows', now.brows);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    canvas.style.transform = `perspective(700px) translate(${now.x * 9}px, ${now.y * 6}px) rotateY(${now.x * 13}deg) rotateX(${now.y * -9}deg) rotate(${now.x * 2.5}deg)`;
    face.classList.add('on');
  };
}

if (still) {
  addEventListener('scroll', flow, { passive: true });
  flow();
} else {
  face.querySelector('img').decode().then(() => {
    const drawHead = startHead();
    requestAnimationFrame(function frame(time) { flow(); drawHead(time); requestAnimationFrame(frame); });
  });
}
