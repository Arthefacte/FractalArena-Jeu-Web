const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const dir = path.join(__dirname,'..');
const read = f=>fs.readFileSync(path.join(dir,f),'utf8');
const h=(tag,props,...children)=>({tag,props,children});
const ctx={window:{},React:{createElement:h,Fragment:Symbol('Fragment')},console,navigator:{language:'fr'},localStorage:{getItem:()=>null,setItem:()=>{}},document:{documentElement:{},querySelector:()=>null}};
ctx.window=ctx;
vm.createContext(ctx);
for(const file of ['pot-ui.js','i18n.js']) vm.runInContext(read(file),ctx);
ctx.I18N=ctx.FA_I18N;
const src=read('fosse.jsx');
vm.runInContext(src.slice(src.indexOf('function PitPotCard('),src.indexOf('// Formate une durée')),ctx);
const render=(e,lang)=>{ctx.I18N.setLang(lang);return ctx.PitPotCard({etat:e&&{eligibility:e}})};
function flat(n){return n==null||n===false?'':typeof n==='object'?n.children.map(flat).join(' '):String(n)}
const base={wallet_verified:true,wallet_linked:true,eligible:true,days_qualified:5,task_done_today:false,fights_required:150,paid_fights_today:149,cycle_closed:false};
for(const lang of ['FR','EN','ZH']) test('PitPotCard: states and authoritative counters '+lang,()=>{
 const t=(k)=>ctx.I18N.t(k);
 const pending=flat(render(base,lang));assert(pending.includes('5'));assert(pending.includes(t('PIT_POT_PENDING')));
 const done=flat(render({...base,days_qualified:6,task_done_today:true,paid_fights_today:150},lang));assert(done.includes('6'));assert(done.includes(t('PIT_POT_DONE')));
 const first=flat(render({...base,eligible:false,days_qualified:0,paid_fights_today:42},lang));assert(first.includes('42/150'));assert(!first.includes(t('PIT_POT_ELIGIBLE')));
 const zero=flat(render({...base,eligible:false,days_qualified:0,paid_fights_today:0},lang));assert(zero.includes('0/150'));
 const wallet=flat(render({...base,wallet_verified:false},lang));assert(wallet.includes(t('POT_LINE_WALLET')));assert(!wallet.includes(t('PIT_POT_ELIGIBLE')));
 for(const days of [null,undefined,'',false]) {
  const unknown=flat(render({...base,days_qualified:days},lang));assert(unknown.includes(t('PIT_POT_UNKNOWN')));assert(!unknown.includes('%d'));assert(!unknown.includes(t('PIT_POT_SHARE')));
 }
 const noCounter=flat(render({...base,eligible:false,paid_fights_today:null},lang));assert(!noCounter.includes('0/150'));assert(noCounter.includes(t('PIT_POT_UNKNOWN')));
 const closed=flat(render({...base,cycle_closed:true},lang));assert(closed.includes(t('PIT_POT_CLOSED_SHORT')));assert(!closed.includes(t('PIT_POT_PENDING')));
 const newCycle=flat(render({...base,eligible:false,days_qualified:0,paid_fights_today:5,last_closed_cycle:{days_qualified:9}},lang));
 assert(newCycle.includes('5/150'));assert(!newCycle.includes(t('PIT_POT_ELIGIBLE')));
 assert.equal(render(null,lang),null);
});
