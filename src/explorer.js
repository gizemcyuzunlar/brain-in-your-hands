// "Açık beyin" görünümü: her yapı ayrı bir mesh, bölgesine göre renkli.
// Parçalar dışa doğru ayrılır; fare ya da parmakla seçilebilir.
import * as THREE from 'three';
import { describePart } from './anatomy.js';

// Açılırken her bölge merkezden ne kadar uzaklaşsın? (listede olmayanlar yerinde kalır)
const SPREAD = { frontal: 0.85, parietal: 0.85, temporal: 0.85, occipital: 0.85, other: 0.2, cerebellum: 0.6, brainstem: 0.45 };
const HEMISPHERE_GAP = 0.14; // sol ve sağ yarı arasında açılan boşluk

export function createExplorer(sources) {
  // sources: [{ nodeName, geometry }] — hepsi aynı koordinat sisteminde
  const root = new THREE.Group();
  root.visible = false;

  const meshes = sources.map(({ nodeName, geometry }, i) => {
    const part = describePart(nodeName);
    const color = new THREE.Color(part.group?.color ?? 0x999999);
    color.offsetHSL(0, 0, ((i % 7) - 3) * 0.022); // komşu parçalar ayırt edilsin
    const material = new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.1 });
    const mesh = new THREE.Mesh(geometry, material);
    geometry.computeBoundingBox();
    mesh.userData = { id: nodeName, ...part, center: geometry.boundingBox.getCenter(new THREE.Vector3()) };
    root.add(mesh);
    return mesh;
  });

  // Aynı bölge + aynı yarımküre birlikte hareket etsin.
  const clusters = new Map();
  for (const mesh of meshes) {
    const key = `${mesh.userData.group.id}|${mesh.userData.side}`;
    if (!clusters.has(key)) clusters.set(key, []);
    clusters.get(key).push(mesh);
  }
  for (const cluster of clusters.values()) {
    const centroid = new THREE.Vector3();
    for (const mesh of cluster) centroid.add(mesh.userData.center);
    centroid.divideScalar(cluster.length);
    const offset = centroid.clone().normalize().multiplyScalar(SPREAD[cluster[0].userData.group.id] ?? 0);
    offset.x += Math.sign(centroid.x) * HEMISPHERE_GAP;
    for (const mesh of cluster) mesh.userData.offset = offset;
  }

  let focus = null; // yalnızca bir bölgeyi göster
  let selected = null;
  let hovered = null;

  function paint() {
    for (const mesh of meshes) {
      const { id, group } = mesh.userData;
      // Ak madde büyüktür ve derindeki yapıları örter: seçilmedikçe hayalet kalır.
      const ghost = focus ? group.id !== focus : group.id === 'white' && selected !== id;
      const dimmed = selected && selected !== id;
      const material = mesh.material;
      const opacity = ghost ? 0.04 : dimmed ? 0.28 : 1;
      material.transparent = opacity < 1;
      material.opacity = opacity;
      material.depthWrite = opacity === 1;
      material.emissive.copy(material.color);
      material.emissiveIntensity = selected === id ? 0.55 : hovered === id ? 0.3 : 0;
      material.needsUpdate = true;
      mesh.userData.pickable = !ghost;
    }
  }
  paint();

  const raycaster = new THREE.Raycaster();
  const find = (id) => meshes.find((mesh) => mesh.userData.id === id);

  return {
    root,
    setAmount(amount) {
      for (const mesh of meshes) mesh.position.copy(mesh.userData.offset).multiplyScalar(amount);
    },
    pick(pointer, camera) {
      raycaster.setFromCamera(pointer, camera);
      root.updateWorldMatrix(true, true);
      const hit = raycaster.intersectObjects(meshes.filter((m) => m.userData.pickable), false)[0];
      return hit ? hit.object.userData : null;
    },
    hover(id) {
      if (id !== hovered) {
        hovered = id;
        paint();
      }
    },
    select(id) {
      selected = id;
      paint();
      return find(id)?.userData ?? null;
    },
    focusGroup(groupId) {
      focus = groupId;
      selected = null;
      paint();
    },
  };
}
