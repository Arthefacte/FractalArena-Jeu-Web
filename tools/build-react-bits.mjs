// Reproducible, local build. Install/pin esbuild 0.28.2 separately or set
// FA_ESBUILD_PATH to its module directory; no runtime library or React copy.
import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const esbuild = require(process.env.FA_ESBUILD_PATH || "esbuild");
if (esbuild.version !== "0.28.2") throw new Error("React Bits requires esbuild 0.28.2");
const shim = `const React = window.React;
export default React;
export const useRef = React.useRef, useEffect = React.useEffect;`;
await esbuild.build({
  absWorkingDir: root,
  entryPoints: ["tools/react-bits/entry.jsx"],
  outfile: "vendor/react-bits-fa.js",
  bundle: true, format: "iife", minify: true,
  jsx: "transform", jsxFactory: "React.createElement", jsxFragment: "React.Fragment",
  banner:{js:"/*! React Bits (c) 2026 David Haz; MIT + Commons Clause; see vendor/react-bits-LICENSE.md. */"},
  plugins:[
    {name:"react-global", setup(build) {
      build.onResolve({filter:/^react$/},()=>({path:"react",namespace:"fa-react-global"}));
      build.onLoad({filter:/.*/,namespace:"fa-react-global"},()=>({contents:shim,loader:"js"}));
      // Upstream source is kept byte-identical. Classic JSX requires the namespace;
      // prepend an import during build only, while keeping upstream exports/hooks.
      build.onLoad({filter:/[\\/](SpotlightCard|ShinyText)\.jsx$/},async args=>({
        contents:'import React from "react";\n'+await readFile(args.path,"utf8"),
        resolveDir:path.dirname(args.path), loader:"jsx"
      }));
    }}
  ],
  define:{"process.env.NODE_ENV":'"production"'}
});
