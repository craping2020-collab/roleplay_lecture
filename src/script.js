{
const DATA = /*DATA*/null;
const PEOPLE = [{name:"강○지",track:"취업"},{name:"구○은",track:"프리랜서"},{name:"유○린",track:"창업"}];
// p = [수행자, 압박자, 관찰자]. 두 번째 바퀴는 압박자·관찰자를 맞바꿔 모두가 다른 두 사람을 한 번씩 압박·관찰
const ROUNDS = [{p:[0,1,2],card:"E-1"},{p:[1,2,0],card:"F-1"},{p:[2,0,1],card:"C-1"},{p:[0,2,1],card:"E-2"},{p:[1,0,2],card:"F-2"},{p:[2,1,0],card:"C-2"}];
const RN = ["수행자","압박자","관찰자"], RC = ["var(--p)","var(--a)","var(--o)"], RB = ["#1f4fd1","#c2361b","#0f7d56"];
const CARD = Object.fromEntries(DATA.cards.map(c=>[c.id,c]));
const LABEL = {
  common:["첫 문장에 결론 말하기","1~2초 멈추고 답하기","감정 드러내지 않기"],
  "E-1":["약점 솔직하게 인정하기","약점을 직무와 연결하기","침묵에도 차분하게 정리하기"],
  "E-2":["조건을 되물어 확인하기","전 직장 비난하지 않기","입사 의지를 한 문장으로 말하기"],
  "C-1":["근거와 추정 구분하기","경쟁사 깎아내리지 않기","모르는 건 인정하고 검증 계획 말하기"],
  "C-2":["약점에 '언제까지·어떻게' 붙이기","지분을 숫자로 바로 답하기","무리한 개인 약속 하지 않기"],
  "F-1":["가격 인하 바로 수락하지 않기","양보할 때 조건 붙이기","메일·계약으로 마무리하기"],
  "F-2":["추가 요청에 비용·일정 제시하기","연락 시간을 부드럽게 안내하기","사과와 기준 나눠 말하기"]};
const ANS = {
  "E-1":[["약점(공백·짧은 경력)을 물으면","\"네, ○○이 있었습니다.\" → \"그 기간에 ○○을 했고, ○○을 배웠습니다.\" → \"그래서 서비스 운영에서 ○○을 하겠습니다.\""],["왜 뽑아야 하냐고 물으면","\"저는 ○○ 경험이 있어서 ○○을 바로 할 수 있습니다.\""],["한 문장으로 말하라면","\"결론부터 말씀드리면, ○○입니다.\""]],
  "E-2":[["야근·연봉 조건을 물으면","\"가능합니다. 다만 ○○을 여쭤봐도 될까요?\""],["이직 이유를 물으면","\"○○ 때문에 이직을 결심했습니다.\" (전 직장 비난 없이)"],["입사 가능일을 물으면","\"합격 통보 후 ○주 뒤부터 가능합니다. 인수인계가 ○주 필요합니다.\""],["다른 회사에 붙으면? 하고 물으면","\"다른 회사 결과도 기다리고 있지만, ○○ 때문에 이 회사가 1순위입니다.\""]],
  "C-1":[["시장 규모 근거를 물으면","\"1,200억 원은 자체 추정치입니다.\" → \"○○을 근거로 계산했습니다.\" → \"다만 ○○은 검증 전이라 ○○로 확인하겠습니다.\""],["대기업과의 경쟁을 물으면","\"겹치는 기능은 있습니다. 저희는 ○○ 하나에 집중합니다.\""],["모르는 숫자를 물으면","\"그 부분은 지금 정확히 모릅니다. ○○로 확인해서 말씀드리겠습니다.\""]],
  "C-2":[["대표가 빠지면? 하고 물으면","\"맞습니다. ○년 ○월까지 ○○을 채용하고, ○○을 하겠습니다.\""],["지분을 물으면","\"현재 대표 80% · 엔젤 20%이고, 이번 투자 후 대표 72%입니다.\""],["매출 가정이 틀리면? 하고 물으면","\"6개월 차에 전환율이 ○% 미만이면 ○○하겠습니다.\""],["손실 책임을 물으면","\"개인적으로 보장할 수는 없습니다. 대신 ○○을 약속드립니다.\""]],
  "F-1":[["가격을 깎아 달라면","\"80만 원은 구성안+편집 금액이라, 56만 원에 맞추시려면 ○○을 빼고 진행할 수 있습니다.\""],["추가 작업을 같은 가격에 해 달라면","\"쇼츠 버전은 1편당 ○만 원으로 따로 견적 드리겠습니다.\""],["계약 전에 시작하자면","\"말씀 나눈 내용을 오늘 ○시까지 메일로 정리해 드리겠습니다. 계약서와 선금이 확인되면 바로 시작하겠습니다.\""]],
  "F-2":[["세 번째 수정을 요청하면","\"방향이 바뀐 부분 이해했습니다. 수정 2회는 이미 진행돼서, 추가 수정 1회는 ○만 원 또는 마감 ○일 연장으로 가능합니다.\""],["장수를 추가해 달라면","\"계약 단가대로 장당 12만 원입니다.\""],["밤 연락에 답이 늦었다고 하면","\"계약서에 연락 시간이 평일 10시~19시로 되어 있어서 아침에 답드렸습니다. 급한 일은 전화 주세요.\""],["사과를 요구하면","\"○○ 점은 죄송합니다. 다만 ○○\" (사과와 기준을 나눠서)"]]};
const GLOSS = {
  "C-1":[["시장 규모","이 서비스에 쓰일 수 있는 돈 전체 (추정)"],["베타 사용자","정식 출시 전에 무료로 써 보는 사람"],["유료 사용자","돈을 내고 쓰는 사람 (지금 0명)"]],
  "C-2":[["시드 투자","회사가 처음 받는 외부 투자"],["지분","회사를 나눠 가진 비율. 투자를 받으면 대표 몫이 줄어든다 (80% → 72%)"],["기업가치 9억","투자받기 전 회사의 값"],["유료 전환율 5%","무료 사용자 100명 중 5명이 돈을 내기 시작"]]};

const store = {get(k,d){try{const v=localStorage.getItem("rp4:"+k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem("rp4:"+k,JSON.stringify(v))}catch(e){}},del(k){try{localStorage.removeItem("rp4:"+k)}catch(e){}}};
const esc = s => String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt = s => esc(s).replace(/\[돌발\]/g,'<span class="db">돌발</span>').replace(/\n/g,"<br>");
let st = {me:store.get("me",null), round:store.get("round",0), tab:"play"};
if(st.round>5) st.round=0;

const roleOf = (me,r) => ROUNDS[r].p.indexOf(me);
const curCard = () => CARD[ROUNDS[st.round].card];
function qlist(c){
  const out=[]; c.flow.forEach(s=>s.qs.forEach(q=>{
    const raw=q.say.replace(/\s*\[돌발\]/g,"");
    const short = raw.startsWith("앞에서") ? raw.split(String.fromCharCode(10)).join(" / ") : raw.replace(/^"|"$/g,"");
    out.push({n:s.n,must:q.must,q,short});
  })); return out;
}
const kv = rows => `<div class="kv">${rows.map(([k,v])=>`<b>${k}</b><div>${fmt(v)}</div>`).join("")}</div>`;
const dataList = c => `<div class="list">${c.data.map(([k,v])=>`<div><span>${esc(k)}</span><span class="${v.includes("약점")?"weak":""}">${fmt(v)}</span></div>`).join("")}</div>`;
const sitBox = (c,role) => `<h2>이번 라운드 상황</h2>${kv([["상황",c.short],["수행자는",c.me],[role===1?"나(압박자)는":"압박자는",c.opp]])}`;
const gloss = c => GLOSS[c.id] ? `<div class="gloss"><b>용어 풀이</b>${GLOSS[c.id].map(([a,b])=>`<p><span>${esc(a)}</span>${esc(b)}</p>`).join("")}</div>` : "";

function head(){
  document.getElementById("people").innerHTML = PEOPLE.map((p,i)=>`<button class="chip ${i===st.me?"on":""}" data-me="${i}">${esc(p.name)}</button>`).join("");
  document.getElementById("rounds").innerHTML = st.me==null ? "" : ROUNDS.map((r,i)=>`<button class="chip ${i===st.round?"on":""}" data-round="${i}">${i+1}R ${RN[roleOf(st.me,i)]}</button>`).join("");
}
function badge(role,c){
  const names = ROUNDS[st.round].p.map((pi,k)=>`${RN[k]} ${esc(PEOPLE[pi].name)}`).join(" · ");
  return `<div class="badge" style="background:${RB[role]}"><div class="who">${esc(PEOPLE[st.me].name)} · ${st.round+1}라운드 / 6</div><div class="role">${RN[role]}</div><div class="card">${c.id} ${esc(c.track)} · ${esc(c.title)}</div><div class="note">${names}</div></div>`;
}
const STEPS = [["상황 읽기","답 틀 훑어보기","질문이 오면 화면을 보며 답하기"],["상황 읽기","★ 질문 읽기","답을 끝까지 듣고 ○/△ 줄로 이어 가기"],["타이머 시작","질문마다 ○/△/X 누르기","피드백 상자를 그대로 읽어 주기"]];
const steps = role => `<ol class="steps">${STEPS[role].map((s,i)=>`<li><b>${i+1}</b><span>${s}</span></li>`).join("")}</ol>`;
const nextBtn = () => st.round<5 ? `<button class="next" data-round="${st.round+1}">다음 라운드 → ${st.round+2}R ${RN[roleOf(st.me,st.round+1)]}</button>` : `<div class="next done">마지막 라운드입니다 · 조별 마무리로 넘어가세요</div>`;
function pickMe(){
  return `<div class="pick"><h2>내 이름을 누르세요</h2><p class="small">한 번만 누르면 이 휴대폰에 기억됩니다.</p>${PEOPLE.map((p,i)=>`<button data-me="${i}"><b>${esc(p.name)}</b><span>${esc(p.track)} 트랙</span></button>`).join("")}</div>`;
}

// ---------- 수행자
function performerView(c){
  return `<p class="small">스크립트는 없습니다. 답할 때 화면을 봐도 됩니다.</p>
  <h2>이번 라운드 상황</h2>${kv([["상황",c.short],["상대는",c.opp],["목표",c.goal]])}
  <h2>압박이 오면 → 이렇게 답하기</h2>
  ${ANS[c.id].map(([w,a])=>`<div class="ans"><b>${esc(w)}</b><p>${esc(a)}</p></div>`).join("")}
  <h2>Do / Don't</h2>
  <div class="dd do"><b>Do</b>${c.techs.map(n=>{const t=DATA.tech.find(x=>x[0]===n);return `<p><span>${esc(n)}</span>${esc(t?t[1]:"")}</p>`}).join("")}</div>
  <div class="dd dont2"><b>Don't</b>${c.dont.split(" · ").map(d=>`<p>${esc(d)}</p>`).join("")}</div>
  <h2>${esc(c.data_title)} <small>답할 때 봐도 됩니다</small></h2>${dataList(c)}${gloss(c)}
  <p class="stop">힘들면 언제든 '정지'라고 말하세요. 압박자는 즉시 멈춥니다.</p>`;
}

// ---------- 압박자
function pressView(c){
  const rep = r => {const lab={good:"○ 잘 답하면",bad:"△ 흔들리면",etc:"▷ 그 밖에",next:"→"}[r.k];return `<div class="rep ${r.k}"><small>${lab} · ${esc(r.cond)}</small>${fmt(r.reply)}</div>`};
  const qc = q => `<div class="qc"><span class="tag ${q.must?"must":""}">${q.must?"★ 필수":"선택"}</span><div class="say">${fmt(q.say)}</div>${q.reps.filter(r=>r.k!=="etc").map(rep).join("")}${q.reps.some(r=>r.k==="etc")?`<details class="opt"><summary>그 밖의 반응</summary>${q.reps.filter(r=>r.k==="etc").map(rep).join("")}</details>`:""}</div>`;
  return `<div class="big">★ 질문만 읽어도 충분합니다</div>
  ${sitBox(c,1)}<p class="ban">금지: ${esc(c.p_ban)} · '정지'가 들리면 즉시 멈춤</p>
  <details class="prepbox"><summary>준비 1분: 내 목표 · 수행자 자료 보기</summary>${kv([["내 목표",c.p_goal]])}<h3>수행자의 ${esc(c.data_title.replace(/^내 /,""))}</h3>${dataList(c)}${gloss(c)}</details>
  <div class="jump">${c.flow.map(s=>`<button data-jump="st${s.n}">${s.n}단계<small>${esc(s.time)}</small></button>`).join("")}</div>
  ${c.flow.map(s=>{const must=s.qs.filter(q=>q.must),opt=s.qs.filter(q=>!q.must);
    return `<section class="stg2" id="st${s.n}"><h2>${esc(s.name)} <small>${esc(s.time)}</small></h2><p class="act">연기: ${fmt(s.act)}</p>${must.map(qc).join("")}${opt.length?`<details class="opt"><summary>선택 질문 ${opt.length}개 (시간이 남으면)</summary>${opt.map(qc).join("")}</details>`:""}</section>`}).join("")}
  <h2>끝내기</h2><div class="ans"><b>압박 해제</b><p>${fmt(c.release)}</p></div>
  <div class="ans"><b>2차에서는</b><p>관찰자가 알려 준 '가장 흔들린 질문'을 원래 자리에서 한 번 더 합니다.</p></div>
  <p class="push">막히면: ${DATA.push.map(esc).join("  ")}</p>`;
}

// ---------- 관찰자
const MK = {o:"○",t:"△",x:"X"};
function recKey(){return `rec:r${st.round}`}
function getRec(){return store.get(recKey(),{1:{q:{},i:{}},2:{q:{},i:{}},pick:{}})}
function fbOf(R,P,qs,labels){
  const cur=R[P];
  const goods = labels.map((l,i)=>[l,i]).filter(([l,i])=>cur.i[i]==="o");
  const bads = labels.map((l,i)=>[l,i]).filter(([l,i])=>cur.i[i]==="t"||cur.i[i]==="x");
  const shakes = qs.map((q,i)=>[q,i]).filter(([q,i])=>cur.q[i]==="x").concat(qs.map((q,i)=>[q,i]).filter(([q,i])=>cur.q[i]==="t"));
  const pk = R.pick[P]||{};
  return {goods,bads,shakes,g:goods.find(([l,i])=>i===pk.g)||goods[0],b:bads.find(([l,i])=>i===pk.b)||bads[0],s:shakes.find(([q,i])=>i===pk.s)||shakes[0]};
}
// ---------- 교수에게 결과 보내기 (FormSubmit → 교수 메일)
const SEND_TO = "craping@naver.com";
let SEND = {r:-1,state:"",msg:""};
const hasRec = R => [1,2].some(P=>Object.values(R[P].q).some(Boolean)||Object.values(R[P].i).some(Boolean));
function report(c){
  const R=getRec(), qs=qlist(c), labels=LABEL.common.concat(LABEL[c.id]), items=DATA.obsCommon.concat(c.obs), p=ROUNDS[st.round].p, L=[];
  [1,2].forEach(P=>{
    const cur=R[P];
    if(!Object.values(cur.q).some(Boolean)&&!Object.values(cur.i).some(Boolean)){L.push(`■ ${P}차: 기록 없음`,"");return}
    const f=fbOf(R,P,qs,labels);
    L.push(`■ ${P}차 — 질문별`); qs.forEach((q,i)=>L.push(`  ${MK[cur.q[i]]||"-"}  ${q.n}단계${q.must?"":"(선택)"} ${q.short}`));
    L.push(`■ ${P}차 — 태도`); items.forEach((t,i)=>L.push(`  ${MK[cur.i[i]]||"-"}  ${i+1}. ${t}`));
    L.push(`■ ${P}차 — 피드백`,`  좋았던 점: ${f.g?f.g[0]:"-"}`,`  바꿀 점: ${f.b?f.b[0]:"-"}`,`  가장 흔들린 질문: ${f.s?f.s[0].n+"단계 · "+f.s[0].short:"-"}`,"");
  });
  if(hasRec({1:R[1],2:{q:{},i:{}}})&&hasRec({1:{q:{},i:{}},2:R[2]})){
    const n1=Object.values(R[1].i).filter(v=>v==="o").length, n2=Object.values(R[2].i).filter(v=>v==="o").length;
    L.push(`■ 1차 → 2차: 태도 ○ ${n1}개 → ${n2}개`);
  }
  return {
    _subject:`[15주차 롤플레잉] ${st.round+1}R ${c.id} · 수행자 ${PEOPLE[p[0]].name}`,
    _template:"box", _captcha:"false",
    "라운드":`${st.round+1}R / 6`, "카드":`${c.id} ${c.track} · ${c.title}`,
    "수행자":PEOPLE[p[0]].name, "압박자":PEOPLE[p[1]].name, "관찰자(보낸 사람)":PEOPLE[p[2]].name,
    "관찰 기록":L.join("\n"), "보낸 시각":new Date().toLocaleString("ko-KR")
  };
}
function sendBox(){
  const R=getRec(), sent=store.get(`sent:r${st.round}`,null), me=SEND.r===st.round?SEND:{state:"",msg:""};
  const label = me.state==="busy"?"보내는 중…":sent?"다시 보내기":"교수에게 결과 보내기";
  return `<div class="sendbox"><h2>교수에게 결과 보내기</h2>
  <p class="small">2차까지 끝나면 한 번 누르세요. 기록은 교수님 메일로만 가고, 다른 학생은 볼 수 없습니다.</p>
  <button class="next send" data-send="1" ${me.state==="busy"||!hasRec(R)?"disabled":""}>${label}</button>
  ${!hasRec(R)?`<p class="small">①이나 ②를 하나 이상 누르면 보낼 수 있습니다.</p>`:""}
  ${me.state==="ok"||(!me.state&&sent)?`<p class="sendok">✓ 보냈습니다${sent?` (${esc(sent)})`:""}</p>`:""}
  ${me.state==="err"?`<p class="senderr">${esc(me.msg)}</p>`:""}</div>`;
}
async function sendReport(){
  const c=curCard(), r=st.round;
  SEND={r,state:"busy",msg:""}; render();
  try{
    const res=await fetch(`https://formsubmit.co/ajax/${SEND_TO}`,{method:"POST",headers:{"Content-Type":"application/json","Accept":"application/json"},body:JSON.stringify(report(c))});
    const j=await res.json().catch(()=>({}));
    if(res.ok&&String(j.success)==="true"){store.set(`sent:r${r}`,new Date().toLocaleTimeString("ko-KR",{hour:"2-digit",minute:"2-digit"}));SEND={r,state:"ok",msg:""}}
    else SEND={r,state:"err",msg:"보내지 못했습니다. 잠시 뒤 다시 눌러 주세요."+(j.message?` (${j.message})`:"")};
  }catch(e){SEND={r,state:"err",msg:"인터넷 연결을 확인하고 다시 눌러 주세요."}}
  const y=scrollY; render(); scrollTo(0,y);
}
function obsView(c){
  const R=getRec(), P=T.pass, cur=R[P], qs=qlist(c), labels=LABEL.common.concat(LABEL[c.id]), items=DATA.obsCommon.concat(c.obs);
  const btns = (kind,idx,val) => ["o","t","x"].map(v=>`<button class="rb ${v} ${val===v?"on":""}" data-${kind}="${idx}" data-v="${v}">${MK[v]}</button>`).join("");
  const {goods,bads,shakes,g,b,s} = fbOf(R,P,qs,labels);
  const chips = (arr,kind,sel,txt) => arr.length>1?`<div class="pchips">${arr.map(([x,i])=>`<button class="${sel&&sel[1]===i?"on":""}" data-pk="${kind}" data-i="${i}">${esc(txt(x))}</button>`).join("")}</div>`:"";
  let cmp="";
  if(P===2 && Object.keys(R[2].i).length){
    const n1=Object.values(R[1].i).filter(v=>v==="o").length, n2=Object.values(R[2].i).filter(v=>v==="o").length;
    const up=labels.filter((l,i)=>(R[1].i[i]==="t"||R[1].i[i]==="x")&&R[2].i[i]==="o");
    cmp=`<div class="fbline"><small>1차와 달라진 점</small>○ ${n1}개 → ${n2}개${up.length?` · 좋아진 점: '${esc(up[0])}'`:""}</div>`;
  }
  return `${sitBox(c,2)}<div class="timer" id="timer"></div>
  <div class="passbar">지금 <b>${P}차</b> 기록 중${P===1?" · 피드백이 끝나면 아래 '2차 시작'을 누르세요":""}</div>
  <h2>① 질문마다 누르기</h2><p class="small">답을 듣고 하나: <b class="okc">○ 잘 답함</b> · <b class="mid">△ 흔들림</b> · <b class="ngc">X 막힘</b></p>
  <div class="rec">${qs.map((q,i)=>`<div class="row"><div><span class="sn">${q.n}단계${q.must?"":" · 선택"}</span>${esc(q.short)}</div><div class="bs">${btns("rq",i,cur.q[i])}</div></div>`).join("")}</div>
  <h2>② 태도 체크</h2><p class="small">4분 동안 본 모습으로 하나씩. 4~6이 이 카드의 핵심입니다.</p>
  <div class="rec">${items.map((t,i)=>`<div class="row"><div><span class="sn">${i+1}</span>${esc(t)}</div><div class="bs">${btns("ri",i,cur.i[i])}</div></div>`).join("")}</div>
  <h2>③ 피드백 — 그대로 읽어 주세요</h2>
  <div class="fbbox">
    <div class="fbline"><small>좋았던 점</small>${g?`'${esc(g[0])}'가 잘 됐어요.`:`<span class="hint">②에서 ○를 누르면 채워집니다</span>`}</div>${chips(goods,"g",g,x=>x)}
    <div class="fbline"><small>바꿀 점</small>${b?`${P===1?"2차에서는":"다음에는"} '${esc(b[0])}'에 신경 써 보세요.`:`<span class="hint">②에서 △나 X를 누르면 채워집니다</span>`}</div>${chips(bads,"b",b,x=>x)}
    <div class="fbline"><small>가장 흔들린 질문</small>${s?`${s[0].n}단계 질문이에요.<span class="fq">${esc(s[0].short)}</span>`:`<span class="hint">①에서 △나 X를 누르면 채워집니다</span>`}</div>${chips(shakes,"s",s,x=>x.short)}
    ${cmp}
  </div>
  ${P===1?`<button class="next" data-t="to2">피드백 끝 → 2차 시작</button>`:""}
  <p class="small">사람이 아니라 행동을 말합니다. 압박자는 '가장 흔들린 질문'을 2차에 다시 합니다.</p>
  <details class="prepbox"><summary>수행자 자료 보기</summary>${dataList(c)}${gloss(c)}</details>
  <button class="reset" data-clear="1">이 라운드 기록 지우기</button>
  ${sendBox()}`;
}

// ---------- 타이머
let T = {run:false,t0:0,acc:0,pass:1,cue:"",fired:{}}, actx=null, wl=null;
function beep(n){try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();for(let i=0;i<n;i++){const o=actx.createOscillator(),g=actx.createGain();o.frequency.value=880;g.gain.value=.15;o.connect(g);g.connect(actx.destination);const s=actx.currentTime+i*.25;o.start(s);o.stop(s+.15)}}catch(e){}try{navigator.vibrate&&navigator.vibrate(n>2?[300,100,300]:300)}catch(e){}}
function sec(){return Math.min(240,(T.acc+(T.run?Date.now()-T.t0:0))/1000)}
function cues(){const s=sec();[[60,"2단계입니다",2],[180,"3단계입니다",2],[240,"끝! 압박 해제",3]].forEach(([t,m,n])=>{if(s>=t&&!T.fired[t]){T.fired[t]=1;T.cue=m;beep(n)}});if(s>=240&&T.run){T.acc=240000;T.run=false;try{wl&&wl.release()}catch(e){}}}
function drawTimer(){
  const el=document.getElementById("timer"); if(!el) return;
  const s=sec(), stg=s<60?1:s<180?2:3, left=240-s;
  const fill=[Math.min(s,60)/60,Math.max(0,Math.min(s-60,120))/120,Math.max(0,s-180)/60];
  el.innerHTML=`<div class="tt"><div class="clock">${Math.floor(left/60)}:${String(Math.floor(left%60)).padStart(2,"0")}</div><div class="stg">${T.pass}차 · ${s>=240?"끝":stg+"단계"}</div></div>
  <div class="bar">${fill.map(f=>`<i><b style="width:${f*100}%"></b></i>`).join("")}</div><div class="bl"><span>1단계</span><span>2단계 압박</span><span>3단계</span></div>
  ${T.cue?`<div class="cue">${T.cue}${s>=240&&T.pass===1?" · 아래 ③ 피드백을 읽어 주세요":""}${s>=240&&T.pass===2?" · 아래 '다음 라운드'로":""}</div>`:""}
  <div class="tbtn"><button class="go" data-t="go">${T.run?"일시정지":s>0&&s<240?"계속":"시작"}</button><button data-t="reset">처음으로</button><button data-t="pass">${T.pass===1?"2차로":"1차로"}</button></div>`;
}
function tctl(a){
  if(a==="go"){if(T.run){T.acc+=Date.now()-T.t0;T.run=false}else{if(sec()>=240){T.acc=0;T.fired={};T.cue=""}T.t0=Date.now();T.run=true;beep(1);try{navigator.wakeLock&&navigator.wakeLock.request("screen").then(x=>wl=x).catch(()=>{})}catch(e){}}}
  if(a==="to2"){T={run:false,t0:0,acc:0,pass:2,cue:"",fired:{}};render();scrollTo(0,0);return}
  if(a==="reset"||a==="pass"){T.run=false;T.acc=0;T.fired={};T.cue="";if(a==="pass"){T.pass=T.pass===1?2:1;render();return}}
  drawTimer();
}
setInterval(()=>{if(T.run){cues();drawTimer()}},250);

// ---------- 화면
function play(){
  if(st.me==null) return pickMe();
  const c=curCard(), role=roleOf(st.me,st.round);
  return `<div style="--rc:${RC[role]}">${badge(role,c)}${steps(role)}${[performerView,pressView,obsView][role](c)}${nextBtn()}</div>`;
}
function guide(){
  const rows=ROUNDS.map((r,i)=>`<tr><td>${i+1}R</td>${r.p.map(pi=>`<td>${esc(PEOPLE[pi].name)}</td>`).join("")}<td>${r.card}</td></tr>`).join("");
  return `<h2>오늘의 목표</h2><p>잘하는 것이 아니라, '내가 어디서 흔들리는지 확인하고, 대처 틀을 한 번 써 보는 것'입니다.</p>
  <h2>라운드 순서</h2><p class="small">6라운드 · 각자 수행자 2번. 두 번째 바퀴는 압박자와 관찰자가 바뀝니다.</p><div class="tbl"><table><thead><tr><th></th><th>수행자</th><th>압박자</th><th>관찰자</th><th>카드</th></tr></thead><tbody>${rows}</tbody></table></div>
  <h2>한 라운드 (약 12분)</h2><div class="list">${[["준비 1분","각자 내 화면 읽기. 압박자는 '준비 1분' 상자, 수행자는 '지금 상황'과 '답 틀'."],["1차 4분","관찰자 타이머: 시작 → 1:00 '2단계' → 3:00 '3단계' → 4:00 '끝'."],["피드백 2분","관찰자가 ③ 피드백 문장을 그대로 읽기."],["2차 4분","같은 카드로 다시. 압박자는 가장 흔들린 질문을 한 번 더. 수행자는 바꿀 점 1가지만."],["교대 1분","압박자 해제 멘트 → 박수 → 다음 라운드"]].map(([a,b])=>`<div><span>${a}</span><span>${b}</span></div>`).join("")}</div>
  <p class="small">전체 약 80분 (시작 5분 + 12분 × 6 + 마무리 3분). 시간이 부족하면 2차를 빼고 라운드당 약 8분으로 진행합니다.</p>
  <h2>역할 3가지</h2><div class="kv"><b style="color:var(--p)">수행자</b><div>스크립트 없이 답합니다. '답 틀'과 내 자료는 보면서 답해도 됩니다.</div><b style="color:var(--a)">압박자</b><div>질문 카드를 읽고, 답을 끝까지 들은 뒤 ○/△ 줄로 이어 갑니다.</div><b style="color:var(--o)">관찰자</b><div>타이머를 맡고, 질문마다 ○/△/X를 누르고, 완성된 피드백을 읽어 줍니다.</div></div>
  <p class="small">수행자 화면과 압박자 화면은 서로 보여 주지 않습니다.</p>
  <h2>안전 수칙</h2><div class="guide">${DATA.safety.map(t=>`<p>${esc(t)}</p>`).join("")}</div>`;
}
function tech(){
  return `<h2>대처 기술 6가지</h2>${DATA.tech.map(([n,w,ex,warn])=>`<h3>${esc(n)}</h3><p style="margin:0 0 4px">${esc(w)}</p><div class="lines"><p>${esc(ex)}</p></div><p class="small">주의: ${esc(warn)}</p>`).join("")}
  <h2>막혔을 때 쓰는 문장</h2><div class="list">${DATA.save.map(([k,v])=>`<div><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join("")}</div>`;
}
function render(){
  head();
  document.getElementById("main").innerHTML = st.tab==="play"?play():st.tab==="guide"?guide():tech();
  document.querySelectorAll("nav button").forEach(b=>b.classList.toggle("on",b.dataset.tab===st.tab));
  drawTimer();
  try{const on=document.querySelector("#rounds .on");if(on){const r=document.getElementById("rounds");r.scrollLeft=on.offsetLeft-r.offsetWidth/2+on.offsetWidth/2}}catch(e){}
  try{document.documentElement.style.setProperty("--hh",document.querySelector("header").offsetHeight+"px")}catch(e){}
}
function setRec(f){const R=getRec();f(R);store.set(recKey(),R);const y=scrollY;render();scrollTo(0,y)}

document.addEventListener("click",e=>{
  const b=e.target.closest("button"); if(!b) return;
  const d=b.dataset;
  if(d.me!=null){st.me=+d.me;store.set("me",st.me);render();scrollTo(0,0)}
  else if(d.round!=null){st.round=+d.round;T={run:false,t0:0,acc:0,pass:1,cue:"",fired:{}};store.set("round",st.round);render();scrollTo(0,0)}
  else if(d.tab){st.tab=d.tab;render();scrollTo(0,0)}
  else if(d.t){tctl(d.t)}
  else if(d.jump){const el=document.getElementById(d.jump);el&&el.scrollIntoView({behavior:"smooth",block:"start"})}
  else if(d.rq!=null){setRec(R=>{const m=R[T.pass].q;m[d.rq]=m[d.rq]===d.v?undefined:d.v})}
  else if(d.ri!=null){setRec(R=>{const m=R[T.pass].i;m[d.ri]=m[d.ri]===d.v?undefined:d.v})}
  else if(d.pk){setRec(R=>{R.pick[T.pass]=Object.assign(R.pick[T.pass]||{},{[d.pk]:+d.i})})}
  else if(d.clear){store.del(recKey());render()}
  else if(d.send){if(SEND.state!=="busy"||SEND.r!==st.round)sendReport()}
});
render();
}
