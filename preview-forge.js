
/* Forge simulation: the loopback preview has no account, API writes or real funds. */
(function () {
  if (!window.FA_LOCAL_PREVIEW || !['localhost','127.0.0.1','[::1]'].includes(location.hostname)) return;
  const D=window.FA_DATA, F=window.FA_FORGE_UI, X=window.FA_EXPEDITIONS_UI;
  const CREDIT=1000000, stats=Object.freeze(['hp','atk','def','spd','mag']);
  const pick=xs=>xs[Math.floor(Math.random()*xs.length)];
  const equip=(kind,rarity)=>({id:D.newId(),rarity,equipped_to:null,...(kind==='core'?{core_id:pick(D.CORE_KEYS)}:{type:pick(D.RELIC_KEYS)})});
  const cfg=kind=>kind==='core'?['expCoreFragments',X.CORE_FRAGMENT_COSTS,D.CORE_FUSE_COSTS,D.ECON.CORE_SUMMON_COST,D.isCoreItem]:['expFragments',X.FRAGMENT_COSTS,D.RELIC_FUSE_COSTS,D.ECON.RELIC_SUMMON_COST,D.isRelicItem];
  const seed=()=>({liquid:CREDIT,ticketsSilver:250,ticketsGold:30,expFragments:Object.fromEntries(Object.entries(X.FRAGMENT_COSTS).map(([k,v])=>[k,v*2])),expCoreFragments:Object.fromEntries(Object.entries(X.CORE_FRAGMENT_COSTS).map(([k,v])=>[k,v*2])),equipment:['relic','core'].flatMap(kind=>Array.from({length:3},()=>equip(kind,'Common')))});
  const err=(reason='local_preview')=>({ok:false,reason});
  const ok=value=>({ok:true,...value});
  const rarity=()=>{const r=Math.random();return r<.7?'Common':r<.9?'Rare':r<.98?'Epic':'Legendary';};
  const debit=(g,cost)=>{if(!Number.isFinite(cost)||cost<0||g.liquid<cost)return false;g.liquid-=cost;return true;};
  const changeBeasts=(g,drop,beast)=>{g.roster=g.roster.filter(x=>!drop.includes(x.id)).map(x=>beast&&x.id===beast.id?beast:x);g.selected=g.selected.filter(id=>!drop.includes(id));};
  function summonBeast(){
    // Mirror serverMintBeast in forge.js: draw one tier, then derive both stats and quality from it.
    const name=pick(D.TEMPLATE_KEYS), rank=D.rollRank(), tier=Math.floor(Math.random()*11);
    const quality=tier*10, min=1.06, max=1.20;
    const roll=Math.round((min+quality/100*(max-min))*1e4)/1e4;
    const beast={...D.mintBeast(name,'Common',null,rank),summon_roll:roll,summon_roll_pct:quality,summon_roll_max:quality===100};
    const template=D.TEMPLATES[name],factor=roll*D.RANK_FACTOR[rank];
    for(const k of stats)beast['base_'+k]=Math.max(Math.floor(template[k]*factor),Math.ceil(template[k]*min));
    return beast;
  }
  // Preview prices buy only missing XP. Rates are independent from the legacy fusion costs.
  const rarityQuote=D.rarityXpQuote;
  function rankRecipe(beast){
    if(!beast||!Object.hasOwn(D.PREVIEW_RANK_DONORS,beast.rank))return null;
    return {rank:beast.rank,next:F.rankNext(beast.rank),rarity:beast.rarity,donors:D.PREVIEW_RANK_DONORS[beast.rank],prices:D.PREVIEW_RANK_PAY[beast.rank]};
  }
  function rankCompatible(recipe,beast,keptId){
    return !!(recipe&&beast&&beast.id!==keptId&&beast.rank===recipe.rank&&beast.rarity===recipe.rarity);
  }
  const rankBalances=Object.freeze({fa:'liquid',silver:'ticketsSilver',gold:'ticketsGold'});
  function rankPayment(g,recipe,method){
    if(!recipe||!Object.hasOwn(rankBalances,method))return null;
    const field=rankBalances[method],cost=recipe.prices[method],balance=g[field];
    if(!Number.isSafeInteger(cost)||cost<=0)return null;
    return {field,cost,balance,affordable:Number.isFinite(balance)&&balance>=cost};
  }
  const baseVector=beast=>stats.map(k=>beast['base_'+k]);
  function specializeQuote(beast,from,to,points){
    const i=stats.indexOf(from),j=stats.indexOf(to),cost=D.FORGE.REROLL_BASE[beast?.rarity];
    if(!beast||!cost||i<0||j<0||i===j||!Number.isSafeInteger(points)||points<1)return null;
    const current=baseVector(beast),anchor=beast.previewSpecAnchor||current;
    const valid=list=>Array.isArray(list)&&list.length===stats.length&&list.every(v=>Number.isSafeInteger(v)&&v>0);
    if(!valid(current)||!valid(anchor))return null;
    const sum=list=>list.reduce((a,b)=>a+b,0);
    // Preserve each stat's original share as the reference when a promotion scales base stats.
    const scale=sum(current)/sum(anchor),limit=D.PREVIEW_SPECIALIZE_LIMIT/100;
    const ref=anchor.map(v=>Math.round(v*scale));
    const spread=v=>Math.floor(v*limit);
    const min=Math.max(1,ref[i]-spread(ref[i])),max=ref[j]+spread(ref[j]);
    const available=Math.max(0,Math.min(current[i]-min,max-current[j]));
    const next=points<=available?{...beast,['base_'+from]:current[i]-points,['base_'+to]:current[j]+points,previewSpecAnchor:anchor.slice()}:null;
    const token=next?JSON.stringify([beast.id,beast.rank,beast.rarity,beast.level,current,anchor,from,to,points,cost]):null;
    return {cost,available,next,token};
  }
  function execute(g,op,...args){
    const find=id=>g.roster.find(x=>x.id===id), a=args[0];
    switch(op){
      case 'previewRefill': g.liquid+=CREDIT;g.ticketsSilver+=250;g.ticketsGold+=30;for(const k of ['expFragments','expCoreFragments'])g[k]=Object.fromEntries(D.RANK_LIST.map(r=>[r,g[k][r]+seedFragment(k,r)]));return ok();
      case 'summon': {
        if(!debit(g,D.ECON.MINT_COST))return err('solde_insuffisant');
        const beast=summonBeast();g.roster=[...g.roster,beast];return ok({beast});
      }
      case 'rarityXp': {
        const current=find(a),q=rarityQuote(current);
        if(!q||q.cost!==args[1])return err();
        if(!debit(g,q.cost))return err('solde_insuffisant');
        if(!q.rarityUpgrade){
          // Legendary progression reaches the cap without changing base stats or rarity.
          const beast={...current,level:q.threshold,xp:0};
          const tiers=window.FA_TALENTS?.TIER_KEYS||[];
          if(tiers.length){beast.talents={...current.talents};for(const k of tiers)if(!Object.hasOwn(beast.talents,k))beast.talents[k]=null;}
          changeBeasts(g,[],beast);
          return ok({beast,...q});
        }
        // Same outcome as awarding exactly enough XP in server data.node.js:
        // evaluate stats at the threshold, apply rarity variance, return to level 1.
        const atThreshold={...current,level:q.threshold};
        const beast={...current,rarity:q.next,level:1,xp:0,respec_free:true};
        const variance=D.rarityVariance(q.next);
        for(const stat of stats)beast['base_'+stat]=Math.floor(D.eff(atThreshold,stat)*variance);
        const tiers=window.FA_TALENTS?.TIER_KEYS||[];
        if(tiers.length){beast.talents={...current.talents};for(const k of tiers)if(!Object.hasOwn(beast.talents,k))beast.talents[k]=null;}
        changeBeasts(g,[],beast);
        return ok({beast,...q});
      }
      case 'hybridize': {
        const kept=find(a), mate=find(args[1]);
        if(!kept||!mate||kept.id===mate.id)return err();
        const fusion_art={primary:kept.type,secondary:mate.type};
        const beast={...kept,fusion_art};
        if(!D.fusionArtKey(beast))return err();
        // Local visual prototype only: no currencies, sacrifice, stat or rarity change.
        changeBeasts(g,[],beast);
        return ok({beast});
      }
      case 'rankFuse': {
        const kept=find(args[1]),recipe=rankRecipe(kept);
        if(!recipe||!Array.isArray(a)||a.length!==recipe.donors+1||new Set(a).size!==a.length||!a.includes(kept.id))return err();
        const drop=a.filter(id=>id!==kept.id);
        if(drop.some(id=>!rankCompatible(recipe,find(id),kept.id)))return err();
        const payment=rankPayment(g,recipe,args[2]);
        if(!payment||args[3]!==payment.cost)return err();
        if(!payment.affordable)return err('solde_insuffisant');
        const {rank,next}=recipe,beast={...kept,rank:next};
        for(const k of stats)beast['base_'+k]=Math.floor(kept['base_'+k]*D.RANK_FACTOR[next]/D.RANK_FACTOR[rank]);
        const equipmentDetached=g.equipment.filter(item=>drop.includes(item.equipped_to));
        if(equipmentDetached.length)g.equipment=g.equipment.map(item=>drop.includes(item.equipped_to)?{...item,equipped_to:null}:item);
        g[payment.field]-=payment.cost;
        changeBeasts(g,drop,beast);
        return ok({beast,newRank:next,equipmentDetached:equipmentDetached.map(item=>item.id)});
      }
      case 'rankTestStock': {
        if(!D.RARITY_LIST.includes(a))return err();
        const samples=Object.entries(D.PREVIEW_RANK_DONORS).flatMap(([rank,n])=>
          Array.from({length:n+(rank===D.RANK_LIST[0]?1:0)},()=>D.mintBeast(pick(D.TEMPLATE_KEYS),a,null,rank)));
        g.roster=[...g.roster,...samples];return ok();
      }
      case 'specialize': {
        const q=specializeQuote(find(a),args[1],args[2],args[3]);
        if(!q?.next||q.token!==args[4])return err();
        if(!Number.isFinite(g.liquid)||!debit(g,q.cost))return err('solde_insuffisant');
        changeBeasts(g,[],q.next);
        return ok({beast:q.next,cost:q.cost});
      }
      case 'coreSummon':case 'relicSummon':case 'coreFuse':case 'relicFuse':case 'expeditionsCraftRelic':case 'expeditionsCraftCore': {
        const kind=/core/i.test(op)?'core':'relic',[field,costs,fuseCost,summonCost,check]=cfg(kind);
        let tier;
        if(op.endsWith('Summon')){if(!debit(g,summonCost))return err('solde_insuffisant');tier=rarity();}
        else if(op.endsWith('Fuse')){
          if(!Array.isArray(a)||a.length!==3||new Set(a).size!==3)return err();
          const items=a.map(id=>g.equipment.find(x=>x.id===id));tier=items[0]?.rarity;
          if(!fuseCost[tier]||items.some(x=>!check(x)||x.rarity!==tier||x.equipped_to))return err();
          if(!debit(g,fuseCost[tier]))return err('solde_insuffisant');tier=D.RARITY_UPGRADE[tier];g.equipment=g.equipment.filter(x=>!a.includes(x.id));
        }else{
          if(!costs[a]||g[field][a]<costs[a])return err();
          tier=D.RARITY_LIST[D.RANK_LIST.indexOf(a)];g[field]={...g[field],[a]:g[field][a]-costs[a]};
        }
        const item=equip(kind,tier);g.equipment=[...g.equipment,item];return ok({[kind]:item});
      }
      case 'relicUpgrade': case 'coreUpgrade': {
        const core=op==='coreUpgrade';
        const item=g.equipment.find(x=>x.id===a),cost=item&&D.RELIC_UPGRADE_COSTS[item.rarity];
        if(!(core?D.isCoreItem(item):D.isRelicItem(item))||!cost||item.rarity!==args[1]||cost!==args[2])return err('relic_upgrade_quote');
        const donor=g.equipment.find(x=>x.id===args[3] && x.id!==a);
        if(!(core?D.isCoreItem(donor):D.isRelicItem(donor))||donor.rarity!==item.rarity)return err('relic_upgrade_donor');
        if(!debit(g,cost))return err('solde_insuffisant');
        const relic={...item,rarity:D.RARITY_UPGRADE[item.rarity]};
        g.equipment=g.equipment.filter(x=>x.id!==donor.id).map(x=>x.id===a?relic:x);
        const key=core?'core_id':'relic_id';
        if(Array.isArray(g.roster))g.roster=g.roster.map(x=>{if(x[key]!==donor.id)return x;const revised={...x};delete revised[key];return revised;});
        return ok({[core?'core':'relic']:relic,cost});
      }
      case 'equipDisenchant': {
        const item=g.equipment.find(x=>x.id===a);if(!item)return err();
        const [field,costs]=cfg(D.isCoreItem(item)?'core':'relic'),rank=D.RANK_LIST[D.RARITY_LIST.indexOf(item.rarity)];
        if(!rank)return err('rarete_inconnue');
        const fragments=Math.floor(costs[rank]*.3);g[field]={...g[field],[rank]:g[field][rank]+fragments};
        g.equipment=g.equipment.filter(x=>x.id!==a);
        const slot=D.isCoreItem(item)?'core_id':'relic_id';
        g.roster=g.roster.map(beast=>beast[slot]===a?{...beast,[slot]:null}:beast);
        return ok({rank,fragments});
      }
      default:return err();
    }
  }
  function seedFragment(k,r){return (k==='expCoreFragments'?X.CORE_FRAGMENT_COSTS:X.FRAGMENT_COSTS)[r]*2;}
  window.FA_PREVIEW_FORGE={seed,execute,rarityQuote,rankRecipe,rankCompatible,rankPayment,specializeQuote,specializeStats:stats};
})();

