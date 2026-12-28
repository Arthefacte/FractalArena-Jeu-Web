"use strict";
/* Helpers purs du Champion de soutien (patron tour-ui). */
const test = require("node:test");
const assert = require("node:assert");
globalThis.window = globalThis.window || {};
require("../champion-ui.js");
const CU = window.FA_CHAMPION_UI;

test("CHAMPION_SLOT fixe a 2, requiredOwnCount 2 avec champion sinon 3", () => {
  assert.equal(CU.CHAMPION_SLOT, 2);
  assert.equal(CU.requiredOwnCount(true), 2);
  assert.equal(CU.requiredOwnCount(false), 3);
});

test("championRunState : absent = plein, hp_frac repris, mort detectee", () => {
  assert.deepEqual(CU.championRunState({}, "x"), { hpFrac: 1, dead: false });
  assert.deepEqual(CU.championRunState({ x: { hp_frac: 0.4 } }, "x"), { hpFrac: 0.4, dead: false });
  assert.deepEqual(CU.championRunState({ x: { hp_frac: 0, dead: true } }, "x"), { hpFrac: 0, dead: true });
  assert.deepEqual(CU.championRunState(null, "x"), { hpFrac: 1, dead: false });
});

test("aggregateUsesByDay : agrege par jour, jours recents d abord, 3 noms max", () => {
  const uses = [
    { day: "2026-08-23", commission: 5, points: 2, borrower_name: "Alice" },
    { day: "2026-08-24", commission: 0, points: 2, borrower_name: "Bob" },
    { day: "2026-08-24", commission: 12, points: 0, borrower_name: "Carol" },
    { day: "2026-08-24", commission: 3, points: 2, borrower_name: "Bob" },
    { day: "2026-08-24", commission: 1, points: 0, borrower_name: "Dave" },
    { day: "2026-08-24", commission: 1, points: 0, borrower_name: "Eve" },
  ];
  const agg = CU.aggregateUsesByDay(uses);
  assert.equal(agg.length, 2);
  assert.equal(agg[0].day, "2026-08-24");
  assert.deepEqual({ f: agg[0].fights, c: agg[0].commission, p: agg[0].points }, { f: 5, c: 17, p: 4 });
  assert.deepEqual(agg[0].names, ["Bob", "Carol", "Dave"]);   // distincts, 3 max
  assert.deepEqual({ f: agg[1].fights, c: agg[1].commission }, { f: 1, c: 5 });
  assert.deepEqual(CU.aggregateUsesByDay([]), []);
});

test("mergeDays : chiffres serveur exhaustifs, noms des lignes locales, repli sans days", () => {
  // Le cas vecu : 21 locations dans la journee, fenetre de 20 lignes → l agregat
  // local disait « 20 combats, +0 points » ; les chiffres serveur font foi.
  const uses = Array.from({ length: 20 }, () => ({ day: "2026-08-25", commission: 2, points: 0, borrower_name: "Bob" }));
  const days = [{ day: "2026-08-25", fights: 21, commission: 52, points: 2 }];
  const m = CU.mergeDays(days, uses);
  assert.deepEqual(m, [{ day: "2026-08-25", fights: 21, commission: 52, points: 2, names: ["Bob"] }]);
  // Jour serveur sans ligne locale (purge des 20) : noms vides, chiffres gardes.
  const m2 = CU.mergeDays([{ day: "2026-08-20", fights: 3, commission: 9, points: 2 }], uses);
  assert.deepEqual(m2[0].names, []);
  // Vieux serveur sans days : repli sur l agregat local.
  const repli = CU.mergeDays(undefined, uses);
  assert.equal(repli[0].fights, 20);
});

test("borrowExpire : un champion epuise retire l emprunt, un absent le laisse au combat", () => {
  const borrow = { owner_id: "op_1", owner_wallet: "bc1qowner", name: "NAZZERU" };
  // Plafond du jour atteint : l emprunt ne peut pas rester « Champion actif ».
  assert.equal(CU.borrowExpire([{ owner_id: "op_1", epuise: true }], borrow), true);
  // Encore disponible : on garde.
  assert.equal(CU.borrowExpire([{ owner_id: "op_1", epuise: false, uses_today: 3 }], borrow), false);
  // Absent de la liste (hors des 10 affiches) : on GARDE, le combat tranche (409).
  assert.equal(CU.borrowExpire([{ owner_id: "op_2", epuise: true }], borrow), false);
  // Repli sur l adresse quand le serveur ne sert pas encore d identifiant opaque.
  assert.equal(CU.borrowExpire([{ owner_wallet: "bc1qowner", epuise: true }], { owner_wallet: "bc1qowner" }), true);
  // Aucun emprunt / liste vide : jamais d expiration.
  assert.equal(CU.borrowExpire([{ owner_id: "op_1", epuise: true }], null), false);
  assert.equal(CU.borrowExpire(undefined, borrow), false);
});

const own = {roster:[{id:"A"},{id:"B"},{id:"C"},{id:"D"}],selected:["A","B","C"],championsList:[],championBorrow:null,championReplacedId:null};
const loan={owner_id:"op_x",beast:{id:"champX"}},loan2={owner_id:"op_y",beast:{id:"champY"}};
test("troisième entité mémorisée, retrouvée après changement de champion et rechargement",()=>{
 let s=CU.pickBorrowState(own,loan);assert.deepEqual(s.selected,["A","B"]);assert.equal(s.championReplacedId,"C");
 s=JSON.parse(JSON.stringify(CU.pickBorrowState(s,loan2)));assert.equal(s.championReplacedId,"C");
 assert.equal(CU.clearBorrowState(s,loan),s,"un ancien résultat ne doit pas annuler le nouvel emprunt");
 s=CU.clearBorrowState(s,loan2);assert.deepEqual(s.selected,["A","B","C"]);assert.equal(s.championReplacedId,null);assert.equal(s.championBorrow,null);
});
test("restauration sans écraser un changement volontaire, sans doublon ni entité morte/absente",()=>{
 const s=CU.pickBorrowState(own,loan);
 assert.deepEqual(CU.clearBorrowState({...s,selected:["A","D"]},loan).selected,["A","D","C"]);
 assert.deepEqual(CU.clearBorrowState({...s,selected:["A","D","B"]},loan).selected,["A","D","B"]);
 assert.deepEqual(CU.clearBorrowState({...s,selected:["A","C"]},loan).selected,["A","C"]);
 assert.deepEqual(CU.clearBorrowState({...s,roster:own.roster.filter(b=>b.id!=="C")},loan).selected,["A","B"]);
 assert.deepEqual(CU.restoreBorrowSelection(s,{C:{dead:true,hp_frac:0}}),["A","B"],"auto tour exclut l’entité morte");
 assert.deepEqual(CU.clearBorrowState(s,loan,{C:{dead:true,hp_frac:0}}).selected,["A","B","C"],"la fatigue de la Tour ne doit pas toucher la Fosse");
});

test("sortir de la Tour vers la Fosse rend le trio même si le prêt est encore valide",()=>{const s=CU.pickBorrowState({...own,view:"tour"},loan);const out=CU.leaveBorrowView(s,"fosse");assert.equal(out.view,"fosse");assert.deepEqual(out.selected,["A","B","C"]);assert.equal(out.championBorrow,null);assert.equal(out.championReplacedId,null);assert.deepEqual(CU.leaveBorrowView(JSON.parse(JSON.stringify(s)),"team").selected,["A","B","C"]);});
