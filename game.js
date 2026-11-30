import {villageWalk} from './village-walk.js';
import {meeting} from './voices.js';
import {enterLagoon} from './pilot.js';
import {buildVillage,buildHome} from './atoll.js';
import {investigate,voyage,brainstorm} from './field.js';
import {walkingRoute} from './route.js';
import {upgradeNature,isIslandLand} from './nature.js';
import * as THREE from './vendor/three.module.js';
let scene,camera,renderer,player,water,beacon,world,clock,started=false,active=false,last=0,walking=0;const keys={},colliders=[],decor=[];let natureTick=null;let angle=0,destination=null;const boxGeo=new THREE.BoxGeometry(1,1,1), mats=new Map();
let waypoints=[];
function moveTo(point){if(region==='home')point={x:Math.max(-10.7,Math.min(10.7,point.x)),z:Math.max(-7.8,Math.min(7.8,point.z))};waypoints=walkingRoute({x:player.position.x,z:player.position.z},point,colliders);destination=waypoints.shift()||null}
function inputKey(e){return ({KeyW:'w',KeyA:'a',KeyS:'s',KeyD:'d',KeyE:'e'})[e.code]||e.key}
const mat=(color)=>{if(!mats.has(color))mats.set(color,new THREE.MeshStandardMaterial({color,roughness:1}));return mats.get(color)};
function box(w,h,d,color,x,y,z,parent=world){const m=new THREE.Mesh(boxGeo,mat(color));m.scale.set(w,h,d);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
function cylinder(r1,r2,h,color,x,y,z,n=8,parent=world){const m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,n),mat(color));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
function palm(x,z,s=1){const g=new THREE.Group();g.position.set(x,.2,z);g.scale.setScalar(s);world.add(g);const trunk=cylinder(.24,.4,4.7,'#ac8060',0,2.35,0,6,g);trunk.rotation.z=.09;for(let i=0;i<6;i++){const leaf=box(3.8,.2,.9,i%2?'#497d51':'#609a58',Math.cos(i*Math.PI/3)*1.4,4.9,Math.sin(i*Math.PI/3)*1.4,g);leaf.rotation.y=-i*Math.PI/3;leaf.rotation.z=i%2?.15:-.15}cylinder(.8,.2,.7,'#78a65d',0,5.1,0,5,g)}
function human(x,z,color='#e9a74e',parent=world){let g=new THREE.Group();parent.add(g);g.position.set(x,.4,z);box(.95,1.2,.55,color,0,1.55,0,g);box(.7,.7,.7,'#e8b78c',0,2.5,0,g);box(.76,.22,.75,'#393a32',0,2.91,0,g);const l=box(.35,.9,.42,'#344d59',-.25,.55,0,g),r=box(.35,.9,.42,'#344d59',.25,.55,0,g);box(.35,1,.4,'#e8b78c',-.67,1.6,0,g);box(.35,1,.4,'#e8b78c',.67,1.6,0,g);box(.12,.12,.04,'#353c36',-.17,2.53,.36,g);box(.12,.12,.04,'#353c36',.17,2.53,.36,g);g.userData.legs=[l,r];return g}
function house(x,z,color){box(5.5,.35,5,color,x,.6,z);for(const dx of[-2.4,2.4])for(const dz of[-2.2,2.2])box(.25,2.7,.25,'#816d56',x+dx,1.5,z+dz);box(5.5,2.5,.2,color,x,1.9,z-2.5);box(.2,2.5,5,color,x-2.75,1.9,z);box(.2,2.5,5,color,x+2.75,1.9,z);box(1.7,2.5,.2,color,x-1.9,1.9,z+2.5);box(1.7,2.5,.2,color,x+1.9,1.9,z+2.5);const roof=new THREE.Mesh(new THREE.ConeGeometry(4.6,1.7,4),mat('#b46f53'));roof.position.set(x,4,z);roof.rotation.y=Math.PI/4;roof.scale.z=.95;roof.castShadow=true;world.add(roof);box(1,.9,.15,'#8fc4cd',x,2,z-2.65);box(1,.7,1.3,'#8e6c4d',x-1,1.2,z);box(1.3,.15,1.6,'#ecd6ac',x-1,1.65,z);colliders.push({x,z,w:6,d:5.5})}
function label(text,x,y,z){const c=document.createElement('canvas');c.width=512;c.height=100;const ctx=c.getContext('2d');ctx.fillStyle='#ffffff';ctx.roundRect(5,8,502,80,20);ctx.fill();ctx.fillStyle='#285246';ctx.font='bold 32px sans-serif';ctx.textAlign='center';ctx.fillText(text,256,61);const tex=new THREE.CanvasTexture(c),s=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,depthTest:false}));s.position.set(x,y,z);s.scale.set(6.7,1.3,1);world.add(s);return s}
const missions=[
{title:'드디어, 바다에 도착!',text:'노란 표시가 있는 안내원을 만나자.',target:[-12,-8],action:'안내원과 이야기',speaker:'현지 안내원 · 레아',story:'어서 와! 오늘은 바다에서 수영하고, 투발루에 사는 내 친구를 만나러 갈 거야. 먼저 해변을 살펴볼까?',next:'해변으로 출발'},
{title:'파도가 남긴 물건',text:'해변에 떠밀려 온 물건을 조사하자.',target:[-13,9],action:'떠밀려 온 물건 조사',speaker:'첫 번째 발견',story:'예쁜 조개인 줄 알았는데… 페트병과 비닐이야. 파도를 따라 해변까지 떠밀려 왔어.',question:'이 쓰레기는 어디에서 왔을까?',choices:['이 해변에서 버린 쓰레기만 모였어.','다른 곳의 쓰레기도 강과 해류를 따라 왔을 거야.'],correct:1,feedback:'쓰레기는 강을 지나 바다로, 해류를 따라 먼 곳까지 이동할 수 있어.',note:['바다를 건너온 쓰레기','문제: 해양 쓰레기 · 경로: 강과 해류를 따라 이동']},
{title:'해파리가 아니었어',text:'얕은 바다로 들어가 거북 옆 물체를 살펴보자.',target:[-18,17],action:'거북 옆 물체 관찰',speaker:'수영 중 발견',story:'발 옆을 스친 투명한 물체! 가까이 보니 비닐봉지야. 바다거북도 먹이인 줄 알고 다가오고 있어.',question:'거북을 돕는 방법은?',choices:['거북을 쫓아가 붙잡아.','거리를 두고 안내원에게 알려.'],correct:1,feedback:'야생동물을 붙잡지 말고 안내원에게 알려. 비닐을 먹거나 쓰레기에 얽히면 동물이 다칠 수 있어.',note:['먹이처럼 보이는 비닐','영향: 바다 동물이 쓰레기를 먹거나 몸에 얽힐 수 있음']},
{title:'다음 목적지, 투발루',text:'부두의 배로 이동하자.',target:[-6,12],action:'투발루로 출발',speaker:'여행의 다음 장',story:'바다를 건너 투발루 친구 집에 놀러 가기로 했어. 낮은 산호섬에 사는 친구는 어떤 하루를 보내고 있을까?',next:'투발루에 도착'},
{title:'친구 집에 물이 들어와',text:'집 앞의 친구를 만나 침수 흔적을 확인하자.',target:[8,1],action:'친구의 집 조사',speaker:'투발루 친구 · 마누',story:'오늘은 만조야. 바닷물이 높아지면서 집 안까지 물이 들어왔어. 해수면이 점점 높아지면 이런 침수가 더 자주 생길 수 있대.',question:'해수면을 높이는 원인으로 맞는 것은?',choices:['따뜻해진 바닷물의 팽창과 육지의 빙하가 녹는 것','바다 위 배의 수가 늘어나는 것'],correct:0,feedback:'바닷물이 따뜻해지면 부피가 늘고, 육지의 빙하가 녹으면 바다에 물이 더해져. 여기에 만조와 높은 파도가 겹치면 침수 위험이 커져.',note:['물이 들어온 집','문제: 해수면 상승과 침수 · 원인: 바닷물의 열팽창, 육지 빙하의 융해']},
{title:'물은 많은데, 마실 물은?',text:'빗물 저장통 옆에서 주민의 이야기를 듣자.',target:[-9,-2],action:'식수 문제 알아보기',speaker:'섬 주민 · 이나',story:'바닷물이 땅속으로 스며들면 지하수도 짜질 수 있어. 우리는 빗물을 모아 쓰는데, 비가 오래 안 오면 물이 부족해.',question:'주민의 생활에 어떤 영향이 생길까?',choices:['마실 물과 농사에 쓸 물이 부족해질 수 있어.','바닷물이 들어오면 마실 물이 더 많아져.'],correct:0,feedback:'바닷물은 짜서 그대로 마시기 어려워. 해수면 상승은 집뿐 아니라 식수와 농작물에도 영향을 줄 수 있어.',note:['마실 물의 위기','영향: 지하수의 염분 증가 · 식수와 농업용수 부족']},
{title:'함께 지키는 섬',text:'마을 모임에 가서 대응 방법을 고르자.',target:[2,-3],action:'마을 모임 참여',speaker:'마을 회의',story:'오늘 발견한 문제를 함께 해결해 보자. 지금의 피해를 줄이는 일과, 원인을 줄이는 일이 모두 필요해.',question:'가장 알맞은 계획은?',choices:['해변 쓰레기를 한 번 치우면 모든 문제가 끝나.','빗물 저장과 침수 대비를 하고, 쓰레기와 온실가스도 함께 줄여.'],correct:1,feedback:'주민은 침수와 물 부족에 대비하고, 여러 나라가 함께 온실가스와 쓰레기를 줄여야 해.',note:['우리의 대응','적응: 빗물 저장·침수 대비 / 원인 줄이기: 온실가스·쓰레기 감축']},
{title:'여행에서 배운 것',text:'질문 친구와 투발루와 한국의 입장을 바꾸어 보자.',target:[2,-3],action:'두 입장으로 이야기하기',speaker:'여행을 마치며',story:'아름다운 바다에서 쓰레기, 침수, 식수 문제를 만났어. 내가 할 수 있는 일과 함께 바꿔야 할 일은 무엇일까?'}];
function buildWorld(){world=new THREE.Group();scene.add(world);water=new THREE.Mesh(new THREE.PlaneGeometry(300,300),new THREE.MeshStandardMaterial({color:'#4eafbd',transparent:true,opacity:.88,roughness:.3,metalness:.08}));water.rotation.x=-Math.PI/2;water.position.y=-.25;water.receiveShadow=true;scene.add(water);cylinder(29,31,1,'#e4d4a7',0,-.4,0,12);cylinder(24,25,.7,'#a9bf7b',0,-.1,-3,12);box(13,.1,2.4,'#d8c7a3',-5,.31,-8);box(2.4,.11,22,'#d8c7a3',0,.32,-2);box(15,.1,2.4,'#d8c7a3',5,.33,0);for(let i=0;i<8;i++)box(4,.22,1.2,'#a68559',-6,.5,10+i*1.1);box(3,.7,5.8,'#e7e0ca',-6,.5,20);box(2.8,.3,2,'#c8754c',-6,1,20);box(1.2,1,1,'#e7e0ca',-6,1.5,19);
house(8,-4,'#dfb775');house(14,-12,'#92afa2');house(-11,-12,'#b1c9bb');human(-12,-8,'#d98958');human(8,1,'#e0a451');human(-7,-3,'#bf7c73');human(0,-12,'#7593a7');box(3,.3,2,'#a27c54',0,1.2,-14);for(const a of[[-19,-6,1.2],[-18,0,1],[-15,5,1],[-20,-14,1.1],[21,-3,1],[18,5,1.1],[10,10,.9],[5,-19,1.1],[-4,-20,.9],[19,-17,.9]])palm(...a);cylinder(1.3,1.3,2.8,'#a4bdba',-9,1.6,-3,12);cylinder(1.35,1.35,.15,'#6e9494',-9,3.1,-3,12);box(.18,2,.18,'#747f7c',-10,2,-3);box(2,.2,.2,'#747f7c',-10,3,-3);
for(let i=0;i<7;i++){const m=box(.3,.18,.6,['#f1eee1','#c0855e','#8ca9b6'][i%3],-15+(i%3)*1.5,.43,7+Math.floor(i/3)*1.3);m.rotation.y=i;decor.push(m)}const bag=box(.8,.03,1.1,'#e4eef0',-18,.05,17);decor.push(bag);const turtle=new THREE.Group();world.add(turtle);turtle.position.set(-19,-.02,17);cylinder(.7,.8,.35,'#567f54',0,0,0,7,turtle);box(.4,.3,.5,'#95ae70',0,0,.9,turtle);for(const x of[-.8,.8])for(const z of[-.5,.5]){const f=box(.6,.1,.4,'#95ae70',x,0,z,turtle);f.rotation.y=x*z}label('해변',-13,3.5,9);
for(let i=0;i<40;i++){const x=Math.sin(i*17.6)*75,z=Math.cos(i*9.4)*70;if(Math.hypot(x,z)<32)continue;const m=box(2+Math.sin(i)*.6,.02,.1,'#a8d9d9',x,-.15,z);m.castShadow=false;decor.push(m)}
player=human(-5,0,'#f4bb50',scene);box(.7,.7,.3,'#568b79',0,1.6,-.45,player);const ring=new THREE.Mesh(new THREE.RingGeometry(1.1,1.35,32),new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.8,side:THREE.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.y=.08;player.add(ring);
beacon=new THREE.Group();scene.add(beacon);const column=new THREE.Mesh(new THREE.CylinderGeometry(.7,.7,5,16),new THREE.MeshBasicMaterial({color:'#ffd36e',transparent:true,opacity:.22,depthWrite:false}));column.position.y=2.5;beacon.add(column);const marker=new THREE.Mesh(new THREE.OctahedronGeometry(.65),mat('#ffd36a'));marker.position.y=4.6;beacon.add(marker);const r=new THREE.Mesh(new THREE.RingGeometry(1.1,1.5,32),new THREE.MeshBasicMaterial({color:'#ffcf5d',side:THREE.DoubleSide}));r.rotation.x=-Math.PI/2;r.position.y=.1;beacon.add(r);}
let region='reef', reefObjects, reefWalls, reefWater, reefTick, outside, inside;
function makeRegion(build){
 const group=new THREE.Group();world=group;colliders.length=0;
 build({box,cylinder,house,palm,human,label,colliders});
 return {group,walls:[...colliders]};
}
function enterMap(name){
 if(!reefObjects){
   reefObjects=scene.children.filter(o=>!o.isLight&&o!==player&&o!==beacon);
   reefWater=water;reefTick=natureTick;reefWalls=[...colliders];
 }
 if(name===region)return;
 for(const o of reefObjects)scene.remove(o);
 if(outside)scene.remove(outside.group);if(inside)scene.remove(inside.group);
 if(name==='reef'){scene.add(...reefObjects);water=reefWater;natureTick=reefTick;colliders.splice(0,colliders.length,...reefWalls)}
 else{
   if(name==='village')outside ||= makeRegion(buildVillage);else inside ||= makeRegion(buildHome);
   const selected=name==='village'?outside:inside;
   scene.add(selected.group);colliders.splice(0,colliders.length,...selected.walls);
   natureTick=null;
   if(name==='village')scene.add(reefWater);
   reefWater.position.y=-.25;
 }
 renderer.shadowMap.needsUpdate=true;region=name;destination=null;waypoints=[];
 scene.background.set(name==='home'?'#b8c8bf':name==='village'?'#b8d9de':'#b9dce0');
 $('#miniMap span').textContent={reef:'대보초',village:'투발루 마을',home:'마누의 집 안'}[name];
}
function enterHome(){
 enterMap('home');player.position.set(0,.42,6.5);
 Object.assign(missions[4],{target:[3,-2],title:'방 안까지 들어온 바닷물',text:'젖은 공책 옆의 마누에게 다가가 봐.',action:'마누 곁에 서기'});
 syncStage();camera.position.set(0,18,24);
}
const streetStops=[
 [[-13,2],'어제는 걸어갔던 길','“우리 집은 가게 옆 골목 끝이야.” 부두에서 가게로 걸어가 봐.','마누와 골목으로'],
 [[-5.7,2],'골목 끝에 고인 물','가게에서 낮은 골목 입구까지 가 봐.','잠긴 길 살펴보기'],
 [[-12,-11],'물 밖에 있는 언덕길','낮은 골목이 잠겼어. 언덕 쪽으로 돌아가 보자.','언덕에 올라서기'],
 [[8,-11],'학교 옆길','높은 길을 따라 학교까지 걸어가 봐.','학교 옆길로 내려가기'],
 [[13,.1],'돌아서 도착한 마누네 집','이제 어제 걸었던 길과 오늘 걸은 길을 비교해 보자.','두 길 비교하기']
];
let streetReplay=null;
function streetIndex(){return streetReplay??Math.min(4,tripState.field?.village?.walkIndex||0)}
function followStreet(){
 const data=(tripState.field ||= {}).village ||= {};
 if(streetIndex()<4){
  if(streetReplay!==null)streetReplay++;else data.walkIndex=streetIndex()+1;
  saveTrip();syncStage();return;
 }
 villageWalk(()=>{streetReplay=null;enterHome()},'tide');
}
function syncStage(teleport=false){destination=null;waypoints=[];let stage=Math.min(7,Math.max(0,Number(tripState.stage)||0));tripState.stage=stage;
 if(stage!==4||region!=='home')enterMap(stage<4?'reef':'village');
 if(stage===4&&region==='village')Object.assign(missions[4],{target:[13,.1],title:'물에 잠긴 마누의 집',text:'부두에서 마을길을 따라 마누의 집으로 가자.',action:'물에 잠긴 집에 들어가기'});
 if(stage===4&&region==='village'&&(streetReplay!==null||!tripState.field?.village?.finished)){const [target,title,text,action]=streetStops[streetIndex()];Object.assign(missions[4],{target,title,text,action})}
 if(stage===2){
   const reef=tripState.field?.turtle?.finished;
   Object.assign(missions[2],reef?{title:'색이 다른 산호 군락',target:[-12,18],text:'거북을 지나 산호 군락 쪽으로 헤엄쳐 가자.',action:'산호 관찰하기'}:{title:'해파리가 아니었어',target:[-18,17],text:'바다거북 옆으로 헤엄쳐 가자.',action:'거북 바라보기'});
 }
 if(stage===6){
   const council=tripState.field?.garden?.finished;
   Object.assign(missions[6],council?{title:'마을 대책 회의',target:[2,-3],text:'마을 회관에서 주민들과 이야기하자.',action:'회의에 참석하기'}:{title:'할머니의 토란밭',target:[8,5],text:'밭에서 기다리는 할머니에게 가자.',action:'토란밭 살펴보기'});
 }
 const m=missions[stage];$('#chapter').textContent=(stage<4?'대보초':'투발루')+'　'+(stage+1)+' / 8';$('#missionTitle').textContent=m.title;$('#missionText').textContent=m.text;$('#missionProgress').style.width=(stage/7*100)+'%';beacon.position.set(m.target[0],stage>=4?.8:.5,m.target[1]);if(teleport){if(stage===0)player.position.set(-4,.4,-1);else if(stage===4)player.position.set(-19,.45,14);else player.position.set(m.target[0],.4,m.target[1]+4)}water.userData.target=-.25;saveTrip()}
function next(){tripState.stage=Math.min(7,tripState.stage+1);const leavingHome=region==='home';syncStage(tripState.stage===4);if(leavingHome)player.position.set(13,.4,1);if(tripState.stage===7){brainstorm();return}if(tripState.stage===4)toast('투발루에 도착했어. 친구의 집으로 가자.');}
function interact(){if(!active||dialogOpen())return;const m=missions[tripState.stage];if(Math.hypot(player.position.x-m.target[0],player.position.z-m.target[1])>3.1)return;if(tripState.stage===4&&region==='village'){if(streetReplay!==null||!tripState.field?.village?.finished){followStreet();return}enterHome();return}if(tripState.stage===7){brainstorm();return}if(tripState.stage===3){voyage(next,arrive=>enterLagoon(renderer,arrive,resize));return}const stage=tripState.stage;
 if(investigate(stage,()=>{
   if((stage===2&&!tripState.field.reef?.finished)||(stage===6&&!tripState.field.council?.finished))syncStage();
   else next();
 },true))return;const html=`<div class="eyebrow">${m.speaker}</div><h2>${m.title}</h2><p>${m.story}</p>${m.question?`<h3>${m.question}</h3><div class="choices">${m.choices.map((c,i)=>`<button data-choice="${i}">${c}</button>`).join('')}</div><div id="feedback" hidden class="feedback"></div><button class="primary" id="continueTrip" hidden>수첩에 기록하고 계속</button>`:`<button class="primary" id="continueTrip">${m.next}</button>`}`;openModal(html);if(m.question){document.querySelectorAll('[data-choice]').forEach(b=>b.onclick=()=>{const correct=+b.dataset.choice===m.correct;b.classList.add(correct?'correct':'wrong');const f=$('#feedback');f.hidden=false;f.textContent=correct?m.feedback:'다시 생각해 보자. '+(tripState.stage===1?'쓰레기는 물을 따라 이동할 수 있어.':tripState.stage===2?'야생동물과 거리를 두는 것이 좋아.':tripState.stage===4?'기온이 높아지면 물과 얼음은 어떻게 될까?':tripState.stage===5?'바닷물은 짜서 바로 마실 수 없어.':'당장의 피해와 문제의 원인을 모두 생각해 봐.');if(correct){document.querySelectorAll('[data-choice]').forEach(x=>x.disabled=true);$('#continueTrip').hidden=false}})}$('#continueTrip').onclick=()=>{if(m.note&&!tripState.notes.some(n=>n.title===m.note[0]))tripState.notes.push({title:m.note[0],text:m.note[1]});$('#dialog').close();next();if(tripState.stage===7)openModal('<div class="eyebrow">JOURNEY COMPLETE</div><h2>여행이 발견으로 바뀌었어.</h2><p>바다 쓰레기부터 식수 문제까지.<br>네가 찾은 다섯 가지 기록이 수첩에 모였어.</p><button class="primary" id="finishTrip">여행 수첩 완성하기</button>');if($('#finishTrip'))$('#finishTrip').onclick=showRecords};}
function dialogOpen(){return $('#dialog').open}
function animate(t){requestAnimationFrame(animate);const dt=Math.min((t-last)/1000,.35)||0;last=t;if(!active||dialogOpen())return;let dx=(keys.ArrowRight||keys.d?1:0)-(keys.ArrowLeft||keys.a?1:0),dz=(keys.ArrowDown||keys.s?1:0)-(keys.ArrowUp||keys.w?1:0);if(dx||dz){destination=null;waypoints=[]}if(destination&&!dx&&!dz){dx=destination.x-player.position.x;dz=destination.z-player.position.z;if(Math.hypot(dx,dz)<.09){destination=waypoints.shift()||null;dx=0;dz=0}}if(dialogOpen()){dx=0;dz=0}if(dx||dz){const len=Math.hypot(dx,dz);dx/=len;dz/=len;const speed=tripState.stage>=4?10:11.5,step=destination?Math.min(speed*dt,len):speed*dt;let nx=player.position.x+dx*step,nz=player.position.z+dz*step;const hit=(x,z)=>colliders.some(c=>Math.abs(x-c.x)<c.w/2+.3&&Math.abs(z-c.z)<c.d/2+.3);if(!hit(nx,player.position.z))player.position.x=THREE.MathUtils.clamp(nx,region==='home'?-11:-26,region==='home'?11:26);if(!hit(player.position.x,nz))player.position.z=THREE.MathUtils.clamp(nz,region==='home'?-8:-23,region==='home'?8:24);angle=Math.atan2(dx,dz);player.rotation.y=angle;walking+=dt*10;player.userData.legs[0].rotation.x=Math.sin(walking)*.45;player.userData.legs[1].rotation.x=-Math.sin(walking)*.45}else player.userData.legs.forEach(l=>l.rotation.x=0);
const onPier=Math.abs(player.position.x+6)<2&&player.position.z>9&&player.position.z<23;const swimming=region==='village'?((player.position.x/28)**2+(player.position.z/15)**2>1&&!(Math.abs(player.position.x+19)<2&&player.position.z>2&&player.position.z<16)):region==='reef'&&!onPier&&(natureTick?!isIslandLand(player.position.x,player.position.z):Math.hypot(player.position.x,player.position.z+3)>24);player.position.y=swimming?-.4:tripState.stage>=4?.35:.4;if(swimming)player.position.y+=Math.sin(t*.003)*.08;water.position.y=THREE.MathUtils.lerp(water.position.y,water.userData.target||-.25,.02);beacon.children[1].rotation.y=t*.001;beacon.children[1].position.y=4.6+Math.sin(t*.003)*.25;camera.position.lerp(new THREE.Vector3(player.position.x,renderer instanceof SoftRenderer?23:(swimming?9:16),player.position.z+(renderer instanceof SoftRenderer?26:(swimming?14:22))),1-Math.exp(-7*dt));camera.lookAt(player.position.x,0,player.position.z-3);const m=missions[tripState.stage],distance=Math.hypot(player.position.x-m.target[0],player.position.z-m.target[1]);const bearing=Math.atan2(m.target[0]-player.position.x,-(m.target[1]-player.position.z))*180/Math.PI;$('#directionArrow').style.transform=`rotate(${bearing}deg)`;$('#destinationDistance').textContent=distance<3.1?'도착했어':Math.round(distance)+' m';$('#destinationGuide').classList.toggle('arrived',distance<3.1);$('#interact').disabled=false;$('#interact').textContent=distance<=3.1?m.action+' · E':'목적지로 걷기 · '+Math.round(distance)+' m';const c=$('#miniCanvas').getContext('2d');c.fillStyle='#71b8c2';c.fillRect(0,0,150,110);c.fillStyle='#baca91';c.beginPath();if(region==='home')c.rect(52,39,46,29);else c.ellipse(75,53,region==='village'?56:59,region==='village'?25:44,0,0,Math.PI*2);c.fill();c.fillStyle='#aa8d6e';colliders.forEach(h=>c.fillRect(75+h.x*2-6,53+h.z*1.7-5,12,10));c.fillStyle='#ffd15c';c.beginPath();c.arc(75+m.target[0]*2,53+m.target[1]*1.7,4,0,Math.PI*2);c.fill();c.fillStyle='#164f41';c.beginPath();c.arc(75+player.position.x*2,53+player.position.z*1.7,3.5,0,Math.PI*2);c.fill();if(natureTick)natureTick(t);renderer.render(scene,camera);window.captureClassScene?.(renderer.domElement);}
function resize(){if(!renderer)return;const e=$('#gameCanvas');if(!e.clientWidth||!e.clientHeight)return;renderer.setSize(e.clientWidth,e.clientHeight);camera.aspect=e.clientWidth/e.clientHeight;camera.updateProjectionMatrix()}
window.startGame=()=>{active=true;if(!started){try{scene=new THREE.Scene();scene.background=new THREE.Color('#b9dce0');scene.fog=new THREE.Fog('#b9dce0',55,130);try{renderer=new THREE.WebGLRenderer({antialias:true})}catch{renderer=new SoftRenderer()}renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;$('#gameCanvas').append(renderer.domElement);renderer.domElement.addEventListener('pointerdown',e=>{if(dialogOpen())return;const rect=renderer.domElement.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top;if(renderer instanceof SoftRenderer){moveTo({x:(x-rect.width/2)/renderer.scale+camera.position.x,z:(y-rect.height*.51+.4*renderer.scale*.82)/(renderer.scale*.57)+camera.position.z-26})}else{const ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2(x/rect.width*2-1,1-y/rect.height*2),camera);const p=new THREE.Vector3();if(ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),-.4),p))moveTo({x:p.x,z:p.z})}});camera=new THREE.PerspectiveCamera(45,1,.1,250);scene.add(new THREE.HemisphereLight('#fff5e3','#577e7c',2.4));const sun=new THREE.DirectionalLight('#fff2d8',3);sun.position.set(-30,45,20);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-45,right:45,top:45,bottom:-45});sun.shadow.bias=-.001;scene.add(sun);buildWorld();if(!(renderer instanceof SoftRenderer))natureTick=upgradeNature(scene,world,water,player);camera.position.set(0,23,26);syncStage(true);started=true;$('#gameLoading').hidden=true;requestAnimationFrame(animate)}catch(e){console.error('Game initialization:',e);active=false;$('#gameLoading').innerHTML='<div style="text-align:center;padding:30px">이 기기에서 3D 화면을 열지 못했어.<br><button id="fallbackStory" class="detailBtn">이야기로 탐험하기</button></div>';$('#fallbackStory').onclick=()=>fallbackStory();return}}resize()};window.pauseGame=()=>{active=false;destination=null;Object.keys(keys).forEach(k=>delete keys[k])};window.addEventListener('resize',resize);window.addEventListener('blur',()=>Object.keys(keys).forEach(k=>delete keys[k]));document.addEventListener('visibilitychange',()=>{if(document.hidden)Object.keys(keys).forEach(k=>delete keys[k])});window.addEventListener('keydown',e=>{if(!active||dialogOpen())return;const k=inputKey(e);if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','a','s','d','e'].includes(k)){e.preventDefault();keys[k]=true;if(k==='e'&&!e.repeat)interact()}});window.addEventListener('keyup',e=>{keys[inputKey(e)]=false});document.querySelectorAll('[data-key]').forEach(button=>{
 const k=button.dataset.key;let down=0;
 button.onpointerdown=e=>{if(!active||dialogOpen())return;e.preventDefault();down=performance.now();keys[k]=true;button.setPointerCapture(e.pointerId)};
 button.onpointerup=()=>{keys[k]=false;if(!active||dialogOpen()||performance.now()-down>150)return;
 const dx=(k==='ArrowRight')-(k==='ArrowLeft'),dz=(k==='ArrowDown')-(k==='ArrowUp');
 moveTo({x:player.position.x+dx*1.15,z:player.position.z+dz*1.15})};
 button.onlostpointercapture=button.onpointercancel=()=>keys[k]=false
});$('#interact').onclick=()=>{if(!active||!player||dialogOpen())return;const [x,z]=missions[tripState.stage].target;if(Math.hypot(player.position.x-x,player.position.z-z)<=3.1)interact();else moveTo({x,z})};$('#resetGame').onclick=()=>{openModal('<h2>여행을 다시 시작할까?</h2><p>지금까지의 여행 기록이 지워져.</p><button class="primary" id="confirmReset">처음부터 시작</button>');$('#confirmReset').onclick=()=>{tripState.stage=0;tripState.notes=[];tripState.atlas=[];delete tripState.field;delete tripState.brain;delete tripState.leg;tripState.reflection='';saveTrip();$('#dialog').close();if(started)syncStage(true)}};
function fallbackStory(){if(tripState.stage===4&&!tripState.field?.village?.finished){villageWalk(fallbackStory);return}const advanceField=()=>{tripState.stage=Math.min(7,tripState.stage+1);saveTrip();fallbackStory()};if(tripState.stage>=7){brainstorm();return}if(tripState.stage===3){voyage(advanceField);return}if(investigate(tripState.stage,advanceField))return;const m=missions[Math.min(7,tripState.stage)];openModal(`<div class="eyebrow">이야기 탐험</div><h2>${m.title}</h2><p>${m.story}</p>${m.question?`<p>${m.question}</p><div class="choices">${m.choices.map((c,i)=>`<button data-fallback="${i}">${c}</button>`).join('')}</div>`:'<button class="primary" id="fallbackNext">계속</button>'}`);const advance=()=>{if(m.note&&!tripState.notes.some(n=>n.title===m.note[0]))tripState.notes.push({title:m.note[0],text:m.note[1]});tripState.stage=Math.min(7,tripState.stage+1);saveTrip();if(tripState.stage===7)showRecords();else fallbackStory()};document.querySelectorAll('[data-fallback]').forEach(b=>b.onclick=()=>{if(+b.dataset.fallback===m.correct){openModal(`<h2>발견했어!</h2><p>${m.feedback}</p><button class="primary" id="fallbackNext">계속</button>`);$('#fallbackNext').onclick=advance}else toast('다시 생각해 보자.')});if($('#fallbackNext'))$('#fallbackNext').onclick=advance}

class SoftRenderer{
 constructor(){this.domElement=document.createElement('canvas');this.ctx=this.domElement.getContext('2d');this.shadowMap={};this.scale=1;this.lastFrame=0;}
 setPixelRatio(){} setSize(w,h){this.domElement.width=w;this.domElement.height=h;this.scale=Math.min(w/75,h/48)}
 render(scene,camera){const now=performance.now();if(now-this.lastFrame<45)return;this.lastFrame=now;const c=this.ctx,w=this.domElement.width,h=this.domElement.height,sc=this.scale;c.fillStyle='#6dbbc7';c.fillRect(0,0,w,h);scene.updateMatrixWorld(true);const faces=[],v=new THREE.Vector3(),cx=camera.position.x,cz=camera.position.z-26;
 scene.traverse(o=>{if(!o.isMesh||o===water||!o.visible)return;const geo=o.geometry,pos=geo.attributes.position;if(!pos)return;const pts=[];for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);pts.push([w/2+(v.x-cx)*sc,h*.51+(v.z-cz)*sc*.57-v.y*sc*.82,v.z*.82-v.y*.57,v.x,v.y,v.z])}const isGround=Math.max(...pts.map(p=>p[4]))<.4;const idx=geo.index?geo.index.array:null,n=idx?idx.length:pos.count;const color=o.material.color||new THREE.Color('#ffffff');for(let i=0;i<n;i+=3){const a=pts[idx?idx[i]:i],b=pts[idx?idx[i+1]:i+1],d=pts[idx?idx[i+2]:i+2];if(!a||!b||!d)continue;const area=(b[0]-a[0])*(d[1]-a[1])-(b[1]-a[1])*(d[0]-a[0]);if(area>=0&&o.material.side!==THREE.DoubleSide)continue;if([a,b,d].every(p=>p[0]<-100)||[a,b,d].every(p=>p[0]>w+100)||[a,b,d].every(p=>p[1]<-100)||[a,b,d].every(p=>p[1]>h+100))continue;const ux=b[3]-a[3],uy=b[4]-a[4],uz=b[5]-a[5],vx=d[3]-a[3],vy=d[4]-a[4],vz=d[5]-a[5];const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const len=Math.hypot(nx,ny,nz)||1;const light=.69+.29*Math.max(0,(-nx*.4+ny*.85+nz*.3)/len);const srgb=color.clone().convertLinearToSRGB();let fill=`rgb(${Math.round(srgb.r*255*light)},${Math.round(srgb.g*255*light)},${Math.round(srgb.b*255*light)})`;if(tripState.stage>=4&&Math.max(a[4],b[4],d[4])<water.position.y)fill='#83babc';faces.push({a,b,d,depth:(isGround?-10000+o.position.y*100:0)+(a[2]+b[2]+d[2])/3,fill,alpha:o.material.transparent?o.material.opacity:1})}});faces.sort((a,b)=>a.depth-b.depth);for(const f of faces){c.globalAlpha=f.alpha;c.fillStyle=f.fill;c.beginPath();c.moveTo(f.a[0],f.a[1]);c.lineTo(f.b[0],f.b[1]);c.lineTo(f.d[0],f.d[1]);c.closePath();c.fill();c.strokeStyle=f.fill;c.lineWidth=.4;c.stroke()}c.globalAlpha=1;
 c.fillStyle='#ffffffe0';c.font='12px sans-serif';c.fillText('간단한 입체 화면',18,h-15);
 }
}

window.addEventListener('modal-open',()=>{destination=null;Object.keys(keys).forEach(k=>delete keys[k])});

const demo=new URLSearchParams(location.search).get('visit');
if(!classRoom&&['home','beach','forum','sail','helm'].includes(demo)){
 tripState.stage={home:4,beach:1,forum:6,sail:3,helm:3}[demo];
 setMode('game');
 if(demo==='helm'&&started)enterLagoon(renderer,()=>{tripState.leg=3;saveTrip();voyage(next,arrive=>enterLagoon(renderer,arrive,resize))},resize);
 if(demo==='sail'&&started)voyage(next,arrive=>enterLagoon(renderer,arrive,resize));
 if(demo==='beach'&&started)investigate(1,next);
 if(demo==='forum'&&started){tripState.field ||= {};tripState.field.garden ||= {finished:true};investigate(6,next)}
}

window.openClassActivity=async activity=>{
 const d=document.getElementById('dialog');
 if(d.open){await new Promise(resolve=>{d.addEventListener('close',resolve,{once:true});d.close()})}
 if(activity==='travel'){setMode('game');return}
 if(activity==='atlas'){setMode('atlas');return}
 if(activity==='polar'){const {openPolar}=await import('./polar.js');openPolar();return}
 if(activity==='book'){showRecords();return}
 const stage={intro:0,shore:1,turtle:2,reef:2,sail:3,walk:4,tide:4,home:4,water:5,garden:6,stay:6,nation:6,council:6,forum:6,brain:7}[activity];
 if(stage===undefined)return;
 streetReplay=null;tripState.stage=stage;tripState.field ||= {};saveTrip();setMode('game');
 if(started)syncStage(true);
 const advance=()=>{if(started)next();else {tripState.stage=Math.min(7,tripState.stage+1);saveTrip();fallbackStory()}};
 const toHome=()=>{if(started)enterHome();else investigate(4,advance)};
 if(activity==='sail'){tripState.leg=2;saveTrip();if(started)enterLagoon(renderer,()=>{tripState.leg=3;saveTrip();voyage(advance)},resize);else voyage(advance);return}
 if(activity==='walk'&&started){enterMap('village');streetReplay=0;syncStage(true);return}
 if(activity==='walk'||activity==='tide'){villageWalk(toHome,activity==='walk'?'restart':'tide');return}
 if(activity==='intro'){if(!started)fallbackStory();return}
 if(activity==='home'&&started)enterHome();
 if(activity==='brain'){brainstorm();return}
 if(activity==='forum'||activity==='council'){meeting(html=>{openModal(html);d.classList.add('fieldDialog')},advance,activity);return}
 investigate(stage,advance,false,activity);
};
window.dispatchEvent(new Event('class-activities-ready'));

if(!classRoom&&previewActivity)window.openClassActivity(previewActivity);
