// The Night Archivist — someone rewrote the plates before dawn.
// 24 plates · 192 forger's slips · 4 chapters · 4 suspects to accuse.
// Find every slip, collect the clue glyphs, name the forger before dawn.
import { PLATES, CHAPTERS, SUSPECTS, FORGER } from './chapters.js';
import { buildPlate, renderPlate, starPath } from './plates.js';
import { sfx, toggleSound, soundOn } from './audio.js';

const cv = document.getElementById('game');
const g = cv.getContext('2d');
const W = 1280, H = 800;
const SERIF = 'Georgia, "Times New Roman", serif';
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const save = JSON.parse(localStorage.getItem('night-archivist') || '{"unlocked":1,"stars":{},"clues":[],"accused":null}');
const persist = () => localStorage.setItem('night-archivist', JSON.stringify(save));

const S = {
  screen: 'cover', plateId: 0, mode: 'candle', found: new Set(), hints: 3,
  candle: 1, streak: 0, bestStreak: 0, wrong: 0, startedAt: 0, elapsed: 0,
  lens: false, mouse: { x: -99, y: -99 }, hintAt: null, flash: null,
  message: '', built: null, origCv: null, forgCv: null, lastTick: performance.now(),
  accuseResult: null, galleryPage: 0,
};
let buttons = [];
const LEFT = { x: 46, y: 168, w: 560, h: 430 };
const RIGHT = { x: 674, y: 168, w: 560, h: 430 };

function loadPlate(id) {
  S.plateId = id; S.found = new Set(); S.hints = 3; S.wrong = 0; S.streak = 0;
  S.candle = 1; S.elapsed = 0; S.startedAt = performance.now(); S.hintAt = null; S.flash = null;
  const plate = PLATES[id];
  S.built = buildPlate(plate);
  S.origCv = renderPlate(plate, S.built, false);
  S.forgCv = renderPlate(plate, S.built, true);
  S.message = plate.chapterLine;
}
function remaining() { return PLATES[S.plateId].slips - S.found.size; }
function clueCount(owner) { return save.clues.filter(id => PLATES[id].clueOwner === owner).length; }

function completePlate() {
  const id = S.plateId;
  const stars = S.wrong === 0 && S.hints === 3 ? 3 : S.wrong <= 3 ? 2 : 1;
  save.stars[id] = Math.max(save.stars[id] || 0, stars);
  if (!save.clues.includes(id)) save.clues.push(id);
  save.unlocked = Math.max(save.unlocked, Math.min(24, id + 2));
  persist(); sfx.win();
  S.screen = id === 23 ? 'accuse' : 'done';
}
function clickPlate(rect, mx, my) {
  const nx = (mx - rect.x) / rect.w, ny = (my - rect.y) / rect.h;
  const slip = S.built.slips.find((s, i) => !S.found.has(i) && Math.hypot(s.x - nx, (s.y - ny) * (rect.h / rect.w)) < s.r);
  if (slip) {
    S.found.add(S.built.slips.indexOf(slip));
    S.streak++; S.bestStreak = Math.max(S.bestStreak, S.streak);
    S.flash = { x: slip.x, y: slip.y, t: performance.now(), ok: true };
    S.message = remaining() ? `A slip! ${remaining()} still hide in the plate.` : 'Every slip found — the plate confesses its clue.';
    sfx.found();
    if (!remaining()) setTimeout(completePlate, 650);
  } else {
    S.wrong++; S.streak = 0;
    S.flash = { x: nx, y: ny, t: performance.now(), ok: false };
    if (S.mode === 'candle') { S.candle = Math.max(0, S.candle - 0.07); S.message = 'No — the candle gutters. Wrong ink burns time.'; }
    else S.message = 'That ink is honest. Look again.';
    sfx.wrong();
  }
}
function useHint() {
  if (S.hints <= 0 || !remaining()) return;
  S.hints--;
  const i = S.built.slips.findIndex((s, k) => !S.found.has(k));
  S.hintAt = { ...S.built.slips[i], until: performance.now() + 2600 };
  S.message = 'The archivist taps the margin: look here.';
  sfx.hint();
}

// ---------- drawing helpers ----------
function text(str, x, y, size, color = '#f2e3c6', align = 'center', italic = false, weight = '') {
  g.font = `${italic ? 'italic ' : ''}${weight} ${size}px ${SERIF}`;
  g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = color;
  g.fillText(str, x, y);
}
function panel(x, y, w, h, fill = 'rgba(24,16,38,0.88)') {
  g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, 14); g.fill();
  g.strokeStyle = 'rgba(232,179,75,0.55)'; g.lineWidth = 1.6; g.stroke();
}
function button(id, x, y, w, h, label, sub = '', accent = '#e8b34b') {
  const hover = S.mouse.x >= x && S.mouse.x <= x + w && S.mouse.y >= y && S.mouse.y <= y + h;
  g.fillStyle = hover ? 'rgba(74,50,96,0.95)' : 'rgba(38,26,56,0.92)';
  g.beginPath(); g.roundRect(x, y, w, h, 11); g.fill();
  g.strokeStyle = accent; g.lineWidth = hover ? 2.6 : 1.6; g.stroke();
  text(label, x + w / 2, y + h / 2 - (sub ? 11 : 0), 21, '#f7ead0', 'center', false, 'bold');
  if (sub) text(sub, x + w / 2, y + h / 2 + 16, 14.5, '#cbb8e8', 'center', true);
  buttons.push({ id, x, y, w, h });
}
function backdrop() {
  const grad = g.createRadialGradient(W / 2, 300, 80, W / 2, 420, 900);
  grad.addColorStop(0, '#33204a'); grad.addColorStop(0.55, '#1d1330'); grad.addColorStop(1, '#0f0a1a');
  g.fillStyle = grad; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 130; i++) {
    const x = (i * 173.3) % W, y = (i * 97.7) % H;
    g.globalAlpha = 0.18 + ((i * 37) % 10) / 16; g.fillStyle = '#f2e3c6';
    g.beginPath(); g.arc(x, y, 1.3, 0, 7); g.fill();
  }
  g.globalAlpha = 1;
}
function drawPlatePair(foundOverride, labels = true) {
  const found = foundOverride || S.found;
  for (const [rect, img, label] of [[LEFT, S.origCv, 'THE PLATE AS ENGRAVED'], [RIGHT, S.forgCv, 'THE PLATE AT DAWN — FORGED']]) {
    g.save();
    g.shadowColor = 'rgba(0,0,0,0.65)'; g.shadowBlur = 26; g.shadowOffsetY = 10;
    g.drawImage(img, rect.x, rect.y, rect.w, rect.h);
    g.restore();
    if (labels) text(label, rect.x + rect.w / 2, rect.y - 20, 16, '#e8b34b', 'center', false, 'bold');
    // found markers on both plates
    S.built.slips.forEach((s, i) => {
      if (!found.has(i)) return;
      const x = rect.x + s.x * rect.w, y = rect.y + s.y * rect.h;
      g.strokeStyle = '#ffd97a'; g.lineWidth = 3.4;
      g.beginPath(); g.arc(x, y, 30, 0, 7); g.stroke();
      g.strokeStyle = 'rgba(255,92,122,0.9)'; g.lineWidth = 1.8;
      g.beginPath(); g.arc(x, y, 36, 0, 7); g.stroke();
      g.fillStyle = '#ffd97a'; starPath(g, x + 26, y - 26, 9, 4, 0.35); g.fill();
    });
  }
  // centre spine with clue glyphs
  g.fillStyle = 'rgba(24,16,38,0.9)';
  g.beginPath(); g.roundRect(618, 168, 44, 430, 12); g.fill();
  g.strokeStyle = 'rgba(232,179,75,0.5)'; g.stroke();
  SUSPECTS.forEach((sus, i) => {
    text(sus.glyph, 640, 228 + i * 92, 30, clueCount(i) ? sus.hue : 'rgba(203,184,232,0.35)');
    text(`×${clueCount(i)}`, 640, 258 + i * 92, 15, '#cbb8e8');
  });
  if (S.hintAt && performance.now() < S.hintAt.until) {
    const pulse = 34 + Math.sin(performance.now() / 140) * 8;
    for (const rect of [LEFT, RIGHT]) {
      g.strokeStyle = '#7fd4c1'; g.lineWidth = 3; g.setLineDash([8, 7]);
      g.beginPath(); g.arc(rect.x + S.hintAt.x * rect.w, rect.y + S.hintAt.y * rect.h, pulse, 0, 7); g.stroke();
      g.setLineDash([]);
    }
  }
  if (S.flash && performance.now() - S.flash.t < 700) {
    for (const rect of [LEFT, RIGHT]) {
      g.strokeStyle = S.flash.ok ? '#a8d97a' : '#ff5c7a'; g.lineWidth = 4;
      const x = rect.x + S.flash.x * rect.w, y = rect.y + S.flash.y * rect.h;
      g.beginPath(); g.arc(x, y, 20 + (performance.now() - S.flash.t) / 18, 0, 7); g.stroke();
    }
  }
  if (S.lens && S.screen === 'play') drawLens();
}
function drawLens() {
  const { x, y } = S.mouse;
  const rect = x >= LEFT.x && x <= LEFT.x + LEFT.w && y >= LEFT.y && y <= LEFT.y + LEFT.h ? LEFT
    : x >= RIGHT.x && x <= RIGHT.x + RIGHT.w && y >= RIGHT.y && y <= RIGHT.y + RIGHT.h ? RIGHT : null;
  if (!rect) return;
  const img = rect === LEFT ? S.origCv : S.forgCv;
  const R = 104, zoom = 2.1;
  const sx = (x - rect.x) / rect.w * img.width, sy = (y - rect.y) / rect.h * img.height;
  g.save();
  g.beginPath(); g.arc(x, y, R, 0, 7); g.clip();
  g.drawImage(img, sx - R / zoom, sy - R / zoom, (R * 2) / zoom, (R * 2) / zoom, x - R, y - R, R * 2, R * 2);
  // markers inside lens
  S.built.slips.forEach((s, i) => {
    if (!S.found.has(i)) return;
    const lx = x + (s.x * rect.w - (x - rect.x)) * zoom, ly = y + (s.y * rect.h - (y - rect.y)) * zoom;
    g.strokeStyle = '#ffd97a'; g.lineWidth = 3.4;
    g.beginPath(); g.arc(lx, ly, 30 * zoom, 0, 7); g.stroke();
  });
  g.restore();
  g.strokeStyle = '#e8b34b'; g.lineWidth = 5;
  g.beginPath(); g.arc(x, y, R, 0, 7); g.stroke();
  g.strokeStyle = '#8a5a2b'; g.lineWidth = 11; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x + R * 0.72, y + R * 0.72); g.lineTo(x + R * 1.25, y + R * 1.25); g.stroke();
  text('2.1×', x, y - R - 18, 19, '#ffd97a', 'center', false, 'bold');
}
function candleHud(x, y) {
  // a real shrinking candle: wax, flame, melt pool
  const hgt = 14 + S.candle * 74;
  g.fillStyle = '#f2e3c6'; g.beginPath(); g.roundRect(x - 13, y + (88 - hgt), 26, hgt, 5); g.fill();
  g.strokeStyle = 'rgba(138,90,43,0.8)'; g.lineWidth = 1.6; g.stroke();
  const fy = y + (88 - hgt) - 16 + Math.sin(performance.now() / 90) * 2;
  const halo = g.createRadialGradient(x, fy, 2, x, fy, 52);
  halo.addColorStop(0, 'rgba(255,190,90,0.75)'); halo.addColorStop(1, 'rgba(255,190,90,0)');
  g.fillStyle = halo; g.fillRect(x - 52, fy - 52, 104, 104);
  g.fillStyle = '#ff9d5c'; g.beginPath(); g.ellipse(x, fy, 9, 17, 0, 0, 7); g.fill();
  g.fillStyle = '#fff3c4'; g.beginPath(); g.ellipse(x, fy + 4, 4.5, 9, 0, 0, 7); g.fill();
  text(S.mode === 'candle' ? `${Math.ceil(S.candle * 180)}s of candle` : 'zen — no candle', x, y + 108, 15, '#cbb8e8', 'center', true);
}

// ---------- screens ----------
function drawCover() {
  backdrop();
  text('✦  THE ARCHIVE OF ENGRAVED PLATES  ✦', W / 2, 40, 16, '#e8b34b', 'center', false, 'bold');
  text('The Night Archivist', W / 2, 92, 66, '#f7ead0', 'center', false, 'bold');
  text('someone rewrote the plates before dawn — 5 slips still hide below', W / 2, 140, 24, '#ef8fb5', 'center', true);
  // preview pair, mid-investigation
  drawPlatePair(new Set([0, 2, 4]), false);
  panel(240, 622, 800, 58);
  text('24 plates · 192 forger’s slips · 4 chapters · 4 suspects — collect the clue glyphs and accuse the forger', W / 2, 651, 20, '#f2e3c6');
  button('play-candle', 330, 694, 290, 62, '🕯  Begin by Candlelight', 'wrong ink burns the candle');
  button('play-zen', 660, 694, 290, 62, '☾  Begin in Zen', 'no timer, pure looking');
}
function drawPlay() {
  backdrop();
  const plate = PLATES[S.plateId];
  text(plate.chapterTitle.toUpperCase(), 46, 40, 16, '#e8b34b', 'left', false, 'bold');
  text(plate.name, 46, 74, 34, '#f7ead0', 'left', false, 'bold');
  text(S.message, 46, 112, 19, '#cbb8e8', 'left', true);
  // counter medallion — the heart of the HUD
  panel(508, 22, 264, 104);
  text(`${S.found.size} / ${plate.slips} slips found`, W / 2, 58, 30, '#ffd97a', 'center', false, 'bold');
  text(remaining() ? `${remaining()} still hide in the plate` : 'plate cleared!', W / 2, 94, 18, '#ef8fb5', 'center', true);
  for (let i = 0; i < plate.slips; i++) {
    g.fillStyle = i < S.found.size ? '#ffd97a' : 'rgba(203,184,232,0.3)';
    starPath(g, 566 + i * 21, 116, 7, 4, 0.35); g.fill();
  }
  candleHud(1170, 14);
  text(`streak ${S.streak} · best ${S.bestStreak}`, 1052, 52, 17, '#cbb8e8', 'right', true);
  text(`clues ${save.clues.length}/24`, 1052, 80, 17, '#cbb8e8', 'right', true);
  drawPlatePair();
  button('hint', 46, 626, 220, 58, `✦ Hint  (${S.hints} left)`, 'H');
  button('lens', 282, 626, 220, 58, S.lens ? '🔍 Lens ON 2.1×' : '🔍 Lens 2.1×', 'Z — hover a plate');
  button('gallery', 518, 626, 220, 58, '▦ Plate Gallery', 'G');
  button('mode', 754, 626, 220, 58, S.mode === 'candle' ? '🕯 Candle mode' : '☾ Zen mode', 'tap to switch');
  button('cover', 990, 626, 244, 58, '← Archive Door', 'progress is saved');
  text('Click either plate where the ink lies.  Keys: H hint · Z lens · G gallery · M sound · ←/→ plates', W / 2, 724, 17, '#9a86bd', 'center', true);
  text(`Plate ${S.plateId + 1} of 24 · ${CHAPTERS[plate.chapter].title} · sound ${soundOn ? 'on' : 'off'} (M)`, W / 2, 756, 16, '#77649c');
}
function drawDone() {
  drawPlay();
  g.fillStyle = 'rgba(10,6,18,0.72)'; g.fillRect(0, 0, W, H);
  panel(340, 210, 600, 380);
  const plate = PLATES[S.plateId];
  text('The plate confesses.', W / 2, 272, 42, '#f7ead0', 'center', false, 'bold');
  const stars = save.stars[S.plateId] || 1;
  for (let i = 0; i < 3; i++) {
    g.fillStyle = i < stars ? '#ffd97a' : 'rgba(203,184,232,0.3)';
    starPath(g, W / 2 - 52 + i * 52, 330, 24); g.fill();
  }
  text(`Clue recovered:  ${plate.clue}   — the mark of ${SUSPECTS[plate.clueOwner].name}, ${SUSPECTS[plate.clueOwner].role}`, W / 2, 392, 21, SUSPECTS[plate.clueOwner].hue);
  text(`${save.clues.length} of 24 clues gathered. The dawn is coming; so is the accusation.`, W / 2, 432, 18, '#cbb8e8', 'center', true);
  button('next', 470, 472, 340, 62, S.plateId < 23 ? 'Next plate →' : 'Accuse the forger →');
}
function drawGallery() {
  backdrop();
  text('The Plate Gallery', W / 2, 62, 48, '#f7ead0', 'center', false, 'bold');
  text('24 plates · cleared plates surrender their clue glyph · click any unlocked plate to revisit it', W / 2, 106, 19, '#cbb8e8', 'center', true);
  CHAPTERS.forEach((ch, ci) => {
    const y = 142 + ci * 148;
    text(ch.title, 60, y + 14, 19, '#e8b34b', 'left', false, 'bold');
    for (let pi = 0; pi < 6; pi++) {
      const id = ci * 6 + pi, x = 60 + pi * 198;
      const unlocked = id < save.unlocked || save.clues.includes(id);
      const thumb = renderPlate(PLATES[id], buildPlate(PLATES[id]), false);
      g.save(); if (!unlocked) g.globalAlpha = 0.32;
      g.drawImage(thumb, x, y + 34, 182, 140); g.restore();
      if (save.clues.includes(id)) {
        g.fillStyle = 'rgba(24,16,38,0.85)'; g.beginPath(); g.arc(x + 160, y + 56, 19, 0, 7); g.fill();
        text(PLATES[id].clue, x + 160, y + 57, 22, SUSPECTS[PLATES[id].clueOwner].hue);
        const stars = save.stars[id] || 0;
        for (let i = 0; i < stars; i++) { g.fillStyle = '#ffd97a'; starPath(g, x + 18 + i * 22, y + 56, 9); g.fill(); }
      } else if (!unlocked) text('🔒', x + 91, y + 104, 30);
      text(`Plate ${id + 1}`, x + 91, y + 190, 15, '#cbb8e8');
      if (unlocked) buttons.push({ id: 'plate-' + id, x, y: y + 34, w: 182, h: 140 });
    }
  });
  button('back-play', 490, 736, 300, 52, '← Back to the plate');
}
function drawAccuse() {
  backdrop();
  text('Dawn. The accusation.', W / 2, 66, 52, '#f7ead0', 'center', false, 'bold');
  text(`${save.clues.length} clue glyphs gathered — whose mark keeps appearing in the margins?`, W / 2, 114, 21, '#cbb8e8', 'center', true);
  SUSPECTS.forEach((sus, i) => {
    const x = 70 + i * 298;
    panel(x, 158, 272, 430, S.accuseResult === i ? 'rgba(74,34,52,0.95)' : 'rgba(24,16,38,0.9)');
    // engraved portrait: halo ring, distinct silhouette per suspect
    g.strokeStyle = sus.hue; g.lineWidth = 3;
    g.beginPath(); g.arc(x + 136, 268, 70, 0, 7); g.stroke();
    g.fillStyle = 'rgba(255,243,196,0.10)'; g.beginPath(); g.arc(x + 136, 268, 66, 0, 7); g.fill();
    g.fillStyle = sus.hue;
    g.beginPath(); g.arc(x + 136, 252, 27, 0, 7); g.fill();               // head
    g.beginPath(); g.ellipse(x + 136, 326, 48, 38, 0, Math.PI, 0); g.fill(); // shoulders
    g.fillStyle = '#241733';
    if (i === 0) { g.beginPath(); g.ellipse(x + 136, 228, 44, 13, 0, 0, 7); g.fill(); g.fillRect(x + 112, 196, 48, 34); } // binder's cap
    if (i === 1) { g.beginPath(); g.moveTo(x + 110, 238); g.quadraticCurveTo(x + 136, 196, x + 166, 230); g.quadraticCurveTo(x + 140, 222, x + 110, 238); g.fill(); } // copyist's hood
    if (i === 2) { g.beginPath(); g.moveTo(x + 104, 300); g.quadraticCurveTo(x + 136, 200, x + 168, 300); g.lineTo(x + 152, 300); g.quadraticCurveTo(x + 136, 232, x + 120, 300); g.closePath(); g.fill(); } // sister's veil
    if (i === 3) { g.strokeStyle = '#241733'; g.lineWidth = 5; g.beginPath(); g.arc(x + 124, 250, 11, 0, 7); g.arc(x + 150, 250, 11, 0, 7); g.stroke(); } // clockmaker's loupe
    text(sus.glyph, x + 136, 190, 38, sus.hue);
    text(sus.name, x + 136, 372, 26, '#f7ead0', 'center', false, 'bold');
    text(sus.role, x + 136, 402, 18, '#ef8fb5', 'center', true);
    text(sus.tell, x + 136, 442, 16.5, '#cbb8e8', 'center', true);
    text(`${sus.glyph} × ${clueCount(i)} clues`, x + 136, 492, 24, sus.hue, 'center', false, 'bold');
    for (let k = 0; k < 15; k++) {
      g.fillStyle = k < clueCount(i) ? sus.hue : 'rgba(203,184,232,0.18)';
      g.beginPath(); g.arc(x + 46 + k * 13.5, 532, 5, 0, 7); g.fill();
    }
    buttons.push({ id: 'accuse-' + i, x, y: 158, w: 272, h: 430 });
  });
  if (S.accuseResult === null) text('Click a suspect to accuse. Choose by the glyphs, not by charm.', W / 2, 648, 20, '#ffd97a', 'center', true);
  else if (S.accuseResult === FORGER) {
    text(`✦ ${SUSPECTS[FORGER].name} confesses — the moons faced the wrong way all along. The archive is true again. ✦`, W / 2, 648, 23, '#a8d97a', 'center', false, 'bold');
    button('again', 490, 686, 300, 56, '↺ New night, new plates');
  } else {
    text(`${SUSPECTS[S.accuseResult].name} is innocent — count the glyphs again, archivist.`, W / 2, 648, 21, '#ff8fa5', 'center', true);
    button('retry-accuse', 490, 686, 300, 56, 'Accuse again');
  }
  button('gallery2', 70, 686, 240, 56, '▦ Review gallery');
}
function drawOut() {
  drawPlay();
  g.fillStyle = 'rgba(10,6,18,0.78)'; g.fillRect(0, 0, W, H);
  panel(360, 250, 560, 300);
  text('The candle drowned.', W / 2, 330, 44, '#f7ead0', 'center', false, 'bold');
  text('Darkness keeps the remaining slips — this time.', W / 2, 384, 20, '#cbb8e8', 'center', true);
  button('relight', 430, 430, 420, 60, '🕯 Relight & retry the plate');
  button('to-zen', 430, 502, 420, 52, '☾ Continue in Zen instead');
}

// ---------- input ----------
function act(id) {
  sfx.page();
  if (id === 'play-candle' || id === 'play-zen') {
    S.mode = id === 'play-zen' ? 'zen' : 'candle';
    loadPlate(Math.min(save.unlocked - 1, 23)); S.screen = 'play';
  } else if (id === 'hint') useHint();
  else if (id === 'lens') S.lens = !S.lens;
  else if (id === 'gallery' || id === 'gallery2') S.screen = 'gallery';
  else if (id === 'back-play') S.screen = 'play';
  else if (id === 'mode') { S.mode = S.mode === 'candle' ? 'zen' : 'candle'; if (S.mode === 'candle') S.candle = Math.max(S.candle, 0.35); }
  else if (id === 'cover') S.screen = 'cover';
  else if (id === 'next') { if (S.plateId < 23) { loadPlate(S.plateId + 1); S.screen = 'play'; } else S.screen = 'accuse'; }
  else if (id === 'relight') { loadPlate(S.plateId); S.screen = 'play'; }
  else if (id === 'to-zen') { S.mode = 'zen'; S.screen = 'play'; }
  else if (id === 'again') { save.unlocked = 1; save.stars = {}; save.clues = []; persist(); loadPlate(0); S.accuseResult = null; S.screen = 'cover'; }
  else if (id === 'retry-accuse') S.accuseResult = null;
  else if (id.startsWith('plate-')) { loadPlate(+id.slice(6)); S.screen = 'play'; }
  else if (id.startsWith('accuse-')) {
    S.accuseResult = +id.slice(7); sfx.accuse();
    if (S.accuseResult === FORGER) { save.accused = FORGER; persist(); sfx.win(); }
  }
}
function toGame(e) {
  const r = cv.getBoundingClientRect();
  const t = e.touches ? e.touches[0] : e;
  return { x: (t.clientX - r.left) / r.width * W, y: (t.clientY - r.top) / r.height * H };
}
cv.addEventListener('pointermove', e => { S.mouse = toGame(e); });
cv.addEventListener('pointerdown', e => {
  const p = toGame(e); S.mouse = p;
  const btn = [...buttons].reverse().find(b => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  if (btn) { act(btn.id); return; }
  if (S.screen !== 'play') return;
  if (p.x >= LEFT.x && p.x <= LEFT.x + LEFT.w && p.y >= LEFT.y && p.y <= LEFT.y + LEFT.h) clickPlate(LEFT, p.x, p.y);
  else if (p.x >= RIGHT.x && p.x <= RIGHT.x + RIGHT.w && p.y >= RIGHT.y && p.y <= RIGHT.y + RIGHT.h) clickPlate(RIGHT, p.x, p.y);
});
addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (k === 'h' && S.screen === 'play') useHint();
  else if (k === 'z') S.lens = !S.lens;
  else if (k === 'g') S.screen = S.screen === 'gallery' ? 'play' : 'gallery';
  else if (k === 'm') toggleSound();
  else if (k === 'arrowright' && S.plateId < 23 && S.plateId + 1 < save.unlocked) { loadPlate(S.plateId + 1); S.screen = 'play'; }
  else if (k === 'arrowleft' && S.plateId > 0) { loadPlate(S.plateId - 1); S.screen = 'play'; }
  else if (k === 'enter' && S.screen === 'cover') act('play-candle');
  else if (k === 'escape') S.screen = 'cover';
});

// ---------- staged screenshots (?shot=...) ----------
function stageShot() {
  if (shot === 'cover') { loadPlate(12); S.screen = 'cover'; save.clues = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]; save.unlocked = 14; }
  else if (shot === 'play') {
    loadPlate(6); S.screen = 'play'; S.mode = 'candle'; S.candle = 0.72; S.streak = 3; S.bestStreak = 5;
    [0, 2, 4].forEach(i => S.found.add(i));
    S.message = 'A slip! 5 still hide in the plate.';
    save.clues = [0, 1, 2, 3, 4, 5]; save.unlocked = 8;
  } else if (shot === 'lens') {
    loadPlate(15); S.screen = 'play'; S.mode = 'candle'; S.candle = 0.58; S.streak = 4; S.bestStreak = 6;
    [1, 3, 5, 6].forEach(i => S.found.add(i));
    S.lens = true;
    const s = S.built.slips.find((sl, i) => !S.found.has(i) && sl.x > 0.28 && sl.x < 0.7 && sl.y > 0.28 && sl.y < 0.72) || S.built.slips[0];
    S.mouse = { x: RIGHT.x + s.x * RIGHT.w, y: RIGHT.y + s.y * RIGHT.h };
    S.message = 'Through the lens, the forger’s hand trembles.';
    save.clues = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]; save.unlocked = 17;
  } else if (shot === 'accuse') {
    loadPlate(23); S.screen = 'accuse';
    save.clues = Array.from({ length: 24 }, (_, i) => i); save.unlocked = 24;
    S.accuseResult = FORGER;
  } else loadPlate(0);
}
stageShot();
window.__archivist = { S, act, clickPlate, loadPlate, useHint, PLATES, save };

function frame(now) {
  const dt = Math.min(0.05, (now - S.lastTick) / 1000); S.lastTick = now;
  if (S.screen === 'play' && S.mode === 'candle' && !shot) {
    S.candle -= dt / 180;
    if (S.candle <= 0) { S.candle = 0; S.screen = 'out'; }
  }
  buttons = [];
  if (S.screen === 'cover') drawCover();
  else if (S.screen === 'play') drawPlay();
  else if (S.screen === 'done') drawDone();
  else if (S.screen === 'gallery') drawGallery();
  else if (S.screen === 'accuse') drawAccuse();
  else if (S.screen === 'out') drawOut();
  document.getElementById('status').textContent =
    `${PLATES[S.plateId].name}: ${S.found.size} of ${PLATES[S.plateId].slips} slips found, ${remaining()} remain.`;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
