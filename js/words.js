// 출제 데이터: 저작권이 끝난 시에서 가져온 단어와 구절
// 2단계 테스트용 임시 목록이다. 6단계에서 언어 2종 × 스테이지 5개 × 각 30개로 채운다.

export const SAMPLE_WORDS = {
  ko: [
    { text: '진달래', poet: '김소월', title: '진달래꽃' },
    { text: '하늘', poet: '윤동주', title: '서시' },
    { text: '바람', poet: '윤동주', title: '서시' },
    { text: '청포도', poet: '이육사', title: '청포도' },
    { text: '부끄럼', poet: '윤동주', title: '서시' },
    { text: '나 보기가 역겨워', poet: '김소월', title: '진달래꽃' },
    { text: '말없이 고이 보내 드리우리다', poet: '김소월', title: '진달래꽃' },
    { text: '죽는 날까지 하늘을 우러러', poet: '윤동주', title: '서시' },
    { text: '한 점 부끄럼이 없기를', poet: '윤동주', title: '서시' },
    { text: '잎새에 이는 바람에도 나는 괴로워했다.', poet: '윤동주', title: '서시' },
  ],
  en: [
    { text: 'wind', poet: 'Christina Rossetti', title: 'Who Has Seen the Wind?' },
    { text: 'cloud', poet: 'William Wordsworth', title: 'I Wandered Lonely as a Cloud' },
    { text: 'feathers', poet: 'Emily Dickinson', title: 'Hope is the thing with feathers' },
    { text: 'roads', poet: 'Robert Frost', title: 'The Road Not Taken' },
    { text: 'daffodils', poet: 'William Wordsworth', title: 'I Wandered Lonely as a Cloud' },
    { text: 'Who has seen the wind?', poet: 'Christina Rossetti', title: 'Who Has Seen the Wind?' },
    { text: 'I wandered lonely as a cloud', poet: 'William Wordsworth', title: 'I Wandered Lonely as a Cloud' },
    { text: 'Tyger Tyger, burning bright,', poet: 'William Blake', title: 'The Tyger' },
    { text: 'Hope is the thing with feathers', poet: 'Emily Dickinson', title: 'Hope is the thing with feathers' },
    { text: 'Two roads diverged in a yellow wood,', poet: 'Robert Frost', title: 'The Road Not Taken' },
  ],
};

/**
 * 스테이지에 맞는 문제 목록.
 * 지금은 임시 목록에서 1~2스테이지는 단어(띄어쓰기 없음), 3스테이지부터는 구절을 쓴다.
 */
export function getWords(language, stage) {
  const list = SAMPLE_WORDS[language];
  const filtered = list.filter((w) => (stage <= 2 ? !w.text.includes(' ') : w.text.includes(' ')));
  return filtered.length ? filtered : list;
}

/** 같은 문제가 연달아 나오지 않게 무작위로 하나 고른다 */
export function pickWord(list, previous) {
  if (list.length === 1) return list[0];
  let word;
  do {
    word = list[Math.floor(Math.random() * list.length)];
  } while (word === previous);
  return word;
}
