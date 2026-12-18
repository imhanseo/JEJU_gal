/* 옷 고르기 상담 챗봇. 흐름: 인사 → 질문 받기(버튼이나 글) → 저장된 정보로 답하기.
   AI 연결이 있으면 AI에게 묻고(prompts/system-prompt.md), 답이 없거나 형식이 틀리면 같은 흐름의 규칙 대화로 답한다.
   어느 쪽이든 되묻지 않고, 데이터에 없으면 "저장된 정보에는 없어요."라고 답한다.
   데이터: data/chat.js, ai/materials.js */
{
const C=window.GAL_CHAT,{products}=window.GAL_MATERIALS,$=i=>document.getElementById(i);
const box=$('chat'),log=$('chatlog'),form=$('chatform'),input=$('chatin'),opener=$('chatopen'),note=$('chatmode');
const NONE='저장된 정보에는 없어요.',SURE='아직 확정 전이라 예정이에요.';
const GO={visit:'방문 예약 화면 열기',house:'갈 하우스 보기',shop:'옷과 소품 보기',year:'내 옷의 1년 뒤 보기',season:'계절 한정 보기',outfit:'내 옷에 맞춰 코디 받기'};
const START=['3만 원 이하 추천','5만 원 이하 추천','선물 추천','처음 사기 좋은 것','매장 여는 시간','계절 한정'];
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const won=n=>n.toLocaleString('ko-KR')+'원';
const cut=([f,[W,H],[x,y,w,h]])=>`background-image:url(images/${f}.jpg);background-size:${W/w*100}% ${H/h*100}%;background-position:${x/(W-w)*100}% ${y/(H-h)*100}%`;
const eun=w=>w+((w.charCodeAt(w.length-1)-44032)%28?'은':'는');
const ieyo=w=>w+((w.charCodeAt(w.length-1)-44032)%28?'이에요':'예요');
const byId=id=>products.find(p=>p.id===id);

/* 상품을 부르는 말. 파는 상품이 아닌 것은 none에 둔다 */
const calls={handkerchief:/손수건/,bandana:/반다나|스카프/,beanie:/비니|모자/,tote:/토트|가방|에코백/,sweat:/스웨트/,workshirt:/셔츠/,jacket:/자켓|재킷|아우터|점퍼/,pants:/팬츠|바지/,boots:/부츠|신발/,belt:/벨트/,ring:/반지/,necklace:/목걸이/,bracelet:/팔찌/,keyring:/키링|열쇠/,pin:/핀|브로치/};
const none=/후드|맨투맨|오버올|티셔츠|청바지|코트|양말/;
const groups={small:/소품/,acc:/악세사리|액세서리|장신구/,wear:/옷(?!과)|입을/};
const findItems=q=>products.filter(p=>calls[p.id].test(q));
const budget=q=>{if(/상관없|상관 없|얼마든/.test(q))return null;let m=q.match(/(\d+(?:\.\d+)?)\s*만/);if(m)return parseFloat(m[1])*10000;if(/(^|[^\d가-힣])만\s*원/.test(q))return 10000;m=q.match(/(\d{4,})\s*원/);return m?+m[1]:null};
const gift=q=>/선물|친구|부모|엄마|아빠|애인|여자친구|남자친구/.test(q);

/* 답 다음에 보여 줄 버튼. 되묻는 대신 이어서 물어볼 수 있는 것을 버튼으로 둔다 */
const next=items=>{const p=items[0];return p?[`${p.name} 소재`,`${p.name} 크기`,`${p.name} 계절`]:START.slice(0,3)};

/* ── 규칙 대화: AI가 없을 때. 답은 {status, text, items, go} ── */
const info=(q,items)=>{
  const ask=/소재|무슨 천|두께|재질/.test(q)?'material':/크기|사이즈|치수|호수|길이/.test(q)?'fit':/계절|여름|겨울|봄|가을/.test(q)?'season':/색|생김|모양|어떻게 생/.test(q)?'look':'price';
  /* 가격도 상품 이름만도 아닌 것을 물으면(예: 노트북이 들어가요?) 저장된 정보에 없다고 답한다 */
  const rest=q.replace(/[?.!,]/g,' ').split(/\s+/).filter(w=>w&&!items.some(p=>calls[p.id].test(w))&&!/^(얼마|가격|값|있어|있나|보여|줘|알려|궁금|뭐|어때|감물|캔버스|현무암|블랙|페이드|네이비|더블니|페인터|스웨이드|워크|해녀|매듭|소라|단추|말총|감꼭지|작업|\d)/.test(w));
  if(ask==='price'&&rest.length)return{status:'none',text:NONE,items:items.slice(0,1).map(p=>p.id),go:null};
  const list=items.slice(0,3),lines=list.map(p=>{const t=C.tags[p.id];
    return ask==='price'?`${eun(p.name)} ${p.price}이에요.`:ask==='look'?`${p.name} 생김새: ${p.look||p.text}.`:`${p.name} ${{material:'소재',fit:'크기',season:'입기 좋은 계절'}[ask]}: ${t[ask]}.`});
  const unsure=['material','fit','season'].includes(ask)&&list.some(p=>C.tags[p.id].check);
  return{status:'ok',text:lines.join(' ')+(unsure?' '+SURE:''),items:list.map(p=>p.id),go:null}};

const pick=q=>{
  const b=budget(q),g=gift(q),it=findItems(q),grp=Object.keys(groups).find(k=>groups[k].test(q));
  let list=products.filter(p=>b===null||p.max<=b);const within=list.length;
  if(it.length)list=list.filter(p=>it.includes(p));else if(grp)list=list.filter(p=>p.kind===grp);
  if(g)list=list.filter(p=>C.tags[p.id].gift);
  const cond=[b===null?'':`${won(b)} 안에서`,g?'선물용으로':''].filter(Boolean).join(', ')||'조건 없이';
  if(!list.length){
    const why=!within?`가장 낮은 상품이 ${won(Math.min(...products.map(p=>p.max)))}이에요.`:it.length?it.map(p=>`${eun(p.name)} ${p.price}이에요.`).join(' '):`${cond} 고를 수 있는 상품이 없어요.`;
    return{status:'none',text:`${NONE} ${why}`,items:it.slice(0,3).map(p=>p.id),go:null}}
  const score=p=>{const t=C.tags[p.id];return(g?t.gift*2:t.first*2)+t.easy+(p.kind!=='acc')};
  const top=list.sort((a,c)=>score(c)-score(a)||a.max-c.max).slice(0,3);
  const t0=C.tags[top[0].id],reason=g?'크기 걱정이 적어 선물하기 좋아요':t0.first?'처음 사기에 부담이 적어요':'갈 GAL의 대표 상품이에요';
  return{status:'ok',text:`${/계획|일정|목록|짜 ?줘|동선/.test(q)?'살 목록은 짜 드리지 않고, 상품만 알려 드려요. ':''}${cond} 고르면 ${ieyo(top.map(p=>p.name).join(', '))}. ${top.length>1?'모두 ':''}${reason}.`,items:top.map(p=>p.id),go:'outfit'}};

const rules=q=>{
  if(/^(안녕|하이|반가)/.test(q))return{status:'ok',text:C.fixed.hello,items:[],go:null};
  if(/유니클로|자라|무신사|칼하트|리바이스|다른 브랜드|다른 가게/.test(q))return{status:'others',text:C.fixed.others,items:[],go:null};
  const items=findItems(q);
  if(none.test(q)&&!items.length)return{status:'none',text:`${NONE} 지금 파는 상품은 ${products.length}가지예요.`,items:[],go:'shop'};
  const kind=(C.kinds.find(k=>k.find.test(q))||{}).id;
  if(kind==='outside'){const a=C.answers.find(x=>x.find.test(q));if(a)return{status:'ok',text:a.say,items:[],go:a.go}}
  if(kind==='info'&&items.length&&!/추천|골라|선물/.test(q))return info(q,items);
  if(kind==='pick'||budget(q)!==null||gift(q)||/파는|보여|있어요|뭐|좋은/.test(q))return pick(q);
  if(items.length)return info(q,items);
  return{status:'none',text:NONE,items:[],go:null}};

/* ── AI: 연결이 있으면 먼저 묻는다 ── */
const cfg=()=>{const a=window.GAL_CONFIG?.ai;return a?.connected&&a.chatEndpoint?a:null};
const request=q=>({feature:'chat',input:{question:q},data:{
  products:products.map(({id,name,price,text,look,after})=>({id,name,price,text,look,after})),
  tags:C.tags,answers:C.answers.map(a=>({find:a.find.source,say:a.say,go:a.go,check:a.check})),fixed:C.fixed}});
/* 받은 답 검사. 형식이 다르거나, 없는 상품, 없는 가격, 정해 둔 문장과 다른 답이면 쓰지 않는다 */
const prices=products.map(p=>p.price);
const check=a=>{
  if(!a||!['ok','none','others'].includes(a.status))throw Error('status');
  if(typeof a.text!=='string'||!a.text.trim()||a.text.length>300)throw Error('text');
  const items=Array.isArray(a.items)?a.items:[];if(items.length>3||!items.every(byId))throw Error('items');
  if(a.go!=null&&!GO[a.go])throw Error('go');
  if((a.text.match(/\d{1,3}(,\d{3})+원/g)||[]).some(x=>!prices.includes(x)))throw Error('price');
  if(/\d+\s*만\s*원대|약\s*\d/.test(a.text))throw Error('rounded price');
  if(a.status==='none'&&!a.text.trim().startsWith(NONE))throw Error('none text');
  if(a.status==='others'&&a.text.trim()!==C.fixed.others)throw Error('others text');
  return{status:a.status,text:a.text.trim(),items,go:a.go||null}};

/* ── 화면 ── */
const scroll=()=>log.scrollTop=log.scrollHeight;
const chips=list=>`<div class="chips">${list.map(t=>`<button type="button" data-say="${esc(t)}">${esc(t)}</button>`).join('')}</div>`;
const cards=ids=>ids.length?`<div class="chatcards">${ids.map(byId).map(p=>`<article>${p.pic[1]?`<figure role="img" aria-label="${esc(p.name)}" style="${cut(p.pic)}"></figure>`:`<figure><img src="images/${p.pic[0]}.jpg" alt="${esc(p.alt)}"></figure>`}<div><h4>${esc(p.name)}</h4><strong>${esc(p.price)}</strong><p>${esc(p.text)}</p></div></article>`).join('')}</div>`:'';
const bot=(html,extra='')=>{log.insertAdjacentHTML('beforeend',`<div class="msg bot"><p>${html}</p>${extra}</div>`);scroll();return log.lastElementChild};
const show=(a,source)=>{
  const go=a.go?`<div class="chips"><a class="chipgo" href="#${a.go}" data-go>${GO[a.go]}</a></div>`:'';
  bot(esc(a.text),cards(a.items)+go+chips((a.status==='ok'?next(a.items.map(byId)):START.slice(0,4)).filter(t=>t!==lastQ)));
  /* 로그인하고 쓰면 추천 결과만 내 기록에 남긴다. 질문 글은 남기지 않는다 */
  const q=lastQ,b=budget(q),pick=(C.kinds.find(k=>k.id==="pick")||{find:/^$/}).find.test(q);
  if(a.status==="ok"&&pick&&a.items.length)window.GAL_ACCOUNT?.save("pick",{from:"chat",cond:[b&&`${won(b)} 이하`,gift(q)&&"선물"].filter(Boolean).join(", ")||"조건 없음",items:a.items,text:a.text});
  note.textContent=source==='ai'?'AI가 저장된 정보로 답했어요.':cfg()?'AI 답을 받지 못해 정해 둔 규칙으로 답했어요.':'AI 연결이 없어 정해 둔 규칙으로 답해요.'};
let busy=false,lastQ='';
const answer=async q=>{
  if(/처음부터|다시 시작|초기화/.test(q)){bot('무엇이든 물어보세요. 아래 버튼으로 골라도 돼요.',chips(START));return}
  const ai=cfg();
  if(!ai){show(rules(q),'rule');return}
  busy=true;form.querySelector('button').disabled=true;
  const stop=new AbortController(),timer=setTimeout(()=>stop.abort(),ai.chatTimeoutMs||20000);
  const wait=bot('저장된 정보를 찾고 있어요<span class="dots" aria-hidden="true"></span>','<div class="chips"><button type="button" data-skip>기다리지 않고 바로 답 보기</button></div>');
  wait.querySelector('[data-skip]').onclick=()=>stop.abort();
  let a=null;
  try{const r=await fetch(ai.chatEndpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(request(q)),signal:stop.signal});
    if(!r.ok)throw Error('중계 서버 '+r.status);a=check(await r.json())}
  catch(e){console.warn('상담: 규칙 대화로 답함 -',e.message)}
  finally{clearTimeout(timer);wait.remove();busy=false;form.querySelector('button').disabled=false}
  a?show(a,'ai'):show(rules(q),'rule')};

/* 열고 닫기 */
let started=false,back=null;
const open=()=>{back=document.activeElement;box.hidden=false;opener.setAttribute('aria-expanded','true');document.body.classList.add('chatting');
  if(!started){started=true;note.textContent=cfg()?'AI가 저장된 정보로 답해요. 답이 없으면 정해 둔 규칙으로 답해요.':'AI 연결이 없어 정해 둔 규칙으로 답해요.';
    bot(`${esc(C.fixed.hello)}<br>가격과 상품은 갈 GAL에 저장된 정보로만 답해요. 아래 버튼으로 골라도 돼요.`,chips(START))}
  input.focus()};
const close=()=>{box.hidden=true;opener.setAttribute('aria-expanded','false');document.body.classList.remove('chatting');(back&&back!==document.body&&back.isConnected?back:opener).focus()};
const send=t=>{t=t.trim();if(!t||busy)return;lastQ=t;log.insertAdjacentHTML('beforeend',`<div class="msg you"><p>${esc(t)}</p></div>`);scroll();setTimeout(()=>answer(t),250)};
opener.onclick=()=>box.hidden?open():close();
$('chatx').onclick=close;
document.addEventListener('click',e=>{const o=e.target.closest('[data-chat]');if(o){e.preventDefault();open()}});
box.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
log.addEventListener('click',e=>{const b=e.target.closest('[data-say]');if(b)send(b.dataset.say);if(e.target.closest('[data-go]')&&matchMedia('(max-width:620px)').matches)close()});
form.onsubmit=e=>{e.preventDefault();send(input.value);input.value=''};
if(location.hash==='#chat'){history.replaceState(null,'',location.pathname);open()}
window.GAL_CHATBOT={rules,request,check}
}
