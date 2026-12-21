// 전투 규칙: 체력, 데미지, 제한 시간, 연속 성공, 기록
// 화면은 다루지 않고 숫자만 계산한다.
import { ABILITY, BASE_TIME, PLAYER, STAGES } from './config.js';
import { countStrokes } from './typing.js';

function emptyStats() {
  return { strokes: 0, typingMs: 0, correctChars: 0, totalChars: 0, maxCombo: 0, playMs: 0 };
}

/**
 * 맞게 친 글자와 비교한 글자 수.
 * 글자를 하나 빼먹거나 더 쳐도 뒤 글자가 모두 틀린 것으로 밀리지 않도록,
 * 편집 거리(고치는 데 드는 최소 횟수)로 두 문장을 맞춰 본 뒤 맞은 글자를 고른다.
 * @returns {{matched: string, correct: number, total: number}}
 */
export function compareChars(typed, target) {
  const a = [...typed];
  const b = [...target];
  // d[i][j]: a의 앞 i글자를 b의 앞 j글자로 고치는 최소 횟수
  const d = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
    }
  }
  // 끝에서부터 거꾸로 따라가며 그대로 맞은 글자를 모은다
  const matched = [];
  let i = a.length;
  let j = b.length;
  while (i > 0 && j > 0) {
    if (a[i - 1] === b[j - 1] && d[i][j] === d[i - 1][j - 1]) {
      matched.push(a[i - 1]);
      i -= 1;
      j -= 1;
    } else if (d[i][j] === d[i - 1][j - 1] + 1) {
      i -= 1;
      j -= 1;
    } else if (d[i][j] === d[i - 1][j] + 1) {
      i -= 1;
    } else {
      j -= 1;
    }
  }
  return { matched: matched.reverse().join(''), correct: matched.length, total: Math.max(a.length, b.length) };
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
   * @param {{success: boolean, typed: string, target: string, elapsedMs: number}} r
   * @returns {{hit: boolean, damage: number, ability: string|null, heal: number,
   *   blocked: boolean, reflected: number, monsterDead: boolean, playerDead: boolean}}
   *   ability: 이번에 발동한 능력 ('double' | 'reflectToken' | 'shieldToken' | 'heal')
   */
  resolve(r) {
    // countStrokes는 NFC 문자열을 받으므로 여기서 맞춰 둔다 (시간 초과 때는 원문 그대로 온다)
    const chars = compareChars(r.typed.normalize('NFC'), r.target.normalize('NFC'));
    this.stats.correctChars += chars.correct;
    this.stats.totalChars += chars.total;
    this.stats.typingMs += r.elapsedMs;
    // 타수: 틀린 문제나 시간 초과여도 맞게 친 글자의 키 수는 센다
    this.stats.strokes += countStrokes(chars.matched);

    const out = { hit: r.success, damage: 0, ability: null, heal: 0, blocked: false, reflected: 0 };

    if (r.success) {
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
