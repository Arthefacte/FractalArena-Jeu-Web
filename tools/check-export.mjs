import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');const out=path.join(root,'dist/new-interface-v442');
const manifest=JSON.parse(fs.readFileSync(path.join(out,'release-manifest.json'),'utf8'));
const errors=[];
for(const f of manifest.files){const exported=fs.readFileSync(path.join(out,f.file)),source=fs.readFileSync(path.join(root,f.file));if(crypto.createHash('sha256').update(exported).digest('hex')!==f.sha256||!source.equals(exported))errors.push('Empreinte : '+f.file);if(/\.jsx$|^tools\/|^qa\/|^docs\/|campaign-(story|depth|prologue|ledger|blocks|refuge|combat)|Sentinel|screenplay|story-data/i.test(f.file))errors.push('Hors périmètre : '+f.file);}
for(const entry of ['index.html','opening.html']){const html=fs.readFileSync(path.join(out,entry),'utf8');for(const m of html.matchAll(/<(?:script|link|img|source)\b[^>]*\b(?:src|href)="([^"]+)"/g)){const src=m[1];if(/^(?:https?:|data:|#)/.test(src))continue;const p=src.split('?')[0].replace(/^\//,'');if(!fs.existsSync(path.join(out,p)))errors.push(entry+' → '+src);}}
if(errors.length){console.error(errors.join('\n'));process.exitCode=1;}else console.log(JSON.stringify({checked:manifest.files.length,narrativeFiles:0,entryResources:'OK',hashes:'OK',version:manifest.version}));
