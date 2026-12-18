/* 옷 고르기 상담 챗봇 데이터.
   상품 이름, 가격, 생김새, 코디 기준은 ai/materials.js에 있다. 여기에는 상담에만 필요한 것을 더한다.
   check: '확인 필요'면 사실과 다를 수 있는 정보다. reason에 이유를 적었다. 확인되면 check를 지운다.
   챗봇은 check가 붙은 내용을 사실처럼 말하지 않는다. 말할 때는 "예정이에요" 또는 "매장에서 확인해 주세요"를 붙인다.
   자세한 설명: docs/상담_챗봇_데이터.md */
window.GAL_CHAT={

  /* 1. 질문 나누기. 위에서부터 찾아 처음 맞는 것을 쓴다. 아무것도 맞지 않으면 'pick'으로 본다 */
  kinds:[
    {id:'outside',name:'자료에 없는 질문',find:/어울리|어울려|코디|맞춰 입|같이 입|바래|색이 변|색 빠|물 빠|한정|신상|출시|체험|물들|어디|위치|주소|몇 시|시간|영업|문의|전화|배송|택배|온라인|주문|교환|환불|반품|포장|세탁|빨래|빨아|재고|품절|할인|쿠폰|결제|카드|체험비/,say:'아래 4번의 답 중 맞는 것을 쓴다'},
    {id:'info',name:'상품 정보 질문',find:/얼마|가격|소재|무슨 천|두께|크기|사이즈|무게|계절|여름|겨울|색|어떻게 생/,say:'상품 자료의 값을 그대로 말한다'},
    {id:'pick',name:'추천 요청',find:/추천|뭐가 좋|뭐 사|골라|선물|기념|처음|입문/,say:'되묻기를 거쳐 상품 1~3개를 고른다'}
  ],

  /* 2. 되묻기. 추천 요청인데 이 정보가 없을 때만 묻는다. 두 번까지 묻고, 그래도 모르면 if_none을 쓴다 */
  asks:[
    {id:'budget',ask:'하나에 얼마까지 괜찮으세요?',choices:['3만 원까지','5만 원까지','상관없음'],if_none:'상관없음'},
    {id:'who',ask:'직접 쓰실 건가요, 선물하실 건가요?',choices:['직접 쓸 거예요','선물할 거예요'],if_none:'직접 쓸 거예요'},
    {id:'when',ask:'주로 언제 쓰실 거예요?',choices:['출근','주말','여행'],if_none:'주말',only:'who가 직접 쓸 거예요일 때만 묻는다'}
  ],

  /* 3. 상품 태그. id는 ai/materials.js의 상품 id와 같다.
     material: 소재. 옷과 소품 9개는 docs/코디_참고자료.md 1~9번을 옮김. 셔츠와 악세사리는 사진을 보고 새로 적음. 모두 확인 필요
     first: 처음 사는 사람에게 권함 / gift: 선물로 권함 / fit: 크기를 고를 필요 / easy: 관리가 쉬운 편 / season: 입기 좋은 계절 */
  tags:{
    handkerchief:{material:'면 100%, 얇고 부드러운 천',first:true,gift:true,fit:'한 가지 크기',easy:true,season:'사계절',point:'가장 부담 없는 첫 감물 상품',check:'확인 필요',reason:'크기와 계절은 실제 상품으로 확인해야 함 (코디_참고자료 23번)'},
    bandana:{material:'면 100%, 손수건보다 조금 도톰한 천',first:true,gift:true,fit:'한 가지 크기',easy:true,season:'사계절',point:'목, 손목, 가방 어디에나 묶음',check:'확인 필요',reason:'크기와 계절은 실제 상품으로 확인해야 함 (코디_참고자료 23번)'},
    beanie:{material:'면 100% 니트',first:true,gift:true,fit:'한 가지 크기, 잘 늘어나는 니트',easy:true,season:'가을부터 이른 봄까지',point:'크기 걱정 없이 선물하기 좋음',check:'확인 필요',reason:'늘어나는 정도와 소재를 확인해야 함 (코디_참고자료 4, 21번)'},
    tote:{material:'두꺼운 면 캔버스',first:true,gift:true,fit:'가로 38cm, 세로 32cm',easy:true,season:'사계절',point:'13인치 노트북이 들어가는 매일 가방',check:'확인 필요',reason:'크기와 노트북 수납은 실제로 재 봐야 함 (코디_참고자료 22번)'},
    sweat:{material:'면 100%, 안쪽은 짧은 기모',first:false,gift:false,fit:'S, M, L, XL 남녀 공용',easy:true,season:'가을, 겨울, 봄',point:'갈 GAL의 대표 상품',check:'확인 필요',reason:'크기 구성과 품은 실제 상품으로 확인해야 함 (코디_참고자료 14, 18번)'},
    workshirt:{material:'두꺼운 면 트윌',first:false,gift:false,fit:'S, M, L, XL 남녀 공용',easy:true,season:'봄과 가을',point:'출근할 때도 입기 무난한 셔츠',check:'확인 필요',reason:'셔츠 크기 구성은 정한 적이 없어 스웨트와 같게 적음'},
    jacket:{material:'몸판은 두꺼운 면 캔버스, 깃은 면 코듀로이',first:false,gift:false,fit:'S, M, L, XL 남녀 공용',easy:false,season:'봄과 가을',point:'처음에는 빳빳하고 입을수록 부드러워짐',check:'확인 필요',reason:'착용감과 크기는 입어 봐야 함 (코디_참고자료 15, 18번)'},
    pants:{material:'두꺼운 면 캔버스, 무릎은 같은 천을 두 겹',first:false,gift:false,fit:'허리 26~36인치 남녀 공용',easy:true,season:'한여름을 뺀 세 계절',point:'무릎이 두 겹이라 튼튼함',check:'확인 필요',reason:'허리 크기 범위는 정한 적이 없음 (코디_참고자료 19번)'},
    boots:{material:'겉은 소가죽 스웨이드, 바닥은 고무',first:false,gift:false,fit:'230~285mm, 5mm 단위',easy:false,season:'한여름을 뺀 세 계절',point:'비 오는 날은 피하는 스웨이드',check:'확인 필요',reason:'크기 범위와 관리법은 만드는 곳에 확인해야 함 (코디_참고자료 20, 31번)'},
    belt:{material:'두꺼운 소가죽, 황동빛 버클',first:false,gift:true,fit:'허리에 맞춰 구멍으로 조절',easy:true,season:'사계절',point:'워크 팬츠에 두르는 두꺼운 가죽 벨트',check:'확인 필요',reason:'가죽인지, 길이 조절 방식은 사진만 보고 적음'},
    ring:{material:'황동빛 금속에 현무암 띠',first:false,gift:true,fit:'호수별로 준비',easy:true,season:'사계절',point:'제주 현무암을 두른 반지',check:'확인 필요',reason:'실제 현무암인지, 호수 구성은 정하지 않음'},
    necklace:{material:'면 끈에 금속 감꼭지 장식',first:true,gift:true,fit:'끈 길이 조절',easy:true,season:'사계절',point:'풋감 꼭지 모양을 본뜬 장식',check:'확인 필요',reason:'끈 길이 조절과 장식 재료는 사진만 보고 적음'},
    bracelet:{material:'말총과 면실을 땋음',first:true,gift:true,fit:'한 가지 크기',easy:false,season:'사계절',point:'제주 말총 공예에서 온 팔찌',check:'확인 필요',reason:'실제 말총을 쓰는지 확인해야 함. 아니면 이름과 설명을 함께 고침'},
    keyring:{material:'면 끈 매듭',first:true,gift:true,fit:'한 가지 크기',easy:true,season:'사계절',point:'가장 값이 낮은 상품',check:'확인 필요',reason:'해녀 그물 매듭을 실제로 본떴는지 확인해야 함'},
    pin:{material:'소라 껍데기 단추와 금속 핀',first:true,gift:true,fit:'한 가지 크기',easy:true,season:'사계절',point:'자켓 깃에 꽂는 핀 세 개 한 벌',check:'확인 필요',reason:'실제 소라 껍데기를 쓰는지 확인해야 함'}
  },

  /* 4. 자료에 없는 질문의 답. find가 맞으면 say를 그대로 보여 주고 go 화면으로 안내한다.
     아직 정하지 않은 것은 "준비 중"이라고만 답한다. 다른 가게나 인터넷의 정보로 채우지 않는다 */
  answers:[
    {id:'where',find:/어디|위치|주소|오시는/,say:'갈 하우스의 자세한 위치는 준비 중이에요. 정해지면 방문 예약 화면에 알려 드릴게요.',go:'visit'},
    {id:'hours',find:/몇 시|시간|영업|여는|닫는|휴무/,say:'여는 시간은 정하고 있어요. 방문 예약 화면에서 가는 날을 먼저 골라 두실 수 있어요.',go:'visit'},
    {id:'contact',find:/문의|전화|연락|카톡|인스타/,say:'문의 창구는 준비 중이에요.',go:null},
    {id:'online',find:/배송|택배|온라인|주문|인터넷으로 사/,say:'옷과 소품은 갈 하우스 매장에서만 팔 예정이에요. 웹사이트에서는 미리 구경하실 수 있어요.',go:'shop',check:'확인 필요',reason:'매장에서만 판다는 것은 정해지지 않음 (코디_참고자료 32번)'},
    {id:'size',note:'상품 이름 없이 크기만 물을 때 쓴다. 상품을 말하면 3번 태그의 fit에 "예정"을 붙여 답한다',find:/사이즈|크기|치수|몇 호|발 크기/,say:'크기는 예정이에요. 매장에서 직접 입어 보고 골라 주세요.',go:'house',check:'확인 필요',reason:'크기 구성이 모두 정해지지 않음. 3번 태그의 fit를 말할 때도 "예정"을 붙임'},
    {id:'refund',find:/교환|환불|반품/,say:'교환과 환불 방법은 준비 중이에요. 사실 때 매장에서 확인해 주세요.',go:null},
    {id:'wrap',find:/포장|선물 상자|쇼핑백/,say:'선물 포장은 준비 중이에요.',go:null,check:'확인 필요',reason:'포장을 할지 정하지 않음. 정해지면 문장을 바꿈'},
    {id:'wash',find:/세탁|빨래|빨아|세제|건조/,say:'관리법은 확정되는 대로 알려 드릴게요. 처음에는 색이 다른 옷에 묻을 수 있어 따로 보관해 주세요.',go:'year',check:'확인 필요',reason:'색이 묻는지와 관리법은 염색하는 분께 확인해야 함 (코디_참고자료 28~31번)'},
    {id:'stock',find:/재고|품절|남아 있/,say:'재고는 매장에서 확인해 주세요.',go:'house'},
    {id:'sale',find:/할인|쿠폰|세일|적립/,say:'할인은 아직 없어요.',go:null,check:'확인 필요',reason:'할인이나 멤버십 혜택을 정하지 않음 (기획서 수선·재염색 멤버십)'},
    {id:'pay',find:/결제|카드|현금|페이/,say:'결제 방법은 준비 중이에요.',go:null},
    {id:'dye',find:/체험|물들|염색해/,say:'감물염색 체험으로 손수건이나 토트백을 물들여 가져가실 수 있어요. 체험비와 걸리는 시간은 준비되는 대로 알려 드릴게요.',go:'visit',check:'확인 필요',reason:'체험 상품이 손수건과 토트백 두 가지인지 확정되지 않음'},
    {id:'color',find:/바래|색이 변|색 빠|물 빠/,say:'옷과 입는 습관을 고르면 1년 뒤 예상 모습을 보여 드려요.',go:'year'},
    {id:'season',find:/한정|신상|새로 나|출시/,say:'계절마다 한 가지 색을 새로 걸 예정이에요. 출시 알림을 켜 두시면 알려 드릴게요.',go:'season'},
    {id:'outfit',find:/어울리|어울려|코디|맞춰 입|같이 입/,say:'평소 입는 옷에 맞춘 코디는 ‘내 옷에 맞춰 코디 받기’에서 볼 수 있어요. 입는 옷을 적으면 어울리는 상품과 입는 법을 알려 드려요.',go:'outfit'}
  ],

  /* 5. 정해 둔 답 */
  fixed:{
    hello:'옷과 소품 고르는 걸 도와드려요. 예산이나 쓰실 곳을 말씀해 주세요.',
    unknown:'그건 아직 답해 드리기 어려워요. 옷과 소품을 고르는 건 도와드릴 수 있어요.',
    wrong:'추천을 만들지 못했어요. 대신 5만 원 이하 소품을 보여 드릴게요.',
    others:'갈 GAL 상품에 대해서만 말씀드릴 수 있어요.'
  },

  /* 6. 지키는 규칙. 시스템 프롬프트에 그대로 넣는다 */
  rules:[
    '상품 이름과 가격은 ai/materials.js의 값만 쓴다. 바꾸거나 반올림하지 않는다',
    '추천은 1~3개. 예산을 넘는 상품은 추천하지 않는다',
    'check가 붙은 내용은 "예정이에요"를 붙이거나 "매장에서 확인해 주세요"로 답한다',
    '다른 가게, 다른 브랜드, 인터넷에서 본 정보를 말하지 않는다',
    '설문 숫자와 사람 이름(페르소나)은 손님에게 말하지 않는다',
    '사진은 AI로 만든 이미지다. 실제 상품 사진이라고 말하지 않는다',
    '예약이나 주문이 된 것처럼 말하지 않는다',
    '말투는 짧고 담백하게. 사투리, 이모지, 과장된 칭찬은 쓰지 않는다'
  ]
};
