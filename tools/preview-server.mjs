import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const types={'.html':'text/html','.ico':'image/x-icon','.xml':'application/xml','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.woff':'font/woff','.woff2':'font/woff2','.glb':'model/gltf-binary','.webp':'image/webp','.avif':'image/avif','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.mp3':'audio/mpeg','.bin':'application/octet-stream'};
const port=Number(process.env.FA_PREVIEW_PORT||8137);
http.createServer(async(req,res)=>{try{
 if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);return res.end();}
 const rel=decodeURIComponent(new URL(req.url,'http://localhost').pathname).slice(1)||'index.html';
 const target=path.resolve(root,rel);const ext=path.extname(target);
 if(!target.startsWith(root+path.sep)||rel.split(/[\\/]/).some(p=>p.startsWith('.'))||!types[ext]||/^(tools|test|docs|node_modules|desktop|qa)\//.test(rel))throw Error('not served');
 const body=await fs.readFile(target);let start=0,end=body.length-1,code=200;
 const headers={'Content-Type':types[ext],'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
 if(ext==='.mp3'){headers['Accept-Ranges']='bytes';if(req.headers.range){const r=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range);if(!r)throw Error('range');start=+r[1];end=r[2]?Math.min(end,+r[2]):end;if(start>end){res.writeHead(416);return res.end();}code=206;headers['Content-Range']=`bytes ${start}-${end}/${body.length}`;}}
 headers['Content-Length']=end-start+1;res.writeHead(code,headers);res.end(req.method==='HEAD'?undefined:body.subarray(start,end+1));
 }catch{res.writeHead(404);res.end('Not found');}}).listen(port,'127.0.0.1',()=>console.log(`Nouvelle interface : http://127.0.0.1:${port}/?preview=1`));
