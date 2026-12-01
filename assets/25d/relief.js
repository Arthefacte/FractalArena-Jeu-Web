import * as THREE from 'three';
import {fusionKey, loadFusionProfile, originalRankKey, loadOriginalRankProfile} from './fusion-profile.js?v=448';
// Coordinates are normalized image coordinates (origin top left).
export const profiles={
 Sentinel:{id:2,color:'#ff7054',cores:[[.623,.30,.07,.085],[.553,.248,.025,.025]],warm:1,zones:[[.58,.32,.23,.25,.7],[.21,.53,.19,.25,.55],[.87,.56,.16,.27,.6],[.36,.78,.18,.2,.45],[.70,.76,.17,.2,.5]],description:'Blindage épais, optiques rouges et vibration des servomoteurs.'},
 Block:{id:0,color:'#79dce7',cores:[[.393,.247,.075,.08]],warm:0,zones:[[.37,.26,.22,.27,.62],[.62,.27,.17,.25,.23],[.86,.61,.16,.23,.53],[.15,.63,.16,.23,.42],[.35,.83,.15,.19,.38],[.68,.83,.17,.19,.49]],description:'Masse stable, cœur cyan pulsé et respiration mécanique très lente.'},
 HashByte:{id:1,color:'#61c9ff',cores:[[.8,.27,.22,.2]],warm:0,zones:[[.79,.27,.19,.26,.65],[.64,.53,.22,.22,.55],[.85,.55,.17,.22,.7],[.32,.67,.3,.3,.23]],description:'Traînée ondulante et balayage lumineux dans les fragments de code.'},
 Miner:{id:2,color:'#ffb151',cores:[[.259,.319,.04,.04],[.395,.353,.075,.057],[.594,.339,.055,.05]],warm:1,zones:[[.38,.317,.28,.21,.53],[.135,.535,.085,.14,.38],[.115,.66,.10,.10,.48],[.784,.228,.14,.13,.48],[.823,.518,.14,.21,.82],[.266,.828,.15,.15,.38],[.715,.874,.16,.16,.45]],description:'Relief du châssis, des articulations de la pince et de la foreuse. Les processeurs éclairent le plastron.'},
 LEDGER:{id:3,color:'#bd8bff',cores:[[.44,.25,.055,.045],[.526,.248,.055,.045]],warm:0,zones:[[.48,.32,.2,.3,.7],[.14,.4,.15,.24,.43],[.85,.43,.15,.28,.48],[.52,.76,.3,.3,.22]],description:'Légère suspension du registre et ondulation de ses filaments violets.'},
 Network:{id:4,color:'#8de7ff',cores:[[.54,.198,.042,.05],[.501,.055,.03,.025],[.546,.059,.028,.025]],warm:0,zones:[[.52,.1,.09,.13,.5],[.51,.29,.17,.19,.52],[.225,.17,.11,.1,.69],[.79,.27,.12,.1,.67],[.385,.64,.13,.27,.32],[.625,.69,.12,.24,.32],[.295,.94,.13,.09,.45],[.71,.95,.15,.08,.45]],description:'Impulsions dans les nœuds du corps entier, câbles souples et pieds ancrés.'},
 Genesis:{id:5,color:'#ffd08a',cores:[[.563,.222,.042,.045],[.33,.104,.11,.095]],warm:1,zones:[[.523,.105,.075,.09,.46],[.546,.285,.13,.15,.57],[.299,.225,.08,.15,.77],[.707,.432,.08,.13,.65],[.439,.57,.1,.17,.5],[.589,.625,.085,.2,.42],[.323,.93,.12,.09,.7],[.675,.94,.13,.08,.7]],description:'Cœur ambre et cubes cyan recalés sur le corps entier, appui stable des pieds.'}
};
const originalProfileFallback={hashbyte:'HashByte',block:'Block',genesis:'Genesis',ledger:'LEDGER',network:'Network',miner:'Miner'};
// Partage uniquement entre les vues vivantes : parcourir 120 entités ne garde pas
// leurs textures RGBA en mémoire GPU. Une réponse tardive est libérée elle aussi.
const textures=new Map();
function acquireTexture(src){
 let entry=textures.get(src);
 if(!entry){
  entry={refs:0,promise:null};
  entry.promise=new Promise((resolve,reject)=>new THREE.TextureLoader().load(src,t=>{t.minFilter=THREE.LinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=false;resolve(t)},undefined,reject));
  textures.set(src,entry);
 }
 entry.refs++;
 let released=false;
 return {promise:entry.promise,release(){if(released)return;released=true;if(--entry.refs===0){textures.delete(src);entry.promise.then(t=>t.dispose(),()=>{});}}};
}
const vertex=`varying vec2 vUv;uniform float time,strength,kind;uniform vec2 view;uniform vec3 motion;
void main(){vUv=uv;vec3 p=position;float anchor=smoothstep(.02,.35,uv.y);float t=time;float wave=sin(t*1.4);p.x+=view.x*p.z*.25*anchor*strength;p.y+=view.y*p.z*.11*anchor*strength;
float dx=0.;float dy=wave*.017*anchor;
if(kind>.5&&kind<1.5){float trail=pow(1.-uv.x,1.6);dx=sin(t*2.1+uv.y*9.)*.05*trail;dy=sin(t*1.5+uv.x*6.)*.035*trail+wave*.018;}
if(kind>1.5&&kind<2.5){dx=sin(t*10.)*.003*anchor;dy=sin(t*2.1)*.012*anchor;}
if(kind>2.5&&kind<3.5){float tails=1.-smoothstep(.1,.7,uv.y);dx=sin(t*1.8+uv.y*8.)*.045*tails;dy=sin(t*1.2)*.028*anchor;}
if(kind>3.5&&kind<4.5){dx=sin(t*1.2+uv.y*6.)*.018*(1.-uv.y);dy=sin(t*1.3)*.013*anchor;}
if(kind>4.5&&kind<5.5){dx=sin(t*1.1)*.012*anchor;dy=sin(t*1.1)*.017*anchor;}
if(kind>5.5){float volume=clamp(p.z/.9,0.,1.);dx=sin(t*motion.z+uv.y*4.)*motion.x*volume;dy=sin(t*motion.z)*motion.y*volume*anchor;}
p.x+=dx*strength*anchor;p.y+=dy*strength*anchor;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`;
const fragment=`precision highp float;varying vec2 vUv;uniform sampler2D art;uniform float time,strength,kind,warm;uniform vec4 cores[3];
void main(){vec4 c=texture2D(art,vUv);if(c.a<.01)discard;vec2 uv=vec2(vUv.x,1.-vUv.y);vec3 light=vec3(0.);for(int i=0;i<3;i++){vec4 core=cores[i];vec2 d=(uv-core.xy)/max(core.zw,vec2(.001));float f=exp(-dot(d,d)*1.9);float p=.45+.55*sin(time*(1.3+float(i)*.3)+float(i)*1.8);vec3 col=mix(vec3(.015,.15,.20),vec3(.19,.07,.005),warm);if(kind>4.5&&kind<5.5&&i==1)col=vec3(.01,.15,.2);if(kind>5.5)col=c.rgb*.13*smoothstep(.35,.8,max(c.r,max(c.g,c.b)));light+=col*f*p;}
if((kind>.5&&kind<1.5)||(kind>3.5&&kind<4.5)){float band=pow(.5+.5*sin(vUv.y*16.-time*2.5+vUv.x*4.),12.);float cyan=smoothstep(.12,.5,c.b-c.r);light+=vec3(.01,.10,.15)*band*cyan;}
if(kind>2.5&&kind<3.5){float violet=smoothstep(.08,.4,c.b-c.g);light+=vec3(.08,.015,.14)*violet*(.5+.5*sin(time*1.6+vUv.y*7.));}
c.rgb+=light*strength;gl_FragColor=c;}`;
export class EntityRelief{
 constructor(host,resolveAsset){this.host=host;this.resolveAsset=resolveAsset;this.active=true;this.amount=.72;this.time=0;this.flat=false;this.pointer=new THREE.Vector2();this.smooth=new THREE.Vector2();this.view=new THREE.Vector2();this.serial=0;this.failed=false;this.disposed=false;this.img=host.querySelector('img.stage-entity,img.ni-fighter-art,img');
 this.scene=new THREE.Scene();this.camera=new THREE.OrthographicCamera(-3.5,3.5,3.5,-3.5,.1,30);this.camera.position.z=12;
 try{this.renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));this.renderer.setClearColor(0,0);host.append(this.renderer.domElement);this.renderer.domElement.className='relief-canvas';this.renderer.domElement.setAttribute('aria-hidden','true');this.renderer.domElement.hidden=true;this.renderer.domElement.addEventListener('webglcontextlost',e=>{if(this.disposed)return;e.preventDefault();this.failed=true;this.fallback()});this.renderer.domElement.addEventListener('webglcontextrestored',()=>{if(this.disposed)return;this.failed=false;this.setEntity(this.name)})}catch{this.failed=true;host.dataset.render='fallback'}
 }
 fallback(){if(this.img)this.img.style.opacity='';if(this.renderer)this.renderer.domElement.hidden=true;this.host.dataset.render='fallback';}
 clear(){if(this.mesh){this.scene.remove(this.mesh);this.mesh.geometry.dispose();this.mesh.material.dispose();this.mesh=null;}this.textureLease?.release();this.textureLease=null;}
 async setEntity(name){const token=++this.serial;this.name=name;this.img=this.host.querySelector('img.stage-entity,img.ni-fighter-art,img');this.clear();this.fallback();this.host.dataset.reliefEntity=name;if(this.failed||this.disposed||!this.img)return;
 const lease=acquireTexture(this.resolveAsset(name));this.textureLease=lease;
 try{const [tex,profile]=await Promise.all([lease.promise,fusionKey.test(name)?loadFusionProfile(name):originalRankKey.test(name)?loadOriginalRankProfile(name).catch(()=>profiles[originalProfileFallback[name.slice(0,name.lastIndexOf('-'))]]):Promise.resolve(profiles[name])]);if(token!==this.serial||this.disposed){lease.release();return;}if(!profile)throw Error('Profil absent');this.profile=profile;
 const g=new THREE.PlaneGeometry(6.5,6.5,64,64),pos=g.attributes.position,uv=g.attributes.uv;
 for(let i=0;i<pos.count;i++){let z=.12,x=uv.getX(i),y=1-uv.getY(i);if(profile.samples){z=profile.samples[Math.round(y*64)*65+Math.round(x*64)]/255*profile.depthScale;}else{for(const [cx,cy,sx,sy,h] of profile.zones)z+=h*Math.exp(-(((x-cx)/sx)**2)-(((y-cy)/sy)**2));}pos.setZ(i,z)}
 const cores=this.profile.cores.map(c=>new THREE.Vector4(...c));while(cores.length<3)cores.push(new THREE.Vector4(-10,-10,.001,.001));
 const motion=profile.motion||{sway:0,breath:0,frequency:1};
 this.material=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{art:{value:tex},time:{value:this.time},strength:{value:this.amount},kind:{value:this.profile.id},warm:{value:this.profile.warm},view:{value:this.view},motion:{value:new THREE.Vector3(motion.sway,motion.breath,motion.frequency)},cores:{value:cores}},vertexShader:vertex,fragmentShader:fragment});this.mesh=new THREE.Mesh(g,this.material);this.scene.add(this.mesh);this.img.style.opacity='0';this.renderer.domElement.hidden=false;this.host.dataset.render='webgl';this.draw(0)
 }catch{lease.release();if(token===this.serial&&!this.disposed){this.clear();this.fallback();}}
 }
 draw(dt){if(!this.mesh||this.failed)return;if(this.active&&!this.flat)this.time+=dt;
 this.smooth.lerp(this.active&&!this.flat?this.pointer:new THREE.Vector2(),1-Math.exp(-Math.max(dt,.016)*8));this.view.copy(this.smooth);
 if(!this.flat&&(this.profile.samples||this.host.closest('.ni-combat[data-mode="fosse"]'))){this.view.x+=Math.sin(this.time*.65)*.25;this.view.y+=Math.sin(this.time*.47)*.12;}
 this.material.uniforms.time.value=this.time;this.material.uniforms.strength.value=this.flat?0:this.amount;this.mesh.rotation.y=this.flat||this.profile.samples?0:this.smooth.x*.028*this.amount;this.mesh.rotation.x=this.flat||this.profile.samples?0:this.smooth.y*.012*this.amount;this.renderer.render(this.scene,this.camera)
 }
 dispose(){if(this.disposed)return;this.disposed=true;this.serial++;this.clear();this.fallback();this.renderer?.dispose();this.renderer?.forceContextLoss();this.renderer?.domElement.remove();delete this.host.dataset.reliefEntity;delete this.host.dataset.render;}
}
