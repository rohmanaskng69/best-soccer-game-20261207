// Lantern Cup — the entry program (Node 22, standard library only).
// Authored for the make.fun "best-soccer-game-20261207-1600" bounty, 2026-12-08.
//
// The game is plain static files in game/ (game/index.html and its classic
// scripts, no library, no network request), and this program hands it in:
// it copies game/ and screenshots/ from beside this file to /output and
// writes /output/dossier.json, the summary the judge reads, with the
// vendored make.fun library.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Lantern Cup is a night soccer final: Ember Foxes vs Frost Wolves, 5v5,
// a 3-minute clock, sprint stamina, passing and shooting, goalkeeper saves
// and a crowd that celebrates every goal. Play it with WASD/arrows,
// Shift to sprint, Space to shoot, X to pass, click to shoot at a point.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps: only text_max_bytes shapes the dossier's bytes;
// the rest refuse an entry the scorer would refuse (more than 4 screenshots
// or one over 256 KiB; more than 993 files in game/ or 48 MiB of game files
// in all; a path under game/ over 1000 bytes). The dossier counts beside
// /output's own 1000-entry cap, its screenshots/ and dossier.json.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  // A local run reports what was handed in, so a glance confirms the entry.
  const dossierBytes = lstatSync(join(out, 'dossier.json')).size;
  const gameFiles = readdirSync(join(out, 'game'), { recursive: true }).length;
  const shotFiles = readdirSync(join(out, 'screenshots')).filter((n) => !n.startsWith('.'));
  console.log(
    `Lantern Cup: dossier.json written (${dossierBytes.toLocaleString('en-US')} bytes), ` +
    `game/ has ${gameFiles} entries, screenshots/ has ${shotFiles.length}: ${shotFiles.join(', ')}`,
  );
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; print every one, each path
  // with the cap it is over, and exit 1. The grader keeps a run's output
  // from you, so a local run (above) is where you read this before submit.
  console.error(refusalReport(out, 'game', caps, err));
  process.exitCode = 1;
}

// ---- dossier refusals: a local pre-check that names every problem --------
//
// buildDossier refuses at the first thing it meets. This walk finds all of
// them at once — every file, directory and screenshot against the caps —
// so one local run lists everything to fix instead of one thing at a time.
// It reads only directory listings and each screenshot's first 8 bytes.

function refusalReport(dir: string, root: 'game' | 'app', caps: DossierCaps, err: Error): string {
  const found: string[] = [];
  const fmt = (v: number): string => v.toLocaleString('en-US');
  const capFor = (k: 'max_files' | 'max_bytes' | 'path_max_bytes'): number | undefined =>
    (caps as unknown as Record<string, number | undefined>)[`${root}_${k}`];

  const isDir = (path: string): boolean => {
    try {
      return lstatSync(path).isDirectory();
    } catch {
      return false;
    }
  };
  const list = (path: string, shown: string) => {
    try {
      return readdirSync(path, { withFileTypes: true });
    } catch {
      found.push(`dossier: ${shown} cannot be read`);
      return [];
    }
  };

  // The game/ tree: every entry counted, every path measured, every
  // non-file flagged. Symlinks are not plain files and fail the gate.
  const treeDir = join(dir, root);
  if (!isDir(treeDir)) {
    found.push(`dossier: ${root}/ is missing or not a directory (it holds the static game, index.html at its root)`);
  } else {
    const files: { path: string; bytes: number }[] = [];
    let entries = 0;
    const stack: string[] = [''];
    while (stack.length > 0) {
      const rel = stack.pop()!;
      for (const e of list(rel === '' ? treeDir : join(treeDir, rel), `${root}/${rel}`)) {
        const path = rel === '' ? e.name : `${rel}/${e.name}`;
        if (Buffer.byteLength(path) > (capFor('path_max_bytes') ?? GAME_PATH_MAX_BYTES)) {
          found.push(`dossier cap: ${root}/${path} is a path of ${fmt(Buffer.byteLength(path))} bytes (max ${fmt(capFor('path_max_bytes') ?? GAME_PATH_MAX_BYTES)})`);
        }
        entries++;
        const st = lstatSync(join(treeDir, path));
        if (st.isDirectory()) stack.push(path);
        else if (st.isFile()) files.push({ path, bytes: st.size });
        else found.push(`dossier: ${root}/${path} is a symbolic link or special file (${root}/ holds plain files and directories only)`);
      }
    }
    if (entries > (capFor('max_files') ?? Infinity)) {
      found.push(`dossier cap: ${root}/ has ${fmt(entries)} files and directories (max ${fmt(capFor('max_files') ?? 0)})`);
    }
    const total = files.reduce((sum, f) => sum + f.bytes, 0);
    if (total > (capFor('max_bytes') ?? Infinity)) {
      found.push(`dossier cap: ${root}/'s files come to ${fmt(total)} bytes (max ${fmt(capFor('max_bytes') ?? 0)})`);
    }
    const index = files.find((f) => f.path === 'index.html');
    if (index === undefined) found.push(`dossier: ${root}/index.html is missing (the page a browser opens, at ${root}/'s root)`);
    else if (index.bytes > INDEX_HTML_MAX_BYTES) {
      found.push(`dossier cap: ${root}/index.html is ${fmt(index.bytes)} bytes (max ${fmt(INDEX_HTML_MAX_BYTES)})`);
    }
  }

  // screenshots/: plain files whose names do not start with '.', in order.
  const shotsDir = join(dir, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!isDir(shotsDir)) {
    found.push('dossier: screenshots/ is missing or not a directory (it holds the screenshots, the first by name the cover)');
  } else {
    const shots = list(shotsDir, 'screenshots/')
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) found.push('dossier: screenshots/ holds no image (the first by name is the cover)');
    if (shots.length > maxShots) {
      found.push(`dossier cap: screenshots/ has ${fmt(shots.length)} files (max ${fmt(maxShots)}): ${shots.join(', ')}`);
    }
    const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      const path = join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        found.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      }
      if (lstatSync(path).size > maxShotBytes) {
        found.push(`dossier cap: screenshots/${name} is ${fmt(lstatSync(path).size)} bytes (max ${fmt(maxShotBytes)})`);
      }
      const head = Buffer.alloc(8);
      const fd = openSync(path, 'r');
      try {
        readSync(fd, head, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      if (!head.equals(pngMagic) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
        found.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG (screenshots/ holds only the images)`);
      }
    }
  }

  if (found.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${found.length === 1 ? '1 reason' : `${found.length} reasons`}):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
