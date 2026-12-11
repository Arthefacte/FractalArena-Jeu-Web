import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

// The existing FA/FB token, rendered as real meshes. All seven poses share resources.
export async function mountForgeTokens(host,url,signal, cues = {}){
 if(signal.aborted)throw new DOMException('Aborted','AbortError');
 let renderer,environment,observer,root,disposed=false,width=1,height=1,mouth=0,entryX=0,entryTop=0,entryScale=1;
 const fragments=cues.fragments===true, count=fragments?5:7;
 const instances=[],scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(35,1,.1,3000);
 const release=model=>{const geometries=new Set(),materials=new Set(),textures=new Set();model?.traverse(node=>{if(node.geometry)geometries.add(node.geometry);for(const material of [node.material].flat().filter(Boolean)){materials.add(material);for(const value of Object.values(material))if(value?.isTexture)textures.add(value);}});textures.forEach(t=>{t.source?.data?.close?.();t.dispose();});materials.forEach(m=>m.dispose());geometries.forEach(g=>g.dispose());};
 const dispose=()=>{if(disposed)return;disposed=true;signal.removeEventListener('abort',dispose);observer?.disconnect();release(root);environment?.dispose();renderer?.dispose();renderer?.forceContextLoss();renderer?.domElement.remove();};
 signal.addEventListener('abort',dispose,{once:true});
 try{
  renderer=new THREE.WebGLRenderer({alpha:true,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.45;
  const pmrem=new THREE.PMREMGenerator(renderer),room=new RoomEnvironment();environment=pmrem.fromScene(room,.04);scene.environment=environment.texture;room.dispose();pmrem.dispose();
  scene.add(new THREE.HemisphereLight(0xdaf8f2,0x382b19,2));const key=new THREE.DirectionalLight(0xffe2b7,3.7);key.position.set(-120,180,300);scene.add(key);const rim=new THREE.DirectionalLight(0x8edbd1,2.8);rim.position.set(160,20,-100);scene.add(rim);
  const manager=new THREE.LoadingManager(),failed=[];manager.onError=path=>{failed.push(path);if(path.startsWith('blob:'))URL.revokeObjectURL(path);};
  const gltf=await new GLTFLoader(manager).setMeshoptDecoder(MeshoptDecoder).loadAsync(url);
  if(signal.aborted){release(gltf.scene);throw new DOMException('Aborted','AbortError');}
  root=gltf.scene;let meshes=0,triangles=0,missingTexture=false;
  root.traverse(node=>{if(!node.isMesh)return;meshes++;triangles+=(node.geometry.index?.count||node.geometry.attributes.position.count)/3;for(const material of [node.material].flat()){if(!material?.map?.image?.width)missingTexture=true;}});
  if(failed.length||(!fragments&&missingTexture))throw new Error('Token textures unavailable');
  const box=new THREE.Box3().setFromObject(root),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
  root.position.sub(center);const normalized=new THREE.Group();normalized.add(root);normalized.scale.setScalar(1/size.y);
  const shapes=fragments?root.children.filter(node=>/_piece_[1-3]$/.test(node.name)):[];
  if(fragments&&shapes.length!==3)throw new Error('Forge fragments unavailable');
  for(let i=0;i<count;i++){
   const pose=new THREE.Group();
   if(fragments){
    const shard=shapes[i%shapes.length].clone(true),shape=new THREE.Group();shape.add(shard);
    const bounds=new THREE.Box3().setFromObject(shape),dim=bounds.getSize(new THREE.Vector3());
    shard.position.sub(bounds.getCenter(new THREE.Vector3()));
    shape.scale.setScalar((i<3?1:.72)/Math.max(dim.x,dim.y,dim.z));pose.add(shape);
   }else pose.add(normalized.clone(true));
   pose.visible=false;instances.push(pose);scene.add(pose);
  }
  host.replaceChildren(renderer.domElement);renderer.domElement.setAttribute('aria-hidden','true');
  host.dataset.model='loaded';host.dataset.source=url;host.dataset.instances=String(count);host.dataset.meshes=String(fragments?meshes:meshes*count);host.dataset.triangles=String(fragments?triangles:triangles*count);host.dataset.depth=String(size.z/size.y);
  const measureEntry=()=>{
   const area=host.getBoundingClientRect(),hopper=host.parentElement.querySelector('.forge-hopper').getBoundingClientRect(),lip=host.parentElement.querySelector('.forge-crown').getBoundingClientRect();
   const sx=width/Math.max(1,area.width),sy=height/Math.max(1,area.height);
   entryX=((hopper.left+hopper.right)/2-area.left)*sx-width/2;entryTop=(hopper.top-area.top)*sy;entryScale=hopper.width*sx/118;
   mouth=Math.max(0,Math.min(height,(lip.top-area.top)*sy-.5));
   // The forge is CSS scenery: its front lip must occlude the canvas in screen space.
   host.style.clipPath=`inset(0px 0px ${height-mouth}px 0px)`;
   host.dataset.entryX=String(entryX);host.dataset.entryY=String(mouth);host.dataset.entryWidth=String(hopper.width*sx);
  };
  const resize=()=>{width=Math.max(1,host.clientWidth);height=Math.max(1,host.clientHeight);renderer.setSize(width,height,false);camera.aspect=width/height;camera.position.set(0,0,(height/2)/Math.tan(THREE.MathUtils.degToRad(17.5)));camera.updateProjectionMatrix();measureEntry();};
  observer=new ResizeObserver(resize);observer.observe(host);resize();
  const xs=[-76,43,-26,80,-50,16,58],tilts=[-.35,.4,-.22,.26,.45,-.42,.3];
  const dropSeconds=1.2, dropGap=.15, allReceivedAt=dropSeconds+(instances.length-1)*dropGap;
  let previousPhase='',received=false,landed=0;
  const draw=(seconds=0,phase='loading')=>{
   if(disposed)return;
   const nextReceived=(phase==='prepare'||phase==='act')&&seconds>=allReceivedAt;
   if(phase==='prepare'){while(landed<instances.length&&seconds>=dropSeconds+landed*dropGap)cues.onToken?.(landed++);}
   if(nextReceived!==received){received=nextReceived;host.toggleAttribute('data-received',received);if(received)cues.onReceived?.();}
   if(phase!=='prepare'){if(previousPhase!==phase){instances.forEach(p=>p.visible=false);renderer.clear();}previousPhase=phase;return;}
   if(previousPhase!==phase)measureEntry();previousPhase=phase;const pixelHeight=52*entryScale,startY=-pixelHeight,endY=mouth+pixelHeight+8;
   const alignAt=Math.sqrt(Math.max(.05,(entryTop-pixelHeight-startY)/(endY-startY)));
   instances.forEach((pose,i)=>{const p=(seconds-i*dropGap)/dropSeconds;pose.visible=p>=0&&p<=1;if(!pose.visible)return;const t=Math.max(0,Math.min(1,p)),u=Math.min(1,t/alignAt),converge=1-u*u*(3-2*u),x=entryX+xs[i]*entryScale*converge,y=startY+(endY-startY)*t*t;
    const z=Math.sin(t*Math.PI+i)*5,k=(camera.position.z-z)/camera.position.z;
    pose.position.set(x*k,(height/2-y)*k,z);pose.scale.setScalar(pixelHeight*k);pose.rotation.set(-.18+t*.9,.25+t*Math.PI*1.85+(i%2)*.3,tilts[i]+t*(i%2?-.7:.7));
   });
   renderer.render(scene,camera);
  };
  draw();return {draw,dispose};
 }catch(error){dispose();throw error;}
}
