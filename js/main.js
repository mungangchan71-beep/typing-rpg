// 게임 흐름: 화면 전환, 문제 출제, 제한 시간, 전투 진행
import { initScene, showBattle, hideBattle, playResult } from './scene.js';
import { TypingController } from './typing.js';
import { getWords, pickWord } from './words.js';
import { Battle } from './battle.js';
import { getRecord, updateRecord, getProgress, saveProgress, clearProgress, getMuted, saveMuted } from './storage.js';
import { initAudio, sfx, startBgm, stopBgm, setMuted, isMuted } from './audio.js';
import { MAX_STAGE, STAGES, NEXT_PROMPT_DELAY, STAGE_END_DELAY } from './config.js';

const JOB_NAMES = { warrior: '전사', mage: '마법사', tank: '탱커', healer: '힐러' };
const JOB_KEYS = { 1: 'warrior', 2: 'mage', 3: 'tank', 4: 'healer' };
const LANGUAGE_NAMES = { ko: '한글', en: '영어' };
// 반사권·무효권을 쓰는 직업
const TOKENS = { mage: { label: '반사권', key: 'reflectTokens' }, tank: { label: '무효권', key: 'shieldTokens' } };

const $ = (id) => document.getElementById(id);

const state = {
  language: 'ko',
  job: 'warrior',
  battle: null,
  currentWord: null,
  timer: { raf: 0, deadline: 0, limitMs: 0 },
  nextPromptTimeout: 0,
  retryStage: 1,
};

// ---------- 화면 전환 ----------
const screens = {
  start: $('screen-start'),
  battle: $('screen-battle'),
  result: $('screen-result'),
  end: $('screen-end'),
};
let currentScreen = 'start';

function showScreen(name) {
  currentScreen = name;
  for (const [key, el] of Object.entries(screens)) {
    el.classList.toggle('active', key === name);
  }
  if (name !== 'battle') {
    hideBattle();
    stopBgm();
    stopTimer();
    clearTimeout(state.nextPromptTimeout);
    typing.disable();
  }
}

// ---------- 타자 입력 ----------
const typing = new TypingController({
  promptEl: $('prompt-text'),
  sourceEl: $('prompt-source'),
  inputEl: $('typing-input'),
  onSubmit: (result) => {
    if (!state.timer.raf) return; // 판정 사이 쉬는 동안은 무시
    stopTimer();
    applyResult(result);
  },
});

// ---------- 제한 시간 ----------
const timeFill = $('time-fill');
const timeText = $('time-text');

function startTimer(limitSec) {
  stopTimer();
  state.timer.limitMs = limitSec * 1000;
  state.timer.deadline = performance.now() + state.timer.limitMs;
  const tick = () => {
    const remaining = state.timer.deadline - performance.now();
    const ratio = Math.max(0, remaining / state.timer.limitMs);
    timeFill.style.width = `${ratio * 100}%`;
    timeFill.classList.toggle('low', ratio < 0.25);
    timeText.textContent = `${Math.max(0, remaining / 1000).toFixed(1)}초`;
    if (remaining <= 0) {
      state.timer.raf = 0;
      onTimeout();
      return;
    }
    state.timer.raf = requestAnimationFrame(tick);
  };
  state.timer.raf = requestAnimationFrame(tick);
}

function stopTimer() {
  cancelAnimationFrame(state.timer.raf);
  state.timer.raf = 0;
}

function onTimeout() {
  const typed = typing.currentInput();
  typing.reset();
  applyResult({
    success: false,
    timeout: true,
    typed,
    target: state.currentWord.text,
    elapsedMs: state.timer.limitMs,
  });
}

// ---------- 전투 진행 ----------
function nextPrompt() {
  const { battle } = state;
  state.currentWord = pickWord(getWords(battle.language, battle.stage), state.currentWord);
  const { text, poet, title } = state.currentWord;
  typing.setPrompt(text, `— ${poet}, 「${title}」`);
  typing.enable();
  startTimer(battle.timeLimit(text));
}

function applyResult(result) {
  const { battle } = state;
  const out = battle.resolve(result);
  updateHud();
  showAbility(out);
  // 3D 연출 (돌이 날아가 맞는 순간 등에 데미지 숫자가 뜬다)
  const scene = playResult(out, showDamage);

  if (out.monsterDead || out.playerDead) {
    typing.disable();
    const summary = battle.finishStage();
    // 쓰러지는 장면까지 보여 준 뒤 음악을 멈추고 결과 화면으로 넘어간다
    scene.then(() => {
      stopBgm(0.4);
      if (out.playerDead) sfx.gameOver();
      else sfx.clear();
    }).then(() => setTimeout(() => {
      if (out.playerDead) {
        showEnd(false);
      } else if (battle.stage >= MAX_STAGE) {
        clearProgress();
        showEnd(true);
      } else {
        saveProgress({ language: battle.language, job: battle.job, stage: battle.stage + 1, total: battle.total });
        showResult(summary);
      }
    }, STAGE_END_DELAY));
    return;
  }

  typing.reset();
  state.nextPromptTimeout = setTimeout(nextPrompt, NEXT_PROMPT_DELAY);
}

function startStage(stage) {
  const { battle } = state;
  battle.startStage(stage);
  state.currentWord = null;
  $('stage-label').textContent = `STAGE ${stage}`;
  $('stage-sub').textContent = battle.cfg.boss;
  $('player-name').textContent = JOB_NAMES[battle.job];
  $('player-icon').setAttribute('href', `#icon-${battle.job}`);
  const token = TOKENS[battle.job];
  $('tokens').hidden = !token;
  if (token) {
    $('token-icon').setAttribute('href', `#icon-${battle.job}`);
    $('token-label').textContent = token.label;
  }
  $('ability-text').classList.remove('show');
  updateHud();
  showScreen('battle');
  showBattle(battle.job, stage);
  sfx.boss();
  startBgm(stage);
  nextPrompt();
}

function newGame() {
  state.battle = new Battle({ job: state.job, language: state.language });
  startStage(1);
}

function continueGame() {
  const progress = getProgress();
  if (!progress) return;
  state.language = progress.language;
  state.job = progress.job;
  selectIn($('language-choices'), 'language', state.language);
  selectIn($('job-choices'), 'job', state.job);
  state.battle = new Battle({ job: progress.job, language: progress.language, total: progress.total });
  startStage(progress.stage);
}

// 쓰러진 스테이지부터 다시: 그 스테이지 기록만 지우고, 앞에서 깬 기록은 이어 간다
// 모두 깬 뒤에는 STAGE 1부터 새 게임을 한다
function retryStage() {
  if (state.retryStage === 1) {
    newGame();
    return;
  }
  state.battle.restoreCheckpoint();
  startStage(state.battle.stage);
}

// ---------- 전투 화면 표시 ----------
function updateHud() {
  const b = state.battle;
  $('monster-hp-fill').style.width = `${(b.monsterHp / b.monsterMax) * 100}%`;
  $('monster-hp-text').textContent = `${b.monsterHp} / ${b.monsterMax}`;
  $('player-hp-fill').style.width = `${(b.playerHp / b.playerMax) * 100}%`;
  $('player-hp-text').textContent = `${b.playerHp} / ${b.playerMax}`;

  // 연속 성공 칸: 5칸을 채우면 능력 발동, 다음 성공부터 다시 1칸
  const lit = b.combo === 0 ? 0 : ((b.combo - 1) % 5) + 1;
  const pips = $('combo-pips');
  [...pips.children].forEach((pip, i) => pip.classList.toggle('on', i < lit));
  pips.setAttribute('aria-label', `연속 성공 ${b.combo}번`);
  $('combo-count').textContent = b.combo;

  const token = TOKENS[b.job];
  if (token) {
    const count = b[token.key];
    $('token-count').textContent = `×${count}`;
    $('tokens').classList.toggle('empty', count === 0);
  }
}

function restartAnimation(el, className) {
  el.classList.remove('hit', 'miss', 'hurt', 'show');
  void el.offsetWidth; // 같은 애니메이션을 다시 시작하기 위해 레이아웃을 한 번 읽는다
  el.classList.add(className);
}

// 데미지 숫자: 맞은 캐릭터의 머리 위에 떠올랐다 사라진다
function showDamage({ x, y, text, kind }) {
  const el = document.createElement('div');
  el.className = `float ${kind}`;
  el.textContent = text;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  $('floats').append(el);
  setTimeout(() => el.remove(), 1000);
  if (kind === 'hit') sfx.hit(text.endsWith('!'));
  else if (kind === 'miss') sfx.rock(state.battle.stage >= MAX_STAGE);
  else if (kind === 'block') sfx.block();
  else if (kind === 'reflect') sfx.reflect();
  if (kind === 'miss') restartAnimation(document.querySelector('.battle-panel'), 'hurt');
}

function showAbility(out) {
  if (out.ability && out.ability !== 'double') sfx.ability(out.ability);
  const message = abilityMessage(out);
  if (message) {
    const ability = $('ability-text');
    ability.textContent = message;
    restartAnimation(ability, 'show');
  }
}

function abilityMessage(out) {
  switch (out.ability) {
    case 'double': return `2배 공격! -${out.damage}`;
    case 'reflectToken': return '반사권 +1';
    case 'shieldToken': return '무효권 +1';
    case 'heal': return out.heal > 0 ? `회복 +${out.heal}` : '체력 가득!';
  }
  if (out.blocked) return '무효권으로 공격을 막았다';
  if (out.reflected) return `반사! 보스에게 -${out.reflected}`;
  return '';
}

// ---------- 결과 화면 ----------
function formatTime(ms) {
  const total = Math.round(ms / 1000);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

function showResult(summary) {
  const { battle } = state;
  const next = STAGES[battle.stage];
  $('result-kicker').textContent = `> STAGE ${battle.stage} COMPLETE`;
  $('result-stage').textContent = `STAGE ${battle.stage}`;
  $('result-speed').textContent = summary.speed;
  $('result-accuracy').textContent = summary.accuracy;
  $('result-combo').textContent = summary.maxCombo;
  $('result-time').textContent = formatTime(summary.playMs);
  $('next-title').textContent = `NEXT ▸ STAGE ${battle.stage + 1}`;
  $('next-boss').textContent = next.boss;
  $('next-info').textContent = `${next.prompt} · 글자당 ${next.charTime[battle.language]}초`;
  showScreen('result');
  $('btn-next-stage').focus();
}

function showEnd(cleared) {
  const { battle } = state;
  const total = battle.totalSummary();
  screens.end.classList.toggle('over', !cleared);
  $('end-kicker').textContent = cleared ? `STAGE 1 – ${MAX_STAGE} COMPLETE` : `> HP 0 · STAGE ${battle.stage}`;
  $('end-title').textContent = cleared ? 'ALL CLEAR' : 'GAME OVER';
  $('end-sub').textContent = cleared ? '모든 스테이지 클리어! 거인이 쓰러졌다' : '거인의 돌에 쓰러졌다';
  $('end-record').textContent = `${cleared ? 'FINAL RECORD' : 'RECORD'} / ${LANGUAGE_NAMES[battle.language]} · ${JOB_NAMES[battle.job]}`;
  $('end-speed').textContent = total.speed;
  $('end-time').textContent = formatTime(total.playMs);
  $('end-accuracy').textContent = total.accuracy;
  $('end-stage').textContent = cleared ? MAX_STAGE : battle.stage;
  // 게임 오버면 쓰러진 스테이지부터, 모두 깼으면 처음부터 다시 한다
  state.retryStage = cleared ? 1 : battle.stage;
  $('btn-retry').textContent = `STAGE ${state.retryStage}부터 다시`;

  const reached = cleared ? MAX_STAGE : battle.stage;
  const isNew = updateRecord(battle.language, battle.job, {
    stage: reached, cleared, speed: total.speed, playMs: total.playMs,
  });
  $('new-speed').hidden = !isNew.speed;
  $('new-time').hidden = !isNew.time;
  $('new-stage').hidden = !isNew.stage;
  $('end-best').textContent = `BEST / ${bestText(getRecord(battle.language, battle.job))}`;
  showScreen('end');
  (cleared ? $('btn-to-start') : $('btn-retry')).focus();
}

// ---------- 최고 기록, 이어하기 ----------
function bestText(record) {
  if (record.bestSpeed !== null) {
    return `${record.bestSpeed}타/분 · ${formatTime(record.bestTimeMs)} (클리어)`;
  }
  return record.bestStage > 0 ? `STAGE ${record.bestStage}까지 도달` : '기록 없음';
}

function refreshStartPanel() {
  const record = getRecord(state.language, state.job);
  $('best-line').innerHTML = '';
  $('best-line').append(`최고 기록 (${LANGUAGE_NAMES[state.language]} · ${JOB_NAMES[state.job]}) `);
  const strong = document.createElement('strong');
  strong.textContent = bestText(record);
  $('best-line').append(strong);

  const progress = getProgress();
  const button = $('btn-continue');
  button.disabled = !progress;
  button.textContent = progress ? `이어하기 ▸ STAGE ${progress.stage}` : '이어하기';
  if (progress) {
    const sub = document.createElement('small');
    sub.textContent = `${LANGUAGE_NAMES[progress.language]} · ${JOB_NAMES[progress.job]}`;
    button.append(sub);
  }
}

// ---------- 시작 화면: 언어·직업 선택 ----------
function selectIn(group, attr, value) {
  group.querySelectorAll('button').forEach((b) => {
    const on = b.dataset[attr] === value;
    b.classList.toggle('selected', on);
    b.setAttribute('aria-pressed', String(on));
  });
}

function setupChoiceGroup(groupId, attr, onSelect) {
  const group = $(groupId);
  group.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    selectIn(group, attr, button.dataset[attr]);
    onSelect(button.dataset[attr]);
  });
}

setupChoiceGroup('language-choices', 'language', (v) => { state.language = v; refreshStartPanel(); });
setupChoiceGroup('job-choices', 'job', (v) => { state.job = v; refreshStartPanel(); });

// 시작 화면 키보드: 1~4로 직업 선택, Enter로 시작
document.addEventListener('keydown', (event) => {
  if (currentScreen !== 'start' || event.isComposing) return;
  if (JOB_KEYS[event.key]) {
    state.job = JOB_KEYS[event.key];
    selectIn($('job-choices'), 'job', state.job);
    refreshStartPanel();
  } else if (event.key === 'Enter' && !event.target.closest('button')) {
    newGame();
  }
});

$('btn-new-game').addEventListener('click', () => newGame());
$('btn-next-stage').addEventListener('click', () => startStage(state.battle.stage + 1));
$('btn-continue').addEventListener('click', continueGame);
$('btn-retry').addEventListener('click', retryStage);
$('btn-to-start').addEventListener('click', () => {
  refreshStartPanel();
  showScreen('start');
});

refreshStartPanel();

// ---------- 결과·종료 화면: Enter로 넘어가기 전에 한 번 묻는다 ----------
// 답을 내던 버릇대로 Enter를 눌러 기록을 보기도 전에 넘어가는 일을 막는다.
// 마우스로 누르면 묻지 않고 바로 넘어간다.
const confirmBox = $('confirm');
let confirmTarget = null; // '예'를 누르면 누를 버튼

function openConfirm(button) {
  confirmTarget = button;
  confirmBox.hidden = false;
  $('btn-confirm-no').focus(); // Enter를 계속 눌러도 넘어가지 않도록 '아니오'에 둔다
}

function closeConfirm() {
  const target = confirmTarget;
  confirmTarget = null;
  confirmBox.hidden = true;
  return target;
}

document.addEventListener('keydown', (event) => {
  if (!confirmBox.hidden) {
    if (event.key === 'Escape') closeConfirm()?.focus();
    // 확인 창 안에서만 Tab이 돌게 한다
    if (event.key === 'Tab') {
      event.preventDefault();
      const other = document.activeElement === $('btn-confirm-yes') ? 'btn-confirm-no' : 'btn-confirm-yes';
      $(other).focus();
    }
    return;
  }
  if (currentScreen !== 'result' && currentScreen !== 'end') return;
  if (event.key !== 'Enter') return;
  const button = event.target.closest?.('button');
  if (!button || button.id === 'btn-mute') return;
  event.preventDefault(); // 버튼이 바로 눌리지 않게 막는다
  openConfirm(button);
});

$('btn-confirm-yes').addEventListener('click', () => closeConfirm()?.click());
$('btn-confirm-no').addEventListener('click', () => closeConfirm()?.focus());

// ---------- 소리 ----------
initAudio({ muted: getMuted() });
$('typing-input').addEventListener('input', () => sfx.type());

const muteButton = $('btn-mute');
function showMuted() {
  const muted = isMuted();
  muteButton.setAttribute('aria-pressed', String(muted));
  const label = muted ? '소리 켜기' : '소리 끄기';
  muteButton.setAttribute('aria-label', label);
  muteButton.title = label;
  $('mute-icon').setAttribute('href', muted ? '#icon-mute' : '#icon-sound');
}
// 마우스로 눌러도 입력창의 포커스를 빼앗지 않는다
muteButton.addEventListener('mousedown', (event) => event.preventDefault());
muteButton.addEventListener('click', () => {
  setMuted(!isMuted());
  saveMuted(isMuted());
  showMuted();
});
showMuted();

// ---------- 3D 장면 ----------
initScene($('scene-container'));
