// 게임 흐름: 화면 전환과 선택 상태
import { initScene } from './scene.js';

const JOB_NAMES = {
  warrior: '전사',
  mage: '마법사',
  tank: '탱커',
  healer: '힐러',
};

const MAX_STAGE = 5;

// 현재 게임 상태
const state = {
  language: 'ko',
  job: 'warrior',
  stage: 1,
};

// ---------- 화면 전환 ----------
const screens = {
  start: document.getElementById('screen-start'),
  battle: document.getElementById('screen-battle'),
  result: document.getElementById('screen-result'),
  end: document.getElementById('screen-end'),
};

export function showScreen(name) {
  for (const [key, el] of Object.entries(screens)) {
    el.classList.toggle('active', key === name);
  }
}

// ---------- 시작 화면: 언어·직업 선택 ----------
function setupChoiceGroup(groupId, dataKey, onSelect) {
  const group = document.getElementById(groupId);
  group.addEventListener('click', (event) => {
    const button = event.target.closest('.choice');
    if (!button) return;
    group.querySelectorAll('.choice').forEach((b) => b.classList.remove('selected'));
    button.classList.add('selected');
    onSelect(button.dataset[dataKey]);
  });
}

setupChoiceGroup('language-choices', 'language', (value) => { state.language = value; });
setupChoiceGroup('job-choices', 'job', (value) => { state.job = value; });

// ---------- 화면 사이 이동 ----------
function startStage(stage) {
  state.stage = stage;
  document.getElementById('stage-label').textContent = `STAGE ${stage}`;
  document.getElementById('player-name').textContent = JOB_NAMES[state.job];
  showScreen('battle');
}

document.getElementById('btn-new-game').addEventListener('click', () => {
  startStage(1);
});

// 1단계 테스트 버튼: 실제 전투 규칙은 3단계에서 만든다
document.getElementById('btn-test-clear').addEventListener('click', () => {
  if (state.stage >= MAX_STAGE) {
    showEnd(true);
    return;
  }
  document.getElementById('result-title').textContent = `STAGE ${state.stage} 클리어!`;
  showScreen('result');
});

document.getElementById('btn-test-over').addEventListener('click', () => {
  showEnd(false);
});

document.getElementById('btn-next-stage').addEventListener('click', () => {
  startStage(state.stage + 1);
});

document.getElementById('btn-to-start').addEventListener('click', () => {
  showScreen('start');
});

function showEnd(cleared) {
  document.getElementById('end-title').textContent = cleared ? '모든 스테이지 클리어!' : '게임 오버';
  document.getElementById('end-stage').textContent = `STAGE ${state.stage}`;
  showScreen('end');
}

// ---------- 3D 장면 ----------
initScene(document.getElementById('scene-container'));
