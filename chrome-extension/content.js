// 구글 폼 자동 입력 — 응답 페이지(docs.google.com/forms/d/e/...)에서 동작합니다.
// 제출은 절대 자동으로 누르지 않습니다. 마지막 페이지에서 멈추고 사람이 확인 후 제출합니다.
(() => {
  if (window.__galAutoFillLoaded) return;
  window.__galAutoFillLoaded = true;

  const KEY = 'galAutoFillContinue';
  const COMMENTS = [
    '제주 감성이 담긴 옷이라면 여행 기념으로 하나쯤 사고 싶어요.',
    '오래 입을수록 색이 변한다는 점이 특별하게 느껴져요.',
    '가격이 너무 비싸지 않았으면 좋겠어요.',
    '감물염색 체험을 꼭 해 보고 싶어요.',
    '평소에도 입을 수 있는 무난한 디자인이면 좋겠습니다.',
    '지역 브랜드를 응원하고 싶어요.',
    '온라인으로도 살 수 있으면 좋겠어요.'
  ];
  // 다른 보기와 함께 고르면 안 되는 보기(“없다”, “충분하다” 등)
  const EXCLUSIVE = /(없다|없었다|충분하다|사지 않을)/;

  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const shuffle = arr => arr.map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(v => v[1]);
  const label = el => (el.getAttribute('aria-label') || el.getAttribute('data-value') || el.textContent || '').trim();
  const isOther = el => el.getAttribute('data-value') === '__other_option__' || /^기타/.test(label(el));
  const checked = el => el.getAttribute('aria-checked') === 'true';

  function setText(field, text) {
    const proto = field.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(field, text);
    field.dispatchEvent(new Event('input', { bubbles: true }));
    field.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function maxSelect(item) {
    const m = item.textContent.match(/최대\s*(\d+)\s*개/);
    return m ? Number(m[1]) : 3;
  }

  // 현재 페이지의 문항을 채우고, 채운 문항 수를 돌려줍니다.
  function fillPage() {
    let filled = 0;
    // 체크박스 보기도 listitem으로 되어 있어서, 바깥쪽(문항) listitem만 고릅니다.
    const questions = [...document.querySelectorAll('[role="listitem"]')]
      .filter(li => !li.parentElement.closest('[role="listitem"]'));
    questions.forEach(item => {
      const radios = [...item.querySelectorAll('[role="radio"]')];
      const boxes = [...item.querySelectorAll('[role="checkbox"]')];
      const texts = [...item.querySelectorAll('textarea, input[type="text"]')]
        .filter(t => !t.closest('[role="radio"], [role="checkbox"]') && !t.disabled);
      const required = /\*\s*$/.test((item.querySelector('[role="heading"]') || {}).textContent || '');

      if (radios.length) {
        const choices = radios.filter(r => !isOther(r));
        if (!radios.some(checked) && choices.length) { pick(choices).click(); filled++; }
      } else if (boxes.length) {
        if (boxes.some(checked)) return;
        const choices = boxes.filter(b => !isOther(b));
        const exclusive = choices.filter(b => EXCLUSIVE.test(label(b)));
        const normal = choices.filter(b => !EXCLUSIVE.test(label(b)));
        let chosen;
        if (exclusive.length && Math.random() < 0.1) {
          chosen = [pick(exclusive)];
        } else {
          const n = 1 + Math.floor(Math.random() * Math.min(maxSelect(item), normal.length));
          chosen = shuffle(normal).slice(0, n);
        }
        chosen.forEach(b => b.click());
        if (chosen.length) filled++;
      } else if (texts.length) {
        const t = texts[0];
        if (!t.value && (required || Math.random() < 0.6)) { setText(t, pick(COMMENTS)); filled++; }
      }
    });
    return filled;
  }

  function findButton(word) {
    return [...document.querySelectorAll('[role="button"]')]
      .find(b => b.textContent.trim() === word);
  }

  async function run(toEnd) {
    await sleep(300);
    const filled = fillPage();
    const next = findButton('다음');
    if (toEnd && next) {
      sessionStorage.setItem(KEY, '1');
      await sleep(400);
      next.click();
      return { filled, status: 'next' };
    }
    sessionStorage.removeItem(KEY);
    const atEnd = !!findButton('제출');
    if (toEnd && atEnd) banner('마지막 페이지까지 채웠어요. 답을 확인한 뒤 [제출]을 직접 눌러 주세요.');
    return { filled, status: atEnd ? 'last' : 'page' };
  }

  function banner(msg) {
    const old = document.getElementById('gal-autofill-banner');
    if (old) old.remove();
    const div = document.createElement('div');
    div.id = 'gal-autofill-banner';
    div.textContent = '🍊 ' + msg;
    div.style.cssText = 'position:fixed;left:50%;top:16px;transform:translateX(-50%);z-index:99999;' +
      'background:#14505c;color:#fff;padding:12px 18px;border-radius:12px;font:600 14px/1.4 sans-serif;' +
      'box-shadow:0 6px 20px rgba(0,0,0,.25);max-width:90vw;text-align:center';
    document.body.appendChild(div);
    setTimeout(() => div.remove(), 8000);
  }

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg && msg.type === 'gal-fill') {
      run(!!msg.toEnd).then(sendResponse);
      return true; // 비동기 응답
    }
  });

  // "끝까지 채우기" 도중 다음 페이지로 넘어왔다면 이어서 채웁니다.
  if (sessionStorage.getItem(KEY) === '1') run(true);
})();
