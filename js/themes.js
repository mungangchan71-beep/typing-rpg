// 전투 배경: 달밤의 숲 (만화풍 음영, 7단계에서 고른 시안 C)
// 테마는 배경, 바닥, 조명, 소품과 재질 만드는 법을 정한다.
import * as THREE from 'three';

// 만화풍: 밝기가 계단처럼 끊긴다
let toonRamp;
function toonMaterial(color, { glow = false } = {}) {
  if (!toonRamp) {
    toonRamp = new THREE.DataTexture(new Uint8Array([70, 150, 255]), 3, 1, THREE.RedFormat);
    toonRamp.minFilter = THREE.NearestFilter;
    toonRamp.magFilter = THREE.NearestFilter;
    toonRamp.needsUpdate = true;
  }
  return new THREE.MeshToonMaterial({
    color,
    gradientMap: toonRamp,
    emissive: glow ? color : 0x000000,
    emissiveIntensity: glow ? 0.8 : 0,
  });
}

function sun(color, intensity, position, size = 12) {
  const light = new THREE.DirectionalLight(color, intensity);
  light.position.copy(position);
  light.target.position.set(0, 0, 0);
  light.castShadow = true;
  light.shadow.mapSize.set(2048, 2048);
  light.shadow.bias = -0.0005;
  light.shadow.normalBias = 0.02;
  const cam = light.shadow.camera;
  cam.left = -size; cam.right = size; cam.top = size; cam.bottom = -size;
  cam.near = 1; cam.far = 60;
  return light;
}

function ground(color, options = {}) {
  const mesh = new THREE.Mesh(
    new THREE.CircleGeometry(90, 64),
    new THREE.MeshStandardMaterial({ color, roughness: 0.95, ...options }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.receiveShadow = true;
  return mesh;
}

function points(count, spread, color, size, opacity) {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * spread.x;
    positions[i * 3 + 1] = spread.y0 + Math.random() * spread.y;
    positions[i * 3 + 2] = spread.z0 - Math.random() * spread.z;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  return new THREE.Points(geo, new THREE.PointsMaterial({ color, size, transparent: true, opacity, depthWrite: false }));
}

// 위가 밝고 아래가 어두운 하늘 (안쪽에서 보는 큰 공)
function skyDome(top, bottom, horizonPower = 0.6) {
  const geo = new THREE.SphereGeometry(150, 32, 16);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: { top: { value: new THREE.Color(top) }, bottom: { value: new THREE.Color(bottom) }, power: { value: horizonPower } },
    vertexShader: 'varying vec3 vPos; void main(){ vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 bottom; uniform float power; varying vec3 vPos; void main(){ float h = max(normalize(vPos).y, 0.0); gl_FragColor = vec4(mix(bottom, top, pow(h, power)), 1.0); }',
  });
  return new THREE.Mesh(geo, mat);
}

// ---------- 달밤의 숲 ----------
export const THEME = {
  material: toonMaterial,
  build(scene) {
    scene.add(skyDome(0x0b1230, 0x2a4a6e, 0.7));
    scene.fog = new THREE.Fog(0x1d3350, 25, 80);

    const floor = ground(0x2f5a44);
    scene.add(floor);
    // 나무 (원뿔 잎 + 원기둥 줄기)
    const leafMat = toonMaterial(0x1f4f3a);
    const trunkMat = toonMaterial(0x4a3323);
    const rand = mulberry(3);
    for (let i = 0; i < 40; i++) {
      const angle = rand() * Math.PI * 2;
      const dist = 12 + rand() * 28;
      const x = Math.cos(angle) * dist;
      const z = Math.sin(angle) * dist - 10;
      if (z > 6) continue;
      const s = 0.8 + rand() * 0.9;
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.25 * s, 0.35 * s, 2 * s, 8), trunkMat);
      trunk.position.y = s;
      tree.add(trunk);
      for (let k = 0; k < 3; k++) {
        const leaf = new THREE.Mesh(new THREE.ConeGeometry((2.2 - k * 0.5) * s, 2.4 * s, 9), leafMat);
        leaf.position.y = (2.4 + k * 1.3) * s;
        tree.add(leaf);
      }
      tree.position.set(x, 0, z);
      tree.traverse((o) => { o.castShadow = true; o.receiveShadow = true; });
      scene.add(tree);
    }
    // 달
    const moon = new THREE.Mesh(new THREE.SphereGeometry(5, 24, 16), new THREE.MeshBasicMaterial({ color: 0xfff4d6, fog: false }));
    moon.position.set(-45, 16, -110);
    scene.add(moon);
    // 반딧불
    const fireflies = points(70, { x: 30, y0: 0.5, y: 5, z0: 6, z: 20 }, 0xd8ff7a, 0.12, 0.9);
    scene.add(fireflies);

    scene.add(new THREE.HemisphereLight(0x8fb4ff, 0x1a2a22, 1.1));
    scene.add(sun(0xcfe0ff, 2.6, new THREE.Vector3(8, 14, 6)));
    const warm = new THREE.PointLight(0xffb36b, 25, 14);
    warm.position.set(-4, 2.5, 5);
    scene.add(warm);

    const base = fireflies.geometry.attributes.position.array.slice();
    return (t) => {
      const arr = fireflies.geometry.attributes.position.array;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i + 1] = base[i + 1] + Math.sin(t * 1.3 + i) * 0.3;
        arr[i] = base[i] + Math.cos(t * 0.7 + i) * 0.2;
      }
      fireflies.geometry.attributes.position.needsUpdate = true;
      fireflies.material.opacity = 0.6 + Math.sin(t * 3) * 0.3;
    };
  },
};

// 시드가 같으면 늘 같은 배치가 나오는 난수
function mulberry(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
