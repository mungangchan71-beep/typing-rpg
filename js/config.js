// 밸런스 값 모음: 플레이해 보며 여기 숫자만 바꿔 조정한다

// 제한 시간 = 기본 시간 + 글자 수 × 글자당 시간 (초)
export const BASE_TIME = 2;

export const PLAYER = {
  hp: 100,
  damage: 10,
};

// 스테이지별 설정
// charTime: 언어별 글자당 시간 (한글 한 글자 ≈ 2.5타, 영어 한 글자 = 1타)
// 영어 값은 10단계 모의 플레이로 맞췄다: 실제 시 구절로 재면 같은 스테이지에서 두 언어가 요구하는 타수가 같다
export const STAGES = [
  { charTime: { ko: 0.8, en: 0.32 }, monsterHp: 100, monsterDamage: 15, prompt: '짧은 단어', boss: '털복숭이 거인이 나타났다' },
  { charTime: { ko: 0.7, en: 0.27 }, monsterHp: 120, monsterDamage: 17, prompt: '긴 단어', boss: '거인이 더 커졌다' },
  { charTime: { ko: 0.6, en: 0.275 }, monsterHp: 140, monsterDamage: 19, prompt: '시 한 줄', boss: '어깨에 이빨 달린 입이 생겼다' },
  { charTime: { ko: 0.5, en: 0.23 }, monsterHp: 160, monsterDamage: 21, prompt: '시 한두 줄', boss: '거인이 네 다리로 일어선다' },
  { charTime: { ko: 0.4, en: 0.19 }, monsterHp: 200, monsterDamage: 25, prompt: '긴 시 구절', boss: '녹색 털, 빨간 눈의 최종 보스' },
];

export const MAX_STAGE = STAGES.length;

// 판정 뒤 다음 문제가 나오기까지 쉬는 시간 (밀리초)
export const NEXT_PROMPT_DELAY = 250;
// 보스나 내가 쓰러진 뒤 결과 화면으로 넘어가기까지 (밀리초)
export const STAGE_END_DELAY = 900;

// 직업 능력: 연속 성공이 이 횟수의 배수가 될 때마다 발동
export const ABILITY = {
  every: 5,
  warriorMultiplier: 2, // 전사: 그 공격의 데미지 배율
  reflectMultiplier: 2, // 마법사: 받은 데미지의 몇 배를 보스에게 돌려주나
  healRatio: 0.1, // 힐러: 최대 체력 대비 회복량
};
