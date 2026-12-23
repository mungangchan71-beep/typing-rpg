// 출제 데이터: 저작권이 끝난 시에서 가져온 단어와 구절 (언어 2종 × 스테이지 5개 × 각 30개)
// - 원문 출처: 위키문헌 (ko.wikisource.org, en.wikisource.org)
// - 한글은 현대 맞춤법 표기를 쓴다. 위키문헌에 현대어 판이 있으면 그것을, 없으면 원문을 현대 맞춤법으로 옮겼다.
// - 키보드로 치기 어려운 한자·줄표(—)·둥근 따옴표는 빼거나 일반 따옴표로 바꿨다. 여러 줄은 띄어쓰기 한 칸으로 잇는다.
// - 스테이지별 글자 수(띄어쓰기·문장부호 포함):
//     한글 1: 2~3 / 2: 3~6 (띄어쓰기 없음) / 3: 8~16 / 4: 17~30 / 5: 30~50
//     영어 1: 3~6 / 2: 7~12 (띄어쓰기 없음) / 3: 15~40 / 4: 40~75 / 5: 70~125

// [글자, 시인, 제목]
const ko = {
  1: [
    ['진달래', '김소월', '진달래꽃'],
    ['걸음', '김소월', '진달래꽃'],
    ['강변', '김소월', '엄마야 누나야'],
    ['갈잎', '김소월', '엄마야 누나야'],
    ['까마귀', '김소월', '가는 길'],
    ['서산', '김소월', '가는 길'],
    ['하늘', '윤동주', '서시'],
    ['잎새', '윤동주', '서시'],
    ['바람', '윤동주', '서시'],
    ['우물', '윤동주', '자화상'],
    ['사나이', '윤동주', '자화상'],
    ['거울', '윤동주', '참회록'],
    ['까치', '윤동주', '새로운 길'],
    ['민들레', '윤동주', '새로운 길'],
    ['밤비', '윤동주', '쉽게 씌어진 시'],
    ['나룻배', '한용운', '나룻배와 행인'],
    ['행인', '한용운', '나룻배와 행인'],
    ['오동잎', '한용운', '알 수 없어요'],
    ['보리밭', '이상화', '빼앗긴 들에도 봄은 오는가'],
    ['호미', '이상화', '빼앗긴 들에도 봄은 오는가'],
    ['모란', '김영랑', '모란이 피기까지는'],
    ['햇발', '김영랑', '돌담에 속삭이는 햇발같이'],
    ['샘물', '김영랑', '돌담에 속삭이는 햇발같이'],
    ['청포도', '이육사', '청포도'],
    ['은쟁반', '이육사', '청포도'],
    ['광야', '이육사', '광야'],
    ['매화', '이육사', '광야'],
    ['황소', '정지용', '향수'],
    ['고양이', '이장희', '봄은 고양이로다'],
    ['강낭콩', '변영로', '논개'],
  ],
  2: [
    ['즈려밟고', '김소월', '진달래꽃'],
    ['끝끝내', '김소월', '초혼'],
    ['흐릅디다려', '김소월', '가는 길'],
    ['잊었노라', '김소월', '먼 후일'],
    ['괴로워했다', '윤동주', '서시'],
    ['부끄럼', '윤동주', '서시'],
    ['스치운다', '윤동주', '서시'],
    ['구리거울', '윤동주', '참회록'],
    ['발바닥으로', '윤동주', '참회록'],
    ['속살거려', '윤동주', '쉽게 씌어진 시'],
    ['육첩방', '윤동주', '쉽게 씌어진 시'],
    ['짓밟습니다', '한용운', '나룻배와 행인'],
    ['발자취', '한용운', '알 수 없어요'],
    ['언뜻언뜻', '한용운', '알 수 없어요'],
    ['정수박이', '한용운', '님의 침묵'],
    ['달콤합니다', '한용운', '복종'],
    ['깝치지', '이상화', '빼앗긴 들에도 봄은 오는가'],
    ['아주까리', '이상화', '빼앗긴 들에도 봄은 오는가'],
    ['에메랄드', '김영랑', '돌담에 속삭이는 햇발같이'],
    ['실비단', '김영랑', '돌담에 속삭이는 햇발같이'],
    ['주절이주절이', '이육사', '청포도'],
    ['서릿발', '이육사', '절정'],
    ['칼날진', '이육사', '절정'],
    ['실개천', '정지용', '향수'],
    ['짚베개', '정지용', '향수'],
    ['귀밑머리', '정지용', '향수'],
    ['어른거린다', '정지용', '유리창'],
    ['용솟음칠', '심훈', '그날이 오면'],
    ['호동그란', '이장희', '봄은 고양이로다'],
    ['입맞추었네', '변영로', '논개'],
  ],
  3: [
    ['나 보기가 역겨워 가실 때에는', '김소월', '진달래꽃'],
    ['말없이 고이 보내드리오리다.', '김소월', '진달래꽃'],
    ['사뿐히 즈려밟고 가시옵소서.', '김소월', '진달래꽃'],
    ['엄마야 누나야 강변 살자,', '김소월', '엄마야 누나야'],
    ['저만치 혼자서 피어 있네', '김소월', '산유화'],
    ['산산이 부서진 이름이어!', '김소월', '초혼'],
    ['먼 훗날 당신이 찾으시면', '김소월', '먼 후일'],
    ['사노라면 잊힐 날 있으리다.', '김소월', '못 잊어'],
    ['죽는 날까지 하늘을 우러러', '윤동주', '서시'],
    ['한 점 부끄럼이 없기를,', '윤동주', '서시'],
    ['잎새에 이는 바람에도', '윤동주', '서시'],
    ['별을 노래하는 마음으로', '윤동주', '서시'],
    ['내 혼자 마음 날같이 아실 이', '김영랑', '내 마음을 아실 이'],
    ['가을로 가득 차 있습니다.', '윤동주', '별 헤는 밤'],
    ['내를 건너서 숲으로', '윤동주', '새로운 길'],
    ['파란 녹이 낀 구리거울 속에', '윤동주', '참회록'],
    ['창밖에 밤비가 속살거려', '윤동주', '쉽게 씌어진 시'],
    ['당신은 흙발로 나를 짓밟습니다', '한용운', '나룻배와 행인'],
    ['나는 나룻배 당신은 행인', '한용운', '나룻배와 행인'],
    ['님은 갔습니다.', '한용운', '님의 침묵'],
    ['지금은 남의 땅', '이상화', '빼앗긴 들에도 봄은 오는가'],
    ['나는 온몸에 햇살을 받고', '이상화', '빼앗긴 들에도 봄은 오는가'],
    ['모란이 피기까지는', '김영랑', '모란이 피기까지는'],
    ['찬란한 슬픔의 봄을', '김영랑', '모란이 피기까지는'],
    ['내 고장 칠월은', '이육사', '청포도'],
    ['청포도가 익어가는 시절', '이육사', '청포도'],
    ['매운 계절의 채찍에 갈겨', '이육사', '절정'],
    ['넓은 벌 동쪽 끝으로', '정지용', '향수'],
    ['고운 봄의 향기가 어리우도다', '이장희', '봄은 고양이로다'],
    ['거룩한 분노는 종교보다도 깊고', '변영로', '논개'],
  ],
  4: [
    ['하늘과 땅 사이가 너무 넓구나.', '김소월', '초혼'],
    ['영변에 약산 진달래꽃 아름따다 가실 길에 뿌리오리다.', '김소월', '진달래꽃'],
    ['산에는 꽃 피네 꽃이 피네 갈 봄 여름없이 꽃이 피네', '김소월', '산유화'],
    ['앞강물 뒷강물, 흐르는 물은 어서 따라오라고 따라가지고', '김소월', '가는 길'],
    ['못잊어 생각이 나겠지요, 그런대로 한세상 지내시구려,', '김소월', '못 잊어'],
    ['오늘 밤에도 별이 바람에 스치운다.', '윤동주', '서시'],
    ['잎새에 이는 바람에도 나는 괴로워했다.', '윤동주', '서시'],
    ['그리고 나한테 주어진 길을 걸어가야겠다.', '윤동주', '서시'],
    ['별 하나에 추억과 별 하나에 사랑과 별 하나에 쓸쓸함과', '윤동주', '별 헤는 밤'],
    ['계절이 지나가는 하늘에는 가을로 가득 차 있습니다.', '윤동주', '별 헤는 밤'],
    ['쉬이 아침이 오는 까닭이요, 내일 밤이 남은 까닭이요,', '윤동주', '별 헤는 밤'],
    ['어제도 가고 오늘도 갈 나의 길 새로운 길', '윤동주', '새로운 길'],
    ['민들레가 피고 까치가 날고 아가씨가 지나고 바람이 일고', '윤동주', '새로운 길'],
    ['시가 이렇게 쉽게 씌어지는 것은 부끄러운 일이다.', '윤동주', '쉽게 씌어진 시'],
    ['내 얼굴이 남아 있는 것은 어느 왕조의 유물이기에', '윤동주', '참회록'],
    ['나는 당신을 안고 물을 건너갑니다', '한용운', '나룻배와 행인'],
    ['날카로운 첫키스의 추억은 나의 운명의 지침을 돌려 놓고', '한용운', '님의 침묵'],
    ['나는 향기로운 님의 말소리에 귀먹고', '한용운', '님의 침묵'],
    ['남들은 자유를 사랑한다지마는 나는 복종을 좋아하여요', '한용운', '복종'],
    ['푸른 하늘 푸른 들이 맞붙은 곳으로', '이상화', '빼앗긴 들에도 봄은 오는가'],
    ['바람은 내 귀에 속삭이며 한 자국도 서지 마라', '이상화', '빼앗긴 들에도 봄은 오는가'],
    ['돌담에 속삭이는 햇발같이 풀 아래 웃음 짓는 샘물같이', '김영랑', '돌담에 속삭이는 햇발같이'],
    ['겨울은 강철로 된 무지갠가보다.', '이육사', '절정'],
    ['까마득한 날에 하늘이 처음 열리고', '이육사', '광야'],
    ['오히려 꽃은 빨갛게 피지 않는가', '이육사', '꽃'],
    ['얼룩백이 황소가 해설피 금빛 게으른 울음을 우는 곳,', '정지용', '향수'],
    ['유리에 차고 슬픈 것이 어른거린다.', '정지용', '유리창'],
    ['삼각산이 일어나 더덩실 춤이라도 추고', '심훈', '그날이 오면'],
    ['꽃가루와 같이 부드러운 고양이의 털에', '이장희', '봄은 고양이로다'],
    ['아, 강낭콩 꽃보다도 더 푸른 그 물결 위에', '변영로', '논개'],
  ],
  5: [
    ['나 보기가 역겨워 가실 때에는 죽어도 아니 눈물 흘리오리다.', '김소월', '진달래꽃'],
    ['가시는 걸음 걸음 놓인 그 꽃을 사뿐히 즈려밟고 가시옵소서.', '김소월', '진달래꽃'],
    ['엄마야 누나야 강변 살자, 뜰에는 반짝이는 금모래빛, 뒷문 밖에는 갈잎의 노래', '김소월', '엄마야 누나야'],
    ['산산이 부서진 이름이어! 허공중에 헤어진 이름이어! 불러도 주인없는 이름이어!', '김소월', '초혼'],
    ["그때에 내 말이 '잊었노라' 당신이 속으로 나무라면 '무척 그리다가 잊었노라'", '김소월', '먼 후일'],
    ["그러나 또한긋 이렇지요, '그립어 살뜰히 못 잊는데, 어쩌면 생각이 떠지나요?'", '김소월', '못 잊어'],
    ['별을 노래하는 마음으로 모든 죽어 가는 것을 사랑해야지', '윤동주', '서시'],
    ['우물 속에는 달이 밝고 구름이 흐르고 하늘이 펼치고 파아란 바람이 불고 가을이 있습니다.', '윤동주', '자화상'],
    ['밤이면 밤마다 나의 거울을 손바닥으로 발바닥으로 닦아 보자.', '윤동주', '참회록'],
    ['나는 나에게 작은 손을 내밀어 눈물과 위안으로 잡는 최초의 악수.', '윤동주', '쉽게 씌어진 시'],
    ['등불을 밝혀 어둠을 조금 내몰고, 시대처럼 올 아침을 기다리는 최후의 나,', '윤동주', '쉽게 씌어진 시'],
    ['황금의 꽃같이 굳고 빛나던 옛 맹세는 차디찬 티끌이 되어서 한숨의 미풍에 날아갔습니다.', '한용운', '님의 침묵'],
    ['우리는 만날 때에 떠날 것을 염려하는 것과 같이 떠날 때에 다시 만날 것을 믿습니다.', '한용운', '님의 침묵'],
    ['바람도 없는 공중에 수직의 파문을 내이며 고요히 떨어지는 오동잎은 누구의 발자취입니까', '한용운', '알 수 없어요'],
    ['그러나 당신이 언제든지 오실 줄만은 알아요 나는 당신을 기다리면서 날마다날마다 낡아갑니다', '한용운', '나룻배와 행인'],
    ['복종하고 싶은데 복종하는 것은 아름다운 자유보다도 달콤합니다', '한용운', '복종'],
    ['내 손에 호미를 쥐여 다오 살찐 젖가슴과 같은 부드러운 이 흙을', '이상화', '빼앗긴 들에도 봄은 오는가'],
    ['강가에 나온 아이와 같이 짬도 모르고 끝도 없이 닫는 내 혼아', '이상화', '빼앗긴 들에도 봄은 오는가'],
    ['모란이 뚝뚝 떨어져 버린 날 나는 비로소 봄을 여읜 설움에 잠길 테요', '김영랑', '모란이 피기까지는'],
    ['모란이 지고 말면 그뿐 내 한 해는 다 가고 말아 삼백예순 날 하냥 섭섭해 우옵내다', '김영랑', '모란이 피기까지는'],
    ['새악시 볼에 떠오는 부끄럼같이 시의 가슴을 살포시 젖는 물결같이', '김영랑', '돌담에 속삭이는 햇발같이'],
    ['이 마을 전설이 주절이주절이 열리고 먼데 하늘이 꿈꾸며 알알이 들어와 박혀', '이육사', '청포도'],
    ['아이야 우리 식탁엔 은쟁반에 하이얀 모시 수건을 마련해두렴', '이육사', '청포도'],
    ['지금 눈 내리고 매화 향기 홀로 아득하니 내 여기 가난한 노래의 씨를 뿌려라.', '이육사', '광야'],
    ['다시 천고의 뒤에 백마 타고 오는 초인이 있어 이 광야에서 목놓아 부르게 하리라', '이육사', '광야'],
    ['흙에서 자란 내 마음 파아란 하늘빛이 그리워 함부로 쏜 화살을 찾으려', '정지용', '향수'],
    ['지우고 보고 지우고 보아도 새까만 밤이 밀려나가고 밀려와 부딪치고,', '정지용', '유리창'],
    ['날카롭게 쭉 뻗은 고양이의 수염에 푸른 봄의 생기가 뛰놀아라', '이장희', '봄은 고양이로다'],
    ['흐르는 강물은 길이길이 푸르리니 그대의 꽃다운 혼 어이 아니 붉으랴.', '변영로', '논개'],
    ['우렁찬 그 소리를 한 번이라도 듣기만 하면 그 자리에 꺼꾸러져도 눈을 감겠소이다', '심훈', '그날이 오면'],
  ],
};

const SHAKESPEARE = 'William Shakespeare';
const WORDSWORTH = 'William Wordsworth';
const BLAKE = 'William Blake';
const DICKINSON = 'Emily Dickinson';
const ROSSETTI = 'Christina Rossetti';
const KEATS = 'John Keats';
const SHELLEY = 'Percy Bysshe Shelley';
const POE = 'Edgar Allan Poe';
const WHITMAN = 'Walt Whitman';
const BYRON = 'Lord Byron';
const BURNS = 'Robert Burns';

const CLOUD = 'I Wandered Lonely as a Cloud';
const HEART = 'My Heart Leaps Up';
const HOPE = 'Hope is the thing with feathers';
const DEATH = 'Because I could not stop for Death';
const NOBODY = "I'm Nobody! Who are you?";
const CAPTAIN = 'O Captain! My Captain!';
const BEAUTY = 'She Walks in Beauty';
const ROSE = 'A Red, Red Rose';

const en = {
  1: [
    ['cloud', WORDSWORTH, CLOUD],
    ['lake', WORDSWORTH, CLOUD],
    ['trees', WORDSWORTH, CLOUD],
    ['breeze', WORDSWORTH, CLOUD],
    ['waves', WORDSWORTH, CLOUD],
    ['lamb', BLAKE, 'The Lamb'],
    ['stream', BLAKE, 'The Lamb'],
    ['tyger', BLAKE, 'The Tyger'],
    ['night', BLAKE, 'The Tyger'],
    ['fire', BLAKE, 'The Tyger'],
    ['heart', BLAKE, 'The Tyger'],
    ['stars', BLAKE, 'The Tyger'],
    ['tears', BLAKE, 'The Tyger'],
    ['death', DICKINSON, DEATH],
    ['grain', DICKINSON, DEATH],
    ['soul', DICKINSON, HOPE],
    ['bird', DICKINSON, HOPE],
    ['storm', DICKINSON, HOPE],
    ['frog', DICKINSON, NOBODY],
    ['bees', KEATS, 'To Autumn'],
    ['mists', KEATS, 'To Autumn'],
    ['moon', POE, 'Annabel Lee'],
    ['raven', POE, 'The Raven'],
    ['door', POE, 'The Raven'],
    ['ship', WHITMAN, CAPTAIN],
    ['bells', WHITMAN, CAPTAIN],
    ['stone', SHELLEY, 'Ozymandias'],
    ['rose', BURNS, ROSE],
    ['June', BURNS, ROSE],
    ['buds', SHAKESPEARE, 'Sonnet 18'],
  ],
  2: [
    ['daffodils', WORDSWORTH, CLOUD],
    ['solitude', WORDSWORTH, CLOUD],
    ['sparkling', WORDSWORTH, CLOUD],
    ['symmetry', BLAKE, 'The Tyger'],
    ['immortal', BLAKE, 'The Tyger'],
    ['furnace', BLAKE, 'The Tyger'],
    ['clothing', BLAKE, 'The Lamb'],
    ['feathers', DICKINSON, HOPE],
    ['immortality', DICKINSON, DEATH],
    ['carriage', DICKINSON, DEATH],
    ['eternity', DICKINSON, DEATH],
    ['somebody', DICKINSON, NOBODY],
    ['fruitfulness', KEATS, 'To Autumn'],
    ['swallows', KEATS, 'To Autumn'],
    ['traveller', SHELLEY, 'Ozymandias'],
    ['pedestal', SHELLEY, 'Ozymandias'],
    ['colossal', SHELLEY, 'Ozymandias'],
    ['kingdom', POE, 'Annabel Lee'],
    ['sepulchre', POE, 'Annabel Lee'],
    ['midnight', POE, 'The Raven'],
    ['nevermore', POE, 'The Raven'],
    ['chamber', POE, 'The Raven'],
    ['captain', WHITMAN, CAPTAIN],
    ['cloudless', BYRON, BEAUTY],
    ['eloquent', BYRON, BEAUTY],
    ['impediments', SHAKESPEARE, 'Sonnet 116'],
    ['tempests', SHAKESPEARE, 'Sonnet 116'],
    ['temperate', SHAKESPEARE, 'Sonnet 18'],
    ['remember', ROSSETTI, 'Remember'],
    ['thousand', BURNS, ROSE],
  ],
  3: [
    ["Shall I compare thee to a summer's day?", SHAKESPEARE, 'Sonnet 18'],
    ['Thou art more lovely and more temperate:', SHAKESPEARE, 'Sonnet 18'],
    ['I wandered lonely as a Cloud', WORDSWORTH, CLOUD],
    ['Along the Lake, beneath the trees,', WORDSWORTH, CLOUD],
    ['Ten thousand dancing in the breeze.', WORDSWORTH, CLOUD],
    ['My heart leaps up when I behold', WORDSWORTH, HEART],
    ['A Rainbow in the sky:', WORDSWORTH, HEART],
    ['Tyger Tyger, burning bright,', BLAKE, 'The Tyger'],
    ['In the forests of the night:', BLAKE, 'The Tyger'],
    ['Little Lamb who made thee', BLAKE, 'The Lamb'],
    ['Dost thou know who made thee', BLAKE, 'The Lamb'],
    ['Hope is the thing with feathers', DICKINSON, HOPE],
    ['That perches in the soul,', DICKINSON, HOPE],
    ['Because I could not stop for Death,', DICKINSON, DEATH],
    ['He kindly stopped for me;', DICKINSON, DEATH],
    ["I'm nobody! Who are you?", DICKINSON, NOBODY],
    ['Are you nobody, too?', DICKINSON, NOBODY],
    ['Nor I half turn to go yet turning stay.', ROSSETTI, 'Remember'],
    ['It will be late to counsel then or pray.', ROSSETTI, 'Remember'],
    ['Season of mists and mellow fruitfulness!', KEATS, 'To Autumn'],
    ['Hedge-crickets sing;', KEATS, 'To Autumn'],
    ['I met a traveller from an antique land', SHELLEY, 'Ozymandias'],
    ['Nothing beside remains.', SHELLEY, 'Ozymandias'],
    ['It was many and many a year ago,', POE, 'Annabel Lee'],
    ['In a kingdom by the sea,', POE, 'Annabel Lee'],
    ['Quoth the Raven, "Nevermore."', POE, 'The Raven'],
    ['Here Captain! dear father!', WHITMAN, CAPTAIN],
    ['A heart whose love is innocent!', BYRON, BEAUTY],
    ["O, my luve's like a red, red rose,", BURNS, ROSE],
    ['As fair art thou, my bonie lass,', BURNS, ROSE],
  ],
  4: [
    ['Rough winds do shake the darling buds of May,', SHAKESPEARE, 'Sonnet 18'],
    ['Sometime too hot the eye of heaven shines,', SHAKESPEARE, 'Sonnet 18'],
    ['Let me not to the marriage of true minds Admit impediments.', SHAKESPEARE, 'Sonnet 116'],
    ['Love alters not with his brief hours and weeks,', SHAKESPEARE, 'Sonnet 116'],
    ['O, no! it is an ever-fixed mark That looks on tempests and is never shaken;', SHAKESPEARE, 'Sonnet 116'],
    ['A Poet could not but be gay In such a laughing company:', WORDSWORTH, CLOUD],
    ['For oft when on my couch I lie In vacant or in pensive mood,', WORDSWORTH, CLOUD],
    ['So was it when my life began; So is it now I am a Man;', WORDSWORTH, HEART],
    ['What immortal hand or eye, Could frame thy fearful symmetry?', BLAKE, 'The Tyger'],
    ['In what distant deeps or skies Burnt the fire of thine eyes?', BLAKE, 'The Tyger'],
    ["Gave thee life & bid thee feed, By the stream & o'er the mead;", BLAKE, 'The Lamb'],
    ["Little Lamb I'll tell thee, Little Lamb I'll tell thee:", BLAKE, 'The Lamb'],
    ['And sings the tune without the words, And never stops at all,', DICKINSON, HOPE],
    ['We slowly drove, he knew no haste, And I had put away', DICKINSON, DEATH],
    ['The carriage held but just ourselves And Immortality.', DICKINSON, DEATH],
    ['Remember me when I am gone away, Gone far away into the silent land;', ROSSETTI, 'Remember'],
    ['Thy hair soft-lifted by the winnowing wind;', KEATS, 'To Autumn'],
    ['And gathering swallows twitter in the skies.', KEATS, 'To Autumn'],
    ['Half sunk, a shattered visage lies, whose frown,', SHELLEY, 'Ozymandias'],
    ['The lone and level sands stretch far away.', SHELLEY, 'Ozymandias'],
    ['That a maiden there lived whom you may know By the name of Annabel Lee;', POE, 'Annabel Lee'],
    ['For the moon never beams, without bringing me dreams', POE, 'Annabel Lee'],
    ['Once upon a midnight dreary, while I pondered, weak and weary,', POE, 'The Raven'],
    ['Deep into that darkness peering, long I stood there wondering, fearing,', POE, 'The Raven'],
    ['O Captain! my Captain! our fearful trip is done,', WHITMAN, CAPTAIN],
    ["The ship has weather'd every rack, the prize we sought is won,", WHITMAN, CAPTAIN],
    ['But O heart! heart! heart! O the bleeding drops of red,', WHITMAN, CAPTAIN],
    ['She walks in beauty, like the night Of cloudless climes and starry skies;', BYRON, BEAUTY],
    ["O, my luve's like the melodie That's sweetly play'd in tune.", BURNS, ROSE],
    ["And I will luve thee still, my dear, Till a' the seas gang dry.", BURNS, ROSE],
  ],
  5: [
    ['So long as men can breathe, or eyes can see, So long lives this and this gives life to thee.', SHAKESPEARE, 'Sonnet 18'],
    ["And every fair from fair sometime declines, By chance or nature's changing course untrimm'd;", SHAKESPEARE, 'Sonnet 18'],
    ['But thy eternal summer shall not fade Nor lose possession of that fair thou owest;', SHAKESPEARE, 'Sonnet 18'],
    ["Love's not Time's fool, though rosy lips and cheeks Within his bending sickle's compass come;", SHAKESPEARE, 'Sonnet 116'],
    ["If this be error and upon me prov'd, I never writ, nor no man ever lov'd.", SHAKESPEARE, 'Sonnet 116'],
    ['Which is the bliss of solitude, And then my heart with pleasure fills, And dances with the Daffodils.', WORDSWORTH, CLOUD],
    ['The Child is Father of the Man; And I could wish my days to be Bound each to each by natural piety.', WORDSWORTH, HEART],
    ["When the stars threw down their spears And water'd heaven with their tears: Did he smile his work to see?", BLAKE, 'The Tyger'],
    ['What the hammer? what the chain, In what furnace was thy brain? What the anvil? what dread grasp,', BLAKE, 'The Tyger'],
    ['Gave thee clothing of delight, Softest clothing wooly bright; Gave thee such a tender voice, Making all the vales rejoice:', BLAKE, 'The Lamb'],
    ['He is meek & he is mild, He became a little child: I a child & thou a lamb, We are called by his name.', BLAKE, 'The Lamb'],
    ['And sweetest in the gale is heard; And sore must be the storm That could abash the little bird', DICKINSON, HOPE],
    ['We passed the school where children played At wrestling in a ring; We passed the fields of gazing grain,', DICKINSON, DEATH],
    ['How dreary to be somebody! How public, like a frog To tell your name the livelong day To an admiring bog!', DICKINSON, NOBODY],
    ['Remember me when no more day by day You tell me of our future that you planned:', ROSSETTI, 'Remember'],
    ['Better by far you should forget and smile Than that you should remember and be sad.', ROSSETTI, 'Remember'],
    ['Who hath not seen thee oft amid thy store? Sometimes whoever seeks abroad may find', KEATS, 'To Autumn'],
    ['Where are the songs of Spring? Ay, where are they? Think not of them, thou hast thy music too.', KEATS, 'To Autumn'],
    ['"My name is Ozymandias, king of kings: Look on my works, ye Mighty, and despair!"', SHELLEY, 'Ozymandias'],
    ['And wrinkled lip, and sneer of cold command, Tell that its sculptor well those passions read', SHELLEY, 'Ozymandias'],
    ['And the stars never rise, but I feel the bright eyes Of the beautiful Annabel Lee;', POE, 'Annabel Lee'],
    ['And neither the angels in heaven above, Nor the demons down under the sea,', POE, 'Annabel Lee'],
    ['Ah, distinctly I remember it was in the bleak December, And each separate dying ember wrought its ghost upon the floor.', POE, 'The Raven'],
    ['And the Raven, never flitting, still is sitting, still is sitting On the pallid bust of Pallas just above my chamber door;', POE, 'The Raven'],
    ['My Captain does not answer, his lips are pale and still, My father does not feel my arm, he has no pulse nor will,', WHITMAN, CAPTAIN],
    ['Exult O shores, and ring O bells! But I with mournful tread, Walk the deck my Captain lies, Fallen cold and dead.', WHITMAN, CAPTAIN],
    ["One shade the more, one ray the less, Had half impair'd the nameless grace", BYRON, BEAUTY],
    ["And on that cheek, and o'er that brow, So soft, so calm, yet eloquent, The smiles that win, the tints that glow,", BYRON, BEAUTY],
    ["Till a' the seas gang dry, my dear, And the rocks melt wi' the sun: I will luve thee still, my dear,", BURNS, ROSE],
    ["And fare thee weel, my only luve, And fare thee weel awhile! And I will come again, my luve, Tho' it were ten thousand mile.", BURNS, ROSE],
  ],
};

function toEntries(table) {
  const out = {};
  for (const [stage, rows] of Object.entries(table)) {
    out[stage] = rows.map(([text, poet, title]) => ({ text, poet, title }));
  }
  return out;
}

export const WORDS = { ko: toEntries(ko), en: toEntries(en) };

/** 스테이지에 맞는 문제 목록 */
export function getWords(language, stage) {
  return WORDS[language][stage];
}

// 목록마다 아직 내지 않은 문제를 섞어 둔다: 30개를 모두 낼 때까지 같은 문제가 다시 나오지 않는다
const decks = new WeakMap();

function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

/** 섞어 둔 순서대로 하나 고른다. 한 바퀴를 다 돌면 다시 섞되, 바로 앞 문제가 연달아 나오지 않게 한다 */
export function pickWord(list, previous) {
  let deck = decks.get(list);
  if (!deck || deck.length === 0) {
    deck = shuffle([...list]);
    // pop()으로 끝에서부터 내므로, 끝에 바로 앞 문제가 오면 맨 앞과 바꾼다
    if (deck.length > 1 && deck[deck.length - 1] === previous) {
      [deck[0], deck[deck.length - 1]] = [deck[deck.length - 1], deck[0]];
    }
    decks.set(list, deck);
  }
  return deck.pop();
}
