"use strict";
// Calibrate the visible contact of the exact stage cutout, without touching combat.
const fs=require("node:fs"),path=require("node:path"),sharp=require("sharp");
const root=path.join(__dirname,".."),assets="assets/entities/";
const originals=["HashByte","Miner","Block","LEDGER","Network","Genesis"].map(name=>assets+name+".webp");
const variants=["original-ranks","fusions"].flatMap(kind=>fs.readdirSync(path.join(root,assets,kind))
  .filter(name=>name.endsWith(".webp")).map(name=>assets+kind+"/"+name));
const files=[...originals,assets+"miner-articulated/Miner.webp",...variants].sort();
const round=x=>Math.round(x*100)/100;

async function anchor(file){
 const {data,info:{width,height,channels}}=await sharp(path.join(root,file)).toColourspace("srgb").ensureAlpha().raw().toBuffer({resolveWithObject:true});
 if(width!==height||channels!==4)throw Error("Expected square cutout: "+file);
 const opaque=(x,y)=>data[(y*width+x)*4+3]>160;
 let sole=-1;
 for(let y=height-1;y>=Math.floor(height*.6)&&sole<0;y--){
   let count=0;for(let x=0;x<width;x++)if(opaque(x,y))count++;
   if(count>=Math.max(3,Math.floor(width*.012)))sole=y;
 }
 if(sole<0)throw Error("No visible lower contact: "+file);
 let sum=0,count=0;
 for(let y=sole-Math.floor(height*.12);y<=sole;y++){
   for(let x=0;x<width;x++)if(opaque(x,y)){sum+=x+.5;count++;}
 }
 const floating=/(?:^|\/)(?:hashbyte|ledger)(?:-[CBAS])?\.webp$/i.test(file);
 // A trailing filament is not the centre of a floating chassis. On fusions
 // the limit also prevents strongly asymmetric cutouts from crossing slots.
 const x=floating?50:Math.min(56,Math.max(44,sum/count/width*100));
 return [round(x),round((sole+.5)/height*100),...(floating?[1]:[])];
}
(async()=>{
 const lines=[];
 for(const file of files)lines.push("  "+JSON.stringify(file.slice(assets.length))+":"+JSON.stringify(await anchor(file))+",");
 const marker="// BEGIN TEAM PEDESTAL ANCHORS";
 const block=marker+" (node tools/calibrate-team-socles.cjs)\nconst teamPedestalAnchors={\n"+lines.join("\n")+"\n};\n// END TEAM PEDESTAL ANCHORS";
 const target=path.join(root,"design-layout.jsx");
 const original=fs.readFileSync(target,"utf8");
 const pattern=/\/\/ BEGIN TEAM PEDESTAL ANCHORS[^\n]*[\s\S]*?\/\/ END TEAM PEDESTAL ANCHORS/;
 if(!pattern.test(original))throw Error("Team pedestal markers missing");
 const updated=original.replace(pattern,block);
 if(updated!==original){
  if(process.argv.includes("--check"))throw Error("Team pedestal contact table is stale");
  fs.writeFileSync(target,updated);
 }
 console.log(lines.length+" pedestals calibrated from real stage cutouts.");
})().catch(error=>{console.error(error);process.exitCode=1;});
