"use strict";
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const Q = fs.readFileSync(path.join(__dirname, "..", "quests.jsx"), "utf8");
const VIEW = fs.readFileSync(path.join(__dirname, "..", "design-progress.jsx"), "utf8");

test("le parcours eligible ouvre le volet decouverte en priorite", () => {
  assert.match(VIEW, /showDisc\?'discovery':'daily'/);
  assert.match(Q, /showDisc/);
});

test("les six etapes ont leur libelle, resolu par identifiant", () => {
  // Table de correspondance, comme Q_LABEL / QW_LABEL dans le meme fichier : une
  // cle i18n manquante se voit a la lecture, au lieu de produire une cle brute
  // a l'ecran via une concatenation silencieuse.
  for (const id of ["d_win", "d_paid", "d_level", "d_camp", "d_tower", "d_pvp"]) {
    assert.match(Q, new RegExp(id + '\\s*:\\s*"DISC_'), `etape ${id} sans libelle`);
  }
});

test("les categories partagent la composition du projet Design", () => {
  for(const cls of ['progress-quest-layout','progress-quest-list','progress-quest-summary','progress-quest-reward','progress-quest-detail']) assert.ok(VIEW.includes(cls),cls);
});

test("la section disparait quand tout est reclame", () => {
  assert.match(Q, /game_done|every\(/,
    "un tutoriel termine ne doit plus occuper l'ecran");
});

// Ecart au plan : le contrat serveur documente omettait `eligible`. Le parcours
// est reserve aux comptes generes (discovery.js:85, seed_encrypted != null). Un
// joueur venu avec UniSat recoit {eligible:false, steps:[]} et ne doit rien voir.
test("un compte non eligible ne voit aucun parcours", () => {
  assert.match(Q, /\.eligible/,
    "l'eligibilite doit etre lue explicitement, pas deduite d'un tableau vide");
});

test("le client n'invente aucune progression", () => {
  // Tout vient de /discovery/state : aucun calcul local a partir de l'etat du jeu.
  const i = Q.indexOf("DISC_TITLE");
  const bloc = Q.slice(Math.max(0, i - 2000), i + 3000);
  assert.ok(!/g\.roster|g\.liquid|g\.locked/.test(bloc),
    "la progression du parcours ne se derive jamais de l'etat client");
});

test("la reclamation exige la reponse serveur et respecte la requete en cours", () => {
  assert.match(VIEW,/const busy=\(discovery\?claimingDisc:claiming\)===q.id/);
  assert.match(VIEW,/:q.done\?<button[^\n]+disabled=\{preview\|\|busy\}/);
  assert.match(VIEW,/discovery\?onClaimDisc\(q.id\):onClaim\(q.id\)/);
});
