
const fs=require('node:fs'),p=require('node:path'),sharp=require('sharp'),a=require('node:assert/strict');
(async()=>{
 const input='../preparation/pools-icons-source.png';
 const {data,info}=await sharp(input).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 a.equal(info.channels,4);const side=info.height;a.equal(info.width,side*3);
 const dest='assets/pool-icons',out='../preparation/pools-icons';fs.mkdirSync(dest,{recursive:true});fs.mkdirSync(out,{recursive:true});
 for (const [i,k,label] of [[0,'buyback','Rachat'],[1,'pot','Cagnotte'],[2,'burn','Burn']]){
  const left=side*i;let x0=side,y0=side,x1=0,y1=0,visible=0;
  for(let y=0;y<side;y++)for(let x=0;x<side;x++)if(data[((y*info.width)+left+x)*4+3]>28){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);visible++;}
  a.ok(visible>side*side*.13 && visible<side*side*.75,k+' alpha');
  a.ok(x0>6&&x1<side-6&&y0>6&&y1<side-6,k+' alpha margins');
  const b={left:left+x0-4,top:y0-4,width:x1-x0+9,height:y1-y0+9};
  const bg={r:0,g:0,b:0,alpha:0};
  const big=await sharp(input).extract(b).resize(232,232,{fit:'contain',background:bg}).extend({top:12,bottom:12,left:12,right:12,background:bg}).png().toBuffer();
  fs.writeFileSync(p.join(out,'Fractal-Arena-'+label+'.png'),big);
  const path=p.join(dest,k+'.webp');
  await sharp(big).resize(96,96).webp({quality:91,alphaQuality:100}).toFile(path);
  const stat=fs.statSync(path);a.ok(stat.size<14000,k);console.log(k,stat.size,b);
 }
 const f='buyback.jsx',s=fs.readFileSync(f,'utf8');
 const mod=s.replace(/function PoolMark\(\{ type \}\) \{[\s\S]*?\n\}(?=\nfunction TickerRow)/,()=>['function PoolMark({ type }) {','  return <img src={"assets/pool-icons/" + type + ".webp?v=551"} alt="" width="32" height="32" decoding="async" draggable="false" />;','}'].join('\n'));
 a.notEqual(mod,s);fs.writeFileSync(f,mod);
 const c='pool-console.css';fs.writeFileSync(c,fs.readFileSync(c,'utf8').replace('grid-template-columns:27px minmax','grid-template-columns:35px minmax').replace('width:26px;height:26px;color:var(--sigil)','width:34px;height:34px;color:var(--sigil)').replace('.pool-console .bb-icon svg{width:18px;height:18px}', '.pool-console .bb-icon img{display:block;width:30px;height:30px;object-fit:contain;max-width:none}'));
 const h='index.html';fs.writeFileSync(h,fs.readFileSync(h,'utf8').replace('pool-console.css?v=550','pool-console.css?v=551').replace('build/buyback.js?v=549','build/buyback.js?v=551'));
})().catch(e=>{console.error(e);process.exitCode=1});