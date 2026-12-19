// 게임 흐름: 화면 전환과 선택 상태
import { initScene } from './scene.js';
import { TypingController } from './typing.js';
import { SAMPLE_WORDS, pickWord } from './words.js';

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
  currentWord: null,
  combo: 0,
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
  if (name !== 'battle') typing.disable();
}

// ---------- 타자 입력과 판정 ----------
const feedbackEl = document.getElementById('feedback');
const comboEl = document.getElementById('combo-text');

const typing = new TypingController({
  promptEl: document.getElementById('prompt-text'),
  sourceEl: document.getElementById('prompt-source'),
  inputEl: document.getElementById('typing-input'),
  onSubmit: handleSubmit,
});

function nextWord() {
  const list = SAMPLE_WORDS[state.language];
  state.currentWord = pickWord(list, state.currentWord);
  const { text, poet, title } = state.currentWord;
  typing.setPrompt(text, `${poet}, 「${title}」`);
}

function setCombo(n) {
  state.combo = n;
  comboEl.textContent = `연속 ${n}`;
}

// 2단계: 판정 결과만 보여 준다. 체력과 데미지는 3단계에서 연결한다.
function handleSubmit(result) {
  if (result.success) {
    setCombo(state.combo + 1);
    feedbackEl.className = 'feedback success';
    feedbackEl.textContent = `성공! ${result.strokes}타 · ${result.speed}타/분 · ${(result.elapsedMs / 1000).toFixed(1)}초`;
  } else {
    setCombo(0);
    feedbackEl.className = 'feedback fail';
    feedbackEl.textContent = '실패! 틀린 글자가 있습니다';
  }
  nextWord();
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
  setCombo(0);
  feedbackEl.textContent = '';
  showScreen('battle');
  nextWord();
  typing.enable();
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
