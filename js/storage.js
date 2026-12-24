// 브라우저(localStorage)에 기록과 진행 상황을 저장한다.
// 저장이 막힌 환경(시크릿 창 등)에서도 게임은 그대로 돌아가도록 오류는 삼킨다.

const RECORDS_KEY = 'typing-rpg:records';
const PROGRESS_KEY = 'typing-rpg:progress';
const MUTED_KEY = 'typing-rpg:muted';

function load(key) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? null;
  } catch {
    return null;
  }
}

function save(key, value) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // 저장하지 못해도 게임은 계속한다
  }
}

const recordKey = (language, job) => `${language}:${job}`;

/**
 * 언어·직업별 최고 기록
 * @returns {{bestStage: number, bestSpeed: number|null, bestTimeMs: number|null}}
 *   bestSpeed·bestTimeMs는 5스테이지를 모두 깬 판에서만 남는다.
 */
export function getRecord(language, job) {
  const all = load(RECORDS_KEY) ?? {};
  return { bestStage: 0, bestSpeed: null, bestTimeMs: null, ...all[recordKey(language, job)] };
}

/**
 * 한 판이 끝났을 때 최고 기록을 고친다.
 * @returns {{stage: boolean, speed: boolean, time: boolean}} 새로 세운 기록
 */
export function updateRecord(language, job, { stage, cleared, speed, playMs }) {
  const all = load(RECORDS_KEY) ?? {};
  const old = getRecord(language, job);
  const next = { ...old };
  const isNew = { stage: false, speed: false, time: false };

  if (stage > old.bestStage) {
    next.bestStage = stage;
    isNew.stage = true;
  }
  if (cleared) {
    if (old.bestSpeed === null || speed > old.bestSpeed) {
      next.bestSpeed = speed;
      isNew.speed = true;
    }
    if (old.bestTimeMs === null || playMs < old.bestTimeMs) {
      next.bestTimeMs = playMs;
      isNew.time = true;
    }
  }
  all[recordKey(language, job)] = next;
  save(RECORDS_KEY, all);
  return isNew;
}

/** 이어하기 정보: { language, job, stage(다음에 할 스테이지), total(깬 스테이지까지의 기록) } */
export function getProgress() {
  const p = load(PROGRESS_KEY);
  return p && Number.isInteger(p.stage) && p.total ? p : null;
}

export function saveProgress(progress) {
  save(PROGRESS_KEY, progress);
}

export function clearProgress() {
  save(PROGRESS_KEY, null);
}

/** 음소거 설정 (다음에 열어도 그대로) */
export function getMuted() {
  return load(MUTED_KEY) === true;
}

export function saveMuted(muted) {
  save(MUTED_KEY, muted);
}
