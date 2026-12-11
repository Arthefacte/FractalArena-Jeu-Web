/* FRACTAL ARENA — Empreintes des assets binaires (`npm run build`).
 *
 * Pourquoi ce fichier existe. La PR #92 a versionné les URL des `.glb` pour que le CDN cesse de
 * servir des modèles périmés — Cloudflare gardait `amber_cell.glb` cinq jours après son
 * allègement. La version employée était celle du JEU : `emblem.glb?v=127`. Correct pour le CDN,
 * mais désastreux pour le joueur — chaque livraison inventait une URL neuve pour un fichier
 * inchangé. Mesuré le 07/08/2026 sur un Mali-G68 : `emblem.glb` retéléchargé en entier,
 * **1350 Ko**, à chaque déploiement, et la requête la plus lente du service worker (430 ms).
 *
 * Le numéro de version du jeu dit « le code a changé ». Il ne dit rien de ce fichier-ci. Seul son
 * contenu peut le dire : c'est ce que ce script calcule.
 *
 *   node tools/asset-hashes.mjs           # écrit asset-hashes.js
 *   node tools/asset-hashes.mjs --check   # échoue si le manifeste est périmé
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const SORTIE = path.join(ROOT, "asset-hashes.js");
const CHECK = process.argv.includes("--check");

// Les dossiers d'assets binaires servis au navigateur. Les images passent par le CSS et le
// balisage, qui portent déjà `?v=` ; seuls les fichiers chargés par du code ont besoin d'une
// empreinte de contenu.
const DOSSIERS = ["assets/brand-masters","assets", "assets/relics", "assets/equipment-pilots", "assets/forge-relic-shards", "assets/forge-relic-results", "assets/forge-core-shards"];

// `emblem-spin.webp` (419 Ko) est référencé depuis `cinematique.jsx` via FA_ASSET_URL, comme les
// `.glb` : sans empreinte il retomberait sur la version du JEU et se retéléchargerait à chaque
// livraison — précisément le coût récurrent que ce fichier a été écrit pour supprimer.
const EXTENSIONS = [".glb", ".webp"];
const AVEC_EMPREINTE = (f) => EXTENSIONS.some((e) => f.endsWith(e))
  // Les autres .webp sont posés par le balisage et le CSS, déjà porteurs de `?v=` : les hacher
  // ne servirait à rien et grossirait le manifeste chargé à chaque démarrage.
  // Les sprites des chips du header (fa-badge.webp / fb-badge.webp) sont, eux, chargés par du
  // code (app.jsx, via FA_ASSET_URL) : une empreinte de contenu évite de les retélécharger à
  // chaque livraison — même raison qu'emblem-spin.webp.
  && (f.endsWith(".glb") || f === "emblem-spin.webp" || /-badge\.webp$/.test(f));

function empreinte(fichier) {
  return crypto.createHash("sha256").update(fs.readFileSync(fichier)).digest("hex").slice(0, 10);
}

const table = {};
for (const d of DOSSIERS) {
  const abs = path.join(ROOT, d);
  if (!fs.existsSync(abs)) continue;
  for (const f of fs.readdirSync(abs).sort()) {
    if (!AVEC_EMPREINTE(f)) continue;
    table[`${d}/${f}`] = empreinte(path.join(abs, f));
  }
}

const lignes = Object.entries(table).map(([k, v]) => `  "${k}": "${v}",`).join("\n");
const contenu = `/* Généré par tools/asset-hashes.mjs — NE PAS ÉDITER.
   Empreinte du CONTENU de chaque .glb. Un fichier inchangé garde son URL d'une
   livraison à l'autre : le navigateur le garde en cache au lieu de le retélécharger.
   Un fichier modifié change d'empreinte, donc d'URL, et le CDN va chercher le neuf. */
window.FA_ASSET_HASHES = {
${lignes}
};
`;

const actuel = fs.existsSync(SORTIE) ? fs.readFileSync(SORTIE, "utf8") : "";
if (CHECK) {
  if (actuel !== contenu) {
    console.error("Manifeste périmé : lancer `npm run build` et committer asset-hashes.js");
    process.exit(1);
  }
  console.log(`asset-hashes.js à jour (${Object.keys(table).length} modèles)`);
} else {
  fs.writeFileSync(SORTIE, contenu);
  console.log(`${Object.keys(table).length} empreintes d'assets écrites dans asset-hashes.js`);
}
