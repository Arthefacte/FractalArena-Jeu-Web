'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.join(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');

test('Data Citadel cursors use a fine hover pointer and native accessibility fallbacks',()=>{
  const css=read('styles.css').split('/* Data Citadel:')[1];
  assert.ok(css);
  assert.match(css,/@media \(hover: hover\) and \(pointer: fine\) and \(forced-colors: none\)/);
  assert.match(css,/data-citadel-nav\.png"\) 3 2, auto/);
  assert.match(css,/data-citadel-action\.png"\) 3 2, pointer/);
  assert.match(css,/data-citadel-target\.png"\) 16 16, crosshair/);
  assert.match(css,/:not\(:disabled, \[aria-disabled="true"\], \.locked, \[data-construction\]\)/);
  assert.match(css,/\[contenteditable="true"\]\):not\(:disabled\)\s*\{\s*cursor: text/);
  assert.doesNotMatch(css,/pointer-events|position:\s*fixed|cursor:\s*none|animation:/);
});
test('all three 32px alpha PNGs are small and available in desktop preload only',()=>{
  const ctx={self:{}};vm.runInNewContext(read('runtime-assets.js'),ctx);
  const manifest=new Map(ctx.self.FA_RUNTIME_ASSETS.map(row=>[row[0],row]));
  let total=0;
  for(const name of ['nav','action','target']){
    const rel='assets/cursors/data-citadel-'+name+'.png';
    const b=fs.readFileSync(path.join(root,rel));
    assert.equal(b.toString('hex',0,8),'89504e470d0a1a0a');
    assert.equal(b.readUInt32BE(16),32);
    assert.equal(b.readUInt32BE(20),32);
    assert.equal(b[25],6,'RGBA PNG');
    const row=manifest.get('/'+rel);
    assert.equal(row[1],b.length);assert.equal(row[3],'desktop');
    assert.equal(row[5],null);
    total+=b.length;
  }
  assert.ok(total<8192);
});