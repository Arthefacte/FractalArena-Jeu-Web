'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto'),zlib=require('node:zlib'),assert=require('node:assert/strict'),test=require('node:test');
const root=path.join(__dirname,'..'),read=n=>fs.readFileSync(path.join(root,n),'utf8');
test('the five local UI libraries and four styles are integrity-checked, versioned and preloaded before entry',()=>{
 const h=read('index.html'),scope={self:{}};vm.runInNewContext(read('runtime-assets.js'),scope);
 const tags=[...h.matchAll(/<(?:script|link)\b[^>]*\bdata-fa-ui-library\b[^>]*>/g)].map(m=>m[0]);assert.equal(tags.length,9);
 let raw=0,gzip=0,scripts=0;
 const version=h.match(/build\/app\.js\?v=(\d+)/)[1];
 for(const tag of tags){const m=tag.match(/(?:src|href)="([^"]+)\?v=(\d+)"/);assert(m);assert.equal(m[2],version);const name=m[1],b=fs.readFileSync(path.join(root,name));assert(name.match(/^[a-zA-Z0-9._/-]+$/)&&!name.startsWith('//'));const entry=scope.self.FA_RUNTIME_ASSETS.find(e=>e[0]==='/'+name);assert(entry,name);assert.equal(entry[3],'all');assert.equal(entry[4],'?v='+version);assert.equal(entry[5],null);const utf8=Buffer.from(b.toString('utf8').replace(/\r\n/g,'\n'));assert.equal(entry[1],utf8.length);assert.equal(entry[2],crypto.createHash('sha256').update(utf8).digest('hex').slice(0,20));raw+=b.length;gzip+=zlib.gzipSync(b).length;
 if(tag.startsWith('<script')){scripts++;assert(tag.includes('integrity="sha384-'+crypto.createHash('sha384').update(b).digest('base64')+'"'));assert(h.indexOf(tag)>h.indexOf('vendor/react-dom.production.min.js')&&h.indexOf(tag)<h.indexOf('build/components.js'));assert.doesNotMatch(b.toString(),/new Function\s*\(|(^|[^.\w])eval\s*\(/);}}
 assert.equal(scripts,5);assert(raw<300000,'UI bundles exceed 300KB raw: '+raw);assert(gzip<115000,'UI bundles exceed 115KB compressed: '+gzip);console.log('UI libraries total bytes',raw,'gzip',gzip);
});
