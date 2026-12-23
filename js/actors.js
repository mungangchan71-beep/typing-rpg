// 도형으로 만든 임시 모델: 직업 4종과 괴물 자리
// 11단계에서 Blender 모델(.glb)이 준비되면 이 모델 대신 불러온다.
import * as THREE from 'three';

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
  const mesh = new THREE.Mesh(geometry, theme.material(color, options));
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

// 괴물 자리를 잡아 두는 임시 거인 (8단계에서 진화하는 모델로 바꾼다)
export function createMonsterPlaceholder(theme) {
  const root = new THREE.Group();
  root.name = 'monster';
  const fur = 0x7a5234;
  const body = new THREE.Group();
  root.add(body);
  for (const z of [-0.6, 0.6]) {
    const leg = part(new THREE.CapsuleGeometry(0.38, 1.1, 4, 12), theme, fur);
    leg.position.set(0, 0.95, z);
    body.add(leg);
  }
  const torso = part(new THREE.CapsuleGeometry(1.15, 1.4, 8, 18), theme, fur);
  torso.position.y = 2.9;
  torso.scale.set(0.85, 1, 1);
  body.add(torso);
  const belly = part(new THREE.SphereGeometry(0.8, 16, 12), theme, 0xa88262);
  belly.position.set(-0.55, 2.7, 0);
  belly.scale.set(0.5, 1, 1);
  body.add(belly);
  const head = part(new THREE.SphereGeometry(0.62, 18, 14), theme, fur);
  head.position.set(-0.2, 4.7, 0);
  body.add(head);
  const face = part(new THREE.SphereGeometry(0.42, 16, 12), theme, 0xa88262);
  face.position.set(-0.5, 4.6, 0);
  face.scale.set(0.6, 0.9, 1);
  body.add(face);
  for (const z of [-0.18, 0.18]) {
    const eye = part(new THREE.SphereGeometry(0.07, 8, 8), theme, 0x1a1208);
    eye.position.set(-0.74, 4.75, z);
    body.add(eye);
  }
  // 땅에 닿을 듯한 긴 팔
  for (const z of [-1.35, 1.35]) {
    const arm = part(new THREE.CapsuleGeometry(0.32, 2.4, 4, 12), theme, fur);
    arm.position.set(-0.1, 2.5, z);
    arm.rotation.x = z > 0 ? -0.12 : 0.12;
    body.add(arm);
  }
  root.userData.body = body;
  return root;
}
