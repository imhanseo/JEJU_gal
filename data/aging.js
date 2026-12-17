/* 내 옷의 1년 뒤 미리보기: 질문과 결과 데이터
   설명은 docs/1년뒤_미리보기.md 에 있다.

   고르는 방법
   1. wear, wash, work 의 점수(point)를 더한다.
   2. 합계가 들어가는 speed 항목을 고른다.
   3. 예상 개월 = 보고 싶은 개월 x speed.rate
   4. kind 마다 when 조건이 모두 맞는 항목을 하나 고른다.
      month 는 [이상, 미만]이고 3번의 예상 개월과 비교한다.

   again 은 '다시 받기'를 눌렀을 때 text 와 번갈아 보여 줄 문구다.
   맞는 항목이 없으면 none 의 글을 보여 준다.

   check:'확인 필요' 는 사실과 다를 수 있는 항목이고, reason 이 그 이유다.
   표시가 없는 항목은 사실이 아니라 분위기를 전하는 문구다.
   옷 이름, 가격, 사진은 ai/materials.js 의 같은 id 에서 가져온다. */
window.GAL_AGING={
  questions:[
    {id:'item',ask:'어떤 옷이에요?',options:[{id:'sweat'},{id:'workshirt'},{id:'jacket'},{id:'pants'},{id:'boots'}]},
    {id:'wear',ask:'얼마나 자주 입어요?',options:[{id:'once',label:'일주일에 한 번',point:1},{id:'some',label:'일주일에 두세 번',point:2},{id:'daily',label:'거의 매일',point:3}],check:'확인 필요',reason:'점수 1, 2, 3은 임시로 정한 값. 세 습관의 영향이 같은지 확인하지 않음'},
    {id:'wash',ask:'얼마나 자주 빨아요?',options:[{id:'monthly',label:'한 달에 한 번',point:1},{id:'biweekly',label:'2주에 한 번',point:2},{id:'weekly',label:'매주',point:3}],check:'확인 필요',reason:'점수 1, 2, 3은 임시로 정한 값. 세 습관의 영향이 같은지 확인하지 않음'},
    {id:'work',ask:'그 옷을 입고 주로 뭘 해요?',options:[{id:'desk',label:'앉아서 일해요',point:1},{id:'walk',label:'많이 걸어요',point:2},{id:'body',label:'몸을 써서 일해요',point:3}],check:'확인 필요',reason:'점수 1, 2, 3은 임시로 정한 값. 세 습관의 영향이 같은지 확인하지 않음'}
  ],
  start:{item:'pants',wear:'some',wash:'biweekly',work:'walk'},
  notice:'예상 모습이에요. 실제 색은 다를 수 있어요.',
  none:{boots:'부츠는 다른 옷과 반대로 앞코가 짙어지고 윤이 나요. 그래서 아직 예상 모습을 만들지 못했어요.',other:'고른 조건에 맞는 예상 모습을 찾지 못했어요. 조건을 바꿔서 다시 골라 주세요.'},
  entries:[
    /* 바래는 속도 3개 */
    {id:'speed-slow',kind:'speed',when:{score:[3,4]},tags:['천천히','가끔 입음'],name:'천천히 바래는 옷',rate:0.6,text:'1년 뒤에는 보통 옷의 7개월쯤 모습이 돼요.',check:'확인 필요',reason:'바래는 속도와 점수 기준은 실제로 재 보지 않은 값'},
    {id:'speed-even',kind:'speed',when:{score:[5,7]},tags:['고르게','보통'],name:'고르게 바래는 옷',rate:1,text:'1년 뒤에는 보통 옷의 1년 모습이 돼요.',check:'확인 필요',reason:'바래는 속도와 점수 기준은 실제로 재 보지 않은 값'},
    {id:'speed-fast',kind:'speed',when:{score:[8,9]},tags:['빠르게','자주 입음'],name:'빠르게 바래는 옷',rate:1.4,text:'1년 뒤에는 보통 옷의 1년 5개월쯤 모습이 돼요.',check:'확인 필요',reason:'바래는 속도와 점수 기준은 실제로 재 보지 않은 값'},

    /* 먼저 바래는 곳 12개: 옷 4벌 x 하는 일 3가지 */
    {id:'part-sweat-desk',kind:'part',when:{item:'sweat',work:'desk'},tags:['스웨트','앉는 일','팔꿈치','소매 끝'],text:'팔꿈치와 소매 끝',check:'확인 필요',reason:'옷 모양과 움직임을 보고 짐작한 곳. 실제로 입어 본 기록이 없음'},
    {id:'part-sweat-walk',kind:'part',when:{item:'sweat',work:'walk'},tags:['스웨트','걷는 일','어깨 솔기','밑단'],text:'어깨 솔기와 밑단',check:'확인 필요',reason:'옷 모양과 움직임을 보고 짐작한 곳. 실제로 입어 본 기록이 없음'},
    {id:'part-sweat-body',kind:'part',when:{item:'sweat',work:'body'},tags:['스웨트','몸 쓰는 일','소매 끝','앞판'],text:'소매 끝과 앞판',check:'확인 필요',reason:'옷 모양과 움직임을 보고 짐작한 곳. 실제로 입어 본 기록이 없음'},
    {id:'part-workshirt-desk',kind:'part',when:{item:'workshirt',work:'desk'},tags:['셔츠','앉는 일','팔꿈치','소매 끝'],text:'팔꿈치와 소매 끝',check:'확인 필요',reason:'옷 모양과 움직임을 보고 짐작한 곳. 실제로 입어 본 기록이 없음'},
    {id:'part-workshirt-walk',kind:'part',when:{item:'workshirt',work:'walk'},tags:['셔츠','걷는 일','깃','어깨 솔기'],text:'깃과 어깨 솔기',check:'확인 필요',reason:'옷 모양과 움직임을 보고 짐작한 곳. 실제로 입어 본 기록이 없음'},
    {id:'part-workshirt-body',kind:'part',when:{item:'workshirt',work:'body'},tags:['셔츠','몸 쓰는 일','앞주머니','소매'],text:'앞주머니 끝과 소매',check:'확인 필요',reason:'옷 모양과 움직임을 보고 짐작한 곳. 실제로 입어 본 기록이 없음'},
    {id:'part-jacket-desk',kind:'part',when:{item:'jacket',work:'desk'},tags:['자켓','앉는 일','소매 끝','팔꿈치'],text:'소매 끝과 팔꿈치',check:'확인 필요',reason:'옷 모양과 움직임을 보고 짐작한 곳. 실제로 입어 본 기록이 없음'},
    {id:'part-jacket-walk',kind:'part',when:{item:'jacket',work:'walk'},tags:['자켓','걷는 일','깃','주머니 입구'],text:'깃과 주머니 입구',check:'확인 필요',reason:'옷 모양과 움직임을 보고 짐작한 곳. 실제로 입어 본 기록이 없음'},
    {id:'part-jacket-body',kind:'part',when:{item:'jacket',work:'body'},tags:['자켓','몸 쓰는 일','앞주머니','어깨'],text:'앞주머니와 어깨',check:'확인 필요',reason:'옷 모양과 움직임을 보고 짐작한 곳. 실제로 입어 본 기록이 없음'},
    {id:'part-pants-desk',kind:'part',when:{item:'pants',work:'desk'},tags:['팬츠','앉는 일','엉덩이','허벅지'],text:'엉덩이와 허벅지',check:'확인 필요',reason:'옷 모양과 움직임을 보고 짐작한 곳. 실제로 입어 본 기록이 없음'},
    {id:'part-pants-walk',kind:'part',when:{item:'pants',work:'walk'},tags:['팬츠','걷는 일','밑단','무릎'],text:'밑단과 무릎',check:'확인 필요',reason:'옷 모양과 움직임을 보고 짐작한 곳. 실제로 입어 본 기록이 없음'},
    {id:'part-pants-body',kind:'part',when:{item:'pants',work:'body'},tags:['팬츠','몸 쓰는 일','무릎','허벅지'],text:'무릎과 허벅지',check:'확인 필요',reason:'옷 모양과 움직임을 보고 짐작한 곳. 실제로 입어 본 기록이 없음'},

    /* 시간마다의 모습 13개: 새 옷 1개 + 옷 4벌 x 3단계 */
    {id:'stage-new',kind:'stage',when:{month:[0,1]},tags:['새 옷','모든 옷'],text:'아직 처음 색 그대로예요.',check:'확인 필요',reason:'첫 한 달과 첫 세탁에도 색이 그대로인지 확인하지 않음'},
    {id:'stage-sweat-early',kind:'stage',when:{item:'sweat',month:[1,5]},tags:['스웨트','초반','솔기'],text:'솔기 가장자리가 조금 밝아져요.',check:'확인 필요',reason:'이 시기에 이만큼 바래는지 실제 옷으로 확인하지 않음'},
    {id:'stage-sweat-mid',kind:'stage',when:{item:'sweat',month:[5,9]},tags:['스웨트','중반','먹색'],text:'먹색이 한 톤 옅어지고 솔기 선이 드러나요.',check:'확인 필요',reason:'이 시기에 이만큼 바래는지 실제 옷으로 확인하지 않음'},
    {id:'stage-sweat-late',kind:'stage',when:{item:'sweat',month:[9,99]},tags:['스웨트','후반','회색'],text:'솔기를 따라 먹색이 회색으로 풀려요.',check:'확인 필요',reason:'이 시기에 이만큼 바래는지 실제 옷으로 확인하지 않음'},
    {id:'stage-workshirt-early',kind:'stage',when:{item:'workshirt',month:[1,5]},tags:['셔츠','초반','주머니'],text:'주머니 모서리가 조금 밝아져요.',check:'확인 필요',reason:'감물은 햇빛을 받으면 짙어질 수 있음. 이 시기에 옅어지는지 염색하는 분께 먼저 확인'},
    {id:'stage-workshirt-mid',kind:'stage',when:{item:'workshirt',month:[5,9]},tags:['셔츠','중반','감물색'],text:'감물색이 부드러워지고 박음질 선이 또렷해져요.',check:'확인 필요',reason:'감물은 햇빛을 받으면 짙어질 수 있음. 이 시기에 옅어지는지 염색하는 분께 먼저 확인'},
    {id:'stage-workshirt-late',kind:'stage',when:{item:'workshirt',month:[9,99]},tags:['셔츠','후반','솔기','주머니'],text:'솔기와 주머니 끝이 옅어져 입은 자리가 보여요.',check:'확인 필요',reason:'감물은 햇빛을 받으면 짙어질 수 있음. 이 시기에 옅어지는지 염색하는 분께 먼저 확인'},
    {id:'stage-jacket-early',kind:'stage',when:{item:'jacket',month:[1,5]},tags:['자켓','초반','소매 끝'],text:'소매 끝의 남색이 조금 풀려요.',check:'확인 필요',reason:'이 시기에 이만큼 바래는지 실제 옷으로 확인하지 않음'},
    {id:'stage-jacket-mid',kind:'stage',when:{item:'jacket',month:[5,9]},tags:['자켓','중반','주머니'],text:'주머니 가장자리를 따라 밝은 선이 생겨요.',check:'확인 필요',reason:'이 시기에 이만큼 바래는지 실제 옷으로 확인하지 않음'},
    {id:'stage-jacket-late',kind:'stage',when:{item:'jacket',month:[9,99]},tags:['자켓','후반','남색'],text:'주머니와 소매 끝이 옅어지고 남색이 전체적으로 바래요.',check:'확인 필요',reason:'이 시기에 이만큼 바래는지 실제 옷으로 확인하지 않음'},
    {id:'stage-pants-early',kind:'stage',when:{item:'pants',month:[1,5]},tags:['팬츠','초반','주름'],text:'자주 접히는 곳에 옅은 주름이 남아요.',check:'확인 필요',reason:'이 시기에 이만큼 바래는지 실제 옷으로 확인하지 않음'},
    {id:'stage-pants-mid',kind:'stage',when:{item:'pants',month:[5,9]},tags:['팬츠','중반','무릎'],text:'무릎을 덧댄 자리가 주변보다 밝아져요.',check:'확인 필요',reason:'이 시기에 이만큼 바래는지 실제 옷으로 확인하지 않음'},
    {id:'stage-pants-late',kind:'stage',when:{item:'pants',month:[9,99]},tags:['팬츠','후반','무릎'],text:'무릎에 밝은 자국이 자리 잡아요.',check:'확인 필요',reason:'이 시기에 이만큼 바래는지 실제 옷으로 확인하지 않음'},

    /* 큰 문구 7개. 천천히+몸 쓰는 일, 빠르게+앉는 일은 점수로 나올 수 없어 없다 */
    {id:'line-slow-desk',kind:'line',when:{speed:'speed-slow',work:'desk'},tags:['천천히','앉는 일'],text:'천천히 바래도 멋은 남는다',again:'서두르지 않는 옷도 있다'},
    {id:'line-slow-walk',kind:'line',when:{speed:'speed-slow',work:'walk'},tags:['천천히','걷는 일'],text:'걸은 만큼만 옅어진다',again:'아직 걸을 길이 많이 남았다',check:'확인 필요',reason:'걷는 양만큼 옅어진다는 말은 확인하지 않은 사실처럼 읽힘'},
    {id:'line-even-desk',kind:'line',when:{speed:'speed-even',work:'desk'},tags:['고르게','앉는 일'],text:'앉은 자리에도 시간이 남는다',again:'매일의 자리가 무늬가 된다'},
    {id:'line-even-walk',kind:'line',when:{speed:'speed-even',work:'walk'},tags:['고르게','걷는 일'],text:'걸어온 길이 옷에 남는다',again:'길 위의 시간이 색이 된다'},
    {id:'line-even-body',kind:'line',when:{speed:'speed-even',work:'body'},tags:['고르게','몸 쓰는 일'],text:'손이 닿은 곳부터 색이 풀린다',again:'일한 만큼 내 옷이 된다',check:'확인 필요',reason:'손이 닿은 곳부터 바래는지 확인하지 않음'},
    {id:'line-fast-walk',kind:'line',when:{speed:'speed-fast',work:'walk'},tags:['빠르게','걷는 일'],text:'자주 입은 옷이 먼저 멋있어진다',again:'많이 입은 날들이 색으로 남는다'},
    {id:'line-fast-body',kind:'line',when:{speed:'speed-fast',work:'body'},tags:['빠르게','몸 쓰는 일'],text:'일한 자리부터 멋이 난다',again:'가장 많이 일한 옷이 가장 멋있다'},

    /* 관리 한마디 7개. 천천히+매주, 빠르게+한 달에 한 번은 점수로 나올 수 없어 없다 */
    {id:'care-slow-monthly',kind:'care',when:{speed:'speed-slow',wash:'monthly'},tags:['천천히','세탁 적음'],text:'지금처럼 입으면 처음 색이 오래가요.',again:'자주 입지 않아도 괜찮아요. 천천히 내 옷이 돼요.',check:'확인 필요',reason:'입는 횟수와 세탁이 이 옷의 색에 주는 영향을 확인하지 않음'},
    {id:'care-slow-biweekly',kind:'care',when:{speed:'speed-slow',wash:'biweekly'},tags:['천천히','세탁 보통'],text:'바랜 멋을 빨리 보고 싶다면 조금 더 자주 입어요.',again:'새 옷일 때 사진을 찍어 두고 1년 뒤에 비교해 보세요.',check:'확인 필요',reason:'입는 횟수와 세탁이 이 옷의 색에 주는 영향을 확인하지 않음'},
    {id:'care-even-monthly',kind:'care',when:{speed:'speed-even',wash:'monthly'},tags:['고르게','세탁 적음'],text:'빨래가 적어서 입은 자국이 또렷하게 남아요.',again:'가끔 사진을 찍어 두면 달라진 색을 비교할 수 있어요.',check:'확인 필요',reason:'덜 빨수록 자국이 또렷한 것은 청바지에서 흔한 이야기. 이 옷들도 그런지 확인하지 않음'},
    {id:'care-even-biweekly',kind:'care',when:{speed:'speed-even',wash:'biweekly'},tags:['고르게','세탁 보통'],text:'지금 속도가 좋다면 이대로 입어요.',again:'계절이 바뀔 때마다 사진을 찍어 비교해 보세요.',check:'확인 필요',reason:'입는 횟수와 세탁이 이 옷의 색에 주는 영향을 확인하지 않음'},
    {id:'care-even-weekly',kind:'care',when:{speed:'speed-even',wash:'weekly'},tags:['고르게','세탁 많음'],text:'색을 더 오래 두고 싶다면 2주에 한 번만 빨아요.',again:'다른 옷과 번갈아 입으면 처음 색이 더 오래가요.',check:'확인 필요',reason:'입는 횟수와 세탁이 이 옷의 색에 주는 영향을 확인하지 않음'},
    {id:'care-fast-biweekly',kind:'care',when:{speed:'speed-fast',wash:'biweekly'},tags:['빠르게','세탁 보통'],text:'천천히 바래게 하려면 세탁 횟수를 줄여요.',again:'금방 달라지니 사진으로 자주 남겨 두세요.',check:'확인 필요',reason:'입는 횟수와 세탁이 이 옷의 색에 주는 영향을 확인하지 않음'},
    {id:'care-fast-weekly',kind:'care',when:{speed:'speed-fast',wash:'weekly'},tags:['빠르게','세탁 많음'],text:'다른 옷과 번갈아 입고, 세탁은 2주에 한 번으로 줄여요.',again:'새 옷일 때 사진을 한 장 남겨 두세요. 금방 달라져요.',check:'확인 필요',reason:'입는 횟수와 세탁이 이 옷의 색에 주는 영향을 확인하지 않음'}
  ]
};
