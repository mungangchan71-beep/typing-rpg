// 효과음과 보스전 배경음악: 소리 파일 없이 Web Audio로 직접 만든다 (저작권 걱정 없음)
// 브라우저는 사용자가 키를 누르거나 클릭하기 전에는 소리를 막으므로, 첫 입력 때 켠다.

const VOLUME = { master: 0.8, sfx: 0.7, music: 0.32 };

let ctx = null;
let master;
let sfxBus;
let musicBus;
let noiseBuffer;
let muted = false;

function ensureContext() {
  if (!ctx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    ctx = new AudioContextClass();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : VOLUME.master;
    // 소리가 겹쳐 너무 커지지 않게 눌러 준다
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -10;
    limiter.ratio.value = 8;
    master.connect(limiter).connect(ctx.destination);
    sfxBus = ctx.createGain();
    sfxBus.gain.value = VOLUME.sfx;
    sfxBus.connect(master);
    musicBus = ctx.createGain();
    musicBus.gain.value = 0;
    musicBus.connect(master);
    // 1초짜리 흰 소음 (타격음, 북소리에 쓴다)
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

// 첫 키 입력이나 클릭 때 소리를 켠다
export function initAudio({ muted: startMuted = false } = {}) {
  muted = startMuted;
  const unlock = () => {
    if (ensureContext()?.state === 'running') {
      document.removeEventListener('keydown', unlock, true);
      document.removeEventListener('pointerdown', unlock, true);
    }
  };
  document.addEventListener('keydown', unlock, true);
  document.addEventListener('pointerdown', unlock, true);
}

export function setMuted(value) {
  muted = value;
  if (!ctx) return;
  master.gain.cancelScheduledValues(ctx.currentTime);
  master.gain.setTargetAtTime(muted ? 0 : VOLUME.master, ctx.currentTime, 0.03);
}

export function isMuted() {
  return muted;
}

// ---------- 소리 재료 ----------

const midi = (note) => 440 * 2 ** ((note - 69) / 12);

// 음 하나: 파형, 높이(끝 높이로 미끄러질 수 있음), 길이, 크기, 필터
function tone({ type = 'sine', freq, freqEnd, at = 0, dur = 0.2, gain = 0.3, attack = 0.005, filter, q = 1, bus = sfxBus, detune = 0 }) {
  const t = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.detune.value = detune;
  osc.frequency.setValueAtTime(freq, t);
  if (freqEnd) osc.frequency.exponentialRampToValueAtTime(freqEnd, t + dur);
  const amp = envelope(t, dur, gain, attack);
  let node = osc;
  if (filter) {
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = filter;
    f.Q.value = q;
    node = node.connect(f);
  }
  node.connect(amp).connect(bus);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

// 소음 한 번: 필터 종류와 주파수(끝 주파수로 쓸어 갈 수 있음)
function noise({ at = 0, dur = 0.2, gain = 0.3, type = 'lowpass', freq = 1000, freqEnd, q = 1, attack = 0.002, bus = sfxBus }) {
  const t = ctx.currentTime + at;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(freq, t);
  if (freqEnd) f.frequency.exponentialRampToValueAtTime(freqEnd, t + dur);
  const amp = envelope(t, dur, gain, attack);
  src.connect(f).connect(amp).connect(bus);
  src.start(t, Math.random() * 0.5);
  src.stop(t + dur + 0.05);
}

function envelope(t, dur, gain, attack) {
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(gain, t + attack);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  return amp;
}

function play(make) {
  if (!ensureContext()) return;
  if (ctx.state === 'running') make();
  // 방금 켠 참이면 켜지기를 기다렸다가 낸다 (첫 보스 등장음이 빠지지 않게)
  else ctx.resume().then(() => { if (ctx.state === 'running') make(); }).catch(() => {});
}

// ---------- 효과음 ----------

let lastType = 0;
export const sfx = {
  // 타자: 짧고 작은 딸깍
  type() {
    play(() => {
      if (ctx.currentTime - lastType < 0.03) return;
      lastType = ctx.currentTime;
      const pitch = 1 + (Math.random() - 0.5) * 0.2;
      noise({ dur: 0.03, gain: 0.07, type: 'highpass', freq: 3500 * pitch });
      tone({ type: 'square', freq: 1400 * pitch, dur: 0.025, gain: 0.025 });
    });
  },

  // 공격 성공: 휙 하는 바람 + 맑은 타격음 (2배 공격은 더 크고 낮게)
  hit(strong = false) {
    play(() => {
      noise({ dur: 0.14, gain: 0.25, type: 'bandpass', freq: 700, freqEnd: 3500, q: 2 });
      tone({ type: 'triangle', freq: strong ? 520 : 880, freqEnd: strong ? 780 : 1320, at: 0.02, dur: 0.18, gain: 0.25 });
      tone({ type: 'sine', freq: strong ? 1040 : 1760, at: 0.03, dur: 0.25, gain: 0.08 });
      if (strong) {
        tone({ type: 'sine', freq: 140, freqEnd: 45, dur: 0.35, gain: 0.6 });
        noise({ dur: 0.3, gain: 0.3, freq: 600 });
      }
    });
  },

  // 돌에 맞음: 둔탁한 쿵 (내려찍기는 더 크고 길게)
  rock(heavy = false) {
    play(() => {
      tone({ type: 'sine', freq: heavy ? 90 : 140, freqEnd: heavy ? 28 : 45, dur: heavy ? 0.7 : 0.28, gain: heavy ? 0.95 : 0.7 });
      noise({ dur: heavy ? 0.6 : 0.25, gain: heavy ? 0.6 : 0.45, freq: heavy ? 500 : 900, freqEnd: 120 });
      noise({ at: 0.02, dur: 0.12, gain: 0.15, type: 'bandpass', freq: 2200, q: 3 });
    });
  },

  // 무효권으로 막음: 쇠 부딪는 소리
  block() {
    play(() => {
      for (const f of [620, 930, 1460]) tone({ type: 'triangle', freq: f, dur: 0.45, gain: 0.12 });
      noise({ dur: 0.06, gain: 0.3, type: 'highpass', freq: 3000 });
    });
  },

  // 반사: 위로 솟는 마법 빛
  reflect() {
    play(() => {
      tone({ type: 'sawtooth', freq: 300, freqEnd: 1600, dur: 0.3, gain: 0.12, filter: 2500, q: 6 });
      tone({ type: 'sine', freq: 1200, freqEnd: 2600, at: 0.05, dur: 0.35, gain: 0.12 });
      noise({ at: 0.15, dur: 0.25, gain: 0.2, type: 'bandpass', freq: 1800, q: 1.5 });
    });
  },

  // 능력 발동: 올라가는 짧은 화음 (회복은 부드럽게)
  ability(kind) {
    play(() => {
      const notes = kind === 'heal' ? [72, 76, 79, 84, 88] : [67, 71, 74, 79];
      notes.forEach((n, i) => {
        tone({ type: kind === 'heal' ? 'sine' : 'triangle', freq: midi(n), at: i * 0.06, dur: 0.35, gain: 0.16 });
      });
    });
  },

  // 보스 등장: 낮게 울리는 쿵 + 으르렁
  boss() {
    play(() => {
      tone({ type: 'sine', freq: 70, freqEnd: 30, dur: 1.4, gain: 0.9, attack: 0.01 });
      noise({ dur: 1.2, gain: 0.35, freq: 200, freqEnd: 900, q: 4, attack: 0.15 });
      for (const d of [0, 7, -9]) {
        tone({ type: 'sawtooth', freq: 62, freqEnd: 48, dur: 1.1, gain: 0.12, attack: 0.2, filter: 380, q: 3, detune: d * 10 });
      }
    });
  },

  // 클리어: 밝은 팡파르
  clear() {
    play(() => {
      const line = [[67, 0], [72, 0.12], [76, 0.24], [79, 0.36]];
      line.forEach(([n, at]) => tone({ type: 'square', freq: midi(n), at, dur: 0.18, gain: 0.09, filter: 3000 }));
      for (const n of [72, 76, 79, 84]) {
        tone({ type: 'sawtooth', freq: midi(n), at: 0.5, dur: 1.2, gain: 0.07, attack: 0.02, filter: 2600 });
        tone({ type: 'triangle', freq: midi(n), at: 0.5, dur: 1.3, gain: 0.08 });
      }
      noise({ at: 0.5, dur: 0.6, gain: 0.15, type: 'highpass', freq: 6000 });
    });
  },

  // 게임 오버: 천천히 내려가는 어두운 음
  gameOver() {
    play(() => {
      [67, 66, 65, 62].forEach((n, i) => {
        tone({ type: 'sawtooth', freq: midi(n), at: i * 0.32, dur: i === 3 ? 1.4 : 0.34, gain: 0.12, filter: 1200 });
        tone({ type: 'sine', freq: midi(n - 12), at: i * 0.32, dur: i === 3 ? 1.4 : 0.34, gain: 0.15 });
      });
    });
  },
};

// ---------- 보스전 배경음악 ----------
// 라단조, 빠른 박자. 8마디를 계속 되풀이한다: 북, 베이스, 화음, 금관 같은 선율
// 화음 진행: Dm - Bb - C - A (두 번, 뒤 네 마디는 선율이 높아진다)

const CHORDS = [
  [50, 53, 57], [46, 50, 53], [48, 52, 55], [45, 49, 52],
  [50, 53, 57], [46, 50, 53], [48, 52, 55], [45, 49, 52],
];
const _ = null;
const MELODY = [
  [74, _, 72, 74, 77, _, 76, 74],
  [74, _, 72, 70, 69, _, 70, 72],
  [72, _, 71, 72, 76, _, 74, 72],
  [73, _, _, 69, 73, 76, _, _],
  [74, _, 77, _, 81, _, 79, 77],
  [77, _, 74, _, 77, 79, 81, _],
  [79, _, 76, _, 72, 74, 76, 79],
  [81, _, _, _, 73, _, 76, _],
];

let bgm = null;

export function startBgm(stage = 1) {
  if (!ensureContext()) return;
  stopBgm(0);
  // 스테이지가 오를수록 조금씩 빨라진다
  const bpm = 148 + (stage - 1) * 4;
  const step = 60 / bpm / 4; // 16분음표 길이 (초)
  musicBus.gain.cancelScheduledValues(ctx.currentTime);
  musicBus.gain.setValueAtTime(0.0001, ctx.currentTime);
  musicBus.gain.exponentialRampToValueAtTime(VOLUME.music, ctx.currentTime + 0.8);
  const state = { step, index: 0, next: ctx.currentTime + 0.9, timer: 0 };
  // 0.1초 앞까지 미리 음을 예약해 두면 박자가 흔들리지 않는다
  state.timer = setInterval(() => {
    if (ctx.state !== 'running') return;
    while (state.next < ctx.currentTime + 0.15) {
      if (state.next > ctx.currentTime - 0.05) scheduleStep(state.index, state.next - ctx.currentTime, step);
      state.index = (state.index + 1) % (16 * 8);
      state.next += step;
    }
  }, 25);
  bgm = state;
}

export function stopBgm(fade = 0.6) {
  if (!bgm) return;
  clearInterval(bgm.timer);
  bgm = null;
  if (!ctx) return;
  musicBus.gain.cancelScheduledValues(ctx.currentTime);
  if (fade > 0) {
    musicBus.gain.setValueAtTime(Math.max(musicBus.gain.value, 0.0001), ctx.currentTime);
    musicBus.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + fade);
  } else {
    musicBus.gain.setValueAtTime(0, ctx.currentTime);
  }
}

function scheduleStep(index, at, step) {
  const bar = Math.floor(index / 16);
  const s = index % 16;
  const chord = CHORDS[bar];
  const bus = musicBus;

  // 북: 큰북은 1·3박과 엇박, 작은북은 2·4박, 하이햇은 8분음표
  if (s === 0 || s === 8 || s === 10) {
    tone({ type: 'sine', freq: 130, freqEnd: 42, at, dur: 0.22, gain: 0.9, bus });
  }
  if (s === 4 || s === 12) {
    noise({ at, dur: 0.16, gain: 0.45, type: 'highpass', freq: 1500, bus });
    tone({ type: 'triangle', freq: 200, freqEnd: 140, at, dur: 0.1, gain: 0.25, bus });
  }
  if (s % 2 === 0) noise({ at, dur: 0.04, gain: s % 4 === 2 ? 0.14 : 0.08, type: 'highpass', freq: 8000, bus });
  // 마지막 마디 끝: 북 몰아치기
  if (bar === 7 && s >= 12) tone({ type: 'sine', freq: 180 - (s - 12) * 25, freqEnd: 60, at, dur: 0.15, gain: 0.6, bus });

  // 베이스: 8분음표로 근음을 몰아친다 (옥타브 오르내림)
  if (s % 2 === 0) {
    const root = chord[0] - 12 + (s % 8 === 6 ? 12 : 0);
    tone({ type: 'sawtooth', freq: midi(root), at, dur: step * 1.8, gain: 0.22, filter: 700, q: 4, bus });
  }

  // 화음: 마디 첫 박에 길게 깔고, 3박에 한 번 더 찌른다
  if (s === 0 || s === 8) {
    const dur = s === 0 ? step * 7.5 : step * 3;
    for (const n of chord) {
      for (const d of [-8, 8]) {
        tone({ type: 'sawtooth', freq: midi(n + 12), at, dur, gain: 0.045, attack: 0.03, filter: 1600, bus, detune: d });
      }
    }
  }
  // 마디 첫 박의 낮은 울림 (팀파니처럼)
  if (s === 0) tone({ type: 'sine', freq: midi(chord[0] - 12), freqEnd: midi(chord[0] - 12) * 0.9, at, dur: 0.6, gain: 0.35, bus });

  // 선율: 8분음표 칸마다
  if (s % 2 === 0) {
    const note = MELODY[bar][s / 2];
    if (note) {
      tone({ type: 'sawtooth', freq: midi(note), at, dur: step * 1.9, gain: 0.08, attack: 0.02, filter: 2400, q: 2, bus });
      tone({ type: 'square', freq: midi(note), at, dur: step * 1.9, gain: 0.035, attack: 0.02, filter: 1800, bus, detune: 6 });
    }
  }
}
