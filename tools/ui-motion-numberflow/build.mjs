import {build} from "esbuild";
import {statSync,readFileSync,writeFileSync} from "node:fs";
import {gzipSync} from "node:zlib";
import path from "node:path";
const globalReact={name:"existing-react",setup(b){b.onResolve({filter:/^react(-dom)?$/},a=>({path:a.path,namespace:"global-react"}));b.onLoad({filter:/.*/,namespace:"global-react"},a=>({contents:"module.exports = window."+ (a.path==="react"?"React":"ReactDOM")+";",loader:"js"}));}};
const root=path.resolve(import.meta.dirname,"../..");
for(const [entry,name,target] of [["motion-entry.mjs","FA_UI_MOTION","vendor/fa-ui-motion.min.js"],["number-entry.mjs","FA_UI_NUMBERFLOW","vendor/fa-ui-numberflow.min.js"]]){
 const outfile=path.join(root,target);
 const result=await build({absWorkingDir:import.meta.dirname,entryPoints:[entry],bundle:true,format:"iife",globalName:name,minify:true,define:{"process.env.NODE_ENV":'"production"'},plugins:[globalReact],outfile,metafile:true,legalComments:"linked",target:"chrome100"});
 const content=readFileSync(outfile); console.log(target,content.length,"bytes;",gzipSync(content).length,"gzip");
 if(Object.keys(result.metafile.inputs).some(x=>/node_modules\/react(?:-dom)?\//.test(x)))throw Error("React duplicate");
}