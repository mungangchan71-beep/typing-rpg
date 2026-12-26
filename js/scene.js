// Three.js 전투 장면: 렌더러, 카메라, 배경(테마), 캐릭터 배치와 전투 연출
import * as THREE from 'three';
import { THEME } from './themes.js';
import { createPlayerActor, createMonsterActor, createRockActor } from './actors.js';
import { preloadModels, playClip } from './models.js';

// 캐릭터가 서는 자리 (플레이어는 왼쪽, 괴물은 오른쪽)
const PLAYER_POS = new THREE.Vector3(-3.2, 0, 3);
const PLAYER_SCALE = 1.25;
const MONSTER_POS = new THREE.Vector3(3.2, 0, -0.5);
const MONSTER_TURN = 0.8;
const PLAYER_TURN = -0.85;
// 카메라는 초점에서 이만큼 떨어져 앞에서 본다
const CAMERA_OFFSET = new THREE.Vector3(0, 1.6, 13);

// 직업별 공격 빛 색
const BOLT_COLOR = { warrior: 0xffe08a, mage: 0xb48cff, tank: 0x8ec5ff, healer: 0x7dffb0 };

let renderer;
let scene;
let camera;
let clock;
let theme;
let themeTick = null;
let player = null;
let playerJob = null;
let monster = null;
let monsterStage = 0;
let battleVisible = false;

// 카메라가 꼭 담아야 하는 범위 (가운데 점과 가로·세로 반 길이)
const focus = new THREE.Vector3(0.3, 2.7, 0.6);
const focusHalf = { x: 6.2, y: 3.3 };
const cameraBase = new THREE.Vector3();
let shake = 0;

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
  // models/ 폴더의 Blender 모델을 미리 불러 둔다 (없으면 임시 모델)
  preloadModels();

  camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 400);

  clock = new THREE.Clock();
  window.addEventListener('resize', onResize);
  // Safari 13 이하는 MediaQueryList에 addEventListener가 없다
  if (reduceMotion.addEventListener) reduceMotion.addEventListener('change', applyMotion);
  else reduceMotion.addListener(applyMotion);
  layout();
  applyMotion();
}

// ---------- 등장과 퇴장 ----------

// 전투 화면에 들어갈 때: 직업 캐릭터와 이 스테이지의 괴물을 새로 세운다
export function showBattle(job, stage) {
  stopAllActions();
  removeActor(player);
  player = createPlayerActor(job, theme);
  player.position.copy(PLAYER_POS);
  player.rotation.y = PLAYER_TURN;
  player.scale.setScalar(PLAYER_SCALE);
  scene.add(player);
  playerJob = job;

  removeActor(monster);
  monster = createMonsterActor(stage, theme);
  monster.position.copy(MONSTER_POS);
  monster.rotation.y = MONSTER_TURN;
  scene.add(monster);
  monsterStage = stage;

  frameActors();
  setActorsVisible(true);
}

export function hideBattle() {
  stopAllActions();
  setActorsVisible(false);
}

function removeActor(actor) {
  if (!actor) return;
  scene.remove(actor);
  disposeTree(actor);
}

function disposeTree(object) {
  object.traverse((o) => {
    if (!(o.isMesh || o.isPoints)) return;
    if (!o.userData.sharedGeometry) o.geometry.dispose();
    for (const m of [].concat(o.material)) m.dispose();
  });
}

function setActorsVisible(visible) {
  battleVisible = visible;
  if (!scene) return;
  if (player) player.visible = visible;
  if (monster) monster.visible = visible;
  layout();
  renderStill();
}

// 플레이어와 괴물이 모두 들어오는 범위를 초점으로 잡는다 (스테이지마다 괴물 크기가 다르다)
function frameActors() {
  const box = new THREE.Box3().setFromObject(player).union(new THREE.Box3().setFromObject(monster));
  box.min.y = 0;
  // 5단계 괴물은 앞발을 들고 일어서므로 위쪽 자리를 더 잡는다
  if (monsterStage >= 5) box.max.y += 1.6;
  box.getCenter(focus);
  focusHalf.x = (box.max.x - box.min.x) / 2 + 0.8;
  focusHalf.y = (box.max.y - box.min.y) / 2 + 0.3;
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
  cameraBase.copy(focus).add(CAMERA_OFFSET);
  camera.position.copy(cameraBase);
  camera.lookAt(focus);
  const bandH = bottom - top;
  const margin = 1.1;
  const pxPerUnit = Math.min(bandH / (2 * focusHalf.y * margin), w / (2 * focusHalf.x * margin));
  const distance = CAMERA_OFFSET.length();
  camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan((h / 2 / pxPerUnit) / distance));
  camera.aspect = w / h;
  // 화면 가운데 대신 빈 곳의 가운데에 초점이 오게 시야를 옮긴다
  camera.setViewOffset(w, h, 0, h / 2 - (top + bottom) / 2, w, h);
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
}

// 캐릭터 머리 위가 화면의 어디인지 (데미지 숫자를 띄울 자리)
function screenAnchor(actor) {
  const box = new THREE.Box3().setFromObject(actor);
  const point = new THREE.Vector3((box.min.x + box.max.x) / 2, box.max.y, (box.min.z + box.max.z) / 2);
  point.project(camera);
  return {
    x: (point.x + 1) / 2 * window.innerWidth,
    y: (1 - point.y) / 2 * window.innerHeight,
  };
}

function applyMotion() {
  if (reduceMotion.matches) {
    renderer.setAnimationLoop(null);
    renderer.render(scene, camera);
  } else {
    renderer.setAnimationLoop(animate);
  }
}

function renderStill() {
  if (reduceMotion.matches && renderer) renderer.render(scene, camera);
}

function onResize() {
  layout();
  renderStill();
}

// ---------- 시간에 따라 값을 바꾸는 작은 도구 ----------
// 움직임 줄이기를 켠 사용자에게는 움직임 없이 바로 마지막 모습을 보여 준다

let now = 0;
let tracks = [];
let generation = 0;

function tween(ms, update, delayMs = 0) {
  if (reduceMotion.matches) {
    update(1);
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    tracks.push({ start: now + delayMs / 1000, duration: ms / 1000, update, resolve });
  });
}

const wait = (ms) => tween(ms, () => {});
const lerp = THREE.MathUtils.lerp;
const easeOut = (p) => 1 - (1 - p) * (1 - p);
const easeIn = (p) => p * p;

function runTracks() {
  const list = tracks;
  for (const track of [...list]) {
    if (now < track.start) continue;
    const p = Math.min(1, (now - track.start) / track.duration);
    track.update(p);
    if (p >= 1) {
      list.splice(list.indexOf(track), 1);
      track.resolve();
    }
  }
}

// 화면을 떠나면 진행 중인 연출을 모두 버린다
let playerQueue = Promise.resolve();
let monsterQueue = Promise.resolve();
const effects = new Set();

function stopAllActions() {
  generation += 1;
  tracks = [];
  playerQueue = Promise.resolve();
  monsterQueue = Promise.resolve();
  shake = 0;
  for (const fx of effects) removeEffect(fx);
}

// 같은 캐릭터의 동작은 차례대로 한다 (빨리 쳐도 동작이 겹치지 않게)
function queueFor(who, action) {
  const gen = generation;
  const run = () => (gen === generation ? action(gen) : undefined);
  if (who === 'player') {
    playerQueue = playerQueue.then(run);
    return playerQueue;
  }
  monsterQueue = monsterQueue.then(run);
  return monsterQueue;
}

function addEffect(object) {
  scene.add(object);
  effects.add(object);
  return object;
}

function removeEffect(object) {
  scene.remove(object);
  effects.delete(object);
  disposeTree(object);
}

// ---------- 전투 연출 ----------

/**
 * 판정 결과에 맞는 연출을 보여 준다.
 * onDamage({ x, y, text, kind }): 데미지 숫자를 띄울 때 부른다 (kind: hit, miss, block, reflect)
 * 돌려주는 Promise는 맞는 장면과 쓰러지는 장면까지 끝나면 풀린다.
 */
export function playResult(out, onDamage) {
  if (!player || !monster) return Promise.resolve();
  const gen = generation;
  const show = (actor, text, kind) => {
    if (gen !== generation) return;
    onDamage({ ...screenAnchor(actor), text, kind });
  };

  if (out.ability === 'heal') ring(player, 0x7dffb0, true);
  if (out.ability === 'reflectToken') ring(player, 0xb48cff, false);
  if (out.ability === 'shieldToken') ring(player, 0x8ec5ff, false);

  const action = out.hit
    ? queueFor('player', (g) => playerAttack(out, g, show))
    : queueFor('monster', (g) => monsterAttack(out, g, show));

  const finished = action.then(async () => {
    if (gen !== generation) return;
    if (out.monsterDead) await fall(monster);
    if (out.playerDead) await fall(player);
  });
  const done = finished.then(renderStill);
  // 혹시 연출이 멈춰도 게임은 넘어가게 한다
  return Promise.race([done, new Promise((resolve) => setTimeout(resolve, 4000))]);
}

async function playerAttack(out, gen, show) {
  const double = out.ability === 'double';
  const { arms } = player.userData;
  const from = PLAYER_POS.clone();
  const toward = MONSTER_POS.clone().sub(PLAYER_POS).setY(0).normalize();

  // 앞으로 한 걸음 내디디며 무기를 휘두른다
  const restArm = arms.front.pivot.rotation.z;
  playClip(player.userData.anim, 'attack');
  tween(140, (p) => {
    player.position.copy(from).addScaledVector(toward, 0.5 * easeOut(p));
    arms.front.pivot.rotation.z = lerp(restArm, restArm + 1.2, easeOut(p));
  }).then(() => tween(260, (p) => {
    player.position.copy(from).addScaledVector(toward, 0.5 * (1 - p));
    arms.front.pivot.rotation.z = lerp(restArm + 1.2, restArm, p);
  }));

  await wait(120);
  if (gen !== generation) return;
  const start = handPosition(player, arms.front.hand);
  await bolt(start, chestOf(monster), BOLT_COLOR[playerJob], double, playerJob === 'warrior');
  if (gen !== generation) return;
  show(monster, double ? `-${out.damage}!` : `-${out.damage}`, 'hit');
  if (double) shake = Math.max(shake, 0.35);
  hurt(monster, 0xffffff);
}

async function monsterAttack(out, gen, show) {
  const impact = async () => {
    if (out.blocked) {
      bubble(player);
      show(player, '막음!', 'block');
    } else {
      show(player, `-${out.damage}`, 'miss');
      shake = Math.max(shake, 0.18);
      hurt(player, 0xff3344);
    }
    if (out.reflected) {
      await wait(150);
      if (gen !== generation) return;
      await beam(chestOf(player), chestOf(monster));
      if (gen !== generation) return;
      show(monster, `-${out.reflected}`, 'reflect');
      await hurt(monster, 0xc9a6ff);
    }
  };
  if (monsterStage >= 5) await slam(gen, impact);
  else await throwRocks(gen, impact, out.blocked);
}

// 1~4단계: 팔을 뒤로 젖혔다가 돌을 던진다 (4단계는 여러 개)
async function throwRocks(gen, impact, blocked) {
  const { arms, jaws } = monster.userData;
  const arm = arms[1].pivot;
  const restZ = arm.rotation.z;
  playClip(monster.userData.anim, 'throw');

  // 3단계부터 어깨 입이 으르렁댄다
  if (jaws.length) {
    monster.userData.growling = true;
    tween(700, (p) => {
      const open = 0.35 + Math.sin(p * Math.PI) * (0.5 + Math.sin(p * 40) * 0.15);
      for (const jaw of jaws) jaw.rotation.z = open;
    }).then(() => { monster.userData.growling = false; });
  }

  await tween(300, (p) => { arm.rotation.z = lerp(restZ, restZ + 2.4, easeOut(p)); });
  if (gen !== generation) return;
  tween(150, (p) => { arm.rotation.z = lerp(restZ + 2.4, restZ - 1.1, easeIn(p)); })
    .then(() => tween(300, (p) => { arm.rotation.z = lerp(restZ - 1.1, restZ, p); }));
  await wait(90);
  if (gen !== generation) return;

  const count = monsterStage === 4 ? 3 : 1;
  const size = monsterStage === 1 ? 0.3 : monsterStage === 4 ? 0.42 : 0.55;
  const flights = [];
  for (let i = 0; i < count; i++) {
    const from = handPosition(monster, arms[1].hand);
    const spread = count > 1 ? i - 1 : 0;
    const to = chestOf(player).add(new THREE.Vector3(spread * 0.35, 0, spread * 0.3));
    flights.push(rock(from, to, size, blocked, i * 140));
  }
  await flights[0];
  if (gen !== generation) return;
  await impact();
  await Promise.all(flights);
}

// 5단계: 앞발을 들고 일어서며 두 팔을 들고, 뛰어와 내려찍는다
async function slam(gen, impact) {
  const { rig, arms } = monster.userData;
  const base = MONSTER_POS.clone();
  const target = PLAYER_POS.clone().add(new THREE.Vector3(4.2, 0, -1.8));
  const restArms = arms.map((a) => a.pivot.rotation.z);
  const setArms = (value) => arms.forEach((a) => { a.pivot.rotation.z = value; });
  playClip(monster.userData.anim, 'slam');

  await tween(400, (p) => {
    rig.rotation.z = lerp(0, -0.35, easeOut(p));
    setArms(lerp(restArms[0], -2.9, easeOut(p)));
  });
  if (gen !== generation) return;
  await tween(420, (p) => {
    monster.position.lerpVectors(base, target, p);
    monster.position.y = Math.sin(p * Math.PI) * 2.6;
    rig.rotation.z = lerp(-0.35, -0.2, p);
  });
  if (gen !== generation) return;
  await tween(130, (p) => {
    rig.rotation.z = lerp(-0.2, 0.12, easeIn(p));
    setArms(lerp(-2.9, -0.9, easeIn(p)));
  });
  if (gen !== generation) return;
  shake = Math.max(shake, 0.6);
  dust(target);
  await impact();
  await wait(250);
  if (gen !== generation) return;
  await tween(450, (p) => {
    monster.position.lerpVectors(target, base, p);
    monster.position.y = Math.sin(p * Math.PI) * 1.6;
    rig.rotation.z = lerp(0.12, 0, p);
    setArms(lerp(-0.9, restArms[0], p));
  });
}

// 쓰러지기: 뒤로 넘어가며 땅에 눕는다
async function fall(actor) {
  // 모델에 die 애니메이션이 있으면 그것을 튼다
  const clip = playClip(actor.userData.anim, 'die');
  if (clip) {
    await wait(Math.min(clip, 1.5) * 1000);
    if (actor === monster) shake = Math.max(shake, 0.3);
    return;
  }
  const target = actor === player ? actor.userData.body : actor.userData.rig;
  const start = target.rotation.x;
  const dir = actor === player ? 1 : -1;
  await tween(700, (p) => {
    target.rotation.x = lerp(start, start + dir * 1.45, easeIn(p));
  });
  if (actor === monster) shake = Math.max(shake, 0.3);
}

// ---------- 효과 ----------

function chestOf(actor) {
  const box = new THREE.Box3().setFromObject(actor);
  const center = box.getCenter(new THREE.Vector3());
  center.y = lerp(box.min.y, box.max.y, 0.55);
  return center;
}

function handPosition(actor, hand) {
  actor.updateMatrixWorld(true);
  return hand.getWorldPosition(new THREE.Vector3());
}

function glowMaterial(color, opacity = 1) {
  return new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false });
}

// 플레이어의 공격 빛 (전사는 초승달 모양의 칼바람)
function bolt(from, to, color, big, crescent) {
  const size = big ? 2 : 1;
  const geometry = crescent
    ? new THREE.TorusGeometry(0.45 * size, 0.08 * size, 6, 24, Math.PI)
    : new THREE.SphereGeometry(0.2 * size, 16, 12);
  const mesh = addEffect(new THREE.Mesh(geometry, glowMaterial(color)));
  if (!crescent) mesh.add(new THREE.Mesh(new THREE.SphereGeometry(0.45 * size, 12, 10), glowMaterial(color, 0.25)));
  return tween(240, (p) => {
    mesh.position.lerpVectors(from, to, p);
    mesh.position.y += Math.sin(p * Math.PI) * 0.6;
    mesh.rotation.z = -p * 6;
    mesh.rotation.y = 1.2;
  }).then(() => burst(to, color, big));
}

// 맞은 자리에서 번쩍 퍼지는 빛
function burst(at, color, big) {
  const mesh = addEffect(new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), glowMaterial(color, 0.9)));
  mesh.position.copy(at);
  const grow = big ? 7 : 4;
  return tween(260, (p) => {
    mesh.scale.setScalar(1 + p * grow);
    mesh.material.opacity = 0.9 * (1 - p);
  }).then(() => removeEffect(mesh));
}

// 포물선을 그리며 날아가는 돌. 막히면 튕겨 나간다
function rock(from, to, size, blocked, delayMs) {
  const mesh = addEffect(createRockActor(theme, size));
  mesh.visible = false;
  const peak = Math.max(from.y, to.y) + 2.2;
  return tween(520, (p) => {
    mesh.visible = true;
    mesh.position.lerpVectors(from, to, p);
    // 처음과 끝 높이를 잇는 선 위로 포물선만큼 더 띄운다
    mesh.position.y = lerp(from.y, to.y, p) + 4 * (peak - Math.max(from.y, to.y)) * p * (1 - p);
    mesh.rotation.set(p * 9, p * 6, 0);
  }, delayMs).then(() => {
    if (!blocked) {
      dust(to);
      removeEffect(mesh);
      return null;
    }
    const back = to.clone().add(new THREE.Vector3(1.6, 2.2, 1.2));
    return tween(380, (p) => {
      mesh.position.lerpVectors(to, back, p);
      mesh.position.y -= p * p * 3;
      mesh.rotation.x += 0.3;
    }).then(() => removeEffect(mesh));
  });
}

// 돌이 부서지거나 내려찍을 때 이는 흙먼지
function dust(at) {
  const group = addEffect(new THREE.Group());
  group.position.copy(at);
  const pieces = [];
  for (let i = 0; i < 10; i++) {
    const piece = new THREE.Mesh(new THREE.DodecahedronGeometry(0.09, 0), theme.material(0x9b8a74));
    const dir = new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.8 + 0.4, Math.random() - 0.5).normalize();
    pieces.push({ piece, dir });
    group.add(piece);
  }
  const floor = -at.y;
  return tween(500, (p) => {
    for (const { piece, dir } of pieces) {
      piece.position.copy(dir).multiplyScalar(p * 1.8);
      piece.position.y = Math.max(floor, dir.y * p * 2 - p * p * 3);
    }
  }).then(() => removeEffect(group));
}

// 마법사의 반사 빛줄기
function beam(from, to) {
  const length = from.distanceTo(to);
  const group = addEffect(new THREE.Group());
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, length, 10), glowMaterial(0xffffff));
  const glow = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, length, 14), glowMaterial(0xb48cff, 0.5));
  group.add(core, glow);
  group.position.copy(from).add(to).multiplyScalar(0.5);
  group.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize());
  return tween(320, (p) => {
    const width = p < 0.3 ? p / 0.3 : 1 - (p - 0.3) / 0.7;
    group.scale.set(width, 1, width);
    glow.material.opacity = 0.5 * width;
  }).then(() => { burst(to, 0xb48cff, true); removeEffect(group); });
}

// 탱커의 무효권: 몸을 감싸는 방어막
function bubble(actor) {
  const mesh = addEffect(new THREE.Mesh(new THREE.SphereGeometry(1.5, 24, 16), glowMaterial(0x8ec5ff, 0.45)));
  mesh.position.copy(chestOf(actor));
  return tween(500, (p) => {
    mesh.scale.setScalar(0.7 + easeOut(Math.min(1, p * 3)) * 0.4);
    mesh.material.opacity = 0.45 * (1 - p);
  }).then(() => removeEffect(mesh));
}

// 능력 발동: 발밑에서 고리가 올라온다 (힐러 회복은 위로 높이)
function ring(actor, color, rise) {
  const mesh = addEffect(new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.06, 8, 40), glowMaterial(color, 0.9)));
  mesh.rotation.x = Math.PI / 2;
  mesh.position.copy(actor.position);
  return tween(rise ? 800 : 500, (p) => {
    mesh.position.y = (rise ? 2.6 : 0.6) * p + 0.05;
    mesh.scale.setScalar(rise ? 1 : 1 + p * 0.8);
    mesh.material.opacity = 0.9 * (1 - p);
  }).then(() => removeEffect(mesh));
}

// 맞으면 몸이 번쩍이고 뒤로 살짝 밀린다
function hurt(actor, color) {
  const materials = [];
  actor.traverse((o) => { if (o.isMesh && o.material.userData.baseEmissive) materials.push(o.material); });
  const flash = new THREE.Color(color);
  playClip(actor.userData.anim, 'hit');
  const target = actor === player ? actor.userData.body : actor.userData.upper;
  const lean = actor === player ? 0.25 : -0.15;
  return tween(300, (p) => {
    for (const m of materials) {
      m.emissive.copy(flash).lerp(m.userData.baseEmissive, p);
      m.emissiveIntensity = lerp(0.8, m.userData.baseIntensity, p);
    }
    target.rotation.z = Math.sin(p * Math.PI) * lean;
  });
}

// ---------- 매 프레임 ----------

function animate() {
  const delta = clock.getDelta();
  now += delta;
  if (themeTick) themeTick(now);
  runTracks();
  player?.userData.anim?.mixer.update(delta);
  monster?.userData.anim?.mixer.update(delta);
  idle(now);
  // 화면 흔들림: 세기가 빠르게 줄어든다
  camera.position.copy(cameraBase);
  if (shake > 0.001) {
    camera.position.x += (Math.random() - 0.5) * shake;
    camera.position.y += (Math.random() - 0.5) * shake;
    shake *= Math.exp(-delta * 9);
  }
  renderer.render(scene, camera);
}

// 대기 동작: 숨 쉬듯 살짝 오르내린다
function idle(t) {
  if (player) {
    player.userData.body.position.y = Math.sin(t * 2.2) * 0.03;
    player.userData.arms.back.pivot.rotation.z = 0.15 + Math.sin(t * 2.2) * 0.05;
  }
  if (monster) {
    monster.userData.body.scale.y = 1 + Math.sin(t * 1.4) * 0.015;
    monster.userData.head.rotation.z = Math.sin(t * 0.9) * 0.05;
    // 어깨 입은 늘 조금 벌어진 채 씰룩인다 (던질 때는 크게 벌어진다)
    if (!monster.userData.growling) {
      for (const jaw of monster.userData.jaws) jaw.rotation.z = 0.35 + Math.sin(t * 5) * 0.08;
    }
  }
}
