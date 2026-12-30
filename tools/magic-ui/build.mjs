import path from "node:path";
import { createRequire } from "node:module";
import fs from "node:fs";
const here = import.meta.dirname;
const dep = path.resolve(process.env.FA_UI_NODE_MODULES || path.join(here, "node_modules"));
const require = createRequire(path.join(dep,"__magic_build__.js"));
const { build } = require("esbuild");
const reactShim = {
  name:"fa-existing-react",
  setup(b) {
    b.onResolve({filter:/^react(-dom)?$/}, a => ({path:a.path,namespace:"fa-existing-react"}));
    b.onLoad({filter:/.*/,namespace:"fa-existing-react"},a=>({contents:"module.exports = window."+ (a.path==="react"?"React":"ReactDOM")+";",loader:"js"}));
  },
};
for(const [name,version] of [["esbuild","0.28.2"],["motion","15.0.4"],["react","18.3.1"],["react-dom","18.3.1"]]){
  const metadata=JSON.parse(fs.readFileSync(path.join(dep,name,"package.json"),"utf8"));
  if(metadata.version!==version)throw Error("Expected "+name+" "+version);
}
const result=await build({entryPoints:[path.join(here,"reveal-border.tsx")],bundle:true,format:"iife",minify:true,define:{"process.env.NODE_ENV":'"production"'},nodePaths:[dep],plugins:[reactShim],outfile:path.join(here,"../../vendor/magic-ui-border-beam.min.js"),metafile:true,legalComments:"none",banner:{js:"/*! Magic UI Border Beam, MIT; see magic-ui-border-beam-LICENSE.txt. */"},target:"chrome100"});
const inputs=Object.keys(result.metafile.inputs);
if(inputs.some(p=>/react[/\\]cjs[/\\]react\.production\.min\.js$/.test(p)))throw Error("Duplicate React");
console.log("Magic UI Border Beam compiled; no bundled React core; "+Object.values(result.metafile.outputs)[0].bytes+" bytes.");
