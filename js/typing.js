// 타자 입력 처리
// - 출제 문장을 글자마다 나눠 맞은 글자는 초록, 틀린 글자는 빨강으로 칠한다.
// - 한글 조합 중인 글자는 판정하지 않고 밑줄로 표시한다.
// - Enter를 누르면 조합을 끝낸 뒤 판정한다.
// - 타수는 실제로 누르는 키 수로 센다 (한글은 자모 단위).

// ---------- 타수 계산 ----------
const HANGUL_START = 0xac00;
const HANGUL_END = 0xd7a3;

// 초성 19개: 쌍자음(ㄲㄸㅃㅆㅉ)은 Shift를 함께 눌러 2타
const CHO_STROKES = [1, 2, 1, 1, 2, 1, 1, 1, 2, 1, 2, 1, 1, 2, 1, 1, 1, 1, 1];
// 중성 21개 (ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ):
// ㅒㅖ(Shift)와 ㅘㅙㅚㅝㅞㅟㅢ(모음 두 개 조합)는 2타
const JUNG_STROKES = [1, 1, 1, 2, 1, 1, 1, 2, 1, 2, 2, 2, 1, 1, 2, 2, 2, 1, 1, 2, 1];
// 종성 28개 (0번은 받침 없음): ㄲㅆ과 겹받침은 2타
const JONG_STROKES = [0, 1, 2, 2, 1, 2, 2, 1, 1, 2, 2, 2, 2, 2, 2, 2, 1, 1, 2, 1, 2, 1, 1, 1, 1, 1, 1, 1];

// 낱자모 (ㄱ~ㅣ): Shift가 필요한 것과 두 키 조합인 것
const TWO_STROKE_JAMO = new Set('ㄲㄸㅃㅆㅉㅒㅖㄳㄵㄶㄺㄻㄼㄽㄾㄿㅀㅄㅘㅙㅚㅝㅞㅟㅢ');

// 영어 자판에서 Shift를 함께 누르는 기호
const SHIFT_SYMBOLS = new Set('~!@#$%^&*()_+{}|:"<>?');

export function countStrokes(text) {
  let strokes = 0;
  for (const ch of text.normalize('NFC')) {
    const code = ch.codePointAt(0);
    if (code >= HANGUL_START && code <= HANGUL_END) {
      const index = code - HANGUL_START;
      const cho = Math.floor(index / 588);
      const jung = Math.floor((index % 588) / 28);
      const jong = index % 28;
      strokes += CHO_STROKES[cho] + JUNG_STROKES[jung] + JONG_STROKES[jong];
    } else if (TWO_STROKE_JAMO.has(ch)) {
      strokes += 2;
    } else if ((ch >= 'A' && ch <= 'Z') || SHIFT_SYMBOLS.has(ch)) {
      strokes += 2;
    } else {
      strokes += 1;
    }
  }
  return strokes;
}

// ---------- 입력 컨트롤러 ----------
export class TypingController {
  /**
   * @param {object} options
   * @param {HTMLElement} options.promptEl   출제 문장을 표시할 곳
   * @param {HTMLElement} options.sourceEl   시인·제목을 표시할 곳
   * @param {HTMLInputElement} options.inputEl 입력창
   * @param {(result: object) => void} options.onSubmit Enter로 판정했을 때 호출
   */
  constructor({ promptEl, sourceEl, inputEl, onSubmit }) {
    this.promptEl = promptEl;
    this.sourceEl = sourceEl;
    this.inputEl = inputEl;
    this.onSubmit = onSubmit;

    this.target = '';
    this.composing = false;
    this.submitAfterComposition = false;
    this.lastSubmitAt = 0;
    this.startedAt = 0;
    this.enabled = false;

    inputEl.addEventListener('compositionstart', () => {
      this.composing = true;
    });

    inputEl.addEventListener('compositionend', () => {
      this.composing = false;
      this.render();
      // 조합 중에 Enter를 눌렀다면, 조합이 끝난 지금 판정한다
      if (this.submitAfterComposition) {
        this.submitAfterComposition = false;
        setTimeout(() => this.submit(), 0);
      }
    });

    inputEl.addEventListener('input', () => this.render());

    inputEl.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter') return;
      event.preventDefault();
      if (event.isComposing || this.composing) {
        this.submitAfterComposition = true;
        return;
      }
      this.submit();
    });

    // 타자 연습이므로 붙여넣기와 끌어다 놓기는 막는다
    inputEl.addEventListener('paste', (event) => event.preventDefault());
    inputEl.addEventListener('drop', (event) => event.preventDefault());
  }

  /** 새 문제를 낸다 */
  setPrompt(text, source = '') {
    this.target = text.normalize('NFC');
    this.sourceEl.textContent = source;
    this.clearInput(); // 앞 문제 뒤 쉬는 동안 조합하던 글자가 새 문제로 넘어오지 않게 끊는다
    this.inputEl.maxLength = this.target.length + 5;
    this.startedAt = performance.now();
    this.render();
  }

  /** 지금 입력창에 든 글자 */
  currentInput() {
    return this.inputEl.value.normalize('NFC');
  }

  /** 시간 초과 등으로 입력을 비운다: 한글 조합 중이어도 조합을 끊는다 */
  reset() {
    this.clearInput();
  }

  /** 입력창을 비운다. 값만 지우면 IME가 조합하던 글자를 되살리므로 포커스를 잠깐 뺐다가 돌려준다 */
  clearInput() {
    this.submitAfterComposition = false;
    const hadFocus = document.activeElement === this.inputEl;
    this.inputEl.blur();
    this.inputEl.value = '';
    this.composing = false;
    if (hadFocus && this.enabled) this.inputEl.focus();
  }

  enable() {
    this.enabled = true;
    this.inputEl.disabled = false;
    this.inputEl.focus();
  }

  disable() {
    this.enabled = false;
    this.inputEl.disabled = true;
  }

  /** 입력과 출제 문장을 비교해 글자마다 색을 칠한다 */
  render() {
    const typed = [...this.inputEl.value.normalize('NFC')];
    const target = [...this.target];
    // 조합 중이면 마지막 글자는 아직 완성되지 않은 글자다
    const pendingIndex = this.composing ? typed.length - 1 : -1;

    const fragment = document.createDocumentFragment();
    target.forEach((ch, i) => {
      const span = document.createElement('span');
      span.textContent = ch;
      if (i === pendingIndex) {
        span.className = 'char pending';
      } else if (i < typed.length) {
        span.className = typed[i] === ch ? 'char correct' : 'char wrong';
      } else {
        span.className = 'char';
      }
      if (i === typed.length) span.classList.add('cursor-at');
      fragment.appendChild(span);
    });

    // 출제 문장보다 더 친 글자는 빨간 칸으로 보여 준다
    const extra = typed.length - target.length;
    if (extra > 0) {
      const span = document.createElement('span');
      span.className = 'char wrong extra';
      span.textContent = '·'.repeat(extra);
      fragment.appendChild(span);
    }

    this.promptEl.replaceChildren(fragment);
  }

  /** Enter: 판정해서 결과를 넘긴다 */
  submit() {
    if (!this.enabled) return;
    const typed = this.inputEl.value.normalize('NFC');
    if (typed.length === 0) return; // 빈 입력은 무시

    // 일부 브라우저는 조합 중 Enter를 두 번 보낸다: 바로 이어진 두 번째는 무시
    const now = performance.now();
    if (now - this.lastSubmitAt < 80) return;
    this.lastSubmitAt = now;

    const elapsedMs = now - this.startedAt;
    const strokes = countStrokes(this.target);
    this.onSubmit({
      success: typed === this.target,
      typed,
      target: this.target,
      strokes,
      elapsedMs,
      speed: Math.round(strokes / (elapsedMs / 60000)), // 타/분
    });
  }
}
