import {mountGallery,meeting} from './voices.js';
import {hasPlay,play,choiceOnly} from './hands-on.js';
const el = id => document.getElementById(id);
const MIN_CHARS = 20; // 사진을 보고 쓰는 글의 최소 글자 수
const safe = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const data = {
 shore:['해변에 남은 것','신발을 벗고 바다로 뛰어가려는데, 파도가 지나간 자리에 병과 플라스틱 조각이 남아 있어.','field/beach.webp','해양 쓰레기가 밀려온 해변','파도가 닿은 곳에 무엇이 남아 있는지 살펴봐.'],
 turtle:['거북 바로 앞의 비닐','레아가 헤엄을 멈췄어. 거북이 다가간 곳에 투명한 비닐 한 장이 흔들려.','field/turtle.webp','물속에서 비닐봉지 쪽으로 헤엄치는 거북','거북의 입 주변과 물속에서 비닐이 보이는 모습을 살펴봐.'],
 reef:['색을 잃은 산호','물속을 들여다보니 산호 일부가 하얘졌어. 안내원이 같은 곳에 다시 와서 지켜보고 있대.','photos/nature-2.webp','대보초에서 관찰한 산호 백화','사진을 넘기며 색이 남은 산호와 하얀 산호를 비교해 봐.'],
 home:['마누의 집에 물이 들어왔다','“어제까지 여기서 숙제했는데.” 마누가 가방을 높은 선반에 올려. 방바닥에 비친 창문이 물결에 흔들려.','field/home.webp','물이 들어온 방에서 가방을 들어 올리는 가족','물이 들어온 방에서 가족이 무엇을 하고 있는지 살펴봐.'],
 water:['비를 기다리는 오후','수도꼭지에서 물이 한 방울씩 떨어져. 마누와 할머니는 물통을 내려놓고 맑은 하늘을 바라봐.','field/rain.webp','빗물통 곁에서 다음 비를 기다리는 가족','물통 주변의 사람들과 그들이 바라보는 곳을 살펴봐.'],
 garden:['할머니와 가꾼 밭','마누가 잎을 살짝 들어 올려. 할머니와 함께 심은 토란인데, 밭 한쪽의 잎이 축 처져 있어.','field/garden.webp','시든 토란 잎을 살펴보는 주민','토란 잎의 모양과 밭의 모습을 살펴봐.'],
 council:['마을 사람들이 모인 저녁','모임에서 한 주민이 입을 열어. “물이 들어온 날, 우리 집을 찾아와 준 사람이 있었어요.” 옆에 앉은 마누가 고개를 들어.','field/council.webp','함께 둘러앉아 서로의 이야기를 듣는 마을 사람들','네가 그 자리에 앉아 있다면 어떤 마음을 나누고 싶어?']
};
const chapters={1:['shore'],2:['turtle','reef'],4:['home'],5:['water'],6:['garden','stay','nation','council']};
function openField(html){openModal(html);el('dialog').classList.add('fieldDialog')}
export function investigate(stage,done,walkBetween=false,startId){
 const ids=chapters[stage];if(!ids)return false;
 const journal=tripState.field ||= {};
 let index=startId?ids.indexOf(startId):ids.findIndex(id=>!journal[id]?.finished);
 if(index<0)index=ids.length-1;
 function render(){
  const id=ids[index];
  /* 고르고 이유를 쓰는 활동(떠날까 남을까 · 땅이 잠겨도 나라일까) */
  if(choiceOnly(id)){play(id,openField,()=>{index++;render()});return}
  const [title,story,img,caption,prompt]=data[id];
  if(id==='council'){meeting(openField,done);return}
  const draft=journal[id] ||= {answer:''};
  /* 사진을 보기 전에 먼저 직접 해 본다 (한 번만) */
  if(hasPlay(id)&&!draft.played&&!draft.finished){play(id,openField,()=>{draft.played=true;saveTrip();render()});return}

  openField(`<div class="fieldLayout diaryScene"><figure class="locationShot"><img src="${img}" alt="${caption}"></figure><section class="investigate"><small>${stage<4?'대보초':'투발루'} · 여행 일기</small><h2>${title}</h2><p>${story}</p><label for="observation">이 사진을 보고 든 생각을 자유롭게 적어 봐.</label><p id="lookAt" class="observationHint">${prompt}</p><textarea id="observation" aria-describedby="lookAt" maxlength="850"></textarea><button class="primary" id="saveField">수첩에 담고 계속</button></section></div>`);
  if (id === 'home' || id === 'garden') {
    const replay = document.createElement('button');
    replay.type = 'button';
    replay.textContent = id === 'home' ? '만조 방어 다시 도전' : '토란 수확 다시 도전';
    replay.onclick = () => play(id, openField, render);
    el('dialogContent').querySelector('.investigate').append(replay);
  }
  const input=el('observation'),save=el('saveField');input.value=draft.answer||'';
  /* 사진이 여러 장인 장면은 모두 넘겨 본 뒤에 다음으로 간다 */
  let gallery;const refresh=()=>{const left=gallery&&!draft.finished&&gallery.seen()<gallery.total;const n=input.value.trim().length,short=!draft.finished&&n<MIN_CHARS;save.disabled=left||short||!n;save.textContent=left?'사진 '+gallery.total+'장을 모두 넘겨 봐 ('+gallery.seen()+'/'+gallery.total+')':short?MIN_CHARS+'자 이상 써 봐 ('+n+'/'+MIN_CHARS+')':'수첩에 담고 계속'};
  gallery=mountGallery(id,el('dialogContent').querySelector('figure'),()=>refresh());refresh();
  input.oninput=()=>{draft.answer=input.value;saveTrip();refresh()};
  save.onclick=()=>{draft.finished=true;delete draft.choice;const note={title,text:input.value.trim()};const prior=tripState.notes.find(n=>n.title===title);
   if(prior)prior.text=note.text;else tripState.notes.push(note);
   saveTrip();if(++index<ids.length&&!walkBetween)render();else{el('dialog').close();done()}
  }
 }
 render();return true
}
export function voyage(done,pilot){
 const legs=[
  ['대보초를 떠나며','레아가 밧줄을 풀었어. 긴 항해 끝에 만날 친구에게서 무전이 왔어.','photos/10.webp','대보초 바다','마누의 무전 듣기'],
  ['“우리 집에 오는 길이야?”','“나는 마누야. 바닷물이 골목까지 올라왔어. 배에서 내리면 내가 부두에서 기다릴게.”','field/atoll.webp','위성에서 본 푸나푸티 환초','푸나푸티로 건너가기'],
  ['며칠 뒤, 푸나푸티 앞바다','야자수 너머로 마을이 보여. 배를 좌우로 움직여 부표 사이를 지나면 마누의 집 근처 부두야.','field/lagoon.webp','배 앞에서 바라본 마을 재현 장면',pilot?'배 조종하기':'레아와 부두로 가기'],
  ['“여기야!”','부두 끝에서 마누가 손을 흔들어. “어제 우리 집에 무슨 일이 있었는지 보여 줄게. 같이 가자.”','field/lagoon.webp','섬 앞에 도착한 배 재현 장면','내려서 마누 따라가기']
 ];
 let leg=Math.min(3,tripState.leg||0);
 function show(){
  const [title,message,picture,alt,action]=legs[leg];
  openField('<section class="sailFilm"><img alt=""><div class="radioBox"><small>대보초 · 태평양 · 푸나푸티</small><h2></h2><p></p><button></button></div></section>');
  const root=el('dialogContent'),image=root.querySelector('img');
  image.src=picture;image.alt=alt;root.querySelector('h2').textContent=title;root.querySelector('p').textContent=message;
  const button=root.querySelector('.radioBox button');button.textContent=action;
  button.onclick=()=>{if(leg===3){tripState.leg=0;el('dialog').close();done();return}
   const advance=()=>{tripState.leg=++leg;saveTrip();show()};
   if(leg===2&&pilot)pilot(advance);else advance();
  };
 }
 show()
}
const roleNames=['투발루에 사는 마누','한국에 사는 나'];
function follow(role,text,count){
 const excerpt='“'+Array.from(text).slice(0,34).join('')+(Array.from(text).length>34?'…':'')+'”';
 if(/모르겠|몰라|어려워/.test(text))return role===0?'문턱에 들어온 물과 젖은 가방 중 어느 장면이 더 기억나? 마누에게 왜 그 장면이 중요할까?':'오늘 등교해서 집에 올 때까지 바다와 이어질 것 같은 물건을 하나 떠올려 볼래? 어떤 물건이야?';
 if(count===1&&/빗물|마실 물|식수|물통|물 부족/.test(text))return excerpt+'라고 했어. 물을 쓰는 사람 중 누구의 하루를 떠올렸어?';
 if(count===1&&/쓰레기|비닐|플라스틱/.test(text))return excerpt+'라는 말을 들으면 마누는 어떤 기분일까?';
 const prompts=role===0?['마누의 하루에서 어떤 순간이 떠올랐어?','마누와 생각이 다른 이웃은 누구일까? 그 사람은 무엇을 걱정할까?','두 사람의 이야기를 듣고 어느 부분을 바꾸고 싶어?','마누에게 직접 물어볼 수 있다면 어떤 질문을 건넬래?']:['그 생각을 우리 학교의 어느 장면과 연결할 수 있을까?','그 행동이 투발루 친구의 생활과 어떻게 이어질까? 중간 과정을 추측해 봐.','함께할 사람이 망설인다면 어떤 점을 먼저 물어볼까?','생각한 변화가 생겼는지 무엇을 살펴보면 알 수 있을까?'];
 return excerpt+'라고 했어. '+prompts[(count-1)%prompts.length]
}
export function brainstorm(){
 const bot=tripState.brain ||= {role:0,turns:[[],[]]};const role=bot.role,turns=bot.turns[role];
 const note=tripState.notes.find(n=>n.title==='마누의 집에 물이 들어왔다')||tripState.notes.at(-1);
 const first=role===0?'네가 투발루에 사는 마누라면 오늘 가장 먼저 누구와 어떤 이야기를 하고 싶어?':'한국에서 마누의 발표를 들은 너야. 이 이야기를 누구에게, 어떻게 더 알리고 싶어?';
 openField(`<section class="chatLab"><small>생각을 묻는 여행 친구</small><h2>${roleNames[role]}라면?</h2><div class="roles">${roleNames.map((n,i)=>`<button data-role="${i}" aria-pressed="${role===i}">${n}</button>`).join('')}</div>${note?`<details><summary>내 현장 기록 보기</summary><p>${safe(note.text)}</p></details>`:''}<div class="chatLog" role="log"><p>${first}</p>${turns.map(v=>`<p class="mine">${safe(v.a)}</p><p>${safe(v.q)}</p>`).join('')}</div><form id="chatForm"><label for="idea">내 생각</label><input id="idea" placeholder="떠오른 생각을 적어 봐" maxlength="500" required><button>보내기</button></form><button class="primary" id="roleNext">${role===0?'한국 학생 입장으로 바꾸기':'여행 수첩에 두 입장 담기'}</button></section>`);
 const log=document.querySelector('.chatLog');log.scrollTop=log.scrollHeight;
 function change(r){bot.role=r;saveTrip();brainstorm()}
 document.querySelectorAll('[data-role]').forEach(b=>b.onclick=()=>change(+b.dataset.role));
 el('chatForm').onsubmit=e=>{e.preventDefault();const a=el('idea').value.trim();if(!a)return;turns.push({a,q:follow(role,a,turns.length+1)});saveTrip();brainstorm();el('idea').focus()};
 el('roleNext').onclick=()=>{if(!turns.length){el('idea').focus();toast('네 생각을 먼저 한 줄 적어 봐.');return}if(!role){change(1);return}if(!bot.turns[0].length){change(0);return}tripState.reflection=bot.turns.map((arr,i)=>roleNames[i]+'라면\n'+arr.map(t=>t.a).join('\n')).join('\n\n');saveTrip();showRecords()}
}
