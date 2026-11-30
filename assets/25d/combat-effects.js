// Visual profiles only: timings do not describe damage, cooldowns or gameplay stats.
export const attacks={
 Block:{color:'#83ebff',duration:.39,origin:[.78,.56],core:[.4,.26],travel:.13,weight:1},
 Miner:{color:'#ffb04c',duration:.39,origin:[.76,.71],core:[.34,.37],travel:.13,weight:.8},
 HashByte:{color:'#61cfff',duration:.30,origin:[.85,.38],core:[.75,.29],travel:.5,weight:.45},
 LEDGER:{color:'#c89aff',duration:.45,origin:[.5,.42],core:[.49,.3],travel:.015,weight:.25},
 Network:{color:'#a5eeff',duration:.41,origin:[.79,.27],core:[.54,.198],travel:.04,weight:.4},
 Genesis:{color:'#79eff4',duration:.53,origin:[.33,.104],core:[.563,.222],travel:.025,weight:1.15}
};
export function extraEffect({ctx,name,t,source:s,target:d,color,scale,line,cube}){
 const clamp=v=>Math.max(0,Math.min(1,v)),p=clamp((t-.56)/.32),fade=clamp((1.4-t)/.42),lerp=(a,b,q)=>a+(b-a)*q;
 ctx.save();ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=1.5;ctx.globalAlpha=fade;
 if(name==='HashByte'&&t>.45&&t<1.17){
  // Fast code fragments follow the moving silhouette rather than a slow projectile.
  for(let k=0;k<19;k++){let q=clamp(p-k*.025),x=lerp(s.x,d.x,q),y=lerp(s.y,d.y,q)+Math.sin(k*2.3)*18*scale;ctx.globalAlpha=fade*(.2+(k%4)*.13);ctx.fillRect(x-(d.x-s.x)*.04,y,12*scale+(k%3)*6*scale,2*scale)}
  line(s,d,p,'#7edfff99',2*scale);
 }
 if(name==='LEDGER'&&t>.25&&t<1.55){
  const q=clamp((t-.25)/.6),r=(68-26*q)*scale,spin=t*.6;
  for(let ring=0;ring<2;ring++){ctx.beginPath();for(let k=0;k<=8;k++){let a=k*Math.PI/4+spin*(ring?-.5:1);let x=d.x+Math.cos(a)*(r+ring*14*scale),y=d.y+Math.sin(a)*(r+ring*14*scale);k?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.stroke()}
  for(let k=0;k<4;k++){const a=k*Math.PI/2+spin,x=d.x+Math.cos(a)*r,y=d.y+Math.sin(a)*r;ctx.beginPath();ctx.moveTo(x-6*scale,y-8*scale);ctx.lineTo(x+6*scale,y-8*scale);ctx.lineTo(x+6*scale,y+8*scale);ctx.lineTo(x-6*scale,y+8*scale);ctx.closePath();ctx.stroke()}
  if(t<.95){ctx.globalAlpha=fade*.45;for(const dy of [-22,22]){ctx.beginPath();ctx.moveTo(s.x,s.y+dy*scale);ctx.bezierCurveTo(lerp(s.x,d.x,.3),s.y-50*scale,lerp(s.x,d.x,.7),d.y+60*scale,d.x,d.y);ctx.stroke()}}
  if(t>.88){ctx.globalAlpha=fade*.7;ctx.beginPath();ctx.moveTo(d.x-r*.35,d.y);ctx.lineTo(d.x-r*.08,d.y+r*.28);ctx.lineTo(d.x+r*.43,d.y-r*.35);ctx.stroke()}
 }
 if(name==='Network'&&t>.4&&t<1.35){
  const q=clamp((t-.4)/.48);for(let branch=-1;branch<=1;branch++){ctx.globalAlpha=fade*(branch===0?.85:.4);ctx.beginPath();ctx.moveTo(s.x,s.y);for(let k=1;k<=8;k++){const f=Math.min(q,k/8);const x=lerp(s.x,d.x,f),y=lerp(s.y,d.y,f)+Math.sin(k*2.4+branch)*18*scale*Math.sin(f*Math.PI)+branch*16*scale*Math.sin(f*Math.PI);ctx.lineTo(x,y);if(f===q)break}ctx.stroke();}
  for(let k=0;k<7;k++){const f=k/6;if(f>q)continue;const x=lerp(s.x,d.x,f),y=lerp(s.y,d.y,f)+Math.sin(k*2.4)*9*scale;ctx.globalAlpha=fade*(.3+.7*Math.max(0,1-Math.abs(q-f)*5));ctx.beginPath();ctx.arc(x,y,3.5*scale,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.arc(x,y,8*scale,0,Math.PI*2);ctx.stroke()}
 }
 if(name==='Genesis'&&t>.15&&t<1.45){
  const gather=clamp((t-.15)/.52),r=(40*(1-gather)+12)*scale;
  for(let k=0;k<6;k++){const a=k*Math.PI/3+t*2;cube(s.x+Math.cos(a)*r,s.y+Math.sin(a)*r,5*scale,a,.6*fade)}
  if(t>.65){const beam=clamp((t-.65)/.23);ctx.globalAlpha=fade*.2;line(s,d,beam,'#f7931a',25*scale);ctx.globalAlpha=fade*.5;line(s,d,beam,color,13*scale);ctx.globalAlpha=fade*.9;line(s,d,beam,'#e5ffff',3*scale)}
 }
 ctx.restore();
}
