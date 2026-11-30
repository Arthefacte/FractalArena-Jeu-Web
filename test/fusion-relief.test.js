const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.join(__dirname,'..'),dir=path.join(root,'assets/25d/fusions');
const hash=data=>crypto.createHash('sha256').update(data).digest('hex');

test('120 reliefs propres aux silhouettes : source, profondeur, lumière et budget',()=>{
 const keys=new Set(),depths=new Set();
 for(const primary of ['hbit','block','genesis','ledger','network','miner'])for(const secondary of ['hbit','block','genesis','ledger','network','miner']){
  if(primary===secondary)continue;
  for(const rank of ['C','B','A','S']){
   const key=primary+'-'+secondary+'-'+rank,file=fs.readFileSync(path.join(dir,key+'.json')),profile=JSON.parse(file);
   assert.equal(profile.key,key);assert.equal(profile.schema,1);assert.equal(profile.id,6);assert.equal(profile.grid,65);
   assert.equal(profile.source,'assets/entities/fusions/'+key+'.webp');
   assert.equal(hash(fs.readFileSync(path.join(root,profile.source))),profile.sourceSha256);
   const depth=Buffer.from(profile.depth,'base64');assert.equal(depth.length,65*65);
   assert.ok(Math.max(...depth)-Math.min(...depth)>70,key+' volume réel');
   assert.ok(file.length<8*1024,key+' chargement léger');
   for(let i=0;i<65;i++){assert.ok(depth[i]<10);assert.ok(depth[64*65+i]<10);}
   assert.ok(profile.cores.length<=3);for(const [x,y,rx,ry] of profile.cores)assert.ok(x>0&&x<1&&y>0&&y<1&&rx>0&&rx<.1&&ry>0&&ry<.1);
   keys.add(key);depths.add(hash(depth));
  }
 }
 assert.equal(keys.size,120);assert.equal(depths.size,120,'aucun profil de rang ou de paire réutilisé');
});
