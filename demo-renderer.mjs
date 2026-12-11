import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

// Own presentation scene; meshes, textures and materials come from the actual game GLB.
export async function mountModel(host,url,signal,{painted=false,pitch=.06}={}){
 if(signal.aborted)throw new DOMException('Aborted','AbortError');
 let renderer,environment,scene,model,observer,disposed=false;
 const release=root=>{const textures=new Set(),materials=new Set(),geometries=new Set();root?.traverse(o=>{if(o.geometry)geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])if(m){materials.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v);}});textures.forEach(t=>{t.source?.data?.close?.();t.dispose();});materials.forEach(m=>m.dispose());geometries.forEach(g=>g.dispose());};
 const dispose=()=>{if(disposed)return;disposed=true;signal.removeEventListener('abort',dispose);observer?.disconnect();release(model);environment?.dispose();renderer?.dispose();renderer?.forceContextLoss();renderer?.domElement.remove();};
 signal.addEventListener('abort',dispose,{once:true});
 try{
  renderer=new THREE.WebGLRenderer({alpha:true,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=painted?1.02:1.25;
  scene=new THREE.Scene();const camera=new THREE.PerspectiveCamera(34,1,.1,100);camera.position.set(0,.12,5.5);
  const pmrem=new THREE.PMREMGenerator(renderer),room=new RoomEnvironment();environment=pmrem.fromScene(room,.04);scene.environment=environment.texture;room.dispose();pmrem.dispose();
  scene.add(new THREE.HemisphereLight(0xdaf8fa,0x453020,1.7));const light=new THREE.DirectionalLight(0xffdfbb,3.2);light.position.set(3,4,4);scene.add(light);const rim=new THREE.DirectionalLight(0x80d7dc,2);rim.position.set(-3,1,-2);scene.add(rim);
  const loader=new GLTFLoader();loader.setMeshoptDecoder(MeshoptDecoder);const gltf=await loader.loadAsync(url);
  if(signal.aborted){release(gltf.scene);dispose();throw new DOMException('Aborted','AbortError');}
  const box=new THREE.Box3().setFromObject(gltf.scene),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());gltf.scene.position.sub(center);model=new THREE.Group();model.add(gltf.scene);model.scale.setScalar(2.65/Math.max(size.x,size.y,size.z));scene.add(model);
  host.replaceChildren(renderer.domElement);host.dataset.model='loaded';renderer.domElement.setAttribute('aria-hidden','true');
  const resize=()=>{const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();};observer=new ResizeObserver(resize);observer.observe(host);resize();
  const draw=(time=0,progress=0,phase='result')=>{if(disposed)return;model.rotation.y=painted?(-.28+Math.max(0,progress-.81)*2.1):.45+time*.2;model.rotation.x=painted?pitch:.35;model.position.y=Math.sin(time*.7)*.025;renderer.render(scene,camera);};draw();
  return {draw,dispose};
 }catch(error){dispose();throw error;}
}
