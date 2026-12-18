/* 코디 제안. 요청을 만들고, AI의 답을 검사하고, 안 되면 기본 코디를 고른다.
   요청과 답의 형식은 docs/AI구조.md에 적어 두었다. */
(()=>{
const {products,guides,basic}=window.GAL_MATERIALS;
const limits={'3만 원까지':30000,'5만 원까지':50000,'상관없음':Infinity};

/* 예산 안에 확실히 드는 상품만 남긴다 */
const allowed=budget=>{const top=limits[budget]??Infinity;return products.filter(p=>p.kind!=='acc').filter(p=>top===Infinity||(p.max!==null&&p.max<=top))};

/* AI에게 보낼 요청. 고정 지시(prompts/outfit-prompt.md)는 중계 서버가 붙인다 */
const request=input=>{const list=allowed(input.budget),ids=list.map(p=>p.id);
  return{feature:'outfit',
    input:{usual:input.usual,when:input.when,budget:input.budget,before:input.before||[]},
    materials:{
      products:list.map(({id,name,price,text,look,after,check})=>({id,name,price,text,look,after,unconfirmed:check})),
      guides:guides.map(g=>({wear:g.wear,tips:Object.fromEntries(Object.entries(g.tips).filter(([id])=>ids.includes(id))),avoid:g.avoid}))}}};

/* 받은 답 검사. 형식이 다르거나, 목록에 없는 상품이나 가격을 말하면 쓰지 않는다 */
const check=(a,input)=>{
  if(a&&a.status==='ask')return{source:'ask'};
  const ids=allowed(input.budget).map(p=>p.id),text=(v,n)=>typeof v==='string'&&v.trim()!==''&&v.length<=n;
  if(!a||a.status!=='ok'||!Array.isArray(a.items)||a.items.length<1||a.items.length>2||new Set(a.items).size!==a.items.length||!a.items.every(i=>ids.includes(i)))throw Error('추천 상품이 맞지 않음');
  if(!text(a.title,40)||!text(a.how,300)||!text(a.why,200))throw Error('글의 형식이 맞지 않음');
  if(/\d[\d,.]*\s*(천|만)?\s*원/.test(a.title+a.how+a.why))throw Error('글에 가격이 들어 있음');
  return{source:'ai',title:a.title.trim(),items:a.items,how:a.how.trim(),why:a.why.trim()}};

/* 기본 코디: AI 없이 미리 정해 둔 문구에서 고른다 */
const fallback=input=>{
  const said=input.usual.replace(/(티|스웨트)\s*셔츠/g,'티'),g=guides.find(g=>g.find.test(said))||guides.find(g=>g.id===(basic[input.when]||'jeans'));
  const list=allowed(input.budget),mine=Object.keys(g.tips).map(id=>list.find(p=>p.id===id)).filter(Boolean);
  const wear=mine.find(p=>p.kind==='wear'),small=mine.find(p=>p.kind==='small'),pick=[wear,small].filter(Boolean).slice(0,g.one?1:2);
  return{source:'basic',title:g.title,items:pick.map(p=>p.id),how:pick.map(p=>g.tips[p.id]).join(' '),why:g.why}};

/* 화면에서 부르는 곳. 언제나 보여 줄 답을 하나 돌려준다 */
const suggest=async input=>{
  const ai=window.GAL_CONFIG?.ai;
  if(!ai?.connected||!ai.endpoint)return fallback(input);
  const stop=new AbortController(),timer=setTimeout(()=>stop.abort(),ai.timeoutMs||15000);
  try{
    const r=await fetch(ai.endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(request(input)),signal:stop.signal});
    if(!r.ok)throw Error('중계 서버 오류 '+r.status);
    return check(await r.json(),input)
  }catch(e){console.warn('코디 제안: 기본 코디를 대신 보여 줌 -',e.message);return fallback(input)}
  finally{clearTimeout(timer)}};

window.GAL_OUTFIT={suggest,request,fallback}
})();
