// Paquet statique explicite. Aucun accès au dossier design, aucune campagne narrative.
import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const out=path.resolve(root,'dist/new-interface-v442');
if(!out.startsWith(root+path.sep+'dist'+path.sep))throw Error('Export hors du projet');
// Ne pas supprimer récursivement : un export existant est refusé pour garder les preuves.
if(fs.existsSync(out))throw Error('Export déjà présent : utiliser un nouveau numéro de version.');
const excluded=/campaign-(?:story|depth|prologue|ledger|blocks|refuge|combat)|(?:^|\/)(?:story-data|sentinel|screenplay|prologue|refuge)|Sentinel\.webp/i;
const files=[];
function collect(dir){for(const e of fs.readdirSync(path.join(root,dir),{withFileTypes:true})){const p=dir+'/'+e.name;if(e.isDirectory())collect(p);else files.push(p);}}
for(const dir of ['assets','vendor','build'])collect(dir);
for(const e of fs.readdirSync(root,{withFileTypes:true}))if(e.isFile()&&!e.name.startsWith('_')&&/\.(?:html|css|js|mjs|webmanifest|ico|png|svg|jpg|xml)$/.test(e.name))files.push(e.name);
files.push('version.json','robots.txt');
const manifest=[];
for(const file of files){if(excluded.test(file))throw Error('Contenu narratif dans l’export : '+file);const bytes=fs.readFileSync(path.join(root,file));const target=path.join(out,file);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,bytes);manifest.push({file,bytes:bytes.length,sha256:crypto.createHash('sha256').update(bytes).digest('hex')});}
fs.writeFileSync(path.join(out,'release-manifest.json'),JSON.stringify({version:442,narrativeCampaignIncluded:false,files:manifest},null,2)+'\n');
console.log(JSON.stringify({output:out,files:manifest.length,bytes:manifest.reduce((n,f)=>n+f.bytes,0),narrativeCampaignIncluded:false}));
