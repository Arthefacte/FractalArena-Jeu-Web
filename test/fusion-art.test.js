const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const context = {window:{}};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../data.js'),'utf8'),context);
const D=context.window.FA_DATA;
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../build/interface.js'),'utf8'),{...context,React:{}});
const N=context.window.NewInterface;

test('les six entités originales affichent leurs 24 cartes de rang sans identité de fusion',()=>{
 const originals={HASH:['HashByte','HASHBYTE'],MINING:['Miner','miner-ecusson-fa/MINER'],BLOCK:['BLOCK','BLOCK'],LEDGER:['LEDGER','LEDGER'],NETWORK:['NETWORK','network-full-body/NETWORK'],GENESIS:['GENESIS','GENESIS']};
 const cards=new Set();
 for(const [type,[image_key,prefix]] of Object.entries(originals))for(const rank of D.RANK_LIST){
  const b={type,image_key,rank};
  assert.equal(D.fusionArtKey(b),null);
  const card=N.entityCardArt(b);
  assert.equal(card,`assets/original-evolutions/${prefix}_${rank}.webp`);
  assert.ok(!N.entityArt(b).includes('/fusions/'));
  assert.notEqual(card,N.entityArt(b));
  assert.ok(fs.statSync(path.join(__dirname,'..',card)).size<=400*1024);
  cards.add(card);
 }
 assert.equal(cards.size,24);
});

test('le portrait Network corps entier est livré en WebP sous le budget mobile',()=>{
 const portrait=fs.readFileSync(path.join(__dirname,'../assets/original-evolutions/network-full-body-original.webp'));
 assert.equal(portrait.toString('ascii',0,4),'RIFF');
 assert.equal(portrait.toString('ascii',8,12),'WEBP');
 assert.ok(portrait.length<=400*1024);
});

test('120 silhouettes de scène distinctes des cartes, avec sens et rang conservés',()=>{
 const sprites=new Set();
 for(const primary of Object.keys(D.FUSION_ART_TYPES))for(const secondary of Object.keys(D.FUSION_ART_TYPES)){
  if(primary===secondary)continue;
  for(const rank of D.RANK_LIST){
   const b={type:primary,rank,fusion_art:{primary,secondary}},sprite=N.entityArt(b);
   assert.equal(sprite,'assets/entities/fusions/'+D.FUSION_ART_TYPES[primary]+'-'+D.FUSION_ART_TYPES[secondary]+'-'+rank+'.webp');
   assert.ok(fs.existsSync(path.join(__dirname,'..',sprite)));
   assert.equal(N.entityCardArt(b),D.artFor(b));assert.notEqual(sprite,N.entityCardArt(b));sprites.add(sprite);
  }
 }
 assert.equal(sprites.size,120);
});
test('silhouettes : rang absent/invalide et entités originales',()=>{
 const b={type:'HASH',fusion_art:{primary:'HASH',secondary:'BLOCK'}};
 for(const rank of [undefined,'??'])assert.equal(N.entityArt({...b,rank}),'assets/entities/fusions/hbit-block-C.webp');
 assert.equal(N.entityArt({type:'HASH'}),'assets/entities/original-ranks/hashbyte-C.webp');
 for(const miner of [{type:'MINING'}, {image_key:'MINER'}, {name:'Miner #2'}]){
  assert.equal(N.entityArt(miner),'assets/entities/original-ranks/miner-C.webp');
 }
 assert.equal(N.entityCardArt({type:'HASH'}),'assets/entities/original-ranks/hashbyte-C.webp');
 assert.equal(N.entityArt({...b,fusion_art:{primary:'BLOCK',secondary:'HASH'}}),'assets/entities/original-ranks/hashbyte-C.webp');
 assert.equal(N.entityArt(null),'');
});
test('120 cartes : paire ordonnée × rang, présentes et sous le budget mobile',()=>{
 const files=new Set();
 for(const primary of Object.keys(D.FUSION_ART_TYPES)) for(const secondary of Object.keys(D.FUSION_ART_TYPES)) {
  if(primary===secondary)continue;
  for(const rank of D.RANK_LIST){
   const file=D.artFor({type:primary,rank,fusion_art:{primary,secondary}});
   assert.ok(file.includes(D.FUSION_ART_TYPES[primary]+'-'+D.FUSION_ART_TYPES[secondary]+'-'+rank));
   assert.ok(fs.statSync(path.join(__dirname,'..',file)).size<=400*1024);
   files.add(file);
  }
 }
 assert.equal(files.size,120);
});
test('fusion : rechargement JSON, rang legacy, noms et sens inverse',()=>{
 const b=JSON.parse(JSON.stringify({type:'HASH',name:'HashByte #1',image_key:'HashByte',fusion_art:{primary:'HASH',secondary:'BLOCK'}}));
 assert.equal(D.artFor(b),'assets/fusions/hbit-block-C.webp');
 assert.equal(D.artFor({...b,rank:'S'}),'assets/fusions/hbit-block-S.webp');
 assert.equal(D.artFor({...b,type:'BLOCK',fusion_art:{primary:'BLOCK',secondary:'HASH'},rank:'A'}),'assets/fusions/block-hbit-A.webp');
 assert.equal(D.displayName(b),'Hbit – Block');
 assert.equal(D.displayName({...b,custom_name:'Mon entité'}),'Mon entité');
});
test('pas de fusion inventée pour une ancienne entité, métadonnée invalide ou même type',()=>{
 const b={type:'HASH',name:'HashByte',image_key:'HashByte',rank:'B'};
 for(const fusion_art of [undefined,null,{}, {primary:'HASH',secondary:'HASH'},{primary:'BLOCK',secondary:'HASH'},{primary:'HASH',secondary:'../x'},{primary:'HASH',secondary:'toString'}]){
  assert.equal(D.artFor({...b,fusion_art}),'assets/original-evolutions/HASHBYTE_B.webp');
 }
});

test('le résultat serveur traverse l’action de fusion et le rechargement de sauvegarde',async()=>{
 const app=fs.readFileSync(path.join(__dirname,'../app.jsx'),'utf8');
 const body=app.slice(app.indexOf('    async fuse(id1,'),app.indexOf('    // Fusion de RANG'));
 const first={...D.mintBeast('HashByte-1','Common',1,'A'),id:'p'},second={...D.mintBeast('Block-1','Common',2,'A'),id:'s'};
 const output={...first,rarity:'Rare',fusion_art:{primary:'HASH',secondary:'BLOCK'}};
 let saved;
 const action=vm.runInNewContext('({'+body+'}).fuse',{
  D,I18N:{t:k=>k,localizeServerError:k=>k},API_URL:'http://localhost:3000',svOpts:()=>({}),
  gRef:{current:{wallet:'local-test',authToken:'test',roster:[first,second],ticketsGold:1,liquid:3000,locked:0}},
  setG:()=>{},applySave:save=>{saved=save;},
  fetch:async url=>({ok:true,json:async()=>url.includes('/forge/')?{status:'success',beast:output,new_rarity:'Rare',payment:'gold'}:{save:{creatures:[output]}}})
 });
 const result=await action('p','s','or');assert.equal(result.ok,true);assert.equal(result.beast,output);
 assert.equal(D.artFor(result.beast),'assets/fusions/hbit-block-A.webp');
 assert.equal(D.artFor(saved.creatures[0]),D.artFor(result.beast));
});
