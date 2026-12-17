const {readFileSync}=require('node:fs');
const {test}=require('node:test');
const assert=require('node:assert/strict');

const app=readFileSync('app.jsx','utf8');
const tutorial=readFileSync('tutorial.jsx','utf8');
const within=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)+a.length));
const helper=within(app,'function preserveTutorialSeen','function serverToState');
const uiMapping=app.split('\n').find(l=>l.trim().startsWith('uiState: preserveTutorialSeen'));
const map=Function('save','addr','s',helper+'\nreturn ({'+uiMapping+'}).uiState');
const tutCode=within(tutorial,'function tutSeen','// Exposé pour app.jsx');
const gate=tutorial.split('\n').find(l=>l.includes('&& !tutSeen(g.uiState, true)) setOpen(true);'));
const close=within(tutorial,'  function close()', '\n  const Mark');
function state(localSeen,g){
 const calls=[],events=[],local=new Map(localSeen?[['key','1']]:[]);
 const window={FA_UI_STATE:g.uiState,dispatchEvent:event=>events.push(event.type),FA_GUIDE_SHOW:()=>events.push('show-guide')};
 const localStorage={getItem:k=>local.get(k),setItem:(k,v)=>local.set(k,v)};
 const actions={pushUiState:p=>calls.push(p)};
 const model=Function('window','localStorage','TUT_KEY','g','actions','Event','setOpen',tutCode+'\n'+close+'\nreturn {close,mayOpen:()=>{const blocked=false;'+gate+'}};');
 const shown=[];
 return {...model(window,localStorage,'key',g,actions,Event,v=>shown.push(v)),calls,events,shown};
}

test('buy refresh does not erase tutorial completion for the same loaded account',()=>{
 const old={wallet:'player-a',uiStateLoaded:true,uiState:{tutorial_seen:true}};
 const uiState=map({ui_state:{guide_hidden:true}},'player-a',old);
 assert.deepEqual(uiState,{tutorial_seen:true,guide_hidden:true});
 const m=state(true,{...old,uiState});m.mayOpen();assert.deepEqual(m.shown,[]);
});

test('same browser, different account: a first tutorial can still open',()=>{
 const old={wallet:'player-a',uiStateLoaded:true,uiState:{tutorial_seen:true}};
 const uiState=map({ui_state:{}},'player-b',old);
 const m=state(true,{...old,wallet:'player-b',uiState});m.mayOpen();
 assert.deepEqual(m.shown,[true]);
});

test('closing a reopened tutorial repairs the account despite the browser flag',()=>{
 const m=state(true,{wallet:'player-b',uiStateLoaded:true,uiState:{}});
 m.mayOpen();m.close();
 assert.deepEqual(m.calls,[{tutorial_seen:true}]);assert.deepEqual(m.events,[]);assert.deepEqual(m.shown,[true,false]);
});

test('ordinary first close still signals onboarding, manual help does not rewrite it',()=>{
 const fresh=state(false,{wallet:'player-a',uiStateLoaded:true,uiState:{}});
 fresh.close();assert.deepEqual(fresh.calls,[{tutorial_seen:true}]);assert.deepEqual(fresh.events,['fa-tutorial-closed','show-guide']);
 const returning=state(true,{wallet:'player-a',uiStateLoaded:true,uiState:{tutorial_seen:true}});
 returning.close();assert.deepEqual(returning.calls,[]);assert.deepEqual(returning.events,[]);
});
