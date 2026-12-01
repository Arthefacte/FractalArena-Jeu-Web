const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..'),context=vm.createContext({window:{},React:{}});
vm.runInContext(fs.readFileSync(path.join(root,'data.js'),'utf8'),context);
context.React={useEffect(){},useRef(){},useState(){}};
vm.runInContext(fs.readFileSync(path.join(root,'build/interface.js'),'utf8'),context);
const N=context.window.NewInterface;

test('les six originaux routent chacun leurs quatre silhouettes de rang',()=>{
 const originals={hashbyte:'HASH',miner:'MINING',block:'BLOCK',ledger:'LEDGER',network:'NETWORK',genesis:'GENESIS'};
 for(const [key,type] of Object.entries(originals))for(const rank of ['C','B','A','S']){
  const file=`assets/entities/original-ranks/${key}-${rank}.webp`;
  assert.ok(fs.existsSync(path.join(root,file)),file);
  assert.equal(N.entityArt({type,rank}),file);
 }
});

test('rang inventé sans fichier retombe sur le chemin historique',()=>{
 assert.equal(N.entityArt({type:'HASH',rank:'rang-invente'},()=>false),'assets/entities/HashByte.webp');
 assert.equal(N.entityArt({type:'MINING',rank:'rang-invente'},()=>false),'assets/entities/miner-articulated/Miner.webp');
});
