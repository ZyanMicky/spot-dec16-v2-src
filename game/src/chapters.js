// The archive: 4 chapters, 24 plates, 4 suspects. Every plate hides
// 8 forger's slips and, once cleared, yields one clue glyph toward the
// finale accusation. Palettes are warm-night engraving inks.
export const SUSPECTS = [
  { name: 'Mara Vellum', role: 'the binder', tell: 'always gilds what she touches', hue: '#e8b34b', glyph: '✦' },
  { name: 'Odric Quill', role: 'the copyist', tell: 'his moons face the wrong way', hue: '#7fd4c1', glyph: '☾' },
  { name: 'Sister Anselm', role: 'the illuminator', tell: 'plants a flower in every margin', hue: '#ef8fb5', glyph: '❀' },
  { name: 'The Clockmaker', role: 'no name on file', tell: 'his gears have one tooth too many', hue: '#9db4ff', glyph: '⚙' },
];
// The true forger, revealed only by collecting clue glyphs.
export const FORGER = 1;

const P = (a, b, ground, accent, accent2) => ({ a, b, ground, accent, accent2 });
export const CHAPTERS = [
  { title: 'I · The Sealed Stacks', line: 'The library was locked at dusk. The plates were not the same at dawn.',
    plates: [
      ['Plate 1 — The Reading Room', 'shelves', P('#2a1c3e', '#17102a', '#3a2748', '#e8b34b', '#b5533c')],
      ['Plate 2 — Marginalia', 'shelves', P('#33203a', '#1b1128', '#452b3f', '#ef8fb5', '#e8b34b')],
      ['Plate 3 — The Sealed Atlas', 'shelves', P('#1d2b3e', '#101826', '#2b3d55', '#7fd4c1', '#e8b34b')],
      ['Plate 4 — Ink & Ember', 'shelves', P('#3a1f24', '#211016', '#4d2a2e', '#ff9d5c', '#ef8fb5')],
      ['Plate 5 — The Quiet Gallery', 'glasshouse', P('#24382e', '#12211a', '#31493a', '#a8d97a', '#e8b34b')],
      ['Plate 6 — Vellum Vault', 'shelves', P('#2e2a4a', '#171430', '#3d3866', '#9db4ff', '#e8b34b')],
    ] },
  { title: 'II · The Brass Observatory', line: 'Above the stacks, someone re-drew the sky by hand.',
    plates: [
      ['Plate 7 — Dome of Hours', 'dome', P('#1b2a52', '#0d1430', '#27355e', '#ffd97a', '#7fd4c1')],
      ['Plate 8 — The Comet Ledger', 'dome', P('#2a1c52', '#150d30', '#3a2a66', '#ef8fb5', '#ffd97a')],
      ['Plate 9 — Star Charts', 'dome', P('#12303e', '#0a1c26', '#1d4252', '#7fd4c1', '#ffd97a')],
      ['Plate 10 — The Moon Dial', 'clocktower', P('#33284e', '#1a1430', '#453a66', '#e8b34b', '#9db4ff')],
      ['Plate 11 — Orrery Room', 'dome', P('#3e2a1c', '#241708', '#553c26', '#ff9d5c', '#ffd97a')],
      ['Plate 12 — Eclipse Plate', 'dome', P('#241430', '#120a1e', '#35204a', '#c99df0', '#ffd97a')],
    ] },
  { title: 'III · The Midnight Market', line: 'Down in the market, the forgeries were already for sale.',
    plates: [
      ['Plate 13 — Lantern Row', 'market', P('#3a1f33', '#20101e', '#4d2a42', '#ff9d5c', '#ef8fb5')],
      ['Plate 14 — Spice & Salt', 'market', P('#3e2a14', '#241708', '#553c1e', '#e8b34b', '#b5533c')],
      ['Plate 15 — The Glass Arcade', 'glasshouse', P('#1c3a3a', '#0e2222', '#2a4d4d', '#7fd4c1', '#a8d97a')],
      ['Plate 16 — Harbour Lights', 'harbor', P('#16324e', '#0b1e33', '#224763', '#ffd97a', '#7fd4c1')],
      ['Plate 17 — The Night Garden', 'garden', P('#1e3828', '#0f2117', '#2c4d38', '#a8d97a', '#ef8fb5')],
      ['Plate 18 — Clocktower Square', 'clocktower', P('#2e2440', '#171126', '#403355', '#e8b34b', '#ef8fb5')],
    ] },
  { title: 'IV · The Last Train East', line: 'One train leaves before dawn. One of the four is on it.',
    plates: [
      ['Plate 19 — Platform Nine', 'train', P('#26304e', '#131a30', '#36425e', '#ffd97a', '#b5533c')],
      ['Plate 20 — The Dining Car', 'train', P('#3e2430', '#241218', '#553340', '#ef8fb5', '#e8b34b')],
      ['Plate 21 — Luggage of Lies', 'train', P('#2a3a2e', '#16211a', '#3a4d3f', '#a8d97a', '#ffd97a')],
      ['Plate 22 — Signal Box', 'clocktower', P('#1c2e4a', '#0e1a2e', '#2a4066', '#7fd4c1', '#ff9d5c')],
      ['Plate 23 — The Viaduct', 'harbor', P('#33203e', '#1b1026', '#452b55', '#c99df0', '#ffd97a')],
      ['Plate 24 — Dawn Terminus', 'train', P('#4a2c2c', '#2b1717', '#663d3d', '#ffb37a', '#ffd97a')],
    ] },
];

// Clue glyphs are NOT evenly spread: the forger's mark keeps recurring.
// 15 of 24 plates bear Odric's moon; the others bear 3 each. Count to accuse.
export const CLUE_OWNERS = [1,1,0,1,2,1, 1,3,1,1,0,1, 2,1,1,3,1,1, 0,1,2,1,3,1];
export const PLATES = CHAPTERS.flatMap((ch, ci) =>
  ch.plates.map(([name, backdrop, palette], pi) => ({
    id: ci * 6 + pi, chapter: ci, chapterTitle: ch.title, chapterLine: ch.line,
    name, backdrop, palette, slips: 8,
    clue: SUSPECTS[CLUE_OWNERS[ci * 6 + pi]].glyph,
    clueOwner: CLUE_OWNERS[ci * 6 + pi],
  })));

export const SHAPE_POOLS = {
  shelves: ['book', 'candle', 'key', 'bottle', 'scroll', 'moon', 'star', 'cup'],
  dome: ['star', 'moon', 'gear', 'key', 'candle', 'bottle', 'compass', 'scroll'],
  market: ['lantern', 'cup', 'flower', 'bottle', 'ticket', 'star', 'shell', 'candle'],
  train: ['ticket', 'key', 'lantern', 'cup', 'gear', 'scroll', 'star', 'bottle'],
  glasshouse: ['flower', 'leaf', 'bottle', 'butterfly', 'cup', 'star', 'shell', 'candle'],
  harbor: ['shell', 'lantern', 'compass', 'key', 'star', 'bottle', 'moon', 'ticket'],
  clocktower: ['gear', 'key', 'moon', 'candle', 'compass', 'star', 'ticket', 'book'],
  garden: ['flower', 'leaf', 'butterfly', 'lantern', 'shell', 'star', 'cup', 'moon'],
};
