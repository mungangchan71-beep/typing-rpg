// Blender 모델(.glb) 불러오기: models/ 폴더에 정해진 이름의 파일이 있으면 임시 도형 모델 대신 쓴다.
// 파일이 없거나 불러오다 실패하면 조용히 임시 모델을 쓴다. 이름 규칙은 models/README.md 참고.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';

const JOBS = ['warrior', 'mage', 'tank', 'healer'];
export const MODEL_FILES = [
  ...JOBS.map((job) => `player-${job}`),
  ...[1, 2, 3, 4, 5].map((stage) => `monster-${stage}`),
  'rock',
];

const loaded = new Map(); // 이름 → { scene, animations }

// 있는 파일만 불러 둔다. 다 끝나면 풀리는 Promise를 돌려준다.
export function preloadModels(base = 'models/') {
  const loader = new GLTFLoader();
  return Promise.all(MODEL_FILES.map(async (name) => {
    const url = `${base}${name}.glb`;
    try {
      // 없는 파일을 GLTFLoader로 바로 부르면 오류가 길게 남으므로 먼저 있는지 본다
      const head = await fetch(url, { method: 'HEAD', cache: 'no-cache' });
      if (!head.ok) return;
      const gltf = await loader.loadAsync(url);
      loaded.set(name, { scene: gltf.scene, animations: gltf.animations });
    } catch (error) {
      console.warn(`[모델] ${url}을 불러오지 못해 임시 모델을 씁니다.`, error);
    }
  }));
}

export function hasModel(name) {
  return loaded.has(name);
}

/**
 * 불러 둔 모델을 하나 복제해, 임시 모델과 같은 높이·자리·방향으로 맞춘다.
 * @param {string} name 파일 이름 (확장자 없이)
 * @param {number} height 맞출 키 (임시 모델의 키)
 * @param {number} facing 바라볼 방향: 1이면 +x(플레이어), -1이면 -x(괴물)
 * @returns {{ object: THREE.Object3D, mixer: THREE.AnimationMixer, actions: Map<string, THREE.AnimationAction> } | null}
 */
export function instantiate(name, height, facing) {
  const source = loaded.get(name);
  if (!source) return null;
  const model = cloneSkinned(source.scene);
  model.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    o.receiveShadow = true;
    // 도형 데이터는 원본과 함께 쓰므로 지우면 안 된다
    o.userData.sharedGeometry = true;
    // 맞을 때 번쩍이는 연출이 다른 복제본에 번지지 않게 재질을 따로 갖는다
    o.material = Array.isArray(o.material) ? o.material.map(prepareMaterial) : prepareMaterial(o.material);
  });

  // glTF는 앞이 +z다. 플레이어는 +x, 괴물은 -x를 보게 돌린다
  const holder = new THREE.Group();
  model.rotation.y = facing * Math.PI / 2;
  holder.add(model);
  // 발이 바닥에 닿고, 가운데가 원점에 오고, 키가 임시 모델과 같게
  const box = new THREE.Box3().setFromObject(holder);
  const size = box.getSize(new THREE.Vector3());
  const scale = size.y > 0 ? height / size.y : 1;
  model.scale.multiplyScalar(scale);
  box.setFromObject(holder);
  const center = box.getCenter(new THREE.Vector3());
  model.position.x -= center.x;
  model.position.z -= center.z;
  model.position.y -= box.min.y;

  const mixer = new THREE.AnimationMixer(model);
  const actions = new Map();
  for (const clip of source.animations) actions.set(clip.name.toLowerCase(), mixer.clipAction(clip));
  return { object: holder, mixer, actions };
}

function prepareMaterial(material) {
  const copy = material.clone();
  if (copy.emissive) {
    copy.userData.baseEmissive = copy.emissive.clone();
    copy.userData.baseIntensity = copy.emissiveIntensity ?? 1;
  }
  return copy;
}

/**
 * 이름이 같은 애니메이션을 튼다. idle은 반복, 나머지는 한 번 틀고 idle로 돌아간다 (die는 마지막 자세로 멈춤).
 * @returns {number} 애니메이션 길이(초). 그 이름의 애니메이션이 없으면 0
 */
export function playClip(rig, name) {
  const action = rig?.actions.get(name);
  if (!action) return 0;
  const idle = rig.actions.get('idle');
  if (name === 'idle') {
    action.reset().setLoop(THREE.LoopRepeat, Infinity).fadeIn(0.2).play();
    return action.getClip().duration;
  }
  action.reset();
  action.setLoop(THREE.LoopOnce, 1);
  action.clampWhenFinished = true;
  action.fadeIn(0.08).play();
  if (idle && idle !== action) idle.fadeOut(0.08);
  if (name !== 'die' && idle) {
    const back = (event) => {
      if (event.action !== action) return;
      rig.mixer.removeEventListener('finished', back);
      action.fadeOut(0.2);
      idle.reset().fadeIn(0.2).play();
    };
    rig.mixer.addEventListener('finished', back);
  }
  return action.getClip().duration;
}
