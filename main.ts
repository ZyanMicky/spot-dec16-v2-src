// The Night Archivist — hand-in program (Node 22, standard library only).
// Someone rewrote the archive plates before dawn: 24 engraved plates in
// 4 chapters, 192 forger's slips to find, 4 suspects to accuse at the end.
// This entrypoint copies game/ and screenshots/ to the output directory and
// writes dossier.json with the vendored make.fun library, exactly the layout
// the competition asks for. Serve locally with: node serve.ts
// Local check: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The archivist's ledger: chapters, plates and slips the game ships with.
// Kept here so the dossier outline itself tells the story of the entry.
export const ARCHIVE_LEDGER = {
  title: 'The Night Archivist',
  chapters: ['The Sealed Stacks', 'The Brass Observatory', 'The Midnight Market', 'The Last Train East'],
  platesPerChapter: 6,
  slipsPerPlate: 8,
  suspects: ['Mara Vellum', 'Odric Quill', 'Sister Anselm', 'The Clockmaker'],
  modes: ['candle', 'zen'],
  lensMagnification: 2.1,
} as const;

export function archiveTotals() {
  const plates = ARCHIVE_LEDGER.chapters.length * ARCHIVE_LEDGER.platesPerChapter;
  return { plates, slips: plates * ARCHIVE_LEDGER.slipsPerPlate, suspects: ARCHIVE_LEDGER.suspects.length };
}

// A tiny seeded exhibition: the archivist re-checks one plate a night.
export function nightlyAudit(seed: number): string {
  let s = seed >>> 0 || 1;
  const next = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  const chapter = ARCHIVE_LEDGER.chapters[Math.floor(next() * ARCHIVE_LEDGER.chapters.length)];
  const plate = 1 + Math.floor(next() * ARCHIVE_LEDGER.platesPerChapter);
  const suspect = ARCHIVE_LEDGER.suspects[Math.floor(next() * ARCHIVE_LEDGER.suspects.length)];
  return `Night audit: ${chapter}, plate ${plate} — compare against ${suspect}'s hand.`;
}

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}
try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  const t = archiveTotals();
  console.log(`The Night Archivist: ${t.plates} plates, ${t.slips} slips, ${t.suspects} suspects. ${nightlyAudit(20261216)}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`dossier refused: ${err.message}`);
  process.exitCode = 1;
}
