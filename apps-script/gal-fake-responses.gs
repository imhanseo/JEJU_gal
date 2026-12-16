/**
 * 제주 로컬 의류 인식 설문 — 가상 응답자 50명 응답 자동 제출 (연습용 데이터)
 *
 * ⚠️ 여기서 만드는 응답은 모두 가상의 응답입니다. 분석 연습용으로만 쓰고,
 *    실제 조사 결과처럼 발표하거나 공유하지 마세요.
 *
 * 사용법 (폼에 연결된 Apps Script에서 실행)
 *  1. 구글 폼 편집 화면 → 오른쪽 위 ⋮ → [Apps Script]
 *  2. Code.gs 내용을 모두 지우고 이 파일을 붙여넣은 뒤 저장(Ctrl+S)
 *  3. previewFakeResponses 를 실행하면 제출하지 않고 집계만 로그로 보여 줍니다.
 *  4. submitFakeResponses 를 실행하면 50명분을 실제로 제출합니다.
 *     (폼에 응답이 이미 있으면 두 번 들어가지 않도록 멈춥니다.)
 *  5. 다시 처음부터 하려면 폼의 [응답] 탭에서 응답을 모두 삭제한 뒤 실행하세요.
 *
 * 같은 SEED 값이면 언제 실행해도 같은 50명이 만들어집니다.
 */

var SEED = 20261216;

// 폼에 연결되지 않은 Apps Script에서 실행할 때 쓰는 폼 ID (편집 주소의 /d/ 와 /edit 사이)
var FORM_ID = '1Q_Um8Z1HvG1avFb9B0m7xgEUvXpO2iVXAAzZvx3hnJU';

function getForm_() {
  return FormApp.getActiveForm() || FormApp.openById(FORM_ID);
}

// 보기 이름을 짧게 부르기 위한 표 (실제 폼 보기 글자와 정확히 같아야 합니다)
var C = {
  // 2. 제주와의 관계
  live: '제주에 살고 있다', recent: '최근 1년 안에 제주를 여행했다', old: '1년보다 전에 제주를 여행했다', never: '아직 제주에 가 본 적이 없다',
  // 3. 옷을 고르는 기준 (최대 2개)
  design: '디자인·스타일', price: '가격', quality: '소재와 품질', durable: '오래 입을 수 있는 튼튼함',
  comfort: '입었을 때의 편안함', story: '브랜드가 가진 이야기나 가치',
  // 4. 빈티지·워크웨어 관심
  v5: '매우 관심 있다', v4: '관심 있는 편이다', v3: '보통이다', v2: '관심 없는 편이다', v1: '전혀 관심 없다',
  // 5. 색이 옅어지는 옷
  fadeGood: '시간이 지날수록 멋이 생겨 좋다', fadeOk: '크게 상관없다', keepColor: '새 옷 같은 색이 유지되는 편이 좋다', unsure: '잘 모르겠다',
  // 6. 여행지에서 산 옷·기념품
  often: '자주 입거나 쓴다', sometimes: '가끔 입거나 쓴다', rarely: '거의 입거나 쓰지 않는다', neverBought: '여행지에서 옷이나 기념품을 산 적이 없다',
  // 7. 스웨트셔츠 가격
  w1: '3만 원 미만', w2: '3만 원 이상 ~ 5만 원 미만', w3: '5만 원 이상 ~ 8만 원 미만', w4: '8만 원 이상 ~ 12만 원 미만',
  w5: '12만 원 이상', wNo: '가격과 관계없이 사지 않을 것 같다',
  // 8. 매장에서 해 보고 싶은 경험 (최대 2개)
  dye: '천연 염색(감물염색) 체험', repair: '바지 밑단 줄이기 등 현장 수선', archive: '다른 손님이 오래 입은 옷 구경하기',
  local: '지역 농장·카페와 함께 만든 소품 구경하기', shopOnly: '옷만 둘러보고 사는 것으로 충분하다',
  // 9. 다시 찾는 이유 (최대 2개)
  freeFix: '구매한 옷의 무료 수선·재염색', limited: '계절 한정 신제품', photo: '내가 입은 옷 사진이 매장에 전시되는 것',
  dyeAgain: '염색 체험을 다시 하고 싶어서', revisit: '제주에 다시 갈 일이 있어서', noReason: '다시 찾을 이유가 특별히 없다'
};

/**
 * 응답자 유형. 숫자는 '고를 가능성의 비율'(가중치)입니다.
 * pickN: 체크박스 문항에서 몇 개를 고를지 [최소, 최대]
 * only : '충분하다/이유 없다'처럼 혼자만 고르는 보기를 고를 확률
 */
var PERSONAS = [
  {
    type: '20대 빈티지 마니아 (여행객)', count: 10,
    q1: { '20대': 8, '30대': 2 },
    q2: { recent: 6, old: 3, never: 1 },
    q3: { w: { design: 9, story: 5, quality: 3, durable: 2, comfort: 2, price: 1 }, pickN: [1, 2] },
    q4: { v5: 6, v4: 4 },
    q5: { fadeGood: 8, fadeOk: 2 },
    q6: { often: 3, sometimes: 5, rarely: 2 },
    q7: { w3: 5, w4: 4, w2: 2, w5: 1 },
    q8: { w: { dye: 6, archive: 5, repair: 4, local: 2 }, pickN: [1, 2], only: 0 },
    q9: { w: { photo: 5, dyeAgain: 4, freeFix: 4, limited: 4, revisit: 2 }, pickN: [1, 2], only: 0 },
    q10: { p: 0.6, text: [
      '입을수록 색이 바래는 옷이라는 이야기가 정말 매력적이에요.',
      '감물염색 체험을 하면서 내가 입을 옷을 직접 물들여 보고 싶어요.',
      '빈티지 워크웨어인데 제주 이야기가 담겨 있으면 꼭 사고 싶어요.',
      '1년 입은 옷 사진을 매장에 전시해 주면 다시 가 볼 것 같아요.'
    ] }
  },
  {
    type: '30대 직장인 실용파', count: 9,
    q1: { '30대': 7, '40대': 2 },
    q2: { recent: 4, old: 4, never: 1 },
    q3: { w: { quality: 7, comfort: 6, durable: 5, design: 4, price: 3 }, pickN: [2, 2] },
    q4: { v4: 4, v3: 4, v2: 1 },
    q5: { fadeOk: 4, fadeGood: 3, keepColor: 2 },
    q6: { sometimes: 4, rarely: 4, often: 1 },
    q7: { w2: 4, w3: 4, w4: 1 },
    q8: { w: { repair: 6, dye: 3, local: 3, archive: 1 }, pickN: [1, 2], only: 0.15 },
    q9: { w: { freeFix: 8, revisit: 4, limited: 3 }, pickN: [1, 2], only: 0.05 },
    q10: { p: 0.4, text: [
      '출근할 때도 입을 수 있는 무난한 디자인이면 좋겠어요.',
      '여행지 옷은 보통 한 번 입고 말아서, 품질이 좋아야 계속 입을 것 같아요.',
      '무료 수선을 해 준다면 가격이 조금 높아도 살 의향이 있어요.'
    ] }
  },
  {
    type: '제주 거주민', count: 8,
    q1: { '20대': 2, '30대': 3, '40대': 2, '50대 이상': 1 },
    q2: { live: 1 },
    q3: { w: { comfort: 6, quality: 5, price: 4, durable: 4, story: 3, design: 3 }, pickN: [1, 2] },
    q4: { v4: 3, v3: 3, v5: 1, v2: 1 },
    q5: { fadeGood: 4, fadeOk: 3, keepColor: 1 },
    q6: { neverBought: 4, rarely: 2, sometimes: 2 },
    q7: { w2: 4, w3: 3, w1: 1 },
    q8: { w: { local: 6, repair: 5, dye: 3, archive: 2 }, pickN: [1, 2], only: 0.1 },
    q9: { w: { freeFix: 7, limited: 5, dyeAgain: 2, photo: 1 }, pickN: [1, 2], only: 0.05 },
    q10: { p: 0.5, text: [
      '갈옷을 어릴 때부터 봐 왔는데 요즘 스타일로 나오면 반가울 것 같아요.',
      '관광객만을 위한 가게가 아니라 동네 사람도 들르는 곳이면 좋겠어요.',
      '지역 농장이나 카페와 함께 만든다는 점이 좋아요.'
    ] }
  },
  {
    type: '20대 대학생 가성비파', count: 8,
    q1: { '20대': 1 },
    q2: { recent: 4, old: 2, never: 2 },
    q3: { w: { price: 9, design: 6, comfort: 3 }, pickN: [1, 2] },
    q4: { v4: 3, v3: 3, v5: 1, v2: 1 },
    q5: { fadeOk: 3, fadeGood: 3, unsure: 2 },
    q6: { sometimes: 3, rarely: 3, often: 2 },
    q7: { w1: 4, w2: 4 },
    q8: { w: { dye: 6, archive: 3, local: 2 }, pickN: [1, 2], only: 0.1 },
    q9: { w: { revisit: 5, limited: 4, photo: 3, dyeAgain: 2 }, pickN: [1, 2], only: 0.1 },
    q10: { p: 0.35, text: [
      '디자인은 좋은데 가격이 부담돼요. 학생 할인이 있으면 좋겠어요.',
      '염색 체험은 친구들이랑 같이 해 보고 싶어요.',
      '손수건이나 토트백처럼 싼 소품부터 사 볼 것 같아요.'
    ] }
  },
  {
    type: '40대 이상 품질 중시', count: 6,
    q1: { '40대': 3, '50대 이상': 3 },
    q2: { recent: 2, old: 3, live: 1 },
    q3: { w: { quality: 8, durable: 7, comfort: 5, story: 2 }, pickN: [2, 2] },
    q4: { v3: 3, v4: 2, v2: 1 },
    q5: { keepColor: 3, fadeOk: 2, fadeGood: 1 },
    q6: { sometimes: 3, rarely: 2, often: 1 },
    q7: { w3: 3, w4: 2, w5: 1 },
    q8: { w: { repair: 5, local: 4, dye: 2 }, pickN: [1, 2], only: 0.2 },
    q9: { w: { freeFix: 6, revisit: 3, limited: 1 }, pickN: [1, 2], only: 0.1 },
    q10: { p: 0.35, text: [
      '색이 바래는 건 좋지만 옷감이 빨리 상하지 않는지 궁금해요.',
      '천연 염색이라 피부에 순하다면 가족 선물로도 좋겠어요.'
    ] }
  },
  {
    type: '10대 학생', count: 4,
    q1: { '10대': 1 },
    q2: { old: 2, recent: 1, never: 1 },
    q3: { w: { design: 6, price: 5, comfort: 2 }, pickN: [1, 2] },
    q4: { v3: 2, v4: 1, v2: 1 },
    q5: { unsure: 2, fadeOk: 1, keepColor: 1 },
    q6: { rarely: 2, sometimes: 1, neverBought: 1 },
    q7: { w1: 3, w2: 1 },
    q8: { w: { dye: 5, archive: 2 }, pickN: [1, 1], only: 0.25 },
    q9: { w: { limited: 4, photo: 3 }, pickN: [1, 2], only: 0.2 },
    q10: { p: 0.2, text: ['인스타에 올리기 좋은 매장이면 가 보고 싶어요.'] }
  },
  {
    type: '관심이 적은 사람', count: 5,
    q1: { '20대': 1, '30대': 2, '40대': 1, '50대 이상': 1 },
    q2: { never: 2, old: 2, recent: 1 },
    q3: { w: { price: 6, comfort: 5, quality: 2 }, pickN: [1, 2] },
    q4: { v2: 3, v1: 2 },
    q5: { keepColor: 4, unsure: 1 },
    q6: { rarely: 3, neverBought: 2 },
    q7: { wNo: 3, w1: 2 },
    q8: { w: { local: 2, repair: 1 }, pickN: [1, 1], only: 0.7 },
    q9: { w: { revisit: 3, freeFix: 1 }, pickN: [1, 1], only: 0.6 },
    q10: { p: 0.2, text: ['낡은 느낌의 옷은 제 취향이 아니라서 잘 모르겠어요.'] }
  }
];

// 혼자만 고르는 보기 (8번·9번)
var ONLY = { 8: 'shopOnly', 9: 'noReason' };
var MAX = { 3: 2, 8: 2, 9: 2 };

// ────────────────────────────────────────────────
// 실행 함수
// ────────────────────────────────────────────────

/** 제출하지 않고 만들어질 응답을 집계만 해서 보여 줍니다. */
function previewFakeResponses() {
  var form = getForm_();
  var items = findItems_(form);
  var people = makePeople_();
  validate_(people, items);
  logSummary_(people);
  Logger.log('미리보기만 했습니다. 폼 응답 %s개 · 실제 제출은 submitFakeResponses 를 실행하세요.', form.getResponses().length);
}

/** 가상 응답 50개를 실제로 제출합니다. */
function submitFakeResponses() {
  var form = getForm_();
  var existing = form.getResponses().length;
  if (existing > 0) {
    throw new Error('폼에 이미 응답이 ' + existing + '개 있어서 멈췄습니다. ' +
      '두 번 들어가지 않게 하려는 것이니, 다시 넣으려면 [응답] 탭에서 응답을 모두 삭제한 뒤 실행하세요.');
  }
  if (!form.isAcceptingResponses()) throw new Error('폼이 응답을 받지 않는 상태입니다. [응답] 탭에서 응답받기를 켜 주세요.');

  var items = findItems_(form);
  var people = makePeople_();
  validate_(people, items);   // 한 명이라도 문제가 있으면 아무것도 제출하지 않습니다.

  people.forEach(function (p, i) {
    var res = form.createResponse();
    [1, 2, 4, 5, 6, 7].forEach(function (n) { res.withItemResponse(items[n].asMultipleChoiceItem().createResponse(p['q' + n])); });
    [3, 8, 9].forEach(function (n) { res.withItemResponse(items[n].asCheckboxItem().createResponse(p['q' + n])); });
    if (p.q10) res.withItemResponse(items[10].asParagraphTextItem().createResponse(p.q10));
    res.submit();
    if ((i + 1) % 10 === 0) Logger.log('%s명 제출', i + 1);
  });

  logSummary_(people);
  Logger.log('✅ 가상 응답 %s개를 제출했습니다. 폼 응답 수: %s', people.length, form.getResponses().length);
}

/** 기존 응답이 정확히 1개일 때만 그 1개를 지우고 50개를 제출합니다. (테스트 응답 1개를 정리할 때 사용) */
function replaceOneAndSubmit() {
  var form = getForm_();
  var n = form.getResponses().length;
  if (n !== 1) throw new Error('응답이 ' + n + '개라서 멈췄습니다. (1개일 때만 지웁니다)');
  form.deleteAllResponses();
  Logger.log('기존 응답 1개를 지웠습니다.');
  submitFakeResponses();
}

// ────────────────────────────────────────────────
// 응답 만들기
// ────────────────────────────────────────────────

function makePeople_() {
  var rand = mulberry32_(SEED);
  var people = [];
  PERSONAS.forEach(function (ps) {
    for (var k = 0; k < ps.count; k++) {
      people.push({
        type: ps.type,
        q1: pick_(rand, ps.q1),
        q2: C[pick_(rand, ps.q2)],
        q3: pickMany_(rand, ps.q3, null),
        q4: C[pick_(rand, ps.q4)],
        q5: C[pick_(rand, ps.q5)],
        q6: C[pick_(rand, ps.q6)],
        q7: C[pick_(rand, ps.q7)],
        q8: pickMany_(rand, ps.q8, ONLY[8]),
        q9: pickMany_(rand, ps.q9, ONLY[9]),
        q10: rand() < ps.q10.p ? ps.q10.text[Math.floor(rand() * ps.q10.text.length)] : ''
      });
    }
  });
  // 유형이 몰려서 들어가지 않도록 순서를 섞습니다.
  for (var i = people.length - 1; i > 0; i--) {
    var j = Math.floor(rand() * (i + 1));
    var t = people[i]; people[i] = people[j]; people[j] = t;
  }
  return people;
}

/** 가중치 표에서 하나를 고릅니다. */
function pick_(rand, weights) {
  var keys = Object.keys(weights), total = 0;
  keys.forEach(function (k) { total += weights[k]; });
  var r = rand() * total;
  for (var i = 0; i < keys.length; i++) { r -= weights[keys[i]]; if (r < 0) return keys[i]; }
  return keys[keys.length - 1];
}

/** 체크박스: 겹치지 않게 여러 개를 고릅니다. only 확률이면 혼자만 고르는 보기 하나만. */
function pickMany_(rand, spec, onlyKey) {
  if (onlyKey && spec.only && rand() < spec.only) return [C[onlyKey]];
  var w = {}; Object.keys(spec.w).forEach(function (k) { w[k] = spec.w[k]; });
  var n = spec.pickN[0] + Math.floor(rand() * (spec.pickN[1] - spec.pickN[0] + 1));
  var out = [];
  while (out.length < n && Object.keys(w).length) {
    var k = pick_(rand, w);
    out.push(C[k]);
    delete w[k];
  }
  return out;
}

/** 같은 SEED면 같은 결과가 나오는 난수 */
function mulberry32_(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    var t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

// ────────────────────────────────────────────────
// 폼 문항 찾기와 검사
// ────────────────────────────────────────────────

/** 제목 앞 번호(1. ~ 10.)로 문항을 찾습니다. */
function findItems_(form) {
  var items = {};
  form.getItems().forEach(function (it) {
    var m = it.getTitle().match(/^(\d+)\./);
    if (m) items[Number(m[1])] = it;
  });
  for (var n = 1; n <= 10; n++) {
    if (!items[n]) throw new Error(n + '번 문항을 찾지 못했습니다. 문항 제목이 "' + n + '. "으로 시작하는지 확인하세요.');
  }
  return items;
}

/** 만든 답이 폼의 보기와 정확히 맞는지 제출 전에 모두 검사합니다. */
function validate_(people, items) {
  var choiceSets = {};
  [1, 2, 4, 5, 6, 7].forEach(function (n) {
    choiceSets[n] = items[n].asMultipleChoiceItem().getChoices().map(function (c) { return c.getValue(); });
  });
  [3, 8, 9].forEach(function (n) {
    choiceSets[n] = items[n].asCheckboxItem().getChoices().map(function (c) { return c.getValue(); });
  });
  people.forEach(function (p, i) {
    for (var n = 1; n <= 9; n++) {
      var vals = [].concat(p['q' + n]);
      if (!vals.length || vals.some(function (v) { return !v; })) throw new Error((i + 1) + '번째 응답 ' + n + '번이 비어 있습니다.');
      vals.forEach(function (v) {
        if (choiceSets[n].indexOf(v) < 0) throw new Error((i + 1) + '번째 응답 ' + n + '번 보기 "' + v + '"가 폼에 없습니다.');
      });
      if (MAX[n] && vals.length > MAX[n]) throw new Error((i + 1) + '번째 응답 ' + n + '번이 최대 ' + MAX[n] + '개를 넘습니다.');
      if (ONLY[n] && vals.length > 1 && vals.indexOf(C[ONLY[n]]) >= 0) throw new Error((i + 1) + '번째 응답 ' + n + '번에 혼자만 고르는 보기가 섞였습니다.');
    }
  });
}

function logSummary_(people) {
  var byType = {};
  people.forEach(function (p) { byType[p.type] = (byType[p.type] || 0) + 1; });
  Logger.log('응답자 유형: %s', JSON.stringify(byType));
  [1, 2, 4, 5, 7].forEach(function (n) {
    var cnt = {};
    people.forEach(function (p) { [].concat(p['q' + n]).forEach(function (v) { cnt[v] = (cnt[v] || 0) + 1; }); });
    Logger.log('%s번 집계: %s', n, JSON.stringify(cnt));
  });
  Logger.log('주관식 작성: %s명', people.filter(function (p) { return p.q10; }).length);
}
