// 도형으로 만든 임시 모델: 직업 4종과 괴물 5단계
// 11단계에서 Blender 모델(.glb)이 준비되면 이 모델 대신 불러온다.
import * as THREE from 'three';
import { instantiate, hasModel, playClip } from './models.js';

// 직업마다 몸 색과 장비
const JOB_LOOK = {
  warrior: { body: 0xc8463c, trim: 0xe8c36a },
  mage: { body: 0x6b4fd8, trim: 0x9fe8ff },
  tank: { body: 0x4a6f9c, trim: 0xb9c6d6 },
  healer: { body: 0xf1efe6, trim: 0x3fcf7a },
};

const SKIN = 0xf0c8a0;

// theme.material(color, options)로 테마에 맞는 재질을 만든다 (표준 / 만화풍)
function part(geometry, theme, color, options) {
  const material = theme.material(color, options);
  // 맞았을 때 번쩍인 뒤 돌아갈 원래 빛
  material.userData.baseEmissive = material.emissive.clone();
  material.userData.baseIntensity = material.emissiveIntensity;
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// 몸 높이 약 1.8. 발이 y = 0에 닿는다.
export function createPlayer(job, theme) {
  const look = JOB_LOOK[job];
  const root = new THREE.Group();
  root.name = `player-${job}`;
  const bulk = job === 'tank' ? 1.25 : 1;

  const body = new THREE.Group();
  root.add(body);

  // 다리
  for (const x of [-0.17, 0.17]) {
    const leg = part(new THREE.CapsuleGeometry(0.13 * bulk, 0.45, 4, 10), theme, 0x2b2f3a);
    leg.position.set(x * bulk, 0.36, 0);
    body.add(leg);
  }
  // 몸통
  const torso = part(new THREE.CapsuleGeometry(0.32 * bulk, 0.5, 6, 14), theme, look.body);
  torso.position.y = 1.05;
  body.add(torso);
  // 허리띠
  const belt = part(new THREE.CylinderGeometry(0.34 * bulk, 0.34 * bulk, 0.1, 18), theme, look.trim);
  belt.position.y = 0.86;
  body.add(belt);
  // 머리
  const head = part(new THREE.SphereGeometry(0.25, 20, 16), theme, SKIN);
  head.position.y = 1.67;
  body.add(head);
  // 뒤통수를 덮는 머리카락 (앞뒤가 구분되게)
  const hair = part(new THREE.SphereGeometry(0.265, 20, 16, Math.PI, Math.PI), theme, 0x3a2618);
  hair.position.y = 1.69;
  hair.rotation.z = 0.35;
  body.add(hair);
  // 눈 (괴물이 있는 오른쪽을 본다)
  for (const z of [-0.09, 0.09]) {
    const eye = part(new THREE.SphereGeometry(0.035, 8, 8), theme, 0x1a1a22);
    eye.position.set(0.22, 1.7, z);
    body.add(eye);
  }

  // 팔: 어깨에서 내려오고, 손 위치를 장비가 쓴다
  const arms = {};
  for (const [side, z] of [['front', 0.42 * bulk], ['back', -0.42 * bulk]]) {
    const pivot = new THREE.Group();
    pivot.position.set(0, 1.35, z);
    const arm = part(new THREE.CapsuleGeometry(0.09 * bulk, 0.45, 4, 10), theme, look.body);
    arm.position.y = -0.3;
    pivot.add(arm);
    const hand = new THREE.Group();
    hand.position.y = -0.6;
    pivot.add(hand);
    body.add(pivot);
    arms[side] = { pivot, hand };
  }

  addGear(job, look, theme, body, arms);

  root.userData.body = body;
  root.userData.arms = arms;
  return root;
}

function addGear(job, look, theme, body, arms) {
  if (job === 'warrior') {
    // 앞으로 내민 칼
    arms.front.pivot.rotation.z = 0.9;
    const sword = new THREE.Group();
    const blade = part(new THREE.BoxGeometry(0.08, 1.1, 0.03), theme, 0xdfe6ee, { metal: true });
    blade.position.y = 0.6;
    const guard = part(new THREE.BoxGeometry(0.3, 0.06, 0.08), theme, look.trim, { metal: true });
    guard.position.y = 0.05;
    const grip = part(new THREE.CylinderGeometry(0.035, 0.035, 0.22, 8), theme, 0x4a2f1d);
    grip.position.y = -0.08;
    sword.add(blade, guard, grip);
    sword.rotation.z = -1.6;
    arms.front.hand.add(sword);
    // 어깨 보호대
    const pad = part(new THREE.SphereGeometry(0.17, 12, 10, 0, Math.PI * 2, 0, Math.PI / 2), theme, look.trim, { metal: true });
    pad.position.set(0, 1.4, 0.42);
    body.add(pad);
  } else if (job === 'mage') {
    // 뾰족 모자와 끝이 빛나는 지팡이
    const brim = part(new THREE.CylinderGeometry(0.42, 0.42, 0.04, 24), theme, look.body);
    brim.position.y = 1.86;
    const hat = part(new THREE.ConeGeometry(0.27, 0.6, 20), theme, look.body);
    hat.position.set(-0.04, 2.15, 0);
    hat.rotation.z = 0.15;
    body.add(brim, hat);
    arms.front.pivot.rotation.z = 0.35;
    const staff = new THREE.Group();
    const pole = part(new THREE.CylinderGeometry(0.035, 0.045, 1.9, 8), theme, 0x6a4527);
    pole.position.y = 0.3;
    const orb = part(new THREE.SphereGeometry(0.14, 16, 12), theme, look.trim, { glow: true });
    orb.position.y = 1.3;
    staff.add(pole, orb);
    staff.rotation.z = -0.35;
    arms.front.hand.add(staff);
  } else if (job === 'tank') {
    // 몸 앞을 가리는 큰 방패
    arms.front.pivot.rotation.z = 0.5;
    const shield = new THREE.Group();
    const plate = part(new THREE.CylinderGeometry(0.55, 0.55, 0.08, 6), theme, look.trim, { metal: true });
    plate.rotation.z = Math.PI / 2;
    const boss = part(new THREE.SphereGeometry(0.14, 12, 10), theme, 0xe8c36a, { metal: true });
    boss.position.x = 0.05;
    shield.add(plate, boss);
    shield.position.set(0.2, 0.1, 0);
    shield.rotation.z = -0.5;
    arms.front.hand.add(shield);
    // 투구
    const helm = part(new THREE.SphereGeometry(0.28, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), theme, look.trim, { metal: true });
    helm.position.y = 1.7;
    body.add(helm);
  } else if (job === 'healer') {
    // 가슴의 십자 표시와 짧은 지팡이
    const cross = new THREE.Group();
    const v = part(new THREE.BoxGeometry(0.06, 0.34, 0.1), theme, look.trim, { glow: true });
    const h = part(new THREE.BoxGeometry(0.06, 0.1, 0.34), theme, look.trim, { glow: true });
    cross.add(v, h);
    cross.position.set(0.32, 1.12, 0);
    body.add(cross);
    const hood = part(new THREE.SphereGeometry(0.29, 18, 12, Math.PI / 2, Math.PI, 0, Math.PI / 1.7), theme, look.body);
    hood.position.y = 1.68;
    body.add(hood);
    arms.front.pivot.rotation.z = 0.3;
    const staff = new THREE.Group();
    const pole = part(new THREE.CylinderGeometry(0.03, 0.03, 1.2, 8), theme, 0xe8dcc0);
    pole.position.y = 0.2;
    const ring = part(new THREE.TorusGeometry(0.13, 0.03, 8, 20), theme, look.trim, { glow: true });
    ring.position.y = 0.92;
    staff.add(pole, ring);
    staff.rotation.z = -0.3;
    arms.front.hand.add(staff);
  }
}


// ---------- 괴물: 스테이지마다 진화하는 털복숭이 거인 ----------
// 1 털복숭이 유인원 거인 → 2 더 커짐 → 3 어깨에 이빨 난 입 → 4 네 다리와 말발굽 → 5 녹색 털, 빨간 눈
// 얼굴은 -x 쪽(플레이어 쪽)을 본다. 발은 y = 0에 닿는다.
const MONSTER_SCALE = [1, 1.3, 1.4, 1.15, 1.25];

export function createMonster(stage, theme) {
  const final = stage >= 5;
  const fur = final ? 0x3f7a3a : 0x7a5234;
  const skin = final ? 0x6b9a5c : 0xa88262;
  const armRadius = final ? 0.46 : 0.32;
  const rand = seeded(stage * 11);

  const root = new THREE.Group();
  root.name = `monster-${stage}`;
  // rig: 일어서기(앞발 들기)를 할 때 도는 축. 두 발 괴물은 발밑, 네 발 괴물은 뒷다리
  const rig = new THREE.Group();
  root.add(rig);
  const body = new THREE.Group();
  rig.add(body);

  let waistY = 1.8;
  let waistX = 0;
  const frontLegs = [];
  if (stage >= 4) {
    // 켄타우로스처럼 말의 몸통과 네 다리, 말발굽
    const back = 3.2;
    rig.position.x = back;
    body.position.x = -back;
    const barrel = part(new THREE.CapsuleGeometry(0.95, 2.4, 8, 16), theme, fur);
    barrel.rotation.z = Math.PI / 2;
    barrel.position.set(1.55, 2.35, 0);
    body.add(barrel);
    const tail = part(new THREE.ConeGeometry(0.28, 1.6, 8), theme, fur);
    tail.position.set(4.3, 2.2, 0);
    tail.rotation.z = -2.3;
    body.add(tail);
    for (const x of [0, back]) {
      for (const z of [-0.55, 0.55]) {
        const leg = new THREE.Group();
        leg.position.set(x, 2, z);
        const thigh = part(new THREE.CapsuleGeometry(0.3, 1.3, 4, 10), theme, fur);
        thigh.position.y = -0.95;
        const hoof = part(new THREE.CylinderGeometry(0.3, 0.36, 0.32, 12), theme, 0x2a2420);
        hoof.position.y = -1.84;
        leg.add(thigh, hoof);
        body.add(leg);
        if (x === 0) frontLegs.push(leg);
      }
    }
    waistY = 2.75;
    waistX = -0.4;
  } else {
    for (const z of [-0.6, 0.6]) {
      const leg = part(new THREE.CapsuleGeometry(0.38, 1.1, 4, 12), theme, fur);
      leg.position.set(0, 0.95, z);
      body.add(leg);
    }
  }

  // 상체: 허리를 축으로 숙이고 젖힌다
  const upper = new THREE.Group();
  upper.position.set(waistX, waistY, 0);
  body.add(upper);
  const torso = part(new THREE.CapsuleGeometry(1.15, 1.4, 8, 18), theme, fur);
  torso.position.y = 1.1;
  torso.scale.set(0.85, 1, 1);
  const belly = part(new THREE.SphereGeometry(0.8, 16, 12), theme, skin);
  belly.position.set(-0.55, 0.9, 0);
  belly.scale.set(0.5, 1, 1);
  upper.add(torso, belly);

  // 털 뭉치: 몸통과 어깨에 삐죽한 털
  for (let i = 0; i < 40; i++) {
    const tuft = part(new THREE.ConeGeometry(0.16 + rand() * 0.1, 0.5 + rand() * 0.3, 5), theme, fur);
    const a = rand() * Math.PI * 2;
    const y = 0.4 + rand() * 1.8;
    // 배와 얼굴 쪽(-x)은 비워 둔다
    if (Math.cos(a) < -0.2) continue;
    const dir = new THREE.Vector3(Math.cos(a) * 0.85, 0.35, Math.sin(a)).normalize();
    tuft.position.set(dir.x * 0.98, y, dir.z * 1.15);
    tuft.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    upper.add(tuft);
  }

  // 머리
  const head = new THREE.Group();
  head.position.set(-0.2, 2.9, 0);
  upper.add(head);
  const skull = part(new THREE.SphereGeometry(0.62, 18, 14), theme, fur);
  const face = part(new THREE.SphereGeometry(0.5, 16, 12), theme, skin);
  face.position.set(-0.3, -0.08, 0);
  face.scale.set(0.65, 0.95, 1.05);
  head.add(skull, face);
  for (let i = 0; i < 6; i++) {
    const tuft = part(new THREE.ConeGeometry(0.12, 0.4, 5), theme, fur);
    tuft.position.set(0.1 - i * 0.08, 0.55, (i - 2.5) * 0.14);
    tuft.rotation.set((i - 2.5) * 0.25, 0, 0.3);
    head.add(tuft);
  }
  for (const z of [-0.18, 0.18]) {
    const eye = part(new THREE.SphereGeometry(final ? 0.1 : 0.07, 10, 8), theme, final ? 0xff2a2a : 0x1a1208, { glow: final });
    eye.position.set(-0.6, 0.06, z);
    head.add(eye);
    if (final) {
      // 화난 눈썹: 가운데로 내려간다
      const brow = part(new THREE.BoxGeometry(0.08, 0.08, 0.3), theme, 0x1d3a1b);
      brow.position.set(-0.66, 0.24, z * 1.1);
      brow.rotation.x = z > 0 ? 0.5 : -0.5;
      head.add(brow);
    }
  }
  const mouth = part(new THREE.BoxGeometry(0.06, 0.06, final ? 0.36 : 0.24), theme, 0x2a0d0d);
  mouth.position.set(-0.6, -0.3, 0);
  if (final) mouth.rotation.x = 0;
  head.add(mouth);

  // 어깨 입 (3단계부터): 아래턱이 벌어지며 으르렁댄다
  const jaws = [];
  if (stage >= 3) {
    for (const z of [-1.0, 1.0]) {
      const m = new THREE.Group();
      m.position.set(-0.25, 2.1, z);
      m.scale.setScalar(1.35);
      const top = part(new THREE.SphereGeometry(0.36, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), theme, fur);
      const inside = part(new THREE.SphereGeometry(0.31, 12, 10), theme, 0xb3202c);
      inside.scale.set(1, 0.45, 1);
      const jaw = new THREE.Group();
      const bottom = part(new THREE.SphereGeometry(0.34, 14, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), theme, fur);
      jaw.add(bottom);
      for (let k = 0; k < 4; k++) {
        const a = Math.PI * 0.6 + (k / 3) * Math.PI * 0.8;
        const upTooth = part(new THREE.ConeGeometry(0.05, 0.18, 6), theme, 0xf4f0e0);
        upTooth.position.set(Math.cos(a) * 0.27, -0.06, Math.sin(a) * 0.27);
        upTooth.rotation.x = Math.PI;
        m.add(upTooth);
        const lowTooth = part(new THREE.ConeGeometry(0.045, 0.15, 6), theme, 0xf4f0e0);
        lowTooth.position.set(Math.cos(a + 0.25) * 0.25, 0.04, Math.sin(a + 0.25) * 0.25);
        jaw.add(lowTooth);
      }
      // 입은 앞(-x)으로 벌어진다: 아래턱의 축을 뒤쪽에 둔다
      jaw.position.x = 0.25;
      bottom.position.x = -0.25;
      jaw.children.forEach((c) => { if (c !== bottom) c.position.x -= 0.25; });
      m.add(top, inside, jaw);
      m.rotation.y = z > 0 ? -0.5 : 0.5;
      upper.add(m);
      jaws.push(jaw);
    }
  }

  // 땅에 닿을 듯한 긴 팔: 어깨를 축으로 돈다
  const arms = [];
  for (const z of [-1.35, 1.35]) {
    const pivot = new THREE.Group();
    pivot.position.set(-0.1, 1.8, z);
    const arm = part(new THREE.CapsuleGeometry(armRadius, 2.4, 4, 12), theme, fur);
    arm.position.y = -1.4;
    const fist = part(new THREE.SphereGeometry(armRadius * 1.35, 12, 10), theme, skin);
    fist.position.y = -2.85;
    pivot.add(arm, fist);
    pivot.rotation.x = z > 0 ? -0.12 : 0.12;
    upper.add(pivot);
    const hand = new THREE.Group();
    hand.position.y = -2.85;
    pivot.add(hand);
    arms.push({ pivot, hand });
  }

  root.scale.setScalar(MONSTER_SCALE[stage - 1]);
  root.userData = { rig, body, upper, head, arms, jaws, frontLegs, quadruped: stage >= 4, final };
  return root;
}

// 던지는 돌
export function createRock(theme, size) {
  const rock = part(new THREE.DodecahedronGeometry(size, 0), theme, 0x8d8a86);
  rock.material.flatShading = true;
  return rock;
}

function seeded(seed) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

// ---------- Blender 모델이 있으면 그것을 쓴다 ----------
// 모델은 통째로 움직이는 동작(걷기, 점프, 기울기, 쓰러지기)을 임시 모델과 똑같이 받는다.
// 팔다리 동작은 모델 안의 애니메이션(idle, attack, throw, hit, die, slam)이 맡는다.

export function createPlayerActor(job, theme) {
  const shape = createPlayer(job, theme);
  const rig = instantiate(`player-${job}`, 1.9, 1);
  if (!rig) return shape;
  disposeShape(shape);

  const root = new THREE.Group();
  root.name = `player-${job}-glb`;
  const body = new THREE.Group();
  body.add(rig.object);
  root.add(body);
  // 연출 코드가 쓰는 팔 자리: 보이지 않는 빈 그룹 (손은 앞쪽 가슴 높이)
  const arms = {};
  for (const side of ['front', 'back']) {
    const pivot = new THREE.Group();
    pivot.position.set(0, 1.3, side === 'front' ? 0.3 : -0.3);
    const hand = new THREE.Group();
    hand.position.set(0.35, -0.3, 0);
    pivot.add(hand);
    body.add(pivot);
    arms[side] = { pivot, hand };
  }
  root.userData = { body, arms, anim: rig };
  playClip(rig, 'idle');
  return root;
}

export function createMonsterActor(stage, theme) {
  const shape = createMonster(stage, theme);
  if (!hasModel(`monster-${stage}`)) return shape;
  // 임시 모델과 같은 키로 맞춘다
  const shapeBox = new THREE.Box3().setFromObject(shape);
  const height = shapeBox.max.y - shapeBox.min.y;
  disposeShape(shape);
  const rig = instantiate(`monster-${stage}`, height, -1);
  if (!rig) return createMonster(stage, theme);

  const root = new THREE.Group();
  root.name = `monster-${stage}-glb`;
  const pivot = new THREE.Group(); // 일어서기 축
  const body = new THREE.Group();
  const upper = new THREE.Group(); // 맞을 때 기우는 부분 (모델 전체)
  root.add(pivot);
  pivot.add(body);
  body.add(upper);
  upper.add(rig.object);
  const box = new THREE.Box3().setFromObject(rig.object);
  const size = box.getSize(new THREE.Vector3());
  // 네 발 괴물은 뒷다리(모델 뒤끝)를 축으로 일어선다
  if (stage >= 4) {
    pivot.position.x = box.max.x;
    body.position.x = -box.max.x;
  }
  const head = new THREE.Group();
  head.position.set(box.min.x * 0.6, box.max.y * 0.9, 0);
  body.add(head);
  // 돌이 나오는 손 자리: 앞쪽 위
  const arms = [0, 1].map((i) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(box.min.x * 0.3, size.y * 0.7, i ? size.z * 0.3 : -size.z * 0.3);
    const hand = new THREE.Group();
    hand.position.y = size.y * 0.1;
    armPivot.add(hand);
    upper.add(armPivot);
    return { pivot: armPivot, hand };
  });
  root.userData = { rig: pivot, body, upper, head, arms, jaws: [], frontLegs: [], quadruped: stage >= 4, final: stage >= 5, anim: rig };
  playClip(rig, 'idle');
  return root;
}

export function createRockActor(theme, size) {
  const rig = instantiate('rock', size * 1.6, 1);
  return rig ? rig.object : createRock(theme, size);
}

function disposeShape(object) {
  object.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
}
