// Three.js dünyası: sahne, kamera, ışıklar, beyin modeli ve parıltı efekti.
// Dışarıya komutlar verir: döndür, ölçekle, aç/kapat, parça seç, sıfırla.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { createExplorer } from './explorer.js';

export const SCALE_MIN = 0.5;
export const SCALE_MAX = 2;
const TILT_LIMIT = 1.4; // radyan (~80°): beyin takla atıp ters dönmesin
const START = { x: 0.15, y: -1.2, scale: 1 };

// Modelde 283 parça var. İçeride kalan yapıları (karıncıklar, çekirdekler, ak madde)
// atıp yalnızca dışarıdan görünen yüzeyi tutuyoruz.
const SURFACE = /gyr|lobule|precuneus|cuneus|pole|operculum|planum|olfactory_bulb|hemisphere_of_cerebellum|vermis|pons|medulla_oblongata|cerebellar_peduncle/i;

export function createBrainScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05040b);
  // İridesans (yanardöner) efekt yansıyacak bir "ortam" ister.
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.35;

  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);

  // Sinematik ışık: soğuk ana ışık, pembe ve turkuaz kenar ışıkları.
  const key = new THREE.DirectionalLight(0xbfd0ff, 2.2);
  key.position.set(3, 4, 5);
  const rimPink = new THREE.DirectionalLight(0xff4fd8, 4);
  rimPink.position.set(-5, 1, -3);
  const rimCyan = new THREE.DirectionalLight(0x3fffe0, 3);
  rimCyan.position.set(5, -2, -4);
  const fill = new THREE.HemisphereLight(0xffffff, 0x302850, 0); // açık görünümde renkler okunsun
  scene.add(key, rimPink, rimCyan, fill);

  const brain = new THREE.Group(); // döndürülen ve ölçeklenen nesne
  const float = new THREE.Group(); // havada süzülme hareketi
  float.add(brain);
  scene.add(float);

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.45, 0.6, 0.55);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  const target = { ...START };
  const current = { ...START };
  const closed = new THREE.Group(); // cam gibi tek parça beyin
  brain.add(closed);
  let explorer = null;
  let isOpen = false;
  let openAmount = 0; // 0 = kapalı, 1 = tamamen açık

  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas;
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    camera.aspect = w / h;
    // Dar (dikey) ekranlarda beyin taşmasın diye kamerayı geri çekiyoruz.
    camera.position.set(0, 0, 6.5 * Math.max(1, 0.9 / camera.aspect));
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  const timer = new THREE.Timer();
  renderer.setAnimationLoop((now) => {
    timer.update(now);
    const dt = Math.min(timer.getDelta(), 0.05);
    // Yumuşatma: her karede hedefe olan farkın bir kısmını kapat.
    // Üstel formül sayesinde hız, ekranın kare hızından bağımsız.
    const k = 1 - Math.exp(-12 * dt);
    for (const prop of ['x', 'y', 'scale']) current[prop] += (target[prop] - current[prop]) * k;
    brain.rotation.set(current.x, current.y, 0);
    openAmount += ((isOpen ? 1 : 0) - openAmount) * (1 - Math.exp(-6 * dt));
    if (explorer) {
      const exploded = openAmount > 0.02;
      explorer.root.visible = exploded;
      closed.visible = !exploded;
      explorer.setAmount(openAmount);
    }
    // Açılan parçalar ekrana sığsın, renkler parıltıda boğulmasın.
    brain.scale.setScalar(current.scale * (1 - 0.28 * openAmount));
    bloom.strength = 0.45 - 0.35 * openAmount;
    rimPink.intensity = 4 - 3 * openAmount;
    rimCyan.intensity = 3 - 2.2 * openAmount;
    fill.intensity = 0.55 * openAmount;
    key.intensity = 2.2 - 1.1 * openAmount;
    scene.environmentIntensity = 0.35 - 0.25 * openAmount;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      // Açıkken süzülme durur; yoksa imlecin altındaki parça sürekli değişir.
      float.position.y = Math.sin(timer.getElapsed() * 0.9) * 0.07 * (1 - openAmount);
    }
    composer.render();
  });

  async function load(url) {
    const gltf = await new GLTFLoader().loadAsync(url);
    gltf.scene.updateMatrixWorld(true);
    const sources = [];
    gltf.scene.traverse((node) => {
      if (!node.isMesh) return;
      const geometry = node.geometry.clone().applyMatrix4(node.matrixWorld);
      // Birleştirebilmek için her parçada yalnızca aynı veriler kalmalı.
      for (const name of Object.keys(geometry.attributes)) {
        if (name !== 'position' && name !== 'normal') geometry.deleteAttribute(name);
      }
      sources.push({ nodeName: node.name, geometry });
    });
    const parts = sources
      .filter(({ nodeName }) => SURFACE.test(nodeName))
      .map(({ geometry }) => (geometry.index ? geometry.toNonIndexed() : geometry.clone()));
    if (!parts.length) throw new Error('No brain surface meshes found in the model');

    // Yüzlerce parçayı tek geometriye birleştir: tek çizim çağrısı = akıcılık.
    const geometry = mergeGeometries(parts);
    geometry.computeBoundingBox();
    const center = geometry.boundingBox.getCenter(new THREE.Vector3());
    geometry.center();
    geometry.computeBoundingSphere();
    const fit = 1.5 / geometry.boundingSphere.radius;
    geometry.scale(fit, fit, fit);
    // Ayrı parçalar da birleşik beyinle aynı yere ve boyuta gelsin.
    for (const source of sources) source.geometry.translate(-center.x, -center.y, -center.z).scale(fit, fit, fit);
    explorer = createExplorer(sources);
    brain.add(explorer.root);

    const material = new THREE.MeshPhysicalMaterial({
      color: 0x8f86d8,
      roughness: 0.28,
      metalness: 0.15,
      iridescence: 1,
      iridescenceIOR: 1.6,
      iridescenceThicknessMinimum: 180,
      iridescenceThicknessMaximum: 620,
      emissive: 0x1a0b3a,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      depthFunc: THREE.LessEqualDepth,
    });
    // Fresnel: bize düz bakan yüzeyler cam gibi saydam, eğik kenarlar dolu görünür.
    material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `float fresnel = 1.0 - abs(dot(normal, normalize(vViewPosition)));
        diffuseColor.a *= mix(0.42, 1.0, smoothstep(0.0, 0.85, fresnel));
        #include <opaque_fragment>`,
      );
    };
    // Saydamlıkta iç duvarların karmaşası görünmesin diye önce sadece derinliği
    // çiziyoruz; sonra yalnızca en öndeki yüzey renkleniyor.
    const depthOnly = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true }));
    const surface = new THREE.Mesh(geometry, material);
    depthOnly.renderOrder = 0;
    surface.renderOrder = 1;
    closed.add(depthOnly, surface);
    return { parts: parts.length, triangles: geometry.attributes.position.count / 3 };
  }

  // Ekran pikselini Three.js'in -1..1 koordinatına çevirip parçayı bul.
  function pick(clientX, clientY) {
    if (!isOpen || !explorer) return null;
    const box = canvas.getBoundingClientRect();
    const pointer = new THREE.Vector2(((clientX - box.left) / box.width) * 2 - 1, 1 - ((clientY - box.top) / box.height) * 2);
    return explorer.pick(pointer, camera);
  }

  const clamp = THREE.MathUtils.clamp;
  return {
    load,
    pick,
    setOpen(value) {
      if (!explorer) return false;
      isOpen = value;
      if (!value) {
        explorer.hover(null);
        explorer.focusGroup(null);
      }
      return isOpen;
    },
    isOpen: () => isOpen,
    hover: (id) => explorer?.hover(id),
    select: (id) => explorer?.select(id),
    focusGroup: (id) => explorer?.focusGroup(id),
    rotateBy(dx, dy) {
      target.y += dx;
      target.x = clamp(target.x + dy, -TILT_LIMIT, TILT_LIMIT);
    },
    scaleBy(factor) {
      target.scale = clamp(target.scale * factor, SCALE_MIN, SCALE_MAX);
    },
    reset() {
      // Çok tur döndürüldüyse en kısa yoldan geri dön.
      const turns = Math.round((current.y - START.y) / (Math.PI * 2));
      current.y -= turns * Math.PI * 2;
      Object.assign(target, START);
      this.setOpen(false);
    },
    getState: () => ({ ...target }),
  };
}
