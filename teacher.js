import {pictures} from './photo-scenes.js';
const el=id=>document.getElementById(id);
const make=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};
let room='',selected='',last='',loading=false,store=null,stopWatch=null,view='progress';
let latest=[],cards=[],cardIndex=0,sending=false;

const stages=['안내원 만나기','해변','거북과 산호','배 타기','마누의 집','빗물통','토란밭과 마을 회의','세계 발표와 대화'];
const stageHints=['대보초 안내소','해변 쓰레기','바다거북 · 산호','배 조종','잠긴 골목 · 마누네 집','빗물을 기다리는 가족','토란밭 · 차량 회의 · 사진 발표','질문 친구와 대화'];
const sceneNames={shore:'해변',turtle:'바다거북',reef:'산호',home:'마누의 집',water:'빗물',village:'잠긴 골목과 언덕길',garden:'토란밭',stay:'떠날까 남을까',nation:'땅이 잠겨도 나라일까',council:'마을 회의'};
const activities={atlas:'지도 탐험',intro:'대보초 안내소',shore:'해변 쓰레기',turtle:'바다거북',reef:'산호',sail:'배 조종',walk:'잠긴 골목길',tide:'같은 만조 비교',home:'마누의 집',water:'빗물을 기다리는 가족',garden:'토란밭',stay:'떠날까 남을까',nation:'땅이 잠겨도 나라일까',council:'마을 차량 회의',forum:'세계 사진 발표',brain:'질문 친구',polar:'극지방과 해수면',book:'여행 수첩'};
const tasks=['식수 배달','젖은 짐 옮기기'];
const ONLINE=100000;
const online=r=>Date.now()-r.updated<ONLINE;
const waiting=r=>r.requested>(r.payload.applied||0);
const council=r=>r.payload.field?.council||{};
const post=r=>{const c=council(r),p=c.published||(c.presented?c:null);return p&&p.speech&&pictures[p.picture]?p:null};
const stageOf=r=>Number.isInteger(r.payload.stage)?Math.max(0,Math.min(7,r.payload.stage)):0;

/* 질문별 모아보기 — 각 질문에서 학생 답을 꺼내는 방법 */
const fieldQ=(key,label)=>({label,get:r=>{const v=r.payload.field?.[key];return v?.answer?.trim()?{text:v.answer.trim(),draft:!v.finished}:null}});
const choiceQ=(key,label)=>({label,get:r=>{const v=r.payload.field?.[key];return v?.choice?{text:'['+v.choice+']\n'+(v.answer||'').trim(),draft:!v.finished}:null}});
const questions={
 shore:fieldQ('shore','해변에 남은 것 — 사진을 보고 든 생각'),
 turtle:fieldQ('turtle','거북 바로 앞의 비닐 — 사진을 보고 든 생각'),
 reef:fieldQ('reef','색을 잃은 산호 — 사진을 보고 든 생각'),
 home:fieldQ('home','마누의 집에 물이 들어왔다 — 사진을 보고 든 생각'),
 water:fieldQ('water','비를 기다리는 오후 — 사진을 보고 든 생각'),
 garden:fieldQ('garden','할머니와 가꾼 밭 — 사진을 보고 든 생각'),
 stay:choiceQ('stay','떠날까, 남을까 — 호주 이주 추첨'),
 nation:choiceQ('nation','땅이 잠겨도 나라일까'),
 council:{label:'마을 차량 회의 — 무엇을 먼저 옮길까',get:r=>{const c=council(r),t=c.order?.join(' → ')||(Number.isInteger(c.first)?tasks[c.first]+' 먼저':'');return t?{text:t}:null}},
 forum:{label:'세계 사진 발표 — 사진 한 장과 한 문장',get:r=>{const p=post(r);return p?{text:p.speech,img:pictures[p.picture]}:council(r).speech?.trim()?{text:council(r).speech.trim(),draft:true}:null}},
 tuvalu:{label:'질문 친구 — 투발루에 사는 마누라면',get:r=>{const t=(r.payload.brain?.turns?.[0]||[]).map(x=>x.a).filter(Boolean);return t.length?{text:t.join('\n')}:null}},
 korea:{label:'질문 친구 — 한국에 사는 나라면',get:r=>{const t=(r.payload.brain?.turns?.[1]||[]).map(x=>x.a).filter(Boolean);return t.length?{text:t.join('\n')}:null}},
 polar:{label:'극지방과 해수면 — 영상 관찰 기록',get:r=>{const t=(r.payload.notes||[]).filter(n=>n.title.startsWith('극지방 관찰')).map(n=>n.title.replace('극지방 관찰 · ','')+'\n'+n.text);return t.length?{text:t.join('\n\n')}:null}},
 reflection:{label:'여행을 마치며 남기는 말',get:r=>r.payload.reflection?.trim()?{text:r.payload.reflection.trim()}:null}
};
for(const [key,q] of Object.entries(questions))el('question').append(new Option(q.label,key));
for(const [key,label] of Object.entries(activities))el('targetActivity').append(new Option(label,key));

/* ── 활동 이동 ── */
function previewLink(){el('previewActivity').href='./?preview='+encodeURIComponent(el('targetActivity').value)}
el('targetActivity').onchange=previewLink;previewLink();
function moveButtons(){
 const student=latest.find(r=>r.student===selected);
 el('moveOne').disabled=sending||!student;el('moveAll').disabled=sending;
 el('moveOne').textContent=student?student.nickname+' 이동':'선택한 학생 이동';
}
async function sendMove(all){
 if(sending||(!all&&!selected))return;
 const code=room,student=selected,dest=el('targetActivity').value;
 sending=true;moveButtons();
 try{
  await store.sendMove(code,all?'all':student,dest);
  if(code===room)el('moveStatus').textContent=(all?'반 전체':latest.find(r=>r.student===student)?.nickname||'학생')+'에게 ‘'+activities[dest]+'’ 이동을 보냈어요.';
 }catch(e){console.warn(e);el('moveStatus').textContent='이동을 보내지 못했어요. 연결을 확인해 주세요.'}finally{sending=false;moveButtons()}
}
el('moveAll').onclick=()=>sendMove(true);el('moveOne').onclick=()=>sendMove(false);

/* ── 단계 열기 ── */
const stageNames=['국가·도시','자연환경','기후','자원','3D 여행'];
let openStage=0,stopRoom=null;
function stageBar(){
 const bar=el('stageBar');bar.replaceChildren();
 stageNames.forEach((name,i)=>{const b=make('button',null,i<=openStage?'open':'ghost');b.append(make('b',String(i+1)),make('span',name));b.setAttribute('aria-pressed',i===openStage);
  b.onclick=async()=>{const code=room;try{await store.setOpen(code,i)}catch(e){console.warn(e);el('stageStatus').textContent='단계를 바꾸지 못했어요. 연결을 확인해 주세요.'}};bar.append(b)});
 const lead=new URL('./',location.href);lead.searchParams.set('room',room);lead.searchParams.set('lead','1');el('leadLink').href=lead.href;
 el('stageStatus').textContent=openStage>=4?'지도 탐험 전체와 3D 여행이 열려 있어요. 학생은 각자 속도로 여행해요.':'지금은 지도 탐험 「'+stageNames.slice(0,openStage+1).join(' · ')+'」까지 열려 있어요. 3D 여행은 잠겨 있어요.';
}

/* ── 요약 타일 ── */
function tiles(){
 el('tJoined').textContent=latest.length;el('tOnline').textContent=latest.filter(online).length;el('tPosted').textContent=latest.filter(post).length;
 const n=[0,1].map(i=>latest.filter(r=>council(r).first===i).length),sum=n[0]+n[1],box=el('tVote');box.replaceChildren();
 if(sum)tasks.forEach((name,i)=>{const row=make('div',null,'voteRow'),bar=make('i');bar.style.width=Math.round(n[i]/sum*100)+'%';row.append(make('span',name),bar,make('b',n[i]+'명'));box.append(row)});
}

/* ── 진행 현황 ── */
function lanes(){
 const box=el('lanes');box.replaceChildren();
 if(!latest.length){box.append(make('p','학생이 QR로 들어오면 여기에 이름이 나타나요.','empty'));return}
 stages.forEach((name,i)=>{
  const here=latest.filter(r=>stageOf(r)===i),lane=make('div',null,'lane'+(here.length?' has':''));
  const title=make('strong',name);title.append(make('small',stageHints[i]));
  const chips=make('div',null,'chips');
  here.forEach(r=>{const b=make('button',r.nickname,'chip'+(online(r)?' on':'')+(waiting(r)?' wait':''));b.setAttribute('aria-pressed',r.student===selected);
   if(waiting(r))b.append(make('em','이동 대기'));b.title=r.payload.screen?.heading||'';b.onclick=()=>{selected=r.student;render()};chips.append(b)});
  lane.append(make('b',String(i+1)),title,chips);box.append(lane);
 });
 const legend=make('p',null,'legend');legend.innerHTML='이름을 누르면 그 학생이 선택돼요. <i></i>접속 중 <i class="off"></i>연결 끊김';box.append(legend);
}

/* ── 질문별 모아보기 ── */
function answerCards(target){
 const q=questions[el('question').value],hide=el('hideNames').checked;target.replaceChildren();
 const rows=latest.map(r=>({r,a:q.get(r)})),done=rows.filter(x=>x.a);
 done.forEach(({r,a})=>{const card=make('div',null,'answer'+(a.draft?' draft':''));
  if(a.img){const img=make('img');img.src=a.img[0];img.alt=a.img[1];card.append(img)}
  card.append(make('p',a.text));if(!hide)card.append(make('small',r.nickname+(a.draft?' · 쓰는 중':'')));target.append(card)});
 return {done,missing:rows.filter(x=>!x.a).map(x=>x.r.nickname)};
}
function answers(){
 const {done,missing}=answerCards(el('answers'));
 if(!done.length)el('answers').append(make('p','아직 이 질문에 쓴 학생이 없어요.','empty'));
 el('answerMeta').textContent=latest.length?'쓴 학생 '+done.length+'명'+(missing.length?' · 아직 안 쓴 학생: '+missing.join(', '):' · 모두 썼어요'):'';
 if(el('bigDialog').open){el('bigTitle').textContent=questions[el('question').value].label;answerCards(el('bigBody'))}
}
el('question').onchange=answers;el('hideNames').onchange=answers;
el('bigAnswers').onclick=()=>{el('bigDialog').showModal();answers()};el('closeBig').onclick=()=>el('bigDialog').close();

/* ── 학생별 수첩 ── */
function section(parent,title,values){
 const rows=values.filter(Boolean);if(!rows.length)return;
 const group=make('section');group.append(make('h3',title));rows.forEach(row=>group.append(make('p',row)));parent.append(group);
}
function preview(n,r){
 const screen=r.payload.screen||{},box=make('section',null,'screenPreview');
 box.append(make('h3','지금 학생 화면'),make('strong',screen.heading||stages[stageOf(r)]),make('p',screen.detail||''));
 const local=/^(field|photos)\/[a-zA-Z0-9_-]+\.(webp|jpg|png)$/;
 const frame=typeof screen.frame==='string'&&screen.frame.length<100000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(screen.frame);
 if(frame||local.test(screen.photo||'')){const img=make('img');img.src=frame?screen.frame:screen.photo;img.alt='학생이 보고 있는 장면';box.append(img)}
 box.append(make('small',(waiting(r)?'이동 전달 대기 · ':'')+(online(r)?'접속 중 · ':'연결 끊김 · ')+'마지막 연결 '+new Date(r.updated).toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit',second:'2-digit'})));n.append(box);
}
function details(r){
 const n=el('notebook');n.replaceChildren();
 if(!r){n.append(make('p','학생이 입장하면 이곳에 기록이 모여요.','empty'));return}
 const p=r.payload;n.append(make('small',(stageOf(r)+1)+' / 8 · '+stages[stageOf(r)]),make('h2',r.nickname));
 preview(n,r);
 section(n,'지도에서 살펴본 곳',[(p.atlas||[]).join(' · ')]);
 for(const [key,v] of Object.entries(p.field||{})){
  if(key==='council'||key==='classDrafts')continue;
  section(n,sceneNames[key]||key,[v.choice,v.answer]);
 }
 section(n,'이동 전 작성 중이던 메모',Object.entries(p.field?.classDrafts||{}).map(([title,value])=>title+' · '+value));
 const c=council(r);
 section(n,'마을 회의',[c.order?.join(' → ')||c.idea||c.proposal]);section(n,'세계 청소년 기후 포럼',[c.speech]);
 (p.brain?.turns||[]).forEach((turns,i)=>section(n,i?'한국 학생의 대화':'투발루 주민의 대화',turns.flatMap(t=>['학생　'+t.a,'여행 친구　'+t.q])));
 section(n,'여행 수첩',(p.notes||[]).map(x=>x.title+'\n'+x.text));section(n,'마지막 생각',[p.reflection]);
}
function roster(){
 const list=el('roster');list.replaceChildren();el('count').textContent='참여 학생 '+latest.length+'명';
 latest.forEach(r=>{const btn=make('button',null,'studentRow');btn.setAttribute('aria-pressed',selected===r.student);
  btn.append(make('b',r.nickname),make('span',(waiting(r)?'이동 대기 · ':'')+(r.payload.screen?.heading||stages[stageOf(r)])));btn.onclick=()=>{selected=r.student;render()};list.append(btn)});
 details(latest.find(r=>r.student===selected));
}

/* ── 사진 발표 ── */
function presentCard(){
 const c=cards[cardIndex];if(!c){el('enlarged').close();return}
 const d=el('enlarged');d.querySelector('h2').textContent=c.name;
 d.querySelector('img').src=c.src;d.querySelector('img').alt=c.caption;d.querySelector('p').textContent=c.speech;
 el('postPage').textContent=(cardIndex+1)+' / '+cards.length;
 el('prevPost').disabled=cardIndex===0;el('nextPost').disabled=cardIndex===cards.length-1;
}
el('closePost').onclick=()=>el('enlarged').close();
el('prevPost').onclick=()=>{if(cardIndex>0){cardIndex--;presentCard()}};
el('nextPost').onclick=()=>{if(cardIndex+1<cards.length){cardIndex++;presentCard()}};
el('enlarged').addEventListener('keydown',e=>{if(e.key==='ArrowRight')el('nextPost').click();if(e.key==='ArrowLeft')el('prevPost').click()});
function showPosts(){
 const previous=cards[cardIndex]?.student;
 cards=latest.flatMap(r=>{const p=post(r);return p?[{student:r.student,name:r.nickname,src:pictures[p.picture][0],caption:pictures[p.picture][1],speech:p.speech}]:[]});
 const wall=el('posts');wall.replaceChildren();
 if(!cards.length)wall.append(make('p','학생이 발표한 사진과 한 문장이 여기에 모여요. 사진을 누르면 크게 띄울 수 있어요.','empty'));
 cards.forEach((c,i)=>{const b=make('button'),img=make('img');img.src=c.src;img.alt=c.caption;b.append(img,make('strong',c.name),make('span',c.speech));b.onclick=()=>{cardIndex=i;presentCard();el('enlarged').showModal()};wall.append(b)});
 if(el('enlarged').open){cardIndex=Math.max(0,cards.findIndex(c=>c.student===previous));presentCard()}
}

/* ── 엑셀(CSV) ── */
el('csv').onclick=()=>{
 const keys=Object.keys(questions),head=['이름','단계','지도에서 본 곳',...keys.map(k=>questions[k].label),'발표 사진','이동 전 쓰던 메모','여행 수첩'];
 const cell=v=>'"'+String(v??'').replaceAll('"','""')+'"';
 const lines=latest.map(r=>{const p=r.payload,ps=post(r);return [r.nickname,(stageOf(r)+1)+'. '+stages[stageOf(r)],(p.atlas||[]).join(' · '),...keys.map(k=>questions[k].get(r)?.text||''),ps?pictures[ps.picture][1]:'',
  Object.entries(p.field?.classDrafts||{}).map(([t,v])=>t+': '+v).join('\n'),(p.notes||[]).map(x=>x.title+': '+x.text).join('\n')].map(cell).join(',')});
 const blob=new Blob(['﻿'+[head.map(cell).join(','),...lines].join('\r\n')],{type:'text/csv;charset=utf-8'});
 const a=make('a');a.href=URL.createObjectURL(blob);a.download='태평양탐험_'+el('classTitle').textContent+'_'+new Date().toLocaleDateString('sv-SE')+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
};

/* ── 화면 전환 · 그리기 ── */
function show(name){view=name;document.querySelectorAll('.tabs [data-view]').forEach(b=>b.setAttribute('aria-selected',b.dataset.view===name));document.querySelectorAll('.view').forEach(v=>v.hidden=v.id!=='view-'+name);render()}
document.querySelectorAll('.tabs [data-view]').forEach(b=>b.onclick=()=>show(b.dataset.view));
function render(){
 if(!latest.some(r=>r.student===selected))selected='';
 tiles();moveButtons();
 if(view==='progress')lanes();else if(view==='answers')answers();else if(view==='students'){if(!selected)selected=latest[0]?.student||'';roster();moveButtons()}else showPosts();
 if(view!=='answers'&&el('bigDialog').open)answers();
 if(view!=='posts'&&el('enlarged').open)showPosts();
}
setInterval(()=>{if(room&&!document.hidden)render()},20000);

/* ── 반 고르기 ── */
function watch(){
 if(stopWatch)stopWatch();const code=room;
 stopWatch=store.watchRecords(code,rows=>{if(code!==room)return;const snapshot=JSON.stringify(rows);if(last!==snapshot){last=snapshot;latest=rows;render()}});
}
function studentLink(){const url=new URL('./',location.href);url.search='';url.hash='';url.searchParams.set('room',room);return url.href}
function choose(){
 room=el('rooms').value;el('roomView').hidden=!room;if(!room){if(stopWatch)stopWatch();stopWatch=null;return}
 el('moveStatus').textContent='';selected='';last='';latest=[];render();el('classTitle').textContent=el('rooms').selectedOptions[0].textContent;
 const href=studentLink();el('studentURL').href=href;el('studentURL').textContent=href;watch();
 if(window.qrcode){const q=qrcode(0,'M');q.addData(href);q.make();el('miniQR').innerHTML=q.createSvgTag({cellSize:4,margin:1,scalable:true})}
 if(stopRoom)stopRoom();const code=room;openStage=0;stageBar();stopRoom=store.watchRoom(code,d=>{if(code!==room)return;openStage=Math.max(0,Math.min(4,Number(d.open)||0));stageBar();el('leadState').textContent=d.lead?.on?'같이 보기 켜짐 · 학생 화면이 선생님 화면을 따라가는 중':''});
}
async function init(target){
 try{const items=await store.listRooms();el('rooms').replaceChildren();for(const r of items){const opt=make('option',r.name);opt.value=r.code;el('rooms').append(opt)}if(target)el('rooms').value=target;el('notice').textContent=items.length?'':'먼저 수업할 반을 만들어 주세요.';choose()}
 catch(e){console.warn(e);el('notice').textContent='반 목록을 불러오지 못했어요. Firebase 설정과 규칙을 확인해 주세요.'}
}
el('rooms').onchange=choose;
el('create').onsubmit=async e=>{e.preventDefault();if(loading)return;loading=true;
 try{const name=el('roomName').value.trim();if(!name)return;const code=await store.createRoom(name.slice(0,50));el('roomName').value='';await init(code)}
 catch(err){console.warn(err);el('notice').textContent='반을 만들지 못했어요. 연결을 확인해 주세요.'}finally{loading=false}};
el('copy').onclick=async()=>{try{await navigator.clipboard.writeText(el('studentURL').href);el('copy').textContent='복사했어요';setTimeout(()=>el('copy').textContent='링크 복사',1500)}catch{el('notice').textContent='학생 입장 링크를 길게 눌러 복사해 주세요.'}};
el('showQR').onclick=()=>{
 const href=studentLink();el('qrTitle').textContent=el('classTitle').textContent+' 입장';el('qrURL').textContent=href;
 if(window.qrcode){const q=qrcode(0,'M');q.addData(href);q.make();el('qrBox').innerHTML=q.createSvgTag({cellSize:10,margin:2,scalable:true})}else el('qrBox').textContent='QR을 불러오지 못했어요. 주소를 칠판에 적어 주세요.';
 el('qrDialog').showModal();
};
el('closeQR').onclick=()=>el('qrDialog').close();
el('miniQR').onclick=()=>el('showQR').click();
async function open(){
 el('gate').hidden=true;el('board').hidden=false;
 store=await ClassStore.open(ok=>{el('notice').textContent=ok?'':'Firebase 연결이 끊겼어요. 다시 연결되면 자동으로 이어져요.'});
 el('modeBadge').textContent=store.mode==='local'?'체험 모드 · 이 브라우저 탭끼리만 연결':'Firebase 연결';
 init();
}
const code=String((window.OC_CONFIG||{}).teacherCode||'');
if(!code||sessionStorage.getItem('oc-teacher')===code){localStorage.setItem('oc-teacher-ok',code);open()}
async function sha256(v){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(String(v).trim()));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');}
el('gateForm').onsubmit=async e=>{e.preventDefault();if(await sha256(el('gateCode').value)===code){sessionStorage.setItem('oc-teacher',code);localStorage.setItem('oc-teacher-ok',code);open()}else el('gateMsg').textContent='암호가 달라요.'};
