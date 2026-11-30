const byId = id => document.getElementById(id);
const stories = {
 shore:[['field/coast.webp','바다와 해변에 밀려온 쓰레기'],['field/surf.webp','파도에 실려 오는 페트병과 그물'],['field/beach.webp','모래에 남은 플라스틱 조각']],
 turtle:[['field/bite.webp','먹이로 착각해 비닐을 입에 문 거북'],['field/turtle.webp','비닐에 다가가는 거북'],['photos/nature-3.webp','대보초에서 헤엄치는 바다거북']],
 reef:[['field/white-coral.webp','하얗게 변한 산호와 색이 남은 산호'],['photos/nature-2.webp','대보초에서 촬영한 산호 백화'],['photos/nature-0.webp','다양한 색의 산호 군락']]
};
export function mountGallery(id,figure,onSeen){
 const photos=stories[id];if(!photos)return;
 let current=0;const seen=new Set();
 const image=figure.querySelector('img');
 const controls=document.createElement('div');controls.className='seaGallery';
 controls.innerHTML='<button type="button" aria-label="이전 장면">‹</button><span aria-live="polite"></span><button type="button" aria-label="다음 장면">›</button>';
 figure.append(controls);
 function paint(change){
  current=(current+change+photos.length)%photos.length;
  const [src,caption]=photos[current];image.src=src;image.alt=caption;seen.add(current);if(change)onSeen?.();
  controls.querySelector('span').textContent=(current+1)+' / '+photos.length+'　'+caption;
 }
 const [prev,next]=controls.querySelectorAll('button');prev.onclick=()=>paint(-1);next.onclick=()=>paint(1);
 let start;figure.ontouchstart=e=>start=e.changedTouches[0].clientX;figure.ontouchend=e=>{const delta=e.changedTouches[0].clientX-start;if(Math.abs(delta)>45)paint(delta<0?1:-1)};
 figure.onkeydown=e=>{if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();paint(e.key==='ArrowRight'?1:-1)}};paint(0);
 return {seen:()=>seen.size,total:photos.length};
}
import {pictures as evidence} from './photo-scenes.js';
export function meeting(open,done,entry){
 tripState.field ||= {};
 const record=tripState.field.council ||= {};
 const button=(label,action)=>{const b=document.createElement('button');b.type='button';b.className='primary';b.textContent=label;b.onclick=action;return b};
 function layout(title,photo,body){
  open('<div class="fieldLayout diaryScene"><figure class="locationShot"><img alt=""></figure><section class="investigate"><small>투발루 · 마을 대책 회의</small><h2></h2><div class="meetingBody"></div></section></div>');
  const root=byId('dialogContent');root.querySelector('h2').textContent=title;const img=root.querySelector('img');img.src=photo[0];img.alt=photo[1];
  const space=root.querySelector('.meetingBody');const p=document.createElement('p');p.textContent=body;space.append(p);return space;
 }
 const tasks=[
  {name:'식수 배달',effect:'빗물통이 빈 이웃에게 오늘 마실 물이 도착했어.',wait:'젖은 짐은 두 번째 차를 기다려.'},
  {name:'젖은 짐 옮기기',effect:'마누네 가족이 젖은 이불과 책을 마른 곳으로 옮겼어.',wait:'물이 필요한 이웃은 두 번째 차를 기다려.'}
 ];
 function assembly(){
  const panel=layout('차 한 대로 무엇부터 할까?',['field/council.webp','마을 대책 회의'],'마을에 쓸 수 있는 차는 한 대야. 물을 기다리는 이웃과 젖은 짐을 옮길 가족이 있어. 첫 번째 목적지를 정해 봐.');
  tasks.forEach((task,i)=>panel.append(button(task.name+' 먼저',()=>{record.first=i;record.idea=task.name+' 먼저';saveTrip();dispatch(i)})));
 }
 function dispatch(i){
  const first=tasks[i],second=tasks[1-i];
  const panel=layout(first.name+'에 차가 도착했어',i===0?evidence.rain:evidence.home,first.effect+' '+first.wait);
  classVote(panel);
  panel.append(button('이제 '+second.name+' 출발',()=>{
   record.order=[first.name,second.name];saveTrip();
   const discussion=layout('두 번째 운행을 마쳤어',['field/council.webp','주민들의 대화'],second.effect+' 마누가 물어. “오늘 서로 도울 수는 있었어. 그런데 우리 마을만으로 바다가 높아지는 걸 멈출 수 있을까?”');
   discussion.append(button('주민의 이야기 듣기',()=>{
    const next=layout('세계에 우리 이야기를 전하자',['field/council.webp','모여 앉은 마을 주민들'],'“물과 짐은 옮겼지만 다음 만조에도 골목에 물이 들어올 거야. 바다가 높아지는 걸 멈추려면 다른 나라들과 함께해야 해.”');
    next.append(button('세계 청소년 기후 포럼으로',compose));
   }));
  }));
 }
 function compose(){
  const choice=evidence[record.picture]?record.picture:'home';
  const space=layout('세계 청소년 기후 포럼',evidence[choice],'네가 투발루 대표야. 세계의 친구들에게 보여 줄 장면을 고르고 한 문장으로 들려줘.');
  const options=document.createElement('div');options.className='sceneChoices';space.append(options);
  Object.entries(evidence).forEach(([key,[src,caption]])=>{const b=button(caption,()=>{record.picture=key;saveTrip();compose()});b.className='photoOption';const thumb=document.createElement('img');thumb.src=src;thumb.alt='';b.prepend(thumb);b.setAttribute('aria-pressed',key===choice);options.append(b)});
  const label=document.createElement('label');label.htmlFor='worldSpeech';label.textContent='이 사진에서 세계 친구들이 꼭 봐 줬으면 하는 건…';
  const message=document.createElement('textarea');message.id='worldSpeech';message.value=record.speech||'';message.maxLength=500;
  const present=button('세계 무대에서 발표하기',()=>{record.picture=choice;record.speech=message.value.trim();record.published={picture:choice,speech:record.speech};record.presented=true;saveTrip();forum()});
  present.disabled=!message.value.trim();message.oninput=()=>{record.speech=message.value;present.disabled=!message.value.trim();saveTrip()};space.append(label,message,present);
 }
 function forum(){
  open('<section class="worldForum"><header><small>세계 청소년 기후 포럼 · 모의 발표</small><h2>투발루에서 온 목소리</h2></header><article><img><blockquote></blockquote></article><footer></footer></section>');
  const root=byId('dialogContent'),img=root.querySelector('img'),pic=evidence[record.picture]||evidence.home;img.src=pic[0];img.alt=pic[1];root.querySelector('blockquote').textContent=record.speech;
  const footer=root.querySelector('footer');if(window.classLive?.on)footer.append(button('우리 반 발표 보기',classWall));footer.append(button('발표문 고치기',compose),button('한국 친구의 입장으로 이어가기',()=>{
   record.finished=true;const title='세계에 전한 마을의 목소리';const text=(record.idea||'마을 회의')+' · 마을만으로는 해수면 상승을 멈출 수 없어.\n'+record.speech;const old=tripState.notes.find(n=>n.title===title);if(old)old.text=text;else tripState.notes.push({title,text});
   tripState.brain ||= {role:1,turns:[[],[]]};tripState.brain.role=1;
   if(!tripState.brain.turns[0].length)tripState.brain.turns[0].push({a:record.speech,q:'한국의 친구는 이 말을 듣고 무엇을 떠올릴까?'});
   saveTrip();byId('dialog').close();done()
  }));
 }
 /* 우리 반은 무엇을 먼저 골랐을까 (반 링크로 들어왔을 때만) */
 function live(render){
  if(!window.classLive?.on)return;
  if(window.stopClassLive)window.stopClassLive();
  const stop=window.classLive.watchPosts(render);window.stopClassLive=()=>{stop();window.stopClassLive=null};
  byId('dialog').addEventListener('close',()=>window.stopClassLive?.(),{once:true});
 }
 function classVote(panel){
  if(!window.classLive?.on)return;
  const box=document.createElement('div');box.className='classVote';panel.append(box);
  live(posts=>{
   if(!box.isConnected)return;
   const n=[0,1].map(i=>posts.filter(p=>p.first===i).length),sum=n[0]+n[1];if(!sum)return;
   box.replaceChildren(Object.assign(document.createElement('strong'),{textContent:'우리 반 '+sum+'명의 첫 번째 선택'}));
   tasks.forEach((task,i)=>{const row=document.createElement('div');row.className='voteRow';const bar=document.createElement('i');bar.style.width=Math.round(n[i]/sum*100)+'%';
    row.append(Object.assign(document.createElement('span'),{textContent:task.name}),bar,Object.assign(document.createElement('b'),{textContent:n[i]+'명'}));box.append(row)});
  });
 }
 function classWall(){
  open('<section class="classWall"><header><small>세계 청소년 기후 포럼</small><h2>우리 반이 세계에 전한 장면</h2></header><div class="wallGrid"></div><footer></footer></section>');
  const root=byId('dialogContent'),grid=root.querySelector('.wallGrid');
  root.querySelector('footer').append(button('내 발표로 돌아가기',forum));
  live(posts=>{
   if(!grid.isConnected)return;
   const list=posts.filter(p=>p.speech&&evidence[p.picture]).sort((a,b)=>(b.updated||0)-(a.updated||0));
   grid.replaceChildren();
   if(!list.length)grid.append(Object.assign(document.createElement('p'),{textContent:'아직 발표한 친구가 없어.'}));
   list.forEach(p=>{const card=document.createElement('article');if(p.student===window.classLive.me)card.className='mine';const img=document.createElement('img');img.src=evidence[p.picture][0];img.alt=evidence[p.picture][1];
    card.append(img,Object.assign(document.createElement('blockquote'),{textContent:p.speech}),Object.assign(document.createElement('small'),{textContent:p.nickname}));grid.append(card)});
  });
 }
 if(entry==='forum')compose();else if(entry==='council')assembly();else if(record.presented&&record.speech)forum();else assembly();
}
