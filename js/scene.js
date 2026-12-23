// Three.js 전투 장면: 렌더러, 카메라, 조명과 배경(테마), 캐릭터 배치
import * as THREE from 'three';
import { THEME } from './themes.js';
import { createPlayer, createMonsterPlaceholder } from './actors.js';

// 캐릭터가 서는 자리 (플레이어는 왼쪽, 괴물은 오른쪽)
const PLAYER_POS = new THREE.Vector3(-3.2, 0, 3);
const PLAYER_SCALE = 1.25;
const MONSTER_POS = new THREE.Vector3(3.4, 0, -0.5);
// 카메라가 꼭 담아야 하는 범위 (가운데 점과 가로·세로 반 길이)
const FOCUS = new THREE.Vector3(0.3, 2.7, 0.6);
const FOCUS_HALF = { x: 6.2, y: 3.3 };
const CAMERA_OFFSET = new THREE.Vector3(0, 1.6, 13);

let renderer;
let scene;
let camera;
let clock;
let theme;
let themeTick = null;
let player = null;
let playerJob = null;
let monster;
let battleVisible = false;

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

export function initScene(container) {
  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  container.appendChild(renderer.domElement);

  scene = new THREE.Scene();
  theme = THEME;
  themeTick = theme.build(scene);

  camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 400);
  camera.position.copy(FOCUS).add(CAMERA_OFFSET);
  camera.lookAt(FOCUS);

  monster = createMonsterPlaceholder(theme);
  monster.position.copy(MONSTER_POS);
  monster.rotation.y = 0.45;
  monster.visible = false;
  scene.add(monster);

  clock = new THREE.Clock();
  window.addEventListener('resize', onResize);
  // Safari 13 이하는 MediaQueryList에 addEventListener가 없다
  if (reduceMotion.addEventListener) reduceMotion.addEventListener('change', applyMotion);
  else reduceMotion.addListener(applyMotion);
  layout();
  applyMotion();
}

// 전투 화면에 들어갈 때 직업에 맞는 캐릭터를 세운다
export function showBattle(job) {
  if (job !== playerJob) {
    if (player) {
      scene.remove(player);
      player.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
    }
    player = createPlayer(job, theme);
    player.position.copy(PLAYER_POS);
    player.rotation.y = -0.85;
    player.scale.setScalar(PLAYER_SCALE);
    scene.add(player);
    playerJob = job;
  }
  setActorsVisible(true);
}

export function hideBattle() {
  setActorsVisible(false);
}

function setActorsVisible(visible) {
  battleVisible = visible;
  if (!scene) return;
  if (player) player.visible = visible;
  monster.visible = visible;
  layout();
  if (reduceMotion.matches) renderer.render(scene, camera);
}

// 위쪽 체력 바와 아래쪽 입력 패널 사이의 빈 곳에 캐릭터가 오도록 카메라를 맞춘다
function layout() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  let top = 0;
  let bottom = h;
  if (battleVisible) {
    const bar = document.querySelector('#screen-battle .topbar')?.getBoundingClientRect();
    const panel = document.querySelector('#screen-battle .battle-panel')?.getBoundingClientRect();
    if (bar && bar.height) top = bar.bottom;
    if (panel && panel.height) bottom = panel.top;
    // 빈 곳이 너무 좁으면 패널 뒤까지 조금 쓴다
    if (bottom - top < h * 0.3) bottom = Math.min(h, top + h * 0.3);
  }
  const bandH = bottom - top;
  const margin = 1.1;
  const pxPerUnit = Math.min(bandH / (2 * FOCUS_HALF.y * margin), w / (2 * FOCUS_HALF.x * margin));
  const distance = CAMERA_OFFSET.length();
  camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan((h / 2 / pxPerUnit) / distance));
  camera.aspect = w / h;
  // 화면 가운데 대신 빈 곳의 가운데에 초점이 오게 시야를 옮긴다
  camera.setViewOffset(w, h, 0, h / 2 - (top + bottom) / 2, w, h);
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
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
  layout();
  if (reduceMotion.matches) renderer.render(scene, camera);
}

function animate() {
  const t = clock.getElapsedTime();
  if (themeTick) themeTick(t);
  // 대기 동작: 숨 쉬듯 살짝 오르내린다
  if (player) {
    player.userData.body.position.y = Math.sin(t * 2.2) * 0.03;
    player.userData.arms.back.pivot.rotation.z = 0.15 + Math.sin(t * 2.2) * 0.05;
  }
  monster.userData.body.scale.y = 1 + Math.sin(t * 1.4) * 0.015;
  renderer.render(scene, camera);
}
