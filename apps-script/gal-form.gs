/**
 * 제주 로컬 의류 인식 설문 (docs/설문지.md, 갈 GAL 기획서 기반)을 구글 폼으로 만드는 Apps Script
 *
 * 사용법
 *  1. https://script.google.com 에서 [새 프로젝트]를 만듭니다.
 *  2. Code.gs 의 내용을 모두 지우고 이 파일 전체를 붙여넣은 뒤 저장합니다(Ctrl+S).
 *  3. 위쪽 함수 선택 칸에서 createGalForm 을 고르고 [실행]을 누릅니다.
 *  4. 처음 실행할 때 나오는 권한 요청(구글 폼 만들기)을 본인 계정으로 허용합니다.
 *     "Google에서 확인하지 않은 앱" 화면이 나오면 [고급] → [(프로젝트 이름)(으)로 이동]을 누르면 됩니다.
 *  5. [실행 로그]에 나온 '응답 주소'를 공유하고, '편집 주소'로 폼을 손볼 수 있습니다.
 *     만든 폼은 내 구글 드라이브에도 저장됩니다.
 */

var GAL_SURVEY = {
  title: '제주 로컬 의류 인식 설문',
  description:
    '안녕하세요. 제주에서 만드는 데일리웨어 브랜드를 준비하며, 옷을 고르는 기준과 여행지 의류에 대한 생각을 알아보고 있습니다.\n' +
    '정답은 없으니 평소 생각대로 편하게 답해 주세요. (소요 시간: 약 3분)',
  confirmation: '설문에 참여해 주셔서 감사합니다.',
  sections: [
    {
      title: 'Ⅰ. 기본 정보',
      questions: [
        { type: 'single', title: '1. 연령대를 선택해 주세요.',
          choices: ['10대', '20대', '30대', '40대', '50대 이상'] },
        { type: 'single', title: '2. 제주와는 어떤 관계이신가요?', help: '1개 선택',
          choices: ['제주에 살고 있다', '최근 1년 안에 제주를 여행했다', '1년보다 전에 제주를 여행했다', '아직 제주에 가 본 적이 없다'] }
      ]
    },
    {
      title: 'Ⅱ. 옷을 고르는 기준',
      questions: [
        { type: 'multi', max: 2, title: '3. 옷을 살 때 가장 중요하게 보는 것은 무엇인가요?', help: '최대 2개 선택',
          choices: ['디자인·스타일', '가격', '소재와 품질', '오래 입을 수 있는 튼튼함', '입었을 때의 편안함', '브랜드가 가진 이야기나 가치'],
          other: true },
        { type: 'single', title: '4. 빈티지·워크웨어 스타일(낡은 듯한 색감, 작업복에서 온 디자인)에 얼마나 관심이 있나요?',
          choices: ['매우 관심 있다', '관심 있는 편이다', '보통이다', '관심 없는 편이다', '전혀 관심 없다'] },
        { type: 'single', title: '5. 햇빛과 세탁에 따라 색이 점점 옅어지는 옷에 대해 어떻게 생각하시나요?', help: '1개 선택',
          choices: ['시간이 지날수록 멋이 생겨 좋다', '크게 상관없다', '새 옷 같은 색이 유지되는 편이 좋다', '잘 모르겠다'] }
      ]
    },
    {
      title: 'Ⅲ. 여행지 의류 경험',
      questions: [
        { type: 'single', title: '6. 여행지에서 산 옷이나 기념품을 여행 후에 얼마나 쓰셨나요?', help: '1개 선택',
          choices: ['자주 입거나 쓴다', '가끔 입거나 쓴다', '거의 입거나 쓰지 않는다', '여행지에서 옷이나 기념품을 산 적이 없다'] },
        { type: 'single', title: '7. 제주에서 만든 스웨트셔츠 한 벌을 산다면, 얼마까지 낼 수 있나요?', help: '1개 선택',
          choices: ['3만 원 미만', '3만 원 이상 ~ 5만 원 미만', '5만 원 이상 ~ 8만 원 미만', '8만 원 이상 ~ 12만 원 미만',
                    '12만 원 이상', '가격과 관계없이 사지 않을 것 같다'] }
      ]
    },
    {
      title: 'Ⅳ. 매장과 재방문',
      questions: [
        { type: 'multi', max: 2, title: '8. 제주의 의류 매장에서 해 보고 싶은 경험이 있다면 골라 주세요.', help: '최대 2개 선택',
          choices: ['천연 염색(감물염색) 체험', '바지 밑단 줄이기 등 현장 수선', '다른 손님이 오래 입은 옷 구경하기',
                    '지역 농장·카페와 함께 만든 소품 구경하기', '옷만 둘러보고 사는 것으로 충분하다'], other: true },
        { type: 'multi', max: 2, title: '9. 한 번 산 브랜드의 매장을 다시 찾게 된다면 어떤 이유일 것 같나요?', help: '최대 2개 선택',
          choices: ['구매한 옷의 무료 수선·재염색', '계절 한정 신제품', '내가 입은 옷 사진이 매장에 전시되는 것',
                    '염색 체험을 다시 하고 싶어서', '제주에 다시 갈 일이 있어서', '다시 찾을 이유가 특별히 없다'], other: true }
      ]
    },
    {
      title: 'Ⅴ. 자유 의견',
      questions: [
        { type: 'text', required: false, title: '10. 제주에서 만든 옷이나 이런 브랜드에 대해 떠오르는 생각을 자유롭게 적어 주세요.' }
      ]
    }
  ]
};

// ────────────────────────────────────────────────
// 실행 함수
// ────────────────────────────────────────────────
function createGalForm() { return buildForm_(GAL_SURVEY); }

// ────────────────────────────────────────────────
// 폼 만들기 (공통)
// ────────────────────────────────────────────────
function buildForm_(survey) {
  var form = FormApp.create(survey.title);
  form.setDescription(survey.description)
      .setConfirmationMessage(survey.confirmation)
      .setProgressBar(true)            // 맨 위 진행 바
      .setCollectEmail(false)          // 익명 응답
      .setAllowResponseEdits(false)
      .setShowLinkToRespondAgain(false);

  survey.sections.forEach(function (section, i) {
    // 섹션마다 새 페이지로 넘어가도록 (첫 섹션은 첫 페이지 머리말)
    if (i === 0) {
      form.addSectionHeaderItem().setTitle(section.title);
    } else {
      form.addPageBreakItem().setTitle(section.title);
    }
    section.questions.forEach(function (q) { addQuestion_(form, q); });
  });

  Logger.log('✅ "%s" 폼을 만들었습니다.', survey.title);
  Logger.log('   응답 주소(공유용): %s', form.getPublishedUrl());
  Logger.log('   편집 주소(수정용): %s', form.getEditUrl());
  return form;
}

function addQuestion_(form, q) {
  var required = q.required !== false;   // 지정하지 않으면 필수
  var item;

  if (q.type === 'single') {
    item = form.addMultipleChoiceItem().setChoiceValues(q.choices);
    if (q.other) item.showOtherOption(true);   // '기타' + 직접 입력
  } else if (q.type === 'multi') {
    item = form.addCheckboxItem().setChoiceValues(q.choices);
    if (q.other) item.showOtherOption(true);
    if (q.max) {
      item.setValidation(
        FormApp.createCheckboxValidation()
          .setHelpText('최대 ' + q.max + '개까지 고를 수 있어요.')
          .requireSelectAtMost(q.max)
          .build()
      );
    }
  } else if (q.type === 'text') {
    item = form.addParagraphTextItem();
  } else {
    throw new Error('알 수 없는 문항 형식: ' + q.type);
  }

  item.setTitle(q.title).setRequired(required);
  if (q.help) item.setHelpText(q.help);
  return item;
}
