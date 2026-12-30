import {build} from "esbuild";
import fs from "node:fs";
import path from "node:path";
const out=path.resolve(import.meta.dirname,"..","arena-reorder-dnd.js");
const reactGlobals={name:"fa-existing-react",setup(builder){
  builder.onResolve({filter:/^(react|react-dom)(\/.*)?$/},args=>({path:args.path,namespace:"fa-react-global"}));
  builder.onLoad({filter:/.*/,namespace:"fa-react-global"},args=>{
    if(args.path==="react")return {contents:"module.exports = window.React;",loader:"js"};
    if(args.path==="react-dom"||args.path==="react-dom/client")return {contents:"module.exports = window.ReactDOM;",loader:"js"};
    if(args.path==="react/jsx-runtime"||args.path==="react/jsx-dev-runtime")return {contents:"const React=window.React;const make=(type,props,key)=>React.createElement(type,key==null?props:{...props,key});module.exports={Fragment:React.Fragment,jsx:make,jsxs:make,jsxDEV:make};",loader:"js"};
    throw new Error("Unreviewed React entry "+args.path);
  });
}};
const result=await build({absWorkingDir:import.meta.dirname,entryPoints:["entry.jsx"],bundle:true,format:"iife",minify:true,jsx:"transform",platform:"browser",outfile:out,define:{"process.env.NODE_ENV":'"production"'},plugins:[reactGlobals],metafile:true,legalComments:"inline"});
if(Object.keys(result.metafile.inputs).some(s=>/node_modules[\\/](react|react-dom)[\\/]/.test(s)))throw new Error("Second React copy bundled");
if(!Object.keys(result.metafile.inputs).some(s=>s.includes("fa-react-global:react")))throw new Error("Missing global React shim");
for(const file of ["@dnd-kit/core","@dnd-kit/sortable","@dnd-kit/utilities","@dnd-kit/accessibility"]){
 const license=fs.readFileSync(path.resolve(import.meta.dirname,"node_modules",file,"LICENSE"));
 fs.writeFileSync(path.resolve(import.meta.dirname,"..","LICENSE-"+file.replace(/[@/]/g,"-")+".txt"),license);
}
const bytes=fs.statSync(out).size;
console.log("arene-dnd IIFE: "+bytes+" bytes, global React only");