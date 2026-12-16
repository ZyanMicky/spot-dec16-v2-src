// Plate engraving engine: seeded procedural scenes, rich themed
// backdrops, and the forger's slips (the differences themselves).
import { SHAPE_POOLS } from './chapters.js';

export function rng(seed) {
  let s = (seed * 2654435761 + 1013904223) >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
const INKS = ['#e8b34b', '#ef8fb5', '#7fd4c1', '#9db4ff', '#ff9d5c', '#a8d97a', '#c99df0', '#f2e3c6'];
export const ALTERATIONS = ['recolor', 'reshape', 'vanish', 'grow', 'sigil', 'flip', 'recolor', 'reshape'];

// Build one plate's item layout + its 8 slips. Deterministic per plate id,
// so the original and the forgery differ in exactly the slip positions.
export function buildPlate(plate) {
  const rand = rng(plate.id + 7);
  const pool = SHAPE_POOLS[plate.backdrop];
  const items = [];
  const cols = 6, rows = 4;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    items.push({
      x: 0.09 + c * 0.164 + (rand() - 0.5) * 0.03,
      y: 0.20 + r * 0.205 + (rand() - 0.5) * 0.035,
      s: 0.85 + rand() * 0.45,
      shape: pool[Math.floor(rand() * pool.length)],
      ink: INKS[Math.floor(rand() * INKS.length)],
      rot: (rand() - 0.5) * 0.35,
    });
  }
  // Pick 8 well-spread items to alter (greedy max-min distance).
  const chosen = [Math.floor(rand() * items.length)];
  while (chosen.length < plate.slips) {
    let best = -1, bestD = -1;
    items.forEach((it, i) => {
      if (chosen.includes(i)) return;
      const d = Math.min(...chosen.map(j => Math.hypot(it.x - items[j].x, it.y - items[j].y)));
      if (d > bestD) { bestD = d; best = i; }
    });
    chosen.push(best);
  }
  const slips = chosen.map((idx, k) => ({ idx, kind: ALTERATIONS[k % ALTERATIONS.length], x: items[idx].x, y: items[idx].y, r: 0.075 }));
  return { items, slips };
}

function starPath(g, x, y, r, points = 5, inner = 0.45) {
  g.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const rad = i % 2 ? r * inner : r, a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    i ? g.lineTo(px, py) : g.moveTo(px, py);
  }
  g.closePath();
}

// One engraved prop. `alt` applies the forger's alteration on the copy.
export function drawProp(g, it, x, y, u, alt) {
  let { shape, ink, s, rot } = it;
  if (alt === 'vanish') { // a faint smudge where the prop was rubbed out
    g.save(); g.globalAlpha = 0.16; g.fillStyle = '#f2e3c6';
    g.beginPath(); g.ellipse(x, y, u * 0.5, u * 0.34, 0.4, 0, 7); g.fill(); g.restore(); return;
  }
  if (alt === 'recolor') ink = INKS[(INKS.indexOf(ink) + 3) % INKS.length];
  if (alt === 'reshape') shape = { book: 'scroll', candle: 'lantern', key: 'compass', bottle: 'cup', scroll: 'book', moon: 'star', star: 'moon', cup: 'bottle', gear: 'compass', lantern: 'candle', flower: 'leaf', leaf: 'flower', ticket: 'scroll', shell: 'star', compass: 'gear', butterfly: 'flower' }[shape] || 'star';
  if (alt === 'grow') s *= 1.38;
  if (alt === 'flip') rot += Math.PI;
  const r = u * 0.52 * s;
  g.save(); g.translate(x, y); g.rotate(rot);
  g.fillStyle = 'rgba(0,0,0,0.35)';
  g.beginPath(); g.ellipse(0, r * 0.95, r * 0.85, r * 0.22, 0, 0, 7); g.fill();
  g.fillStyle = ink; g.strokeStyle = 'rgba(20,12,28,0.85)'; g.lineWidth = Math.max(1.4, u * 0.045); g.lineJoin = 'round';
  const F = () => { g.fill(); g.stroke(); };
  switch (shape) {
    case 'book': g.fillRect(-r * 0.62, -r * 0.85, r * 1.24, r * 1.7); g.strokeRect(-r * 0.62, -r * 0.85, r * 1.24, r * 1.7);
      g.fillStyle = '#f2e3c6'; g.fillRect(-r * 0.42, -r * 0.6, r * 0.84, r * 0.16); g.fillRect(-r * 0.42, -r * 0.28, r * 0.6, r * 0.13); break;
    case 'candle': g.fillStyle = '#f2e3c6'; g.fillRect(-r * 0.34, -r * 0.15, r * 0.68, r * 1.0); g.strokeRect(-r * 0.34, -r * 0.15, r * 0.68, r * 1.0);
      g.fillStyle = ink; g.beginPath(); g.ellipse(0, -r * 0.55, r * 0.3, r * 0.52, 0, 0, 7); F();
      g.fillStyle = '#fff3c4'; g.beginPath(); g.ellipse(0, -r * 0.48, r * 0.13, r * 0.28, 0, 0, 7); g.fill(); break;
    case 'lantern': g.beginPath(); g.ellipse(0, 0, r * 0.72, r * 0.92, 0, 0, 7); F();
      g.strokeStyle = 'rgba(20,12,28,0.6)'; for (const k of [-0.4, 0, 0.4]) { g.beginPath(); g.ellipse(0, 0, r * Math.abs(k || 0.14), r * 0.92, 0, 0, 7); g.stroke(); }
      g.fillStyle = '#fff3c4'; g.beginPath(); g.arc(0, 0, r * 0.3, 0, 7); g.fill(); break;
    case 'key': g.beginPath(); g.arc(-r * 0.42, -r * 0.42, r * 0.42, 0, 7); F();
      g.fillStyle = '#241733'; g.beginPath(); g.arc(-r * 0.42, -r * 0.42, r * 0.2, 0, 7); g.fill();
      g.strokeStyle = ink; g.lineWidth = r * 0.3; g.beginPath(); g.moveTo(-r * 0.15, -r * 0.15); g.lineTo(r * 0.8, r * 0.8); g.stroke();
      g.lineWidth = r * 0.22; g.beginPath(); g.moveTo(r * 0.45, r * 0.45); g.lineTo(r * 0.85, r * 0.3); g.moveTo(r * 0.68, r * 0.68); g.lineTo(r * 1.0, r * 0.55); g.stroke(); break;
    case 'bottle': g.beginPath(); g.moveTo(-r * 0.2, -r * 0.95); g.lineTo(r * 0.2, -r * 0.95); g.lineTo(r * 0.2, -r * 0.45);
      g.quadraticCurveTo(r * 0.68, -r * 0.1, r * 0.62, r * 0.5); g.lineTo(r * 0.62, r * 0.9); g.lineTo(-r * 0.62, r * 0.9);
      g.lineTo(-r * 0.62, r * 0.5); g.quadraticCurveTo(-r * 0.68, -r * 0.1, -r * 0.2, -r * 0.45); g.closePath(); F();
      g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillRect(-r * 0.42, -r * 0.05, r * 0.2, r * 0.75); break;
    case 'scroll': g.fillRect(-r * 0.85, -r * 0.55, r * 1.7, r * 1.1); g.strokeRect(-r * 0.85, -r * 0.55, r * 1.7, r * 1.1);
      g.fillStyle = '#f2e3c6'; g.fillRect(-r * 0.65, -r * 0.35, r * 1.3, r * 0.7);
      g.strokeStyle = ink; g.lineWidth = r * 0.1; for (const yy of [-0.18, 0.02, 0.22]) { g.beginPath(); g.moveTo(-r * 0.5, r * yy); g.lineTo(r * 0.5, r * yy); g.stroke(); } break;
    case 'moon': g.beginPath(); g.arc(0, 0, r * 0.88, Math.PI * 0.38, Math.PI * 1.62);
      g.arc(r * 0.52, 0, r * 0.72, Math.PI * 1.5, Math.PI * 0.5, true);
      g.closePath(); F();
      g.fillStyle = '#fff3c4'; starPath(g, r * 0.55, -r * 0.55, r * 0.3, 4, 0.35); g.fill(); break;
    case 'star': starPath(g, 0, 0, r * 0.95); F();
      g.fillStyle = '#fff3c4'; g.beginPath(); g.arc(0, 0, r * 0.2, 0, 7); g.fill(); break;
    case 'cup': g.beginPath(); g.moveTo(-r * 0.7, -r * 0.5); g.lineTo(r * 0.7, -r * 0.5); g.quadraticCurveTo(r * 0.62, r * 0.55, 0, r * 0.6);
      g.quadraticCurveTo(-r * 0.62, r * 0.55, -r * 0.7, -r * 0.5); g.closePath(); F();
      g.strokeStyle = ink; g.lineWidth = r * 0.18; g.beginPath(); g.arc(r * 0.82, -r * 0.05, r * 0.34, -1.2, 1.2); g.stroke();
      g.fillStyle = '#f2e3c6'; g.beginPath(); g.ellipse(0, -r * 0.5, r * 0.7, r * 0.16, 0, 0, 7); g.fill(); break;
    case 'gear': for (let i = 0; i < 8; i++) { g.save(); g.rotate(i * Math.PI / 4); g.fillRect(-r * 0.16, -r * 1.0, r * 0.32, r * 0.42); g.restore(); }
      g.beginPath(); g.arc(0, 0, r * 0.72, 0, 7); F();
      g.fillStyle = '#241733'; g.beginPath(); g.arc(0, 0, r * 0.32, 0, 7); g.fill(); break;
    case 'flower': for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3;
        g.beginPath(); g.ellipse(Math.cos(a) * r * 0.52, Math.sin(a) * r * 0.52, r * 0.42, r * 0.26, a, 0, 7); F(); }
      g.fillStyle = '#ffd97a'; g.beginPath(); g.arc(0, 0, r * 0.34, 0, 7); F(); break;
    case 'leaf': g.beginPath(); g.moveTo(0, -r * 0.95); g.quadraticCurveTo(r * 0.9, -r * 0.2, 0, r * 0.95);
      g.quadraticCurveTo(-r * 0.9, -r * 0.2, 0, -r * 0.95); F();
      g.strokeStyle = 'rgba(20,12,28,0.7)'; g.lineWidth = r * 0.09; g.beginPath(); g.moveTo(0, -r * 0.9); g.lineTo(0, r * 0.9); g.stroke(); break;
    case 'ticket': g.fillRect(-r * 0.95, -r * 0.5, r * 1.9, r * 1.0); g.strokeRect(-r * 0.95, -r * 0.5, r * 1.9, r * 1.0);
      g.fillStyle = '#f2e3c6'; g.fillRect(-r * 0.75, -r * 0.3, r * 0.95, r * 0.6);
      starPath(g, r * 0.55, 0, r * 0.3); g.fillStyle = '#241733'; g.fill(); break;
    case 'shell': for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.5;
        g.beginPath(); g.ellipse(Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.45 + r * 0.3, r * 0.34, r * 0.62, a + Math.PI / 2, 0, 7); F(); }
      g.beginPath(); g.arc(0, r * 0.62, r * 0.3, 0, 7); F(); break;
    case 'compass': g.beginPath(); g.arc(0, 0, r * 0.9, 0, 7); F();
      g.fillStyle = '#f2e3c6'; g.beginPath(); g.arc(0, 0, r * 0.72, 0, 7); g.fill();
      starPath(g, 0, 0, r * 0.62, 4, 0.22); g.fillStyle = ink; g.fill();
      g.fillStyle = '#b5533c'; g.beginPath(); g.moveTo(0, -r * 0.62); g.lineTo(r * 0.14, 0); g.lineTo(-r * 0.14, 0); g.closePath(); g.fill(); break;
    case 'butterfly': for (const m of [-1, 1]) {
        g.beginPath(); g.ellipse(m * r * 0.52, -r * 0.3, r * 0.55, r * 0.38, m * -0.6, 0, 7); F();
        g.beginPath(); g.ellipse(m * r * 0.45, r * 0.38, r * 0.42, r * 0.3, m * 0.6, 0, 7); F(); }
      g.fillStyle = '#241733'; g.beginPath(); g.ellipse(0, 0, r * 0.14, r * 0.75, 0, 0, 7); g.fill(); break;
    default: g.beginPath(); g.arc(0, 0, r * 0.8, 0, 7); F();
  }
  if (alt === 'sigil') { // the forger's own glyph, stamped over the prop
    g.fillStyle = '#ff5c7a'; starPath(g, r * 0.55, -r * 0.75, r * 0.42, 4, 0.3); g.fill(); g.stroke();
  }
  g.restore();
}

// Themed engraved backdrop behind the props.
export function drawBackdrop(g, plate, W, H) {
  const p = plate.palette, rand = rng(plate.id * 31 + 5);
  const grad = g.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, p.a); grad.addColorStop(1, p.b);
  g.fillStyle = grad; g.fillRect(0, 0, W, H);
  // stars / dust motes
  for (let i = 0; i < 90; i++) {
    g.globalAlpha = 0.25 + rand() * 0.65; g.fillStyle = rand() > 0.8 ? p.accent : '#f2e3c6';
    g.beginPath(); g.arc(rand() * W, rand() * H * 0.75, 0.8 + rand() * 1.7, 0, 7); g.fill();
  }
  g.globalAlpha = 1;
  // moon with halo
  const mx = W * 0.86, my = H * 0.14;
  const halo = g.createRadialGradient(mx, my, 4, mx, my, 90);
  halo.addColorStop(0, 'rgba(255,243,196,0.5)'); halo.addColorStop(1, 'rgba(255,243,196,0)');
  g.fillStyle = halo; g.fillRect(mx - 90, my - 90, 180, 180);
  g.fillStyle = '#f7ead0'; g.beginPath(); g.arc(mx, my, 26, 0, 7); g.fill();
  g.fillStyle = p.a; g.beginPath(); g.arc(mx + 12, my - 8, 22, 0, 7); g.fill();
  // distant skyline / shelves silhouette
  g.fillStyle = 'rgba(10,6,18,0.55)';
  const base = H * 0.94;
  if (plate.backdrop === 'shelves') {
    for (let row = 0; row < 4; row++) {
      const y = H * (0.13 + row * 0.205);
      g.fillRect(0, y + H * 0.135, W, 7);
      for (let x = 6; x < W - 14; x += 13 + rand() * 10) {
        g.globalAlpha = 0.5 + rand() * 0.5;
        g.fillStyle = INKS[Math.floor(rand() * INKS.length)];
        const bh = H * (0.075 + rand() * 0.05);
        g.fillRect(x, y + H * 0.135 - bh, 8 + rand() * 7, bh);
      }
      g.globalAlpha = 1; g.fillStyle = 'rgba(10,6,18,0.55)';
    }
  } else if (plate.backdrop === 'dome') {
    g.strokeStyle = 'rgba(242,227,198,0.35)'; g.lineWidth = 2;
    for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(W / 2, H * 0.98, W * (0.18 + i * 0.11), Math.PI, 2 * Math.PI); g.stroke(); }
    g.beginPath(); g.moveTo(W / 2, H * 0.98); g.lineTo(W * 0.78, H * 0.18); g.lineWidth = 13; g.strokeStyle = 'rgba(10,6,18,0.7)'; g.stroke();
    g.fillStyle = p.accent; g.beginPath(); g.arc(W * 0.78, H * 0.18, 13, 0, 7); g.fill();
  } else if (plate.backdrop === 'market' || plate.backdrop === 'garden') {
    for (let sIdx = 0; sIdx < 3; sIdx++) { // string lights
      g.strokeStyle = 'rgba(242,227,198,0.4)'; g.lineWidth = 1.6; g.beginPath();
      const y0 = H * (0.06 + sIdx * 0.09);
      g.moveTo(0, y0); g.quadraticCurveTo(W / 2, y0 + H * 0.13, W, y0); g.stroke();
      for (let i = 1; i < 14; i++) {
        const t = i / 14, x = t * W, y = y0 + Math.sin(t * Math.PI) * H * 0.065;
        g.fillStyle = INKS[i % INKS.length]; g.beginPath(); g.arc(x, y + 7, 5.5, 0, 7); g.fill();
        g.fillStyle = 'rgba(255,243,196,0.85)'; g.beginPath(); g.arc(x, y + 7, 2, 0, 7); g.fill();
      }
    }
    for (let x = 0; x < W; x += W / 5) { // stall roofs
      g.fillStyle = 'rgba(10,6,18,0.6)';
      g.beginPath(); g.moveTo(x, base); g.lineTo(x + W / 10, H * 0.72); g.lineTo(x + W / 5, base); g.closePath(); g.fill();
      g.fillStyle = p.accent2; g.globalAlpha = 0.75;
      g.beginPath(); g.moveTo(x, base); g.lineTo(x + W / 10, H * 0.72); g.lineTo(x + W / 5, base); g.lineTo(x + W / 5, base - 12); g.lineTo(x + W / 10, H * 0.72 + 12); g.lineTo(x, base - 12); g.closePath(); g.fill();
      g.globalAlpha = 1;
    }
  } else if (plate.backdrop === 'train') {
    g.fillStyle = 'rgba(10,6,18,0.75)'; g.fillRect(W * 0.04, H * 0.58, W * 0.92, H * 0.26);
    g.fillStyle = p.accent;
    for (let i = 0; i < 7; i++) { g.globalAlpha = 0.85; g.fillRect(W * (0.08 + i * 0.125), H * 0.63, W * 0.085, H * 0.13); }
    g.globalAlpha = 1; g.fillStyle = 'rgba(10,6,18,0.9)';
    for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(W * (0.12 + i * 0.15), H * 0.88, 17, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(242,227,198,0.5)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(0, H * 0.92); g.lineTo(W, H * 0.92); g.stroke();
    g.fillStyle = 'rgba(242,227,198,0.35)';
    for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(W * (0.14 + i * 0.05), H * (0.5 - i * 0.045), 12 + i * 6, 0, 7); g.fill(); }
  } else if (plate.backdrop === 'glasshouse') {
    g.strokeStyle = 'rgba(190,240,220,0.4)'; g.lineWidth = 2.4;
    for (let i = 0; i <= 6; i++) { g.beginPath(); g.moveTo(W * i / 6, H); g.quadraticCurveTo(W * i / 6, H * 0.1, W / 2, H * 0.04); g.stroke(); }
    for (let i = 1; i < 4; i++) { g.beginPath(); g.ellipse(W / 2, H * 1.02, W * i * 0.17, H * i * 0.3, 0, Math.PI, 2 * Math.PI); g.stroke(); }
    g.fillStyle = 'rgba(10,26,18,0.65)';
    for (let i = 0; i < 26; i++) { const x = rand() * W;
      g.beginPath(); g.ellipse(x, H * (0.86 + rand() * 0.12), 16 + rand() * 26, 30 + rand() * 44, (rand() - 0.5) * 0.8, 0, 7); g.fill(); }
  } else if (plate.backdrop === 'harbor') {
    g.fillStyle = 'rgba(10,6,18,0.7)';
    for (const [x, hgt] of [[0.16, 0.5], [0.42, 0.62], [0.68, 0.46]]) {
      g.beginPath(); g.moveTo(W * x, H * 0.78); g.lineTo(W * x, H * (0.78 - hgt)); g.lineTo(W * (x + 0.12), H * 0.78); g.closePath(); g.fill();
      g.fillStyle = 'rgba(242,227,198,0.45)';
      g.beginPath(); g.moveTo(W * x + 5, H * (0.78 - hgt) + 8); g.lineTo(W * x + 5, H * 0.76); g.lineTo(W * (x + 0.09), H * 0.76); g.closePath(); g.fill();
      g.fillStyle = 'rgba(10,6,18,0.7)';
    }
    g.strokeStyle = 'rgba(127,212,193,0.55)'; g.lineWidth = 2.4;
    for (let r = 0; r < 4; r++) { g.beginPath();
      for (let x = 0; x <= W; x += 8) { const y = H * (0.84 + r * 0.045) + Math.sin(x * 0.045 + r * 2) * 4; x ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.stroke(); }
  } else { // clocktower
    g.fillStyle = 'rgba(10,6,18,0.72)';
    g.fillRect(W * 0.4, H * 0.16, W * 0.2, H * 0.8);
    g.beginPath(); g.moveTo(W * 0.37, H * 0.17); g.lineTo(W * 0.5, H * 0.02); g.lineTo(W * 0.63, H * 0.17); g.closePath(); g.fill();
    g.fillStyle = '#f7ead0'; g.beginPath(); g.arc(W * 0.5, H * 0.3, W * 0.062, 0, 7); g.fill();
    g.strokeStyle = '#241733'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(W * 0.5, H * 0.3); g.lineTo(W * 0.5, H * 0.3 - W * 0.045); g.moveTo(W * 0.5, H * 0.3); g.lineTo(W * 0.5 + W * 0.04, H * 0.3 + 8); g.stroke();
    g.fillStyle = p.accent;
    for (let i = 0; i < 5; i++) g.fillRect(W * 0.47, H * (0.44 + i * 0.1), W * 0.06, H * 0.055);
    for (let x = 0; x < W; x += W / 7) { g.fillStyle = 'rgba(10,6,18,0.55)'; const hgt = H * (0.2 + rand() * 0.22); g.fillRect(x + 4, base - hgt, W / 7 - 8, hgt); }
  }
  // ground wash + vignette
  const wash = g.createLinearGradient(0, H * 0.72, 0, H);
  wash.addColorStop(0, 'rgba(0,0,0,0)'); wash.addColorStop(1, p.ground);
  g.globalAlpha = 0.85; g.fillStyle = wash; g.fillRect(0, H * 0.72, W, H * 0.28); g.globalAlpha = 1;
  const vig = g.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, W * 0.72);
  vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(5,2,10,0.5)');
  g.fillStyle = vig; g.fillRect(0, 0, W, H);
}

// Render a full plate (original or forgery) onto an offscreen canvas.
export function renderPlate(plate, built, forgery) {
  const W = 560, H = 430;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  drawBackdrop(g, plate, W, H);
  // engraved filler motifs between the props — identical on both plates,
  // so the eye must work: tiny stars, rings, coins and hatch ticks.
  const frand = rng(plate.id * 97 + 13);
  for (let i = 0; i < 56; i++) {
    const x = 24 + frand() * (W - 48), y = 24 + frand() * (H - 64);
    g.globalAlpha = 0.35 + frand() * 0.4;
    g.fillStyle = frand() > 0.5 ? plate.palette.accent : '#f2e3c6';
    const kind = i % 4;
    if (kind === 0) { starPath(g, x, y, 5 + frand() * 4, 4, 0.35); g.fill(); }
    else if (kind === 1) { g.strokeStyle = g.fillStyle; g.lineWidth = 1.6; g.beginPath(); g.arc(x, y, 4 + frand() * 4, 0, 7); g.stroke(); }
    else if (kind === 2) { g.beginPath(); g.arc(x, y, 2.4 + frand() * 2, 0, 7); g.fill(); }
    else { g.save(); g.translate(x, y); g.rotate(frand() * 3); g.fillRect(-6, -1, 12, 2); g.restore(); }
  }
  g.globalAlpha = 1;
  const slipByIdx = new Map(built.slips.map(s => [s.idx, s.kind]));
  built.items.forEach((it, i) => {
    const alt = forgery ? slipByIdx.get(i) : undefined;
    drawProp(g, it, it.x * W, it.y * H, 54, alt);
  });
  // engraved plate frame
  g.strokeStyle = 'rgba(242,227,198,0.75)'; g.lineWidth = 3; g.strokeRect(7, 7, W - 14, H - 14);
  g.strokeStyle = 'rgba(232,179,75,0.55)'; g.lineWidth = 1.4; g.strokeRect(14, 14, W - 28, H - 28);
  for (const [cx, cy] of [[7, 7], [W - 7, 7], [7, H - 7], [W - 7, H - 7]]) {
    g.fillStyle = '#e8b34b'; starPath(g, cx, cy, 8, 4, 0.35); g.fill();
  }
  // engraved caption ribbon along the plate's foot
  g.fillStyle = 'rgba(18,11,30,0.82)';
  g.beginPath(); g.roundRect(W / 2 - 168, H - 34, 336, 24, 8); g.fill();
  g.strokeStyle = 'rgba(232,179,75,0.6)'; g.lineWidth = 1.2; g.stroke();
  g.font = 'italic 14px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#f2e3c6';
  g.fillText(`${plate.name} · ${forgery ? 'as found at dawn' : 'as engraved'}`, W / 2, H - 21);
  return cv;
}
export { starPath };
