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

// text는 NFC로 정규화된 문자열이어야 한다
export function countStrokes(text) {
  let strokes = 0;
  for (const ch of text) {
    const code = ch.codePointAt(0);
    if (code >= HANGUL_START && code <= HANGUL_END) {
      const index = code - HANGUL_START;
      const cho = Math.floor(index / 588);
      const jung = Math.floor((index % 588) / 28);
      const jong = index % 28;
      strokes += CHO_STROKES[cho] + JUNG_STROKES[jung] + JONG_STROKES[jong];
    } else if (TWO_STROKE_JAMO.has(ch) || (ch >= 'A' && ch <= 'Z') || SHIFT_SYMBOLS.has(ch)) {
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
    this.targetStrokes = 0;
    this.composing = false;
    this.submitAfterComposition = false;
    this.pendingSubmit = 0; // 조합이 끝난 뒤로 미룬 판정의 타이머
    this.lastSubmitAt = 0;
    this.startedAt = 0;

    inputEl.addEventListener('compositionstart', () => {
      this.composing = true;
      // 앞선 조합이 compositionend 없이 끊겼다면 그때 누른 Enter는 버린다
      this.submitAfterComposition = false;
    });

    inputEl.addEventListener('compositionend', () => {
      this.composing = false;
      this.render();
      // 조합 중에 Enter를 눌렀다면, 조합이 끝난 지금 판정한다
      if (this.submitAfterComposition) {
        this.submitAfterComposition = false;
        this.pendingSubmit = setTimeout(() => this.submit(), 0);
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

    // 입력이 켜져 있는데 포커스가 다른 곳(장면 클릭 등)에 가 있으면,
    // 키를 누르는 순간 입력창으로 되돌려 그 키가 입력창에 들어가게 한다
    document.addEventListener('keydown', (event) => {
      if (inputEl.disabled || document.activeElement === inputEl) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key === 'Tab' || event.key === 'Escape') return;
      if (document.activeElement?.matches('button, input, select, textarea')) return;
      inputEl.focus();
    });
  }

  /** 미뤄 둔 판정을 취소한다 */
  cancelPendingSubmit() {
    this.submitAfterComposition = false;
    clearTimeout(this.pendingSubmit);
  }

  /** 새 문제를 낸다 */
  setPrompt(text, source = '') {
    this.target = text.normalize('NFC');
    this.targetStrokes = countStrokes(this.target);
    this.sourceEl.textContent = source;
    this.clearInput(); // 앞 문제 뒤 쉬는 동안 조합하던 글자가 새 문제로 넘어오지 않게 끊는다
    this.startedAt = performance.now();
    this.render();
    if (!this.inputEl.disabled) this.inputEl.focus();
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
    this.cancelPendingSubmit();
    const hadFocus = document.activeElement === this.inputEl;
    this.inputEl.blur();
    this.inputEl.value = '';
    this.composing = false;
    if (hadFocus && !this.inputEl.disabled) this.inputEl.focus();
  }

  enable() {
    this.inputEl.disabled = false;
    this.inputEl.focus();
  }

  disable() {
    this.inputEl.disabled = true;
    this.cancelPendingSubmit();
  }

  /** 입력과 출제 문장을 비교해 글자마다 색을 칠한다 */
  render() {
    const typed = [...this.inputEl.value.normalize('NFC')];
    const target = [...this.target];
    // 조합 중이면 마지막 글자는 아직 완성되지 않은 글자다
    const hasPending = this.composing && typed.length > 0;
    const pendingIndex = hasPending ? typed.length - 1 : -1;
    // 완성된 글자 수. 커서는 그다음 칸(조합 중이면 조합 중인 칸)에 둔다
    const doneCount = hasPending ? typed.length - 1 : typed.length;
    const cursorIndex = doneCount;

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
      if (i === cursorIndex) span.classList.add('cursor-at');
      fragment.appendChild(span);
    });

    // 출제 문장보다 더 친 글자는 빨간 칸으로 보여 준다 (조합 중인 글자는 판정하지 않는다)
    const extra = doneCount - target.length;
    if (extra > 0) {
      const span = document.createElement('span');
      span.className = 'char wrong';
      span.textContent = '·'.repeat(extra);
      fragment.appendChild(span);
    }
    if (pendingIndex >= target.length) {
      const span = document.createElement('span');
      span.className = 'char pending';
      span.textContent = typed[pendingIndex];
      fragment.appendChild(span);
    }

    this.promptEl.replaceChildren(fragment);
  }

  /** Enter: 판정해서 결과를 넘긴다 */
  submit() {
    if (this.inputEl.disabled) return;
    const typed = this.inputEl.value.normalize('NFC');
    if (typed.length === 0) return; // 빈 입력은 무시

    // 일부 브라우저는 조합 중 Enter를 두 번 보낸다: 바로 이어진 두 번째는 무시
    const now = performance.now();
    if (now - this.lastSubmitAt < 80) return;
    this.lastSubmitAt = now;

    const elapsedMs = now - this.startedAt;
    const strokes = this.targetStrokes;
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
