const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..'),context={window:{}};
vm.runInNewContext(fs.readFileSync(path.join(root,'data.js'),'utf8'),context);
const D=context.window.FA_DATA;
const campaign=fs.readFileSync(path.join(root,'campaign.jsx'),'utf8');
const fosse=fs.readFileSync(path.join(root,'fosse.jsx'),'utf8');
const readFunction=(source,pattern)=>vm.runInNewContext('('+source.match(pattern)[0]+')',{D});
const campMeta=readFunction(campaign,/function campMeta\(b\) \{[\s\S]*?\n\}/);
const champMeta=readFunction(campaign,/function champIdleMeta\(champ\) \{[\s\S]*?\n\}/);
const fosseMeta=readFunction(fosse,/function beastMeta\(b, rarityXpV2\) \{[\s\S]*?\n  \}/);

test('la carte de la Fosse respecte la courbe annoncée par le serveur',()=>{
 const b={...D.mintBeast('HashByte-1','Rare',1,'C'),level:3,xp:325};
 assert.equal(fosseMeta(b,true).xpMax,375);
 assert.equal(fosseMeta(b,false).xpMax,300);
});

test('les cartes de combat conservent le visuel des 120 fusions du roster',()=>{
 for(const primary of Object.keys(D.FUSION_ART_TYPES))for(const secondary of Object.keys(D.FUSION_ART_TYPES)){
  if(primary===secondary)continue;
  for(const rank of D.RANK_LIST){
   const b={...D.mintBeast(D.TYPE_LABEL[primary]+'-1','Rare',null,rank),fusion_art:{primary,secondary}};
   for(const meta of [campMeta(b),fosseMeta(b),champMeta({beast:{...b,stats:{hp:290,atk:15}}})]){
    assert.equal(D.fusionArtKey(meta),D.fusionArtKey(b));
    assert.equal(D.artFor(meta),D.artFor(b));
    assert.equal(meta.name,D.displayName(b));
    assert.equal(meta.rank,rank);
   }
   assert.equal(campMeta(b).maxHp,D.eff(b,'hp'));
   assert.equal(fosseMeta(b).atk,D.eff(b,'atk'));
  }
 }
});

test('les entités originales et les emplacements vides gardent leur affichage',()=>{
 const b=D.mintBeast('HashByte-1','Common',1,'C');
 for(const project of [campMeta,fosseMeta]){
  assert.equal(project(null),null);
  assert.equal(D.fusionArtKey(project(b)),null);
  assert.equal(D.artFor(project(b)),D.artFor(b));
 }
});
