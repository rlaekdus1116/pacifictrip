// Both water levels share the same shore, streets and house coordinates.
const stops={pier:[52,210],shop:[120,158],lane:[226,158],hill:[120,62],school:[332,62],home:[332,158]};
const straight=['pier','shop','lane','home'], detour=['pier','shop','hill','school','home'];
const names={pier:'부두',shop:'가게',lane:'낮은 골목',hill:'언덕',school:'학교',home:'마누의 집'};
const route=ids=>ids.map(id=>stops[id].join(',')).join(' ');
// Distances on the walkable map, measured from the pier through each waypoint.
const walkingPoints={pier:[-19,14],shop:[-13,2],lane:[-5.7,2],hill:[-12,-11],school:[8,-11],home:[13,.1]};
const length=ids=>Math.round(ids.slice(1).reduce((sum,id,i)=>sum+Math.hypot(walkingPoints[id][0]-walkingPoints[ids[i]][0],walkingPoints[id][1]-walkingPoints[ids[i]][1]),0));
export function villageWalk(done,start='walk'){
  tripState.field ||= {};
  const record=tripState.field.village ||= {};
  let step=start==='tide'?4:start==='restart'?0:Math.max(0,Math.min(4,record.step||0)),low=false,rotation=0;
  openModal('<section class="villageLesson"><small>투발루 · 가상 마을</small><h2></h2><div class="islandMap"><svg viewBox="0 0 440 258" role="img" aria-label="푸나푸티를 본뜬 마을길 지도"></svg><button class="rotate" aria-label="지도 방향 돌리기">↻</button></div><div class="streetLegend"></div><p class="streetHint"></p><div class="streetChoices"></div></section>');
  const root=document.querySelector('.villageLesson'),svg=root.querySelector('svg'),hint=root.querySelector('.streetHint');
  document.getElementById('dialog').classList.add('fieldDialog');
  function paint(){
    const compare=step===4;
    root.querySelector('h2').textContent=compare?'같은 만조, 어디까지 잠길까?':'어제는 걸어갔던 길';
    const level=compare&&low?0:1;
    const coast=level?'M0 203 Q60 163 140 168 Q159 163 177 151 Q214 130 251 150 Q285 168 320 173 Q380 181 440 159 V258 H0Z':'M0 209 Q77 183 156 189 Q280 179 350 185 Q407 183 440 178 V258 H0Z';
    const people=['pier','shop','shop','hill','home'];
    const player=stops[people[step]];
    svg.innerHTML=`<g class="villageDrawing"><rect x="-220" y="-200" width="880" height="660" fill="#dce9c6"/>
    <path d="M-20 55 Q90 12 180 26 T480 12 L480 81 Q300 38 170 75 T-20 110Z" fill="#abcb9b"/>
    <polyline points="${route(straight)}" class="street"/><polyline points="${route(detour)}" class="street"/>
    <path d="${coast}" fill="#72cbd1" opacity=".9"/>
    <path d="M13 228q28 -10 53 0m128-26q22-8 44 0m85 22q28-9 63-2" fill="none" stroke="#c6edef" stroke-width="3"/>
    <path d="M43 223l24-37 9 6-22 37Z" fill="#b5895d"/>
    <polyline points="${route(straight)}" class="yesterday" opacity="${compare?1:.5}"/>
    <polyline points="${route(compare?detour:step===3?detour.slice(0,3):step?straight.slice(0,2):['pier'])}" class="today"/>
    ${Object.entries(stops).map(([id,[x,y]])=>`<g><circle cx="${x}" cy="${y}" r="4" fill="#365b52"/>${['shop','school','home'].includes(id)?`<path d="M${x-12} ${y-13}v-14h24v14Z" fill="#f6ddab"/><path d="M${x-16} ${y-26}l16-11 16 11Z" fill="#aa644c"/>`:''}<text x="${x}" y="${y+(id==='pier'?27:18)}">${names[id]}</text></g>`).join('')}
    <g class="walker"><circle r="9" fill="#193f48" stroke="white" stroke-width="3"/></g></g>`;
    const group=svg.querySelector('.villageDrawing');
    group.setAttribute('transform',`rotate(${rotation} 220 129)`);
    group.querySelectorAll('text').forEach(t=>t.setAttribute('transform',`rotate(${-rotation} ${t.getAttribute('x')} ${t.getAttribute('y')})`));
    group.querySelector('.walker').setAttribute('transform',`translate(${player.join(' ')})`);
    root.querySelector('.streetLegend').textContent=compare?'점선  어제의 골목길 '+length(straight)+'m　 실선  오늘의 언덕길 '+length(detour)+'m':'점선  어제 마누가 걸어간 길';
    const hints=['“우리 집은 가게 옆 골목 끝이야!” 마누의 말을 듣고 부두에서 출발해.','가게 앞이야. 어제처럼 골목으로 가 볼까?','골목 바닥이 물에 잠겼어. 마누와 어느 길로 갈까?','언덕에 올라왔어. 학교 옆길로 내려가면 마누네 집이야.',low?'예전 바닷높이에서는 같은 만조에도 골목길이 물 밖에 있어.':'평균 해수면이 높아지자 같은 만조에도 낮은 골목까지 물이 들어와.'];
    hint.textContent=hints[step];
    const buttons=root.querySelector('.streetChoices');buttons.replaceChildren();
    const add=(label,fn,pressed)=>{const b=document.createElement('button');b.textContent=label;if(pressed!==undefined)b.setAttribute('aria-pressed',String(pressed));b.onclick=fn;buttons.append(b)};
    const advance=()=>{step++;record.step=step;saveTrip();paint()};
    if(step===0)add('가게까지 걷기',advance);
    if(step===1)add('낮은 골목으로 가기',advance);
    if(step===2){add('낮은 골목 살펴보기',()=>{hint.textContent='골목 건너편까지 물이 차서 길이 보이지 않아. 언덕길은 물 밖에 있어.'});add('언덕길로 돌아가기',advance)}
    if(step===3)add('학교를 지나 집까지 걷기',advance);
    if(compare){
      add('예전 바닷높이',()=>{low=true;record.compared=true;saveTrip();paint()},low);
      add('높아진 바닷높이',()=>{low=false;paint()},!low);
      add('마누네 집으로',()=>{record.finished=true;record.step=4;record.answer='골목길 '+length(straight)+'m · 언덕길 '+length(detour)+'m';saveTrip();document.getElementById('dialog').close();done()});
    }
  }
  root.querySelector('.rotate').onclick=()=>{rotation=rotation?0:180;paint()};
  paint();
}
