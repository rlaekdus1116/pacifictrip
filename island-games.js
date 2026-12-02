import {createRound,plants,quay,depot,gaps} from './island-round.js';
import {loadIsland,drawIsland,project,unproject,boardSize} from './island-scene.js';

const stories={
  farm:{title:'장터가 닫히기 전에',subtitle:'할머니의 토란밭',body:'60초 뒤 마지막 장이 끝나. 토란을 캐서 네 포기씩 장터로 날라 줘. 짠물이 밭 안쪽까지 번지고 있어.',
    steps:['토란을 눌러 달려가','잎을 꾹 누르고 초록 칸에서 놓아','줄무늬 천막을 눌러 판매'],start:'밭으로 출발'},
  flood:{title:'마지막 만조',subtitle:'푸나푸티 방파제',body:'큰 만조가 밀려와. 세 골목의 파도를 읽고, 마누와 함께 둑이 터지기 전에 모래주머니를 날라 줘.',
    steps:['물살 예고가 뜬 둑을 눌러','한 포대로 물살 한 겹 방어','빈손이면 창고로 달려가'],start:'골목 지키기'}
};
function mount(ui,farm,finish){
  const cfg=stories[farm?'farm':'flood'];
  ui.root.className='islandArcade '+(farm?'cropArcade':'tideArcade');
  ui.root.innerHTML=`<div class="arcTop"><div><small>${cfg.subtitle}</small><h2>${cfg.title}</h2></div><button class="arcSound" aria-pressed="false">소리 켜기</button><div class="arcTime"><small>남은 시간</small><b></b></div><div class="arcScore"><small></small><b></b></div></div>
  <div class="arcBoard"><canvas aria-label="${cfg.subtitle} 게임 지도"></canvas><div class="arcTargets"></div>
    <div class="arcGauge" hidden><b>당기는 힘</b><div><i></i><em></em><strong></strong></div><small>초록 칸에서 손을 떼!</small></div>
    <div class="arcOverlay"><section><small>${farm?'HARVEST RUN':'HIGH TIDE'}</small><h3>${cfg.title}</h3><p>${cfg.body}</p><ol>${cfg.steps.map(t=>'<li>'+t+'</li>').join('')}</ol><button class="arcGo" disabled>섬을 여는 중…</button></section></div>
  </div><div class="arcControls"><div class="arcRead"><strong></strong><span></span></div><button class="arcAction"></button><button class="arcDash">질주</button></div><footer hidden></footer>`;
  const find=sel=>ui.root.querySelector(sel),board=find('.arcBoard'),canvas=find('canvas'),targets=find('.arcTargets');
  // The existing journal callback writes to this footer before continuing the lesson.
  const oldFoot=ui.foot;find('footer').replaceWith(oldFoot);oldFoot.hidden=true;
  const overlay=find('.arcOverlay'),intro=overlay.innerHTML,gauge=find('.arcGauge'),action=find('.arcAction'),dash=find('.arcDash');
  const timer=find('.arcTime b'),score=find('.arcScore b'),read=find('.arcRead strong'),message=find('.arcRead span');
  find('.arcScore small').textContent=farm?'판매 수입':'막은 물살';
  let game=createRound(farm),images,prev=performance.now(),lastDraw=-1,holding=null,ended=false;
  const points=farm?[...plants.map((p,i)=>({...p,i,kind:'plant',name:(i+1)+'번 토란'})),{...quay,kind:'market',name:'장터'}]:
    [...gaps.map((p,i)=>({...p,i,kind:'wall',name:['서쪽 둑','가운데 둑','동쪽 둑'][i]})),{...depot,kind:'depot',name:'포대 창고'}];
  const soundButton=find('.arcSound');
  let audio=null,sound=false,lastCue=null;
  soundButton.onclick=()=>{
    if(!audio){
      const Audio=window.AudioContext||window.webkitAudioContext;
      if(!Audio){soundButton.disabled=true;return}
      audio=new Audio();
    }
    audio.resume().catch(()=>{});
    sound=!sound;soundButton.setAttribute('aria-pressed',String(sound));
    soundButton.textContent=sound?'소리 끄기':'소리 켜기';if(sound)chime('coin');
  };
  function chime(kind){
    if(!sound||!audio)return;
    const notes=kind==='coin'?[659,988,1318]:kind==='salt'?[240,142]:kind==='splash'?[370,550]:[440,635];
    notes.forEach((hz,i)=>{
      const osc=audio.createOscillator(),gain=audio.createGain(),at=audio.currentTime+i*.065;
      osc.type=kind==='salt'?'triangle':'sine';osc.frequency.value=hz;
      gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(.075,at+.01);
      gain.gain.exponentialRampToValueAtTime(.0001,at+.15);
      osc.connect(gain);gain.connect(audio.destination);osc.start(at);osc.stop(at+.16);
    });
  }
  const keys=[];
  function go(p){game.move(p.x,p.y,p.kind,p.i)}
  for(const p of points){
    const b=document.createElement('button');b.className='arcPoint '+p.kind;b.setAttribute('aria-label',p.name);b.title=p.name;
    const [x,y]=project(p.x,p.y,p.kind==='plant'?.58:p.kind==='market'?.83:.2);
    b.style.left=x/boardSize.w*100+'%';b.style.top=y/boardSize.h*100+'%';
    b.onpointerdown=e=>{
      if(game.s.phase!=='play')return;
      e.preventDefault();b.setPointerCapture(e.pointerId);
      if(p.kind==='plant' && game.s.focus===p.i){holding={id:e.pointerId,plant:p.i};game.beginPull()}
      else {go(p);holding=p.kind==='plant'?{id:e.pointerId,plant:p.i}:null}
    };
    b.onpointerup=e=>release(e.pointerId);
    b.onpointercancel=()=>cancel();
    b.onclick=e=>{if(e.detail===0)go(p)};
    targets.append(b);keys.push(b);
  }
  function cancel(){holding=null;game.cancelPull()}
  function release(id){if(holding?.id!==id)return;holding=null;game.endPull()}
  function pull(id){if(game.s.focus===null)return;holding={id,plant:game.s.focus};game.beginPull()}
  function useful(){
    const s=game.s;
    if(farm){if(s.focus===null)go({...quay,kind:'market'})}
    else go({...depot,kind:'depot'});
  }
  action.onpointerdown=e=>{
    if(game.s.phase!=='play')return;e.preventDefault();action.setPointerCapture(e.pointerId);
    if(farm && game.s.focus!==null)pull(e.pointerId);else useful();
  };
  action.onpointerup=e=>release(e.pointerId);action.onpointercancel=cancel;
  action.onclick=e=>{if(e.detail===0){if(farm&&game.s.focus!==null){if(game.pulling)release('key');else pull('key')}else useful()}};
  dash.onclick=()=>game.dash();
  canvas.onpointerdown=e=>{
    if(game.s.phase!=='play')return;
    const r=canvas.getBoundingClientRect();
    const p=unproject((e.clientX-r.left)/r.width*boardSize.w,(e.clientY-r.top)/r.height*boardSize.h);
    cancel();game.move(p.x,p.y);
  };
  function updateHUD(){
    const s=game.s;timer.textContent=Math.ceil(s.left)+'초';timer.parentNode.classList.toggle('urgent',s.left<=10);
    score.textContent=farm?s.coins+'코인':s.held+'회';
    read.textContent=farm?'바구니 '+s.basket.length+'/4  ·  수확 '+s.harvested+'/12':'포대 '+s.bags+'/2  ·  파도 '+Math.min(s.waveIndex+1,s.attacks.length)+'/'+s.attacks.length;
    const generic=farm?(s.focus!==null?'잎을 누른 채 초록 칸까지 기다려.':s.basket.length===4?'장터를 눌러 바구니를 비워!':'밭의 토란을 눌러 이동해.'):(s.bags?'다가오는 물살의 숫자만큼 포대를 쌓아.':'창고로 가서 두 포대를 채워!');
    message.textContent=s.until>s.elapsed?s.message:generic;
    dash.disabled=s.phase!=='play'||s.focus!==null||s.elapsed<s.dashReady;
    dash.textContent=s.elapsed<s.dashReady?'질주 '+Math.ceil(s.dashReady-s.elapsed)+'초':'질주';
    action.textContent=!farm?'창고로':s.focus!==null?'꾹 당기기':'장터로';
    action.disabled=s.phase!=='play'||(farm?s.focus===null&&!s.basket.length:s.bags===2);
    gauge.hidden=s.focus===null||s.phase!=='play';gauge.querySelector('strong').style.left=(s.pull*100)+'%';
    keys.forEach((b,index)=>{b.hidden=s.phase!=='play'||!!(farm&&index<12&&s.crop[index].picked)});
  }
  function end(){
    if(ended)return;ended=true;cancel();updateHUD();
    const s=game.s;finish(game.result());
    overlay.hidden=false;overlay.innerHTML=`<section><small>${farm?'MARKET CLOSED':'TIDE REPORT'}</small><h3>${farm?(s.harvested===12&&!s.basket.length?'완판! 장터 마감':'오늘 장 마감'):'만조가 지나갔어'}</h3><b class="arcTotal"></b><p></p><div class="arcEnd"><button class="arcAgain">다시 도전</button><button class="arcGo">사진으로 계속</button></div></section>`;
    overlay.querySelector('.arcTotal').textContent=farm?s.coins+' 코인':s.damage.filter(d=>!d).length+' / 3 골목 보호';
    overlay.querySelector('p').textContent=game.result();
    overlay.querySelector('.arcGo').onclick=()=>oldFoot.querySelector('button').click();
    overlay.querySelector('.arcAgain').onclick=()=>{game=createRound(farm);ended=false;launch()};
  }
  function launch(){
    game.start();overlay.hidden=true;prev=performance.now();updateHUD();
  }
  function tick(now){
    if(!ui.root.isConnected||!document.getElementById('dialog').open){audio?.close().catch(()=>{});return}
    if(game.s.phase==='play'){
      game.tick(Math.max(0,(now-prev)/1000));
      if(holding&&holding.plant===game.s.focus&&!game.pulling)game.beginPull();
      const cue=game.s.fx.at(-1);
      if(cue&&cue!==lastCue){lastCue=cue;chime(cue.kind)}
      if(game.s.done)end();
    }
    prev=now;
    if(now-lastDraw>=33){
      drawIsland(canvas,images,game,now/1000);updateHUD();lastDraw=now;
    }
    requestAnimationFrame(tick);
  }
  async function load(){
    try{images=await loadIsland(farm)}catch{
      const retry=find('.arcGo');retry.textContent='그림 다시 불러오기';retry.disabled=false;retry.onclick=load;return;
    }
    if(!ui.root.isConnected)return;
    overlay.innerHTML=intro;const button=overlay.querySelector('.arcGo');
    button.disabled=false;button.textContent=cfg.start;button.onclick=launch;updateHUD();
    requestAnimationFrame(tick);
  }
  load();
}
export const defendHouse=(ui,finish)=>mount(ui,false,finish);
export const harvestTaro=(ui,finish)=>mount(ui,true,finish);
