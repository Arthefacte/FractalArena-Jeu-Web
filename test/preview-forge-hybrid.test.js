"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function fixture(hostname="127.0.0.1", preview=true) {
  const window = {FA_LOCAL_PREVIEW:preview};
  const ctx = vm.createContext({window,location:{hostname}});
  for (const name of ["data.js","forge-ui.js","expeditions-ui.js","talents-data.js","preview-forge.js"]) {
    const file=path.join(__dirname,"..",name);
    vm.runInContext(fs.readFileSync(file,"utf8"),ctx,{filename:name});
  }
  const D=window.FA_DATA,F=window.FA_PREVIEW_FORGE;
  const one={...D.mintBeast("HashByte-1","Common",1,"C"), id:"kept"};
  const two={...D.mintBeast("Miner-1","Common",2,"C"), id:"mate"};
  return {D,F,one,two,g:F?{...F.seed(),roster:[one,two],selected:[one.id,two.id]}:null};
}

test("rarity XP prices use the curve and subtract earned XP",()=>{
  const {D,F,one}=fixture();
  const tiers=[
    ["Common",100,495000,2970,100],
    ["Rare",100,618750,7425,125],
    ["Epic",100,742500,17820,150],
    ["Legendary",200,2985000,95520,150]
  ];
  for(const [rarity,threshold,xp,cost,perLevel] of tiers){
    const quote=F.rarityQuote({...one,rarity});
    assert.deepEqual([quote.threshold,quote.xp,quote.cost],[threshold,xp,cost]);
    assert.equal(D.xpToNext({rarity,level:1}),perLevel);
    assert.equal(D.xpToNext({rarity,level:90}),90*perLevel);
    const partial=F.rarityQuote({...one,rarity,level:threshold-1,xp:(threshold-1)*perLevel-1});
    assert.equal(partial.xp,1);
    assert.equal(partial.cost,1);
  }
  const rareAt90=F.rarityQuote({...one,rarity:"Rare",level:90,xp:10000});
  assert.equal(rareAt90.xp,108125);
  assert.equal(rareAt90.cost,1298);
  assert.equal(F.rarityQuote({...one,level:90}).xp,94500);
  assert.equal(F.rarityQuote({...one,level:90,xp:123}).xp,94377);
  assert.equal(F.rarityQuote({...one,level:99,xp:9899}).cost,1);
  const max=F.rarityQuote({...one,rarity:"Legendary"});
  assert.equal(max.threshold,200);
  assert.equal(max.xp,2985000);
  assert.equal(max.cost,95520);
  assert.equal(F.rarityQuote({...one,rarity:"Legendary",level:200}),null);
  assert.ok(F.rarityQuote({...one,level:90}).cost<F.rarityQuote(one).cost);
  assert.ok(F.rarityQuote({...one,rarity:"Rare"}).cost>F.rarityQuote(one).cost);
});

test("a paid XP boost advances exactly one rarity and preserves the roster and identity",()=>{
  for(const existing of [false,true]){
    const {F,one,two,g}=fixture();
    if(existing)one.fusion_art={primary:one.type,secondary:"GENESIS"};
    one.talents={"25":"existing"};
    const q=F.rarityQuote(one),balance=g.liquid;
    assert.equal(F.execute(g,"rarityXp",one.id,q.cost-1).ok,false);
    assert.equal(g.liquid,balance);
    g.liquid=0;
    assert.equal(F.execute(g,"rarityXp",one.id,q.cost).ok,false);
    g.liquid=balance;
    const r=F.execute(g,"rarityXp",one.id,q.cost);
    assert.equal(r.ok,true);
    assert.equal(r.beast.id,one.id);
    assert.equal(r.beast.rarity,"Rare");
    assert.equal(r.beast.fusion_art,one.fusion_art);
    assert.equal(r.beast.level,1);
    assert.equal(r.beast.xp,0);
    assert.equal(r.beast.respec_free,true);
    assert.deepEqual({...r.beast.talents},{"25":"existing","50":null,"75":null});
    assert.equal(g.liquid,balance-q.cost);
    assert.deepEqual([...g.roster],[r.beast,two]);
    assert.deepEqual([...g.selected],[one.id,two.id]);
    assert.equal(F.execute(g,"rarityXp",one.id,q.cost).ok,false);
  }
});

test("the Legendary cap boost preserves rarity, base stats, rank and respec status",()=>{
  const {F,one,two,g}=fixture();
  Object.assign(one,{rarity:"Legendary",level:190,xp:123,respec_free:false,talents:{"25":"existing","50":null,"75":null}});
  const q=F.rarityQuote(one),balance=g.liquid;
  assert.equal(q.xp,291627);
  assert.equal(q.rarityUpgrade,false);
  assert.equal(q.cost,9333);
  const result=F.execute(g,"rarityXp",one.id,q.cost);
  assert.equal(result.ok,true);
  assert.deepEqual(JSON.parse(JSON.stringify(result.beast)),JSON.parse(JSON.stringify({...one,level:200,xp:0})));
  assert.equal(g.liquid,balance-q.cost);
  assert.deepEqual([...g.roster],[result.beast,two]);
  assert.equal(F.execute(g,"rarityXp",one.id,q.cost).ok,false);
});

test("the separate preview changes only fusion art, without charge or sacrifice",()=>{
  const {D,F,one,two,g}=fixture();
  const before={fa:g.liquid,gold:g.ticketsGold,silver:g.ticketsSilver};
  const r=F.execute(g,"hybridize",one.id,two.id);
  assert.equal(r.ok,true);
  const {fusion_art,...base}=r.beast;
  assert.deepEqual({...base},one);
  assert.equal(fusion_art.primary,one.type);
  assert.equal(fusion_art.secondary,two.type);
  assert.ok(D.fusionArtKey(r.beast));
  assert.deepEqual([...g.roster],[r.beast,two]);
  assert.deepEqual([...g.selected],[one.id,two.id]);
  assert.deepEqual({fa:g.liquid,gold:g.ticketsGold,silver:g.ticketsSilver},before);
  assert.equal(F.execute(g,"hybridize",one.id,one.id).ok,false);
  g.roster[1]={...one,id:two.id};
  assert.equal(F.execute(g,"hybridize",one.id,two.id).ok,false);
});

test("the test mechanics do not install on a public host or without preview",()=>{
  assert.equal(fixture("fractalarena.com").F,undefined);
  const liveMode=fixture("localhost",false);
  assert.equal(liveMode.F,undefined);
  assert.equal(liveMode.D.xpToNext({level:90,rarity:"Legendary"}),9000);
});


test("preview rank 2/2/3 keeps the chosen card and returns donor equipment across the full progression",()=>{
  const {D,F,one,two,g}=fixture();
  const attached=g.equipment[0],keptItem=g.equipment[1],unrelated=g.equipment[2];
  g.equipment=[{...attached,equipped_to:two.id},{...keptItem,equipped_to:one.id},unrelated];
  Object.assign(one,{level:25,xp:127,rarity:"Epic",talents:{"25":"kept"},custom_name:"Kept",summon_roll_pct:90,
    fusion_art:{primary:one.type,secondary:"GENESIS"},relic_id:keptItem.id});
  two.rarity="Epic";
  g.liquid=0;
  assert.equal(F.execute(g,"rankFuse",[one.id,one.id],one.id).ok,false);
  assert.equal(F.execute(g,"rankFuse",[one.id,two.id],"not-owned").ok,false);
  const wrong={...two,id:"wrong",rarity:"Rare"};
  g.roster.push(wrong);
  assert.equal(F.execute(g,"rankFuse",[one.id,wrong.id],one.id).ok,false);
  assert.equal(F.execute(g,"rankFuse",[one.id,two.id,wrong.id],one.id).ok,false);
  let kept=one;
  for(const [rank,next,n] of [["C","B",1],["B","A",1],["A","S",2]]){
    assert.equal(F.rankRecipe(kept).donors,n);
    const materials=rank==="C"?[two]:Array.from({length:n},(_,i)=>({...two,rank,id:"mat-"+rank+i}));
    if(rank!=="C")g.roster.push(...materials);
    assert.equal(F.execute(g,"rankFuse",[kept.id,...materials.slice(1).map(b=>b.id)],kept.id).ok,false);
    const gold=g.ticketsGold;
    const method=rank==="A"?"gold":"silver",cost={C:100,B:30,A:4}[rank];
    const r=F.execute(g,"rankFuse",[kept.id,...materials.map(b=>b.id)],kept.id,method,cost);
    assert.equal(g.ticketsGold,gold-(rank==="A"?4:0));
    assert.equal(r.ok,true);
    assert.equal(r.newRank,next);
    assert.equal(g.liquid,0);
    assert.equal(g.roster.includes(wrong),true);
    assert.ok(materials.every(b=>!g.roster.includes(b)));
    assert.deepEqual([...g.selected],[one.id]);
    assert.deepEqual([...r.equipmentDetached],rank==="C"?[attached.id]:[]);
    const withoutBase=(b)=>Object.fromEntries(Object.entries(b).filter(([k])=>!k.startsWith("base_")));
    assert.deepEqual(withoutBase(r.beast),{...withoutBase(one),rank:next});
    assert.equal(r.beast.base_atk,Math.floor(kept.base_atk*D.RANK_FACTOR[next]/D.RANK_FACTOR[rank]));
    kept=r.beast;
  }
  assert.equal(g.equipment[0].equipped_to,null);
  assert.equal(g.equipment[1].equipped_to,one.id);
  assert.equal(g.equipment[2],unrelated);
  assert.equal(F.rankRecipe(kept),null);
  assert.equal(F.execute(g,"rankFuse",[kept.id],kept.id).ok,false);
});

test("rank test stock follows the chosen rarity and cannot overwrite existing cards",()=>{
  const {F,g,one}=fixture(),before=g.roster.length;
  assert.equal(F.execute(g,"rankTestStock","invalid").ok,false);
  assert.equal(F.execute(g,"rankTestStock","Legendary").ok,true);
  const added=g.roster.slice(before);
  assert.deepEqual([...added.map(b=>b.rank)],["C","C","B","A","A"]);
  assert.ok(added.every(b=>b.rarity==="Legendary"));
  assert.equal(g.roster[0],one);
  assert.equal(new Set(g.roster.map(b=>b.id)).size,before+added.length);
});

test("rank upgrade debits only the confirmed payment and never consumes materials on refusal",()=>{
  for(const [rank,fa,silver,n] of [["C",10000,100,1],["B",30000,30,1],["A",50000,50,2]]){
    const methods=[["fa","liquid",fa],["silver","ticketsSilver",silver]];
    if(rank==="A")methods.push(["gold","ticketsGold",4]);
    for(const [method,field,cost] of methods){
      const {F,g,one,two}=fixture();
      one.rank=two.rank=rank;
      if(n===2)g.roster.push({...two,id:"third"});
      const ids=g.roster.map(b=>b.id);
      const baseline=()=>[g.liquid,g.ticketsSilver,g.ticketsGold,g.roster.map(b=>b.id)];
      const before=baseline();
      assert.deepEqual(Object.keys(F.rankRecipe(one).prices),methods.map(([way])=>way));
      if(rank!=="A"){
        assert.equal(F.rankPayment(g,F.rankRecipe(one),"gold"),null);
        assert.equal(F.execute(g,"rankFuse",ids,one.id,"gold",4).ok,false);
        assert.deepEqual(baseline(),before);
      }
      for(const [way,quote] of [[undefined,undefined],["fa,silver",cost],[method,cost-1]]){
        assert.equal(F.execute(g,"rankFuse",ids,one.id,way,quote).ok,false);
        assert.deepEqual(baseline(),before);
      }
      const prior=g[field];g[field]=cost-1;
      const low=baseline();
      assert.equal(F.execute(g,"rankFuse",ids,one.id,method,cost).ok,false);
      assert.deepEqual(baseline(),low);
      g[field]=prior;
      assert.equal(F.execute(g,"rankFuse",ids,one.id,method,cost).ok,true);
      const expected=before.slice(0,3);
      expected[["liquid","ticketsSilver","ticketsGold"].indexOf(field)]-=cost;
      assert.deepEqual(baseline(),[...expected,[one.id]]);
    }
  }
});

test("specialization is deterministic, budget neutral and billed only after exact confirmation",()=>{
  const {F,g,one}=fixture();
  Object.assign(one,{base_hp:500,base_spd:100,base_def:120,base_atk:80,base_mag:70,xp:12,level:3,custom_name:"Kept"});
  const snapshot=JSON.stringify(g), q=F.specializeQuote(one,"def","spd",12);
  assert.equal(q.available,20);
  assert.equal(q.cost,1000);
  assert.equal(F.specializeQuote(one,"def","spd",12).token,q.token);
  assert.equal(JSON.stringify(g),snapshot);
  const attempt=(n,t)=>F.execute(g,"specialize",one.id,"def","spd",n,t);
  assert.equal(attempt(21,q.token).ok,false);
  assert.equal(attempt(12,"stale").ok,false);
  assert.equal(F.specializeQuote(one,"def","def",1),null);
  assert.equal(F.specializeQuote(one,"bad","spd",1),null);
  assert.equal(F.specializeQuote(one,"def","spd",1.5),null);
  assert.equal(JSON.stringify(g),snapshot);
  const initial=g.liquid;g.liquid=999;
  const low=JSON.stringify(g);
  assert.equal(attempt(12,q.token).reason,"solde_insuffisant");
  assert.equal(JSON.stringify(g),low);
  g.liquid=initial;
  const r=attempt(12,q.token);
  assert.equal(r.ok,true);
  const {previewSpecAnchor,...beast}=r.beast;
  assert.deepEqual(beast,{...one,base_def:108,base_spd:112});
  assert.deepEqual([...previewSpecAnchor],[500,80,120,100,70]);
  assert.equal(g.roster[0],r.beast);
  assert.equal(g.liquid,initial-1000);
  assert.deepEqual([...g.selected],[one.id,"mate"]);
  const settled=JSON.stringify(g);
  assert.equal(attempt(12,q.token).ok,false);
  assert.equal(JSON.stringify(g),settled);
  assert.equal(F.specializeQuote(g.roster[0],"def","spd",9).next,null);
  const max=F.specializeQuote(g.roster[0],"def","spd",8);
  assert.equal(attempt(8,max.token).ok,true);
  assert.equal(F.specializeQuote(g.roster[0],"atk","spd",1).available,0);
  const inverse=F.specializeQuote(g.roster[0],"spd","def",20);
  assert.equal(F.execute(g,"specialize",one.id,"spd","def",20,inverse.token).ok,true);
  assert.equal(g.roster[0].base_spd,100);
  assert.equal(g.roster[0].base_def,120);
});

test("an old specialization quote cannot be used after a promotion and the original profile survives it",()=>{
  const {F,g,one,two}=fixture();
  Object.assign(one,{base_hp:500,base_spd:100,base_def:120,base_atk:80,base_mag:70});
  const first=F.specializeQuote(one,"def","spd",12);
  assert.equal(F.execute(g,"specialize",one.id,"def","spd",12,first.token).ok,true);
  const later=F.specializeQuote(g.roster[0],"def","spd",1);
  const ranked=F.execute(g,"rankFuse",[one.id,two.id],one.id,"fa",10000);
  assert.equal(ranked.ok,true);
  assert.deepEqual([...ranked.beast.previewSpecAnchor],[500,80,120,100,70]);
  const balance=g.liquid;
  assert.equal(F.execute(g,"specialize",one.id,"def","spd",1,later.token).ok,false);
  assert.equal(g.liquid,balance);
  assert.ok(F.specializeQuote(ranked.beast,"def","spd",1).available<20);
});
