/* 로그인 없이 쓰기와 로그인하고 쓰기, 내 기록
   - 로그인은 내 컴퓨터의 테스트 서버(test-server/server.ps1)가 있을 때만 된다. 공개 홈페이지에서는 숨긴다.
   - 로그인 없이 쓰면 서버에 아무 기록도 보내지 않는다.
   - 로그인하고 쓰면 1년 뒤 결과, 찜, 추천받은 기록만 서버의 JSON 파일에 저장한다.
     대화 내용, 직접 쓴 글, 가격과 상품 이름은 저장하지 않는다. 가격과 이름은 볼 때마다 ai/materials.js에서 읽는다. */
(()=>{
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const item=id=>window.GAL_MATERIALS.products.find(p=>p.id===id);
const KIND={year:'내 옷의 1년 뒤',like:'찜',pick:'추천받은 기록'},FROM={outfit:'코디 제안',chat:'옷 고르기 상담'};
const ERR={username:'아이디는 영어 소문자와 숫자로 4~20자예요.',password:'비밀번호는 8자 이상이에요.',taken:'이미 쓰는 아이디예요. 다른 아이디를 써 주세요.',wrong:'아이디나 비밀번호가 맞지 않아요.',wait:'여러 번 틀려서 1분 동안 로그인할 수 없어요.',login:'로그인이 풀렸어요. 다시 로그인해 주세요.'};
let ready=false,user=null,list=[],tab='all',open='',sure='',back=null;

const api=async(path,method='GET',body)=>{
  const r=await fetch('/api/'+path,{method,credentials:'same-origin',headers:body?{'Content-Type':'application/json'}:{},body:body&&JSON.stringify(body)});
  let j={};try{j=await r.json()}catch{}return{status:r.status,...j}};
const day=s=>{const d=new Date(s);return isNaN(d)?'':d.toLocaleDateString('ko-KR',{month:'long',day:'numeric'})+' '+d.toLocaleTimeString('ko-KR',{hour:'numeric',minute:'2-digit'})};

/* 처음 고르기와 로그인 창 */
document.body.insertAdjacentHTML('beforeend',`<dialog id="acct" aria-labelledby="accttitle">
  <div data-step="choose"><h2 id="accttitle">어떻게 쓸까요?</h2>
    <div class="acctpick"><button type="button" data-acct="guest"><b>로그인 없이 쓰기</b><span>기록을 남기지 않아요. 바로 둘러볼 수 있어요.</span></button>
      <button type="button" data-acct="login"><b>로그인하고 쓰기</b><span>1년 뒤 결과, 찜, 추천받은 상품을 저장해 두고 다시 볼 수 있어요.</span></button></div></div>
  <form data-step="login" novalidate hidden><h2 id="accttitle2">로그인</h2>
    <div class="accttab" role="group" aria-label="로그인 또는 가입"><button type="button" data-tab="login" aria-pressed="true">로그인</button><button type="button" data-tab="signup" aria-pressed="false">처음이라면 가입</button></div>
    <label class="q" for="acctid">아이디</label><input id="acctid" autocomplete="username" autocapitalize="off" spellcheck="false" maxlength="20" aria-describedby="acctrule">
    <label class="q" for="acctpw">비밀번호</label><input id="acctpw" type="password" autocomplete="current-password" maxlength="64" aria-describedby="acctrule">
    <p class="small dim" id="acctrule">아이디는 영어 소문자와 숫자 4~20자, 비밀번호는 8자 이상이에요. 아이디와 비밀번호 말고는 받지 않고, 비밀번호는 되돌릴 수 없게 바꿔서 저장해요.</p>
    <p class="err" id="accterr" role="alert"></p>
    <div class="go"><button class="btn" id="acctgo">로그인</button><button class="btn line" type="button" data-acct="guest">로그인 없이 쓰기</button></div></form>
</dialog>`);
const box=$('acct'),form=box.querySelector('form');
let mode='login';
const setTab=m=>{mode=m;box.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tab===m));
  form.querySelector('h2').textContent=m==='login'?'로그인':'가입';$('acctgo').textContent=m==='login'?'로그인':'가입하고 시작하기';
  $('acctpw').autocomplete=m==='login'?'current-password':'new-password';$('accterr').textContent=''};
const show=(step,msg)=>{back=document.activeElement;box.querySelector('[data-step="choose"]').hidden=step!=='choose';form.hidden=step!=='login';
  box.setAttribute('aria-labelledby',step==='choose'?'accttitle':'accttitle2');
  if(step==='login'){setTab('login');if(msg)$('accterr').textContent=msg}
  if(!box.open)box.showModal();(step==='choose'?box.querySelector('[data-acct]'):$('acctid')).focus()};
const hide=()=>{box.close()};
box.addEventListener('close',()=>{if(!user)sessionStorage.setItem('gal-mode','guest');paint();(back&&back!==document.body?back:document.querySelector('nav a'))?.focus?.()});
box.addEventListener('click',e=>{const b=e.target.closest('[data-acct],[data-tab]');if(!b)return;
  if(b.dataset.tab)return setTab(b.dataset.tab);
  if(b.dataset.acct==='guest'){sessionStorage.setItem('gal-mode','guest');hide()}else show('login')});
form.addEventListener('submit',async e=>{e.preventDefault();const username=$('acctid').value.trim(),password=$('acctpw').value;
  if(!/^[a-z0-9]{4,20}$/.test(username)){$('accterr').textContent=ERR.username;$('acctid').focus();return}
  if(password.length<8){$('accterr').textContent=ERR.password;$('acctpw').focus();return}
  $('acctgo').disabled=true;let r;try{r=await api(mode,'POST',{username,password})}catch{r={error:'server'}}$('acctgo').disabled=false;
  if(!r.user){$('accterr').textContent=ERR[r.error]||'테스트 서버에 닿지 않았어요. 잠시 뒤 다시 해 주세요.';return}
  user=r.user;$('acctpw').value='';sessionStorage.removeItem('gal-mode');await load();hide()});

/* 기록 불러오기와 저장 */
const load=async()=>{let r;try{r=await api('records')}catch{r={}}if(r.status===401){user=null;list=[]}else list=r.records||[];paint()};
const save=async(type,data)=>{if(!user)return; /* 로그인 없이 쓰면 아무것도 보내지 않는다 */
  let r;try{r=await api('records','POST',{type,data})}catch{return}
  if(r.status===401){user=null;list=[];paint();return}
  if(type==='like'&&r.liked===false)list=list.filter(x=>x.id!==r.id);else if(r.record)list.unshift(r.record);
  paint();return r};

/* 찜 버튼: 상품 카드마다 붙어 있다 */
const liked=id=>list.find(x=>x.type==='like'&&x.data.product===id);
const likes=()=>document.querySelectorAll('[data-like]').forEach(b=>{const on=!!(user&&liked(b.dataset.like));const t=on?'찜했어요':'찜하기';if(b.textContent!==t){b.setAttribute('aria-pressed',on);b.textContent=t}});  /* 바뀔 때만 고친다. 고칠 때마다 감시가 다시 불려 멈추지 않게 */
document.addEventListener('click',e=>{const b=e.target.closest('[data-like]');if(!b)return;
  if(!user){show('login','찜은 로그인하고 쓰면 저장돼요. 로그인 없이 쓰는 동안에는 남지 않아요.');return}
  save('like',{product:b.dataset.like})});
new MutationObserver(likes).observe(document.querySelector('main'),{childList:true,subtree:true});

/* 내 기록 화면 */
const title=r=>r.type==='year'?`${item(r.data.item)?.name||'옷'}의 1년 뒤`:r.type==='like'?item(r.data.product)?.name||'없어진 상품':`${FROM[r.data.from]}에서 받은 추천`;
const sub=r=>r.type==='year'?`“${r.data.title}”`:r.type==='like'?item(r.data.product)?.price||'':r.data.items.map(i=>item(i)?.name).filter(Boolean).join(', ');
const mini=ids=>`<ul class="recitems">${ids.map(item).filter(Boolean).map(p=>`<li><b>${esc(p.name)}</b><span>${esc(p.price)}</span></li>`).join('')}</ul>`;
const detail=r=>{const d=r.data;
  if(r.type==='year')return`<div class="recyear"><img src="images/aging-${esc(d.item)}.jpg" alt="${esc(item(d.item)?.name)}의 새 옷부터 많이 바랜 모습까지 네 단계"><dl><div><dt>옷</dt><dd>${esc(item(d.item)?.name)}</dd></div><div><dt>입는 습관</dt><dd>${esc(d.wear)} 입고 ${esc(d.wash)} 빨아요. ${esc(d.work)}.</dd></div><div><dt>결과</dt><dd>${esc(d.speed)}</dd></div><div><dt>그때 받은 문구</dt><dd>${esc(d.title)}</dd></div></dl></div><a class="txt" href="#year">같은 옷으로 다시 보기</a>`;
  if(r.type==='like')return`${mini([d.product])}<p>${esc(item(d.product)?.text)}</p><a class="txt" href="#house">매장에서 입어 보기</a>`;
  return`<dl><div><dt>받은 곳</dt><dd>${FROM[d.from]}</dd></div><div><dt>고른 조건</dt><dd>${esc(d.cond||'조건 없음')}</dd></div>${d.text?`<div><dt>받은 문구</dt><dd>${esc(d.text)}</dd></div>`:''}</dl>${mini(d.items)}<p class="small dim">가격은 지금 기준이에요.</p>`};
const paint=()=>{document.body.classList.toggle('acct',ready);likes();const el=$('records');if(!el)return;
  if(!ready){el.innerHTML='<h2>내 기록</h2><p class="lead">로그인하고 기록을 남기는 기능은 준비 중이에요.</p>';return}
  if(!user){el.innerHTML='<h2>내 기록</h2><p class="lead">로그인 없이 쓰는 중이에요. 기록은 어디에도 남지 않아요.</p><p>로그인하면 1년 뒤 결과, 찜, 추천받은 상품을 저장해 두고 다시 볼 수 있어요.</p><div class="go"><button class="btn" type="button" data-open="login">로그인하고 쓰기</button></div>';return}
  const count=k=>list.filter(r=>k==='all'||r.type===k).length,rows=list.filter(r=>tab==='all'||r.type===tab);
  el.innerHTML=`<div class="rechead"><h2>내 기록</h2><p><b>${esc(user.username)}</b>로 로그인했어요. <button class="txt" type="button" data-out>로그아웃</button></p></div>
   <div class="filter" role="group" aria-label="기록 종류">${['all','year','like','pick'].map(k=>`<button type="button" data-rtab="${k}" aria-pressed="${tab===k}">${k==='all'?'전체':KIND[k]} ${count(k)}</button>`).join('')}</div>
   ${rows.length?`<ul class="reclist">${rows.map(r=>`<li><button type="button" class="rechd" data-rec="${r.id}" aria-expanded="${open===r.id}"><small>${KIND[r.type]} · ${day(r.createdAt)}</small><b>${esc(title(r))}</b><span>${esc(sub(r))}</span></button>
     ${open===r.id?`<div class="recbody">${detail(r)}<div class="go"><button class="btn line" type="button" data-del="${r.id}">${sure===r.id?'정말 지우기':'이 기록 지우기'}</button></div>${sure===r.id?'<p class="small" role="status">지운 기록은 되돌릴 수 없어요. 한 번 더 누르면 지워요.</p>':''}</div>`:''}</li>`).join('')}</ul>`
   :`<p class="recnone">${tab==='all'?'아직 남긴 기록이 없어요. 1년 뒤 미리보기나 코디 제안, 상담을 써 보거나 상품을 찜해 보세요.':`${KIND[tab]}이 아직 없어요.`}</p>`}`};
document.addEventListener('click',async e=>{const t=e.target.closest('[data-open],[data-out],[data-rtab],[data-rec],[data-del]');if(!t||!$('records')?.contains(t))return;
  if(t.dataset.open)return show('login');
  if(t.hasAttribute('data-out')){try{await api('logout','POST',{})}catch{}user=null;list=[];sessionStorage.setItem('gal-mode','guest');paint();$('records').querySelector('button')?.focus();return}
  if(t.dataset.rtab){tab=t.dataset.rtab;open=sure='';paint();$('records').querySelector(`[data-rtab="${tab}"]`).focus();return}
  if(t.dataset.rec){open=open===t.dataset.rec?'':t.dataset.rec;sure='';paint();$('records').querySelector(`[data-rec="${t.dataset.rec}"]`).focus();return}
  if(t.dataset.del){const id=t.dataset.del;if(sure!==id){sure=id;paint();$('records').querySelector(`[data-del="${id}"]`).focus();return}
    let r;try{r=await api('records/'+id,'DELETE')}catch{r={}}
    if(r.ok||r.status===404){list=list.filter(x=>x.id!==id);open=sure=''}paint();$('records').querySelector('[data-rtab]')?.focus()}});

window.GAL_ACCOUNT={save,get user(){return user}};

/* 시작: 테스트 서버가 있으면 로그인 상태를 묻고, 처음이면 고르는 창을 띄운다 */
(async()=>{let r;try{r=await api('me')}catch{r={status:0}}
  ready=r.status===200||r.status===401;if(r.user){user=r.user;await load()}
  paint();if(ready&&!user&&sessionStorage.getItem('gal-mode')!=='guest')show('choose')})();
})();
