const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),sharp=require('sharp');
const root=path.join(__dirname,'..'),manifest=JSON.parse(fs.readFileSync(path.join(root,'assets/25d/original-ranks/MANIFESTE.json'),'utf8'));
const hash=data=>crypto.createHash('sha256').update(data).digest('hex');

test('24 originaux : détourages et reliefs propres à chaque rang C/B/A/S',async()=>{
 assert.equal(manifest.count,24);assert.equal(manifest.entries.length,24);
 assert.equal(new Set(manifest.entries.map(e=>e.key)).size,24);
 assert.equal(new Set(manifest.entries.map(e=>e.webSha256)).size,24);
 for(const entry of manifest.entries){
  const webPath=path.join(root,entry.web),profilePath=path.join(root,entry.profile),image=fs.readFileSync(webPath),profileBytes=fs.readFileSync(profilePath),profile=JSON.parse(profileBytes);
  const {info,data}=await sharp(image).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  assert.equal(info.width,650,entry.key);assert.equal(info.height,650,entry.key);assert.ok(info.channels>=4,entry.key);
  let transparent=0;for(let i=3;i<data.length;i+=info.channels)if(data[i]===0)transparent++;
  assert.ok(transparent>0,entry.key+' transparence alpha réelle');
  assert.equal(image.length,entry.webBytes,entry.key);assert.ok(image.length<=400*1024,entry.key);
  assert.equal(hash(image),entry.webSha256,entry.key);
  assert.equal(profile.key,entry.key);assert.equal(profile.schema,1);assert.equal(profile.grid,65);
  assert.equal(profile.source,entry.web);assert.equal(profile.sourceSha256,hash(image));
  assert.equal(hash(Buffer.from(profileBytes.toString('utf8').replaceAll(String.fromCharCode(13) + String.fromCharCode(10), String.fromCharCode(10)), 'utf8')),entry.profileSha256);
  const depth=Buffer.from(profile.depth,'base64');assert.equal(depth.length,65*65,entry.key);
  assert.ok(Math.max(...depth)-Math.min(...depth)>40,entry.key+' relief distinctif');
 }
});
