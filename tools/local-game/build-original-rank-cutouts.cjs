// Normalize the 24 transparent, rank-specific original sprites and derive their 2.5D profiles.
// Original card art remains untouched; generated PNG sources and provenance stay in output/.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '../../../../../');
const client = path.join(root, 'Fractal Arena/jeu-local/fractal-arena-web');
const generated = path.join(root, 'output/original-rank-cutouts-2026-12-01/generated');
const output = path.join(client, 'assets/entities/original-ranks');
const profilesDir = path.join(client, 'assets/25d/original-ranks');
const sharp = require(path.join(client, 'node_modules/sharp'));
const ranks = ['C', 'B', 'A', 'S'];
const entities = [
  { key: 'hashbyte', prefix: 'HASHBYTE', card: 'assets/original-evolutions/HASHBYTE_', id: 1, color: '#61c9ff', warm: 0, sway: .014, breath: .014, frequency: 1.25 },
  { key: 'miner', prefix: 'MINER', card: 'assets/original-evolutions/miner-ecusson-fa/MINER_', id: 2, color: '#ffb151', warm: 1, sway: .008, breath: .014, frequency: 1.8 },
  { key: 'block', prefix: 'BLOCK', card: 'assets/original-evolutions/BLOCK_', id: 0, color: '#79dce7', warm: 0, sway: .008, breath: .014, frequency: 1.25 },
  { key: 'ledger', prefix: 'LEDGER', card: 'assets/original-evolutions/LEDGER_', id: 3, color: '#bd8bff', warm: 0, sway: .018, breath: .024, frequency: 1.25 },
  { key: 'network', prefix: 'NETWORK', card: 'assets/original-evolutions/network-full-body/NETWORK_', id: 4, color: '#8de7ff', warm: 0, sway: .008, breath: .014, frequency: 1.25 },
  { key: 'genesis', prefix: 'GENESIS', card: 'assets/original-evolutions/GENESIS_', id: 5, color: '#ffd08a', warm: 1, sway: .008, breath: .014, frequency: 1.25 },
];
const hash = data => crypto.createHash('sha256').update(data).digest('hex');
const round = value => Math.round(value * 10000) / 10000;
const check = process.argv.includes('--check');
const N = 129, GRID = 65;

function blur(values, radius) {
  const horizontal = new Float32Array(values.length), result = new Float32Array(values.length);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let sum = 0, count = 0;
    for (let dx = -radius; dx <= radius; dx++) if (x + dx >= 0 && x + dx < N) { sum += values[y * N + x + dx]; count++; }
    horizontal[y * N + x] = sum / count;
  }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let sum = 0, count = 0;
    for (let dy = -radius; dy <= radius; dy++) if (y + dy >= 0 && y + dy < N) { sum += horizontal[(y + dy) * N + x]; count++; }
    result[y * N + x] = sum / count;
  }
  return result;
}

async function buildProfile(entity, rank, imageBytes, key) {
  const pixels = await sharp(imageBytes).resize(N, N).ensureAlpha().raw().toBuffer();
  const alpha = new Float32Array(N * N), lum = new Float32Array(N * N), glow = new Float32Array(N * N), distance = new Float32Array(N * N);
  for (let i = 0; i < alpha.length; i++) {
    const [r, g, b, a] = pixels.subarray(i * 4, i * 4 + 4);
    alpha[i] = a / 255;
    lum[i] = (.2126 * r + .7152 * g + .0722 * b) / 255 * alpha[i];
    const saturation = (Math.max(r, g, b) - Math.min(r, g, b)) / 255;
    glow[i] = Math.max(0, lum[i] - .42) * (.18 + saturation) * alpha[i];
    distance[i] = a > 96 ? N : 0;
  }
  const diagonal = Math.SQRT2;
  for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
    const i = y * N + x;
    distance[i] = Math.min(distance[i], distance[i - 1] + 1, distance[i - N] + 1, distance[i - N - 1] + diagonal, distance[i - N + 1] + diagonal);
  }
  for (let y = N - 2; y > 0; y--) for (let x = N - 2; x > 0; x--) {
    const i = y * N + x;
    distance[i] = Math.min(distance[i], distance[i + 1] + 1, distance[i + N] + 1, distance[i + N - 1] + diagonal, distance[i + N + 1] + diagonal);
  }
  const maxDistance = Math.max(...distance), softLum = blur(lum, 3), softAlpha = blur(alpha, 2), rawDepth = new Float32Array(N * N);
  for (let i = 0; i < rawDepth.length; i++) rawDepth[i] = softAlpha[i] * (.08 + .78 * Math.sqrt(distance[i] / Math.max(1, maxDistance)) + .14 * softLum[i]);
  const smoothDepth = blur(rawDepth, 2), depth = Buffer.alloc(GRID * GRID);
  for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) depth[y * GRID + x] = Math.round(Math.min(1, smoothDepth[y * 2 * N + x * 2]) * 255);
  const scores = blur(glow, 2), cores = [];
  for (let n = 0; n < 3; n++) {
    let best = -1, score = .012;
    for (let y = 8; y < N - 12; y++) for (let x = 5; x < N - 5; x++) {
      const i = y * N + x, candidate = scores[i] * (.65 + .35 * Math.sin(Math.PI * x / (N - 1)));
      if (alpha[i] > .65 && candidate > score && !cores.some(c => Math.hypot(c[0] - x / (N - 1), c[1] - y / (N - 1)) < .14)) {
        best = i; score = candidate;
      }
    }
    if (best < 0) break;
    cores.push([round(best % N / (N - 1)), round(Math.floor(best / N) / (N - 1)), .045, .045]);
  }
  return {
    schema: 1, key, source: `assets/entities/original-ranks/${key}.webp`, sourceSha256: hash(imageBytes),
    method: 'alpha-distance-luminance-v1', grid: GRID, depth: depth.toString('base64'), depthScale: .9,
    cores, id: entity.id, warm: entity.warm,
    motion: { sway: entity.sway, breath: entity.breath, frequency: entity.frequency },
    description: `Relief calculé sur le détourage de ${entity.prefix} au rang ${rank}.`,
  };
}

async function main() {
  if (!check) {
    fs.mkdirSync(output, { recursive: true });
    fs.mkdirSync(profilesDir, { recursive: true });
  }
  const entries = [], outputs = [], sheet = [];
  for (const entity of entities) for (const rank of ranks) {
    const key = `${entity.key}-${rank}`, rawPath = path.join(generated, `${entity.key}-${rank.toLowerCase()}.png`);
    const raw = fs.readFileSync(rawPath), rawMeta = await sharp(raw).metadata();
    if (!rawMeta.hasAlpha) throw Error(`${key}: fond non transparent`);
    const { data, info } = await sharp(raw).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    let minX = info.width, minY = info.height, maxX = -1, maxY = -1, transparent = 0, body = 0;
    for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
      const a = data[(y * info.width + x) * info.channels + 3];
      if (a === 0) transparent++;
      if (a > 16) { body++; minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y); }
    }
    if (transparent < info.width * info.height * .1 || body < info.width * info.height * .03 || maxX < minX || maxY < minY) throw Error(`${key}: détourages alpha invalides`);
    const width = maxX - minX + 1, height = maxY - minY + 1, scale = 610 / Math.max(width, height), w = Math.round(width * scale), h = Math.round(height * scale);
    const resized = await sharp(raw).extract({ left: minX, top: minY, width, height }).resize(w, h).png().toBuffer();
    const web = await sharp({ create: { width: 650, height: 650, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
      .composite([{ input: resized, left: Math.round((650 - w) / 2), top: 630 - h }]).webp({ quality: 90, alphaQuality: 100, effort: 5 }).toBuffer();
    if (web.length > 400 * 1024) throw Error(`${key}: dépasse 400 Kio`);
    const webPath = path.join(output, `${key}.webp`), profilePath = path.join(profilesDir, `${key}.json`), profile = await buildProfile(entity, rank, web, key), profileText = JSON.stringify(profile) + '\n';
    const cardPath = path.join(client, entity.card + `${rank}.webp`), cardBytes = fs.readFileSync(cardPath);
    const entry = {
      key, rank, character: entity.key, sourceCard: path.relative(client, cardPath).replace(/\\/g, '/'),
      sourceCardSha256: hash(cardBytes), generatedPng: path.relative(root, rawPath).replace(/\\/g, '/'),
      generatedPngSha256: hash(raw), generatedDimensions: [rawMeta.width, rawMeta.height], generatedHasAlpha: true,
      transparentPixels: transparent, originalBounds: { x: minX, y: minY, width, height },
      web: path.relative(client, webPath).replace(/\\/g, '/'), webSha256: hash(web), webBytes: web.length,
      profile: path.relative(client, profilePath).replace(/\\/g, '/'), profileSha256: hash(Buffer.from(profileText)),
    };
    if (check) {
      if (!fs.existsSync(webPath) || !fs.existsSync(profilePath)) throw Error(`${key}: fichier d'intégration manquant`);
      if (!fs.readFileSync(webPath).equals(web) || fs.readFileSync(profilePath, 'utf8') !== profileText) throw Error(`${key}: image ou profil périmé`);
    } else {
      fs.writeFileSync(webPath, web);
      fs.writeFileSync(profilePath, profileText);
    }
    const meta = await sharp(web).metadata();
    if (meta.width !== 650 || meta.height !== 650 || !meta.hasAlpha) throw Error(`${key}: sortie WebP invalide`);
    entries.push(entry);
    const thumb = await sharp(web).resize(280, 280, { fit: 'contain', background: '#132027' }).png().toBuffer();
    const label = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="34"><text x="10" y="23" font-family="Arial" font-size="18" fill="#eaf6f8">${entity.key} · ${rank}</text></svg>`);
    const i = entries.length - 1, x = (i % 4) * 300, y = Math.floor(i / 4) * 320;
    sheet.push({ input: thumb, left: x + 10, top: y + 36 }, { input: label, left: x, top: y });
  }
  if (new Set(entries.map(e => e.key)).size !== 24 || new Set(entries.map(e => e.webSha256)).size !== 24) throw Error('Les 24 sorties doivent être distinctes');
  if (!check) {
    const manifest = { method: 'image_gen background extraction; alpha-distance-luminance-v1 relief', count: entries.length, ranks, entries };
    fs.writeFileSync(path.join(root, 'output/original-rank-cutouts-2026-12-01/manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
    await sharp({ create: { width: 1200, height: 1920, channels: 3, background: '#132027' } }).composite(sheet).jpeg({ quality: 90 }).toFile(path.join(generated, 'contact-sheet.jpg'));
  }
  console.log(JSON.stringify({ count: entries.length, unique: new Set(entries.map(e => e.webSha256)).size, alpha: true, grid: GRID, check }));
}

main().catch(error => { console.error(error); process.exitCode = 1; });
