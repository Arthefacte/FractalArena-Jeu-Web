/* Masters FA/FB intacts. Un seul décodage pour chargement puis cinématique.
   Les baux partagent maillages et textures ; chaque écran possède son renderer. */
const MASTER_PATHS = ['assets/brand-masters/fa-original.glb', 'assets/brand-masters/fb-original.glb'];
let cached;

function disposeModel(root) {
  const geometries = new Set(), materials = new Set(), textures = new Set(), images = new Set();
  root.traverse(node => {
    if (node.geometry) geometries.add(node.geometry);
    for (const material of [node.material].flat().filter(Boolean)) {
      materials.add(material);
      for (const value of Object.values(material)) if (value?.isTexture) textures.add(value);
    }
  });
  for (const texture of textures) {
    if (texture.source?.data?.close) images.add(texture.source.data);
    texture.dispose();
  }
  images.forEach(image => image.close());
  materials.forEach(material => material.dispose());
  geometries.forEach(geometry => geometry.dispose());
}

async function loadMasters(THREE, GLTFLoader) {
  const results = await Promise.allSettled(MASTER_PATHS.map(async path => {
    const manager = new THREE.LoadingManager(), failedImages = [];
    manager.onError = url => {
      failedImages.push(url);
      // Le loader glTF ne révoque ses blobs d'image que sur succès.
      if (url.startsWith('blob:')) URL.revokeObjectURL(url);
    };
    const loader = new GLTFLoader(manager);
    loader.register(parser => {
      // Les JPEG 4K des masters échouent parfois dans createImageBitmap.
      // HTMLImage conserve leurs dimensions, sans ce second chemin de décodage.
      parser.textureLoader = new THREE.TextureLoader(manager)
        .setCrossOrigin(parser.options.crossOrigin).setRequestHeader(parser.options.requestHeader);
      return { name: 'FA_ORIGINAL_TEXTURES' };
    });
    const gltf = await loader.loadAsync(window.FA_ASSET_URL ? window.FA_ASSET_URL(path) : path);
    try {
      // GLTFLoader peut résoudre loadAsync malgré une image rejetée (map null).
      // Les quatre images originales alimentent ces cinq emplacements PBR.
      const missing = new Set();
      gltf.scene.traverse(node => {
        if (!node.isMesh) return;
        for (const material of [node.material].flat()) {
          for (const slot of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap']) {
            const texture = material?.[slot], image = texture?.source?.data;
            if (!texture?.isTexture || !(image?.width > 0) || !(image?.height > 0)) missing.add(slot);
          }
        }
      });
      if (failedImages.length || missing.size)
        throw new Error('Original brand textures incomplete: ' + path +
          ' (' + (missing.size ? [...missing].join(', ') : 'image loading failed') + ')');
      return gltf;
    } catch (error) {
      disposeModel(gltf.scene);
      throw error;
    }
  }));
  const failure = results.find(result => result.status === 'rejected');
  if (failure) {
    results.forEach(result => { if (result.status === 'fulfilled') disposeModel(result.value.scene); });
    throw failure.reason;
  }
  try {
    const assembly = new THREE.Group();
    results.forEach((result, index) => {
      const model = result.value.scene;
      const box = new THREE.Box3().setFromObject(model), size = box.getSize(new THREE.Vector3());
      model.position.sub(box.getCenter(new THREE.Vector3()));
      const face = new THREE.Group();
      face.name = index === 0 ? 'FA-original' : 'FB-original';
      face.userData.normalizedSize = { width: size.x / size.y, depth: size.z / size.y };
      face.userData.backDepth = size.z / (2 * size.y);
      face.add(model); face.scale.setScalar(1 / size.y);
      face.rotation.y = index === 0 ? 0 : Math.PI;
      // Même jonction des dos que jeton.glb ; aucune décimation ou déformation.
      face.position.z = (index === 0 ? 1 : -1) * .65 * size.z / (2 * size.y);
      assembly.add(face);
    });
    const box = new THREE.Box3().setFromObject(assembly), size = box.getSize(new THREE.Vector3());
    assembly.position.sub(box.getCenter(new THREE.Vector3()));
    const root = new THREE.Group(); root.add(assembly);
    root.scale.setScalar(1 / Math.max(size.x, size.y, size.z));
    return root;
  } catch (error) {
    results.forEach(result => disposeModel(result.value.scene));
    throw error;
  }
}

// Chaque bail possède ses groupes de pose, même quand les ressources sont partagées.
// Les dos irréguliers s'emboîtent : 0,65 garde la tranche jointe et les creux FB
// intacts dans le rendu réel (contrôle : project/cinematic-dynamic-audit).
// Seuls les transforms sont animés ; les reliefs arrière se recouvrent à l'intérieur.
export function createBrandAssembly(root) {
  const faces = ['FA-original', 'FB-original'].map((name, index) => {
    const node = root.getObjectByName(name);
    const size = node?.userData.normalizedSize, backDepth = node?.userData.backDepth;
    if (!node || !size || !Number.isFinite(size.width) || size.width <= 0 ||
        !Number.isFinite(size.depth) || size.depth <= 0 || !Number.isFinite(backDepth) || backDepth <= 0)
      throw new Error('Missing original brand face metadata: ' + name);
    const rest = node.position.clone();
    rest.z = (index === 0 ? 1 : -1) * .65 * backDepth;
    return { node, rest, width: size.width, depth: size.depth, prefix: index === 0 ? 'fa' : 'fb',
      // Le master FB porte son inscription vers -Z, contrairement au master FA.
      rotationX: node.rotation.x, rotationZ: node.rotation.z, angle: 0 };
  });
  // Enveloppe commune constante pendant la rotation : pas de respiration du cadrage.
  const joinedWidth = Math.hypot(Math.max(...faces.map(face => face.width)),
    faces.reduce((sum, face) => sum + face.depth, 0));
  return {
    apply(p) {
      for (const face of faces) {
        const { node, rest, prefix } = face;
        node.position.set(rest.x + (p[prefix + 'X'] ?? 0), rest.y + (p[prefix + 'Y'] ?? 0),
          rest.z + (p[prefix + 'Z'] ?? 0));
        node.rotation.set(face.rotationX, p[prefix + 'RotationY'] ?? face.angle, face.rotationZ);
      }
      if (p.assemblyProgress >= 1) return joinedWidth;
      const parentAngle = p.rotationY ?? 0, cos = Math.cos(parentAngle), sin = Math.sin(parentAngle);
      let min = Infinity, max = -Infinity;
      for (const { node, width, depth } of faces) {
        const center = node.position.x * cos + node.position.z * sin;
        const angle = parentAngle + node.rotation.y;
        const half = .5 * (width * Math.abs(Math.cos(angle)) + depth * Math.abs(Math.sin(angle)));
        min = Math.min(min, center - half); max = Math.max(max, center + half);
      }
      return max - min;
    }
  };
}

export async function acquireBrandModel(THREE, GLTFLoader) {
  if (!cached) {
    const record = { users: 0, timer: 0, root: null };
    record.ready = loadMasters(THREE, GLTFLoader).then(root => (record.root = root));
    cached = record;
  }
  const record = cached;
  clearTimeout(record.timer); record.users++;
  try {
    const source = await record.ready;
    let released = false;
    return {
      root: source.clone(true),
      release({ handoff = false } = {}) {
        if (released) return;
        released = true; record.users--;
        if (record.users) return;
        const retire = () => {
          if (record.users) return;
          disposeModel(record.root);
          if (cached === record) cached = undefined;
        };
        // React monte la cinématique après le retrait effectif du splash.
        // Le délai couvre cette transmission et borne aussi un abandon du flux.
        if (handoff) record.timer = setTimeout(retire, 10000);
        else retire();
      }
    };
  } catch (error) {
    record.users--;
    if (!record.root || !record.users) {
      if (record.root) disposeModel(record.root);
      if (cached === record) cached = undefined;
    }
    throw error;
  }
}
