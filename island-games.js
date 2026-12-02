import { landscape, plots, zones } from './island-scene.js';

function node(tag, cls, label) {
  const item = document.createElement(tag);
  item.className = cls;
  if (label) item.textContent = label;
  return item;
}

function round(ui, farm, duration, state, finish) {
  ui.stage.classList.add('islandStage');
  const canvas = node('canvas','islandCanvas');
  canvas.setAttribute('aria-hidden','true');
  const hud = node('div','islandHud');
  const clock = node('b','islandClock',duration+'초');
  const score = node('span','islandScore');
  const feedback = node('p','islandFeedback');
  feedback.setAttribute('role','status');
  const start = node('button','primary islandStart',farm?'수확 시작':'만조 시작');
  const targets = [];
  hud.append(clock,score); ui.stage.append(canvas,hud,start); ui.foot.append(feedback);
  const scene = landscape(canvas,farm);
  let began, lastDraw=-1000, active=false;
  state.elapsed=0; state.ended=false;
  const game = {state,score,feedback,advance(){},result(){},running,stop,target};
  function running() {
    if (active && performance.now()-began >= duration*1000) stop();
    return active && ui.root.isConnected && document.getElementById('dialog').open;
  }
  function target(position, label, action) {
    const button=node('button','islandTarget',label);
    button.hidden=true;
    button.onclick=()=>{if(running())action(button)};
    targets.push({position,button});ui.stage.append(button);return button;
  }
  function stop() {
    if (!active) return;
    active=false;state.ended=true;
    state.elapsed=Math.min(duration,(performance.now()-began)/1000);
    clock.textContent=Math.ceil(duration-state.elapsed)+'초';
    targets.forEach(({button})=>button.hidden=true);
    scene.draw(state,state.elapsed);
    const result=game.result();
    ui.lead.textContent=result; finish(result);
  }
  function tick(time) {
    if (!ui.root.isConnected || !document.getElementById('dialog').open || state.ended) return;
    if(active){
      if(!running())return;
      state.elapsed=Math.max(0,(time-began)/1000);
      clock.textContent=Math.ceil(duration-state.elapsed)+'초';
      game.advance();
      if(state.ended)return;
    }
    if (time-lastDraw>=50) {
      scene.draw(state,time/1000);
      targets.forEach(({position,button})=>{
        const [x,y]=scene.project(position);
        button.style.left=x+'px';button.style.top=y+'px';
      });
      lastDraw=time;
    }
    requestAnimationFrame(tick);
  }
  start.onclick=()=>{
    start.remove();began=performance.now();active=true;
    targets.forEach(({button})=>button.hidden=false);
    game.advance();
  };
  requestAnimationFrame(tick);
  return game;
}

export function defendHouse(ui,finish) {
  const state={open:[true,false,true]};
  const g=round(ui,false,30,state,finish);
  const labels=['왼쪽','가운데','오른쪽'];
  let blocked=0, leaked=0, nextWave=2.7, previous=-1;
  const buttons=zones.map((x,i)=>g.target([x,.5,1.5],labels[i],()=>{
    if(!state.open[i])return;
    state.open[i]=false;blocked++;
    g.feedback.textContent=labels[i]+' 틈에 모래주머니를 쌓았어.';
    paint();
  }));
  function paint(){
    g.score.textContent='막은 횟수 '+blocked+' · 넘친 횟수 '+leaked;
    buttons.forEach((b,i)=>{
      b.textContent=labels[i]+(state.open[i]?' 막기':' ✓');
      b.disabled=!state.open[i];
    });
  }
  g.advance=()=>{
    if(state.elapsed<nextWave)return;
    leaked+=state.open.filter(Boolean).length;
    const i=(previous+1+Math.floor(Math.random()*2))%3;
    state.open[i]=true;previous=i;
    nextWave+=Math.max(.85,2.7-state.elapsed*.07);
    g.feedback.textContent=labels[i]+' 둑으로 물이 밀려와!';
    paint();
  };
  g.result=()=>'30초가 지났어. 높아진 바닷물이 둑을 넘어 골목으로 들어왔어. 물길을 '+blocked+'번 막았고, 제때 못 막아 물이 넘친 횟수는 '+(leaked+state.open.filter(Boolean).length)+'회야. 모래주머니를 쌓아도 다음 파도에 물이 다시 들어올 수 있어.';
  paint();
}

export function harvestTaro(ui,finish) {
  ui.stage.classList.add('harvestStage');
  const state={picked:plots.map(()=>false)};
  // Each run has both qualities. Salt exposure is more likely by the shore.
  const risk=plots.map(({x},i)=>({i,risk:Math.random()*1.5-x*.13}));
  risk.sort((a,b)=>b.risk-a.risk);
  const damaged=new Set(risk.slice(0,5).map(p=>p.i));
  const g=round(ui,true,60,state,finish);
  let basket=[], healthy=0,salty=0,coins=0,arrival=null;
  const market=node('button','primary islandMarket','장터로 가져가 팔기');
  ui.foot.append(market);
  const buttons=plots.map(({x,z},i)=>g.target([x,.45,z],String(i+1),()=>{
    if(arrival!==null || basket.length===4 || state.picked[i])return;
    state.picked[i]=true;basket.push(i);
    state.reveal={index:i,bad:damaged.has(i),until:performance.now()+1200};
    g.feedback.textContent=damaged.has(i)?'짠물이 스며들어 알이 작아. 장터 가격은 1코인이야.':'알이 단단하게 여물었어! 장터 가격은 3코인이야.';
    paint();
  }));
  function paint(){
    state.load=basket.length;
    g.score.textContent='바구니 '+basket.length+'/4 · '+coins+'코인';
    buttons.forEach((b,i)=>{
      b.hidden=state.picked[i];b.disabled=arrival!==null || basket.length>=4;
      b.setAttribute('aria-label',(i+1)+'번 토란 캐기');
    });
    market.disabled=!basket.length || arrival!==null;
    market.textContent=arrival!==null?'장터로 운반 중…':'장터로 가져가 팔기 ('+basket.length+'포기)';
  }
  market.onclick=()=>{
    if(!g.running() || !basket.length || arrival!==null)return;
    state.departed=performance.now();arrival=state.departed+1600;paint();
  };
  g.advance=()=>{
    if(arrival===null || performance.now()<arrival)return;
    const bad=basket.filter(i=>damaged.has(i)).length,good=basket.length-bad;
    const earned=good*3+bad;
    healthy+=good;salty+=bad;coins+=earned;arrival=null;state.departed=null;basket=[];
    g.feedback.textContent='장터에서 '+earned+'코인을 받았어. 다음 바구니를 채워 봐.';
    paint();
    if(healthy+salty===plots.length)g.stop();
  };
  g.result=()=>{
    market.remove();
    return (healthy+salty===12?'전부 팔았어!':'장터가 닫혔어!')+' 건강한 토란 '+healthy+'포기 × 3코인, 소금물 피해 토란 '+salty+'포기 × 1코인. 수입은 '+coins+'코인이고, 바구니에 '+basket.length+'포기, 밭에 '+state.picked.filter(v=>!v).length+'포기가 남았어.';
  };
  g.feedback.textContent='왼쪽은 바다와 가까운 밭이야. 토란을 캐면 상태를 알 수 있어.';
  paint();buttons.forEach(b=>b.hidden=true);
}
