"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const Babel = require("@babel/standalone");
const read = f => fs.readFileSync(f,"utf8");
const nodes = n => Array.isArray(n) ? n.flatMap(nodes) : n && typeof n === "object" ? [n,...n.children.flatMap(nodes)] : [];
const languages={FR:"En expédition",EN:"On expedition",ZH:"远征中"};
const roster=[{id:"a",name:"Maestro",type:"LEDGER",rank:"A",rarity:"Epic",level:55},{id:"b",name:"Block",type:"BLOCK",rank:"A",rarity:"Common",level:13},{id:"c",name:"Network",type:"NETWORK",rank:"B",rarity:"Rare",level:34}];
for (const file of ["design-layout.jsx","build/design-layout.js"]) {
  const script=file.endsWith(".jsx")?Babel.transform(read(file),{presets:["react"],sourceType:"script"}).code:read(file);
  test(file+" : actual Team cards identify only away entities in every language and keep inspection",()=>{
    for(const [lang,label] of Object.entries(languages)){
      let focus=null,index=0,busyIds=new Set(["a","c"]);
      const state=[];
      const React={createElement:(type,props,...children)=>({type,props:props||{},children}),useState(value){const i=index++; if(!(i in state))state[i]=value;return [state[i],next=>{state[i]=next;focus=next;}];},useRef:current=>({current}),useEffect(){}};
      const win={CreatureCard(){},Modal(){},useFA:()=>({g:{roster,selected:["b"],championBeastId:"a",lang,options:{}},actions:{}})};
      const ctx=vm.createContext({window:win,React});
      vm.runInContext(read("data.js"),ctx);vm.runInContext(read("i18n.js"),ctx);win.FA_I18N.setLang(lang);
      vm.runInContext(script,ctx);
      const render=()=>{index=0;return nodes(win.DesignTeam({sorted:roster,busyIds}));};
      const cards=()=>render().filter(n=>n.props.className?.includes("play-catalogue-item"));
      let current=cards();assert.equal(current.length,3);
      for(const [i,card] of current.entries()){
        const busy=busyIds.has(roster[i].id);
        assert.equal(card.props["data-expedition"],busy||undefined);
        const desc=nodes(card),status=desc.filter(n=>n.props.className==="team-expedition-status"),slot=desc.find(n=>n.props.className==="team-expedition-slot");
        assert.ok(slot);assert.equal(slot.props["aria-hidden"],busy?undefined:true);
        assert.equal(status.length,busy?1:0);
        const creature=desc.find(n=>n.type===win.CreatureCard);
        assert.ok(creature);assert.equal(creature.props.beast,roster[i]);assert.equal(typeof creature.props.inspect,"function");
        assert.equal(creature.props.selectable,undefined);assert.equal(creature.props.onClick,undefined);
        if(busy){const glyph=status[0].children[0];assert.equal(glyph.type.name,"DirectoryGlyph");assert.equal(glyph.props.name,"expeditions");const rendered=glyph.type(glyph.props);assert.equal(rendered.children[0].props.src,"assets/nav-icons/citadel/expeditions.webp?v=503");assert.equal(rendered.children[0].props.alt,"");assert.equal(status[0].children[1].children[0],label);assert.ok(desc.indexOf(status[0])<desc.indexOf(creature));}
        if(i===0){assert.ok(desc.some(n=>n.type==="small"&&n.children[0]===win.FA_I18N.t("CHAMP_IS")));creature.props.inspect();assert.equal(focus,"a");}
      }
      busyIds=new Set();current=cards();
      assert.equal(current.flatMap(nodes).filter(n=>n.props.className==="team-expedition-slot").length,0);
      assert.equal(current.flatMap(nodes).filter(n=>n.props.className==="team-expedition-status").length,0);
    }
  });
}
test("mission status never changes the artwork or expedition guards",()=>{
  const css=read("fusion-cards.css");assert.match(css,/\.team-expedition-status\s*\{[^}]*font:\s*800\s+16px/s);
  assert.match(css,/@media \(max-width: 700px\)[\s\S]*?\.team-expedition-status\s*\{[^}]*font-size:\s*15px/);
  const screens=read("screens.jsx"),layout=read("design-layout.jsx");assert.match(screens,/new Set\(\(g\.expeditions \|\| \[\]\)/);assert.match(layout,/disabled=\{busy\}/);assert.match(layout,/if\(busyIds\.has\(beast\.id\)\)/);
});
