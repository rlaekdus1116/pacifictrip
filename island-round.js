// Metres on the island. North points towards the houses and the market.
export const rows = [-2.8, -.5, 1.8];
export const plants = rows.flatMap(y => [-4.4,-2.2,0,2.2].map(x => ({x,y})));
export const quay = {x:4.65,y:1.25};
export const depot = {x:-5.45,y:-.65};
export const gaps = [-4.2,0,4.2].map(x=>({x,y:-2.55}));
const lanes = ['서쪽','가운데','동쪽'];
const clamp = (v,a,b)=>Math.min(b,Math.max(a,v));

export function createRound(farm, random=Math.random) {
  let clock=0, waveIndex=0, combo=0, lastDash=-99, pullStart=null;
  const waves=[6,11,16,20.7,25.2,29.2,33,36.8,40];
  const attacks=waves.map((at,i)=>{
    const lane=Math.floor(random()*3);
    const threats=[{lane,power:i>3&&i%2===0?2:1}];
    if(i>=5) threats.push({lane:(lane+1+i%2)%3,power:1});
    return {at,threats};
  });
  const crop=plants.map((p,i)=>({picked:false,bad:false,i}));
  // Damage begins near the sea, and the salt front advances during the harvest.
  const order=plants.map((p,i)=>({i,rank:p.y*.30+random()*1.6})).sort((a,b)=>a.rank-b.rank);
  const flags=[0,18,36], salts=[3,2,2];
  let front=0,exposed=0;
  const s={farm,time:farm?60:40,phase:'ready',x:farm?3.65:-4.9,y:farm?.35:0,
    dx:0,dy:-1,moving:false,goal:null,focus:null,elapsed:0,left:farm?60:40,
    crop,basket:[],good:0,bad:0,coins:0,harvested:0,bags:2,wall:[0,0,0],
    held:0,leaks:0,damage:[0,0,0],hits:[],fx:[],message:'',until:0,pull:0,
    dashUntil:0,dashReady:0,attacks,waveIndex:0,done:false,perfect:0,combo:0};
  function say(message,life=2.3){s.message=message;s.until=clock+life}
  function burst(x,y,text,kind){s.fx.push({x,y,text,kind,at:clock})}
  function start(){s.phase='play';say(farm?'밭에서 잎이 무성한 토란을 골라!':'첫 파도가 올 둑에 모래주머니를 쌓아!',3.5)}
  function move(x,y,kind='ground',i=null){
    if(s.phase!=='play'||s.done)return;
    if(kind==='plant' && (crop[i].picked||s.basket.length>=4)){
      if(s.basket.length===4)say('바구니가 찼어. 줄무늬 천막 장터로 가자!');return;
    }
    s.focus=null;pullStart=null;s.goal={x:clamp(x,-6.4,6.4),y:clamp(y,-3.65,2.4),kind,i};
  }
  function arrival(g){
    if(g.kind==='depot'){s.bags=2;burst(s.x,s.y,'주머니 ×2','sand');say('파도 예고가 뜬 둑으로 가!')}
    if(g.kind==='wall'){
      if(!s.bags){say('창고에서 모래주머니를 가져와!');return}
      if(s.wall[g.i]>=2){say('이 둑은 두 겹이야. 다른 길을 살펴봐!');return}
      s.wall[g.i]++;s.bags--;burst(s.x,s.y,'+'+1+'겹','sand');
      say(s.bags?'한 포대 더 있어. 막을 곳을 골라!':'빈손이야. 창고에서 다시 채워!')
    }
    if(g.kind==='plant'){s.focus=g.i;say('잎을 길게 누르고 초록 구간에서 손을 떼!',4)}
    if(g.kind==='market'){
      if(!s.basket.length){say('판매할 토란을 먼저 캐 와!');return}
      const bad=s.basket.filter(c=>c.bad).length,good=s.basket.length-bad;
      const amount=good*3+bad;
      s.good+=good;s.bad+=bad;s.coins+=amount;s.basket=[];
      burst(s.x,s.y,'+'+amount+' 코인','coin');say('판매 완료 · 건강 '+good+' / 염해 '+bad);
      if(s.harvested===plants.length)end()
    }
  }
  function dash(){
    if(s.phase!=='play'||clock-lastDash<4||s.focus!==null)return;
    lastDash=clock;s.dashUntil=clock+.78;s.dashReady=clock+4;
  }
  function beginPull(){
    if(s.phase!=='play'||s.focus===null||pullStart!==null)return;
    pullStart=clock;
  }
  function endPull(){
    if(pullStart===null||s.phase!=='play')return;
    const i=s.focus, value=meter();pullStart=null;
    if(value<.50||value>.93){combo=0;s.combo=0;say(value<.50?'조금 더 당겨! 초록 구간에서 놓으면 돼.':'힘이 너무 셌어. 초록 구간에서 놓아 봐.');return}
    const item=crop[i];item.picked=true;s.harvested++;s.basket.push(item);s.focus=null;
    const perfect=value>.65&&value<.81;
    if(perfect){s.perfect++;lastDash=-99;s.dashReady=0}
    s.combo=combo=perfect?combo+1:0;
    burst(plants[i].x,plants[i].y,item.bad?'염해 토란':'건강한 토란',item.bad?'salt':'root');
    say((perfect?'딱 맞았어! 질주 충전. ':'')+(item.bad?'짠물에 상한 작은 알이야.':'실한 토란을 캤어!')+' 장터에서 '+(item.bad?1:3)+'코인.');
  }
  function meter(){const v=pullStart===null?0:(clock-pullStart)/1.24%2;return v<=1?v:2-v}
  function end(){s.done=true;s.phase='result';s.goal=null;s.focus=null;s.moving=false;pullStart=null}
  function tick(dt){
    if(s.phase!=='play')return;
    clock=Math.min(s.time,clock+dt);s.elapsed=clock;s.left=Math.max(0,s.time-clock);
    // Arrivals at the deadline cannot settle a sale after the market closes.
    if(farm && clock>=s.time){end();return}
    if(farm && front<flags.length && clock>=flags[front]){
      for(let j=0;j<salts[front];j++){const item=crop[order[exposed++].i];if(!item.picked)item.bad=true}
      if(front>0){burst(-3,-3,'짠물 유입','salt');say('바닷물이 밭으로 더 스며들었어!')}
      front++;
    }
    if(!farm){
      while(waveIndex<waves.length && clock>=waves[waveIndex]){
        const w=attacks[waveIndex++];
        for(const {lane,power} of w.threats){
          const caught=Math.min(s.wall[lane],power), leak=power-caught;
          s.wall[lane]-=caught;s.held+=caught;s.leaks+=leak;s.damage[lane]+=leak;
          s.hits.push({lane,at:clock,leak});
          burst(gaps[lane].x,-2.55,leak?'물 넘침':'방어 성공',leak?'salt':'splash');
        }
        s.waveIndex=waveIndex;
      }
      if(clock>=s.time){end();return}
    }
    s.moving=false;
    if(s.goal){
      const g=s.goal,dx=g.x-s.x,dy=g.y-s.y,d=Math.hypot(dx,dy);
      const speed=(clock<s.dashUntil?7.8:4.2)*(farm&&s.basket.length===4?.82:1),step=dt*speed;
      if(d<=step+.04){s.x=g.x;s.y=g.y;s.goal=null;arrival(g)}
      else {s.dx=dx/d;s.dy=dy/d;s.x+=s.dx*step;s.y+=s.dy*step;s.moving=true}
    }
    s.fx=s.fx.filter(q=>clock-q.at<1.25);s.hits=s.hits.filter(q=>clock-q.at<1.6);
    s.pull=meter();
  }
  function result(){
    if(farm)return '건강 '+s.good+'포기 × 3코인 · 염해 '+s.bad+'포기 × 1코인 · 판매 수입 '+s.coins+'코인. 바구니에 남은 토란 '+s.basket.length+'포기, 밭에 남은 토란 '+(12-s.harvested)+'포기.';
    return '막은 물살 '+s.held+'번 · 넘친 물살 '+s.leaks+'번. '+lanes.map((n,i)=>n+' 골목 '+(s.damage[i]?s.damage[i]+'회 침수':'보호 성공')).join(' · ')+'.';
  }
  return {s,start,move,dash,beginPull,endPull,cancelPull:()=>{pullStart=null},tick,result,
    get pulling(){return pullStart!==null}};
}
