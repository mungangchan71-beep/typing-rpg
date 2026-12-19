// 전투 규칙: 체력, 데미지, 제한 시간, 연속 성공, 기록
// 화면은 다루지 않고 숫자만 계산한다. 직업 능력은 4단계에서 resolve()에 붙인다.
import { BASE_TIME, PLAYER, STAGES } from './config.js';

function emptyStats() {
  return { strokes: 0, typingMs: 0, correctChars: 0, totalChars: 0, maxCombo: 0, playMs: 0 };
}

/** 글자 위치마다 맞은 수와 비교한 글자 수 */
export function compareChars(typed, target) {
  const a = [...typed];
  const b = [...target];
  let correct = 0;
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    if (a[i] === b[i]) correct += 1;
  }
  return { correct, total: Math.max(a.length, b.length) };
}

export class Battle {
  constructor({ job, language }) {
    this.job = job;
    this.language = language;
    this.total = emptyStats();
    this.stage = 0;
  }

  startStage(stage) {
    const cfg = STAGES[stage - 1];
    this.stage = stage;
    this.cfg = cfg;
    this.monsterMax = cfg.monsterHp;
    this.monsterHp = cfg.monsterHp;
    this.playerMax = PLAYER.hp;
    this.playerHp = PLAYER.hp; // 스테이지마다 가득 채운다
    this.combo = 0;
    this.stats = emptyStats();
    this.stageStartedAt = performance.now();
  }

  /** 이 문제의 제한 시간 (초) */
  timeLimit(text) {
    return BASE_TIME + [...text].length * this.cfg.charTime[this.language];
  }

  /**
   * 판정 결과를 전투에 반영한다.
   * @param {{success: boolean, typed: string, target: string, strokes: number, elapsedMs: number}} r
   * @returns {{hit: boolean, damage: number, monsterDead: boolean, playerDead: boolean}}
   */
  resolve(r) {
    const chars = compareChars(r.typed, r.target);
    this.stats.correctChars += chars.correct;
    this.stats.totalChars += chars.total;
    this.stats.typingMs += r.elapsedMs;

    if (r.success) {
      this.stats.strokes += r.strokes;
      this.combo += 1;
      this.stats.maxCombo = Math.max(this.stats.maxCombo, this.combo);
      const damage = PLAYER.damage;
      this.monsterHp = Math.max(0, this.monsterHp - damage);
      return { hit: true, damage, monsterDead: this.monsterHp === 0, playerDead: false };
    }

    this.combo = 0;
    const damage = this.cfg.monsterDamage;
    this.playerHp = Math.max(0, this.playerHp - damage);
    return { hit: false, damage, monsterDead: false, playerDead: this.playerHp === 0 };
  }

  /** 스테이지가 끝났을 때 한 번 부른다: 이번 스테이지 기록을 전체 기록에 더한다 */
  finishStage() {
    this.stats.playMs = performance.now() - this.stageStartedAt;
    for (const key of ['strokes', 'typingMs', 'correctChars', 'totalChars', 'playMs']) {
      this.total[key] += this.stats[key];
    }
    this.total.maxCombo = Math.max(this.total.maxCombo, this.stats.maxCombo);
    return this.summary(this.stats);
  }

  totalSummary() {
    return this.summary(this.total);
  }

  /** 타수(분당), 정확도(%), 최대 연속 성공, 걸린 시간(밀리초) */
  summary(s) {
    return {
      speed: s.typingMs > 0 ? Math.round(s.strokes / (s.typingMs / 60000)) : 0,
      accuracy: s.totalChars > 0 ? Math.round((s.correctChars / s.totalChars) * 1000) / 10 : 0,
      maxCombo: s.maxCombo,
      playMs: s.playMs,
    };
  }
}
