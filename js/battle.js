// 전투 규칙: 체력, 데미지, 제한 시간, 연속 성공, 기록
// 화면은 다루지 않고 숫자만 계산한다.
import { ABILITY, BASE_TIME, PLAYER, STAGES } from './config.js';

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
  /** total: 이어하기일 때 저장해 둔 기록 (없으면 0부터) */
  constructor({ job, language, total = null }) {
    this.job = job;
    this.language = language;
    this.total = { ...emptyStats(), ...total };
    this.checkpoint = { ...this.total };
    this.stage = 0;
  }

  /** 지금 스테이지를 시작하기 전의 전체 기록으로 되돌린다 (쓰러진 스테이지부터 다시 할 때) */
  restoreCheckpoint() {
    this.total = { ...this.checkpoint };
  }

  startStage(stage) {
    const cfg = STAGES[stage - 1];
    this.stage = stage;
    this.cfg = cfg;
    this.checkpoint = { ...this.total };
    this.monsterMax = cfg.monsterHp;
    this.monsterHp = cfg.monsterHp;
    this.playerMax = PLAYER.hp;
    this.playerHp = PLAYER.hp; // 스테이지마다 가득 채운다
    this.combo = 0;
    this.reflectTokens = 0; // 마법사 반사권
    this.shieldTokens = 0; // 탱커 무효권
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
   * @returns {{hit: boolean, damage: number, ability: string|null, heal: number,
   *   blocked: boolean, reflected: number, monsterDead: boolean, playerDead: boolean}}
   *   ability: 이번에 발동한 능력 ('double' | 'reflectToken' | 'shieldToken' | 'heal')
   */
  resolve(r) {
    const chars = compareChars(r.typed, r.target);
    this.stats.correctChars += chars.correct;
    this.stats.totalChars += chars.total;
    this.stats.typingMs += r.elapsedMs;

    const out = { hit: r.success, damage: 0, ability: null, heal: 0, blocked: false, reflected: 0 };

    if (r.success) {
      this.stats.strokes += r.strokes;
      this.combo += 1;
      this.stats.maxCombo = Math.max(this.stats.maxCombo, this.combo);
      out.damage = PLAYER.damage;

      if (this.combo % ABILITY.every === 0) {
        switch (this.job) {
          case 'warrior':
            out.ability = 'double';
            out.damage *= ABILITY.warriorMultiplier;
            break;
          case 'mage':
            out.ability = 'reflectToken';
            this.reflectTokens += 1;
            break;
          case 'tank':
            out.ability = 'shieldToken';
            this.shieldTokens += 1;
            break;
          case 'healer': {
            out.ability = 'heal';
            const before = this.playerHp;
            this.playerHp = Math.min(this.playerMax, this.playerHp + Math.round(this.playerMax * ABILITY.healRatio));
            out.heal = this.playerHp - before;
            break;
          }
        }
      }
      this.monsterHp = Math.max(0, this.monsterHp - out.damage);
    } else {
      this.combo = 0;
      out.damage = this.cfg.monsterDamage;

      if (this.shieldTokens > 0) {
        // 탱커: 무효권 1개로 공격을 막는다
        this.shieldTokens -= 1;
        out.blocked = true;
        out.damage = 0;
      } else if (this.reflectTokens > 0) {
        // 마법사: 데미지는 그대로 받고, 2배를 보스에게 돌려준다
        this.reflectTokens -= 1;
        out.reflected = out.damage * ABILITY.reflectMultiplier;
        this.monsterHp = Math.max(0, this.monsterHp - out.reflected);
      }
      this.playerHp = Math.max(0, this.playerHp - out.damage);
    }

    out.monsterDead = this.monsterHp === 0;
    // 반사로 보스와 내가 함께 쓰러지면 보스를 먼저 쓰러뜨린 것으로 본다
    out.playerDead = this.playerHp === 0 && !out.monsterDead;
    return out;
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
