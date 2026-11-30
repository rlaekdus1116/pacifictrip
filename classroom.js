(() => {
 const room=new URLSearchParams(location.search).get('room');
 if(!room)return;
 /* 선생님 진행 화면(칠판용): ?room=코드&lead=1 — 명단에 안 올라가고, 누르는 대로 학생 화면이 따라온다 */
 const tabKeys=['places','nature','climate','resources'];
 if(new URLSearchParams(location.search).get('lead')==='1'&&localStorage.getItem('oc-teacher-ok')===String(window.OC_CONFIG?.teacherCode||'')){
  const bar=document.createElement('div');bar.id='leadBar';
  bar.innerHTML='<b>선생님 진행 화면</b><span></span><button type="button"></button>';document.body.append(bar);
  const label=bar.querySelector('span'),btn=bar.querySelector('button');
  let on=true,st=null,open=0,view={tab:'places',place:''};
  const paint=()=>{bar.classList.toggle('off',!on);label.textContent=on?'지도에서 누르는 대로 학생 화면이 따라와요':'같이 보기를 멈췄어요 · 학생은 각자 살펴봐요';btn.textContent=on?'같이 보기 멈추기':'같이 보기 다시 켜기'};
  const send=()=>{if(!st)return;const i=tabKeys.indexOf(view.tab),raise=on&&i>open?i:null;if(raise!==null)open=raise;st.setLead(room,{on,tab:view.tab,place:view.place,id:Date.now()},raise).catch(e=>{console.warn(e);toast('학생 화면에 보내지 못했어. 연결을 확인해 줘.')})};
  window.addEventListener('atlas-view',e=>{view=e.detail;if(on)send()});
  btn.onclick=()=>{on=!on;paint();send()};paint();
  /* 선생님이 3D 여행으로 넘어가면: 학생에게 3D 여행을 열고 같이 보기를 끈다 */
  const goMode=window.setMode;
  window.setMode=mode=>{goMode(mode);document.body.classList.toggle('leadGame',mode==='game');if(mode!=='game'||!st)return;open=4;if(on){on=false;paint()}st.setLead(room,{on:false,tab:view.tab,place:view.place,id:Date.now()},4).then(()=>toast('학생들에게 3D 여행을 열었어요.')).catch(e=>{console.warn(e);toast('3D 여행을 열지 못했어. 연결을 확인해 줘.')})};
  /* 입장 QR을 항상 띄워 둔다 (나갔던 학생이 다시 들어오게) · 누르면 크게/작게 */
  const qr=document.createElement('button');qr.type='button';qr.id='leadQR';qr.setAttribute('aria-label','학생 입장 QR 크게 보기');document.body.append(qr);
  qr.onclick=()=>qr.classList.toggle('big');
  const lib=document.createElement('script');lib.src='vendor/qrcode.js';lib.onload=()=>{const u=new URL('./',location.href);u.searchParams.set('room',room);const q=qrcode(0,'M');q.addData(u.href);q.make();qr.innerHTML=q.createSvgTag({cellSize:6,margin:2,scalable:true})+'<span>입장 QR</span>'};document.head.append(lib);
  ClassStore.open().then(async s=>{st=s;const info=await s.getRoom(room);if(!info){label.textContent='반 링크를 다시 확인해 주세요';return}bar.querySelector('b').textContent=info.name+' · 선생님 진행 화면';s.watchRoom(room,d=>{open=Math.max(open,Number(d.open)||0)})});
  return;
 }
 const key='pacific-class-'+room, status=document.getElementById('classStatus');
 // 체험 모드는 탭마다 다른 학생(sessionStorage), Firebase 모드는 기기마다 한 학생(localStorage)
 const box=window.OC_CONFIG?.firebase?.apiKey?localStorage:sessionStorage;
 const read=()=>{try{return JSON.parse(box.getItem(key))||{}}catch{return {}}};
 const remember=()=>box.setItem(key,JSON.stringify(member));
 let member=read(),store=null,timer,busy=false,dirty=false,joined=false,ready=false;
 let rejoining=Boolean(member.sid),pending=null,applying=false,lastScene='',lastHeartbeat=0,lastFrame=0,thumbnail='';
 const thumb=document.createElement('canvas');thumb.width=300;thumb.height=170;
 window.captureClassScene=canvas=>{
  if(!joined||document.hidden||performance.now()-lastFrame<20000||!canvas.width)return;
  lastFrame=performance.now();
  try{thumb.getContext('2d').drawImage(canvas,0,0,300,170);thumbnail=thumb.toDataURL('image/jpeg',.54)}catch{thumbnail=''}
 };
 function currentScene(){
  const dialog=document.querySelector('#dialog[open]'),visible=sel=>Array.from((dialog||document).querySelectorAll(sel)).find(e=>e.getClientRects().length);
  const title=e=>(e?.textContent||'').trim().slice(0,180);
  const playing=!document.getElementById('game').hidden,atlas=!document.getElementById('atlas').hidden;
  const helm=dialog?.querySelector('.helm');
  const heading=dialog?title(visible('h2'))||(helm?'배 조종 미니게임':'여행 수첩'):atlas?'지도 · '+title(visible('[data-tab].active')):playing?title(visible('#missionTitle')):'여행 첫 화면';
  const detail=dialog?title(visible('.streetHint,#helmHint,.radioBox p,.meetingBody p,#polarFocus,.investigate p,.worldForum blockquote,.chatLog p:last-child')):atlas?title(visible('#infoCard h2')):playing?title(visible('#missionText')):'';
  const node=dialog?visible('.locationShot img,.worldForum article img,.sailFilm img,.galleryStage img,video'):atlas?visible('#infoCard img'):null;
  let photo=node?.getAttribute('src')||'';
  if(node?.tagName==='VIDEO')photo=node.getAttribute('poster')||'';
  if(!/^(field|photos)\/[a-zA-Z0-9_-]+\.(webp|jpg|png)$/.test(photo))photo='';
  const frame=helm||(!dialog&&playing)?thumbnail:'';
  return {heading,detail,photo,frame};
 }
 function message(text){status.hidden=false;status.textContent=text}

 /* 선생님 이동 — 실시간으로 받고, 화면이 보일 때 적용 */
 async function applyMove(){
  if(!pending||applying||!joined||!ready||document.hidden||!window.openClassActivity)return;
  const cmd=pending;pending=null;applying=true;
  try{
   const active=document.querySelector('#dialog[open] textarea,#dialog[open] #idea');
   if(active?.value.trim()){
    tripState.field ||= {};const drafts=tripState.field.classDrafts ||= {};
    drafts[currentScene().heading]=active.value.slice(0,850);
   }
   rejoining=false;if(cmd.activity!=='atlas'&&!member.unlocked){member.unlocked=true;remember();applyLocks()}await window.openClassActivity(cmd.activity);
   member.applied=cmd.id;member.resume=cmd.activity;member.assignedHeading=currentScene().heading;remember();saveTrip();toast('선생님이 활동을 이동했어.');
  }finally{applying=false}
 }
 function onMove(cmd){
  if(cmd.id>(member.applied||0))pending=cmd;
  applyMove();
 }
 async function resumeIfNeeded(){
  if(!rejoining||!joined||!ready||pending)return;
  rejoining=false;if(member.resume)await window.openClassActivity(member.resume);
 }

 /* 단계별 열기 — 선생님이 지도 탭(0~3)과 3D 여행(4)을 차례로 연다 */
 const stageNames=['국가·도시','자연환경','기후','자원','3D 여행'];
 let openStage=null;
 const tripOpen=()=>openStage>=4||member.unlocked;
 function applyLocks(){
  if(openStage===null)return;
  const lock=(b,on,why)=>{if(!b)return;b.disabled=on;b.classList.toggle('stageLocked',on);if(on)b.title=why;else b.removeAttribute('title')};
  ['[data-tab]','.destinations [data-open-tab]'].forEach(sel=>document.querySelectorAll(sel).forEach((b,i)=>lock(b,i>openStage,'선생님이 열어 주면 볼 수 있어')));
  ['coverPlay','travelBtn','startTrip','polarOpen'].forEach(id=>lock(document.getElementById(id),!tripOpen(),'선생님이 열어 주면 시작해'));
  const note=document.querySelector('#coverPlay small');if(note)note.textContent=tripOpen()?'열렸어':'선생님이 열어 주면 시작';
 }
 let lastLead=0;
 function follow(lead){
  const inGame=!document.getElementById('game').hidden,on=!!lead?.on&&!inGame;
  document.body.classList.toggle('following',on);
  if(!on||lead.id===lastLead)return;lastLead=lead.id;
  const dialog=document.querySelector('#dialog[open]');if(dialog)dialog.close();
  if(document.getElementById('atlas').hidden)setMode('atlas');
  window.atlasShow(lead.tab,lead.place);
 }
 function onRoom(data){
  const next=Math.max(0,Math.min(4,Number(data.open)||0)),before=openStage;openStage=next;applyLocks();
  follow(data.lead);
  if(before===null||next<=before||data.lead?.on&&next<4)return;
  if(next>=4){toast('3D 여행이 열렸어. 준비되면 시작해.');return}
  toast('선생님이 「'+stageNames[next]+'」을 열었어.');
  if(document.getElementById('game').hidden&&!document.querySelector('#dialog[open]')){setMode('atlas');document.querySelector('[data-tab="'+['places','nature','climate','resources'][next]+'"]').click()}
 }

 /* 수첩 저장 */
 async function flush(){
  if(busy||!member.sid||!store)return;
  clearTimeout(timer);busy=true;dirty=false;
  message('수첩 저장 중');
  const payload=JSON.stringify({...tripState,screen:currentScene(),applied:member.applied||0});
  try{
   if(payload.length>400000)throw Error('too big');
   await store.save(room,member.sid,{nickname:member.name,revision:member.revision,payload,updated:Date.now()});
   if(!dirty)message(member.name+' · 저장됨');
  }catch(e){console.warn(e);message('저장 대기 · 눌러서 다시 시도');timer=setTimeout(flush,7000)}
  finally{busy=false;if(dirty)timer=setTimeout(flush,250)}
 }
 function schedule(){
  if(!member.sid)return;
  member.revision=Math.max(Date.now(),(member.revision||0)+1);remember();
  dirty=true;clearTimeout(timer);timer=setTimeout(flush,800);
 }
 /* 지금 보는 장면이 바뀌었는지 가끔 확인 (네트워크 없이) */
 function tick(){
  if(!joined||document.hidden)return;
  applyMove();resumeIfNeeded();
  const scene=currentScene(),signature=JSON.stringify([scene.heading,scene.detail,scene.photo]);
  if(signature!==lastScene||Date.now()-lastHeartbeat>(scene.frame?30000:45000)){
   if(scene.heading!==member.assignedHeading){
    if(!document.getElementById('atlas').hidden)member.resume='atlas';
    else if(!document.getElementById('game').hidden)member.resume='travel';
   }
   lastScene=signature;lastHeartbeat=Date.now();schedule();
  }
 }
 /* 반 친구들과 나누는 것(회의 선택·사진 발표)만 따로 올린다 */
 let lastPost='';
 function sharePost(){
  if(!joined||!store)return;
  const c=tripState.field?.council||{},pub=c.published||null;
  const f=tripState.field||{},done=k=>f[k]?.finished?f[k].choice:'';
  const data={nickname:member.name,first:Number.isInteger(c.first)?c.first:null,picture:pub?.picture||'',speech:(pub?.speech||'').slice(0,500),stay:done('stay'),nation:done('nation')};
  const sig=JSON.stringify(data);if(sig===lastPost||(data.first===null&&!data.speech&&!data.stay&&!data.nation))return;
  lastPost=sig;store.savePost(room,member.sid,{...data,updated:Date.now()}).catch(()=>{lastPost=''});
 }
 window.classLive={
  get on(){return joined},get me(){return member.sid},
  watchPosts(cb){return joined&&store?store.watchPosts(room,cb):()=>{}}
 };
 window.addEventListener('trip-saved',()=>{schedule();sharePost()});
 window.addEventListener('online',flush);
 document.addEventListener('visibilitychange',()=>{if(document.hidden){if(dirty)flush()}else tick()});
 status.onclick=flush;
 window.addEventListener('class-activities-ready',()=>{ready=true;tick()});
 if(window.openClassActivity)ready=true;
 setInterval(tick,2500);

 /* 입장 */
 async function enter(){
  const cover=document.getElementById('classEntry');cover.hidden=false;document.body.classList.add('entering');
  const title=cover.querySelector('h2'),form=cover.querySelector('form'),input=form.querySelector('input'),note=cover.querySelector('.entryNote')||cover.appendChild(Object.assign(document.createElement('p'),{className:'entryNote'}));
  form.hidden=true;note.textContent='';
  const fail=()=>{title.textContent='반에 연결하지 못했어';note.textContent='';if(!cover.querySelector('.retry')){const retry=document.createElement('button');retry.className='retry';retry.textContent='다시 연결';retry.onclick=()=>location.reload();cover.append(retry)}};
  try{
   store=await ClassStore.open(ok=>{if(!ok&&joined)message('연결 끊김 · 기다리는 중')});
   const info=await store.getRoom(room);if(!info){title.textContent='반 링크를 다시 확인해 줘';return}
   title.textContent=info.name;
   function start(){
    joined=true;cover.hidden=true;document.body.classList.remove('entering');
    store.watchMove(room,member.sid,onMove);store.watchRoom(room,onRoom);schedule();sharePost();tick();
    if(store.mode==='local')message(member.name+' · 체험 모드');
   }
   if(member.sid){start();return}
   form.hidden=false;input.value=member.name||'';input.focus();
   form.onsubmit=async e=>{
    e.preventDefault();const name=input.value.trim();if(!name)return;
    const found=await store.findByName(room,name).catch(()=>null);
    if(found){
     note.replaceChildren(document.createTextNode('‘'+name+'’ 기록이 이미 있어. 내 기록이면 이어서 하고, 아니면 이름을 바꿔 줘. (예: 12번 김하늘)'));
     const resume=document.createElement('button');resume.type='button';resume.textContent='내 기록이야 · 이어서 하기';
     resume.onclick=()=>{
      const p=found.payload||{};const {screen,applied,...trip}=p;
      try{box.setItem('pacific-notebook-'+room,JSON.stringify(trip))}catch{}
      member={name,sid:found.student,revision:Date.now(),applied:applied||0};remember();location.reload();
     };
     note.append(document.createElement('br'),resume);return;
    }
    member={name,sid:crypto.randomUUID().replaceAll('-',''),revision:0};remember();start();
   };
  }catch(e){console.error(e);fail()}
 }
 enter();
})();
