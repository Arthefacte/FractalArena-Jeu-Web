"use strict";
// Derive the resting sole/pedestal from the actual battle cutouts, not their canvas edge.
// Ignore sparse semi-transparent sparks and shadows: require a substantial opaque row.
const fs=require("node:fs");
const path=require("node:path");
const sharp=require("sharp");
const root=path.join(__dirname,"..");
const originals=["HashByte","Miner","Block","LEDGER","Network","Genesis"].map(name=>"assets/entities/"+name+".webp");
const groups=["original-ranks","fusions"].flatMap(group=>{
  const dir="assets/entities/"+group;
  return fs.readdirSync(path.join(root,dir)).filter(name=>name.endsWith(".webp")).sort().map(name=>dir+"/"+name);
});
const files=[...originals,"assets/entities/miner-articulated/Miner.webp",...groups].sort();

async function support(file) {
  const {data,info:{width,height,channels}}=await sharp(path.join(root,file)).toColourspace("srgb").ensureAlpha().raw().toBuffer({resolveWithObject:true});
  if(width!==height||channels!==4)throw new Error("Battle cutout must be square RGBA: "+file);
  const minimum=Math.max(3,Math.floor(width*.012));
  for(let y=height-1;y>=Math.floor(height*.6);y--){
    let count=0;
    for(let x=0;x<width;x++)if(data[(y*width+x)*4+3]>160)count++;
    if(count>=minimum)return Math.round((y+.5)*10000/height)/100;
  }
  throw new Error("No grounded lower silhouette: "+file);
}

(async()=>{
  const values=[];
  for(const file of files)values.push(" "+JSON.stringify(file)+":"+await support(file)+",");
  const block="// BEGIN COMBAT SOLES (node tools/calibrate-combat-ground.cjs)\nconst COMBAT_SOLES={\n"+
    values.join("\n")+"\n};\n// END COMBAT SOLES";
  const file=path.join(root,"interface.jsx");
  const original=fs.readFileSync(file,"utf8");
  const pattern=/\/\/ BEGIN COMBAT SOLES[^\n]*[\s\S]*?\/\/ END COMBAT SOLES/;
  if(!pattern.test(original))throw new Error("Missing combat sole markers");
  const updated=original.replace(pattern,block);
  if(updated!==original){
    if(process.argv.includes("--check"))throw new Error("Combat cutout calibration is stale.");
    fs.writeFileSync(file,updated);
  }
  console.log(values.length+" combat cutouts calibrated.");
})().catch(err=>{console.error(err);process.exitCode=1;});
