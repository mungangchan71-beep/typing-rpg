// Three.js 장면: 네온 격자 바닥과 먼 별빛 (시안 C 배경)
// 보스와 캐릭터는 7~8단계에서 이 장면에 더한다.
import * as THREE from 'three';

let renderer;
let scene;
let camera;
let grid;
let clock;

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

export function initScene(container) {
  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  container.appendChild(renderer.domElement);

  scene = new THREE.Scene();
  const bg = new THREE.Color(0x05060c);
  scene.background = bg;
  scene.fog = new THREE.FogExp2(bg, 0.022);

  camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 300);
  camera.position.set(0, 4.2, 14);
  camera.lookAt(1.5, 5, -10);

  // 네온 격자 바닥
  grid = new THREE.GridHelper(240, 80, 0x35f0ff, 0x35f0ff);
  grid.material.transparent = true;
  grid.material.opacity = 0.45;
  scene.add(grid);

  // 먼 별빛
  const count = 260;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 180;
    positions[i * 3 + 1] = 5 + Math.random() * 55;
    positions[i * 3 + 2] = -40 - Math.random() * 80;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0x9fe8ff, size: 0.35, transparent: true, opacity: 0.7 }));
  scene.add(stars);

  clock = new THREE.Clock();
  window.addEventListener('resize', onResize);
  // Safari 13 이하는 MediaQueryList에 addEventListener가 없다
  if (reduceMotion.addEventListener) reduceMotion.addEventListener('change', applyMotion);
  else reduceMotion.addListener(applyMotion);
  applyMotion();
}

function applyMotion() {
  if (reduceMotion.matches) {
    renderer.setAnimationLoop(null);
    renderer.render(scene, camera);
  } else {
    renderer.setAnimationLoop(animate);
  }
}

function onResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  if (reduceMotion.matches) renderer.render(scene, camera);
}

function animate() {
  const t = clock.getElapsedTime();
  // 격자가 앞으로 흘러온다 (한 칸 = 3)
  grid.position.z = (t * 2.5) % 3;
  camera.position.x = Math.sin(t * 0.1) * 0.8;
  camera.lookAt(1.5, 5, -10);
  renderer.render(scene, camera);
}
