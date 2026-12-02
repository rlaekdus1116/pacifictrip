// Distances use the same boat and buoy coordinates as the rendered lagoon.
// 출발점을 뒤로 물려 항로를 길게 했다. 부표 문은 8개, 마지막 문과 부두 위치는 그대로다.
export const start = 124;
export const gates = [{x:-4,z:96},{x:5,z:70},{x:-6,z:44},{x:3,z:18},{x:-7,z:-8},{x:6,z:-34},{x:-2,z:-58},{x:-3,z:-81}];
export const dock = {x:6,z:-93};
export const gap = 4.4;
const clamp = (value,low,high) => Math.max(low,Math.min(high,value));

// Ease into a faster crossing over the actual distance travelled.
export function boatSpeed(run) {
  if (run.gate === gates.length) return 3.5;
  const progress = clamp((start - run.z) / (start - gates.at(-1).z), 0, 1);
  return (4.4 + 11.6 * progress) * (run.slow ? 0.45 : 1);
}

export function newRun() {
  return {x:0,z:start,gate:0,score:0,hits:0,misses:0,phase:'ready',cooldown:0,
    feedback:'',feedbackTime:0,recoil:0,slow:false,canDock:false};
}

function announce(run,text,seconds) {
  run.feedback=text;
  run.feedbackTime=seconds;
}

function retry(run,hit,side) {
  run.cooldown=1.05;
  run.recoil=side;
  run.canDock=false;
  if(hit) run.hits++;
  else run.misses++;
  announce(run,hit?'부표에 부딪혔어! 배를 돌려 다시 지나가자.':
    run.gate===gates.length?'부두를 지나쳤어. 노란 구역에서 정박해 봐.':'통로를 비켜갔어. 두 부표 사이로 들어가 봐.',2.2);
  return hit?'hit':'miss';
}

export function stepRun(run,dt,steer) {
  if(run.phase!=='sailing') return;
  run.feedbackTime=Math.max(0,run.feedbackTime-dt);
  if(run.cooldown>0) {
    const interval=Math.min(run.cooldown,dt);
    run.z+=interval*8.5;
    run.x=clamp(run.x+(run.recoil*3.3+steer*6)*interval,-19,19);
    run.cooldown=Math.max(0,run.cooldown-dt);
    return;
  }
  run.x=clamp(run.x+steer*dt*11,-19,19);
  const target=gates[run.gate];
  run.z-=dt*boatSpeed(run);
  if(!target) {
    run.canDock=Math.abs(run.x-dock.x)<=2.25 && run.z<=dock.z+4.2 && run.z>=dock.z-1.1;
    if(run.z<dock.z-1.1) return retry(run,false,0);
    return;
  }
  // A tapered bow, beam and stern touch the same floating markers the player sees.
  for(const side of [-1,1]) {
    const buoyX=target.x+side*gap;
    for(const [offset,radius] of [[-2.8,.64],[-1.5,1.24],[.15,1.52],[1.9,1.45]]) {
      if(Math.hypot(run.x-buoyX,run.z+offset-target.z)<radius+.74)
        return retry(run,true,run.x>=buoyX?1:-1);
    }
  }
  if(run.z<=target.z-2.8) {
    if(Math.abs(run.x-target.x)>=gap) return retry(run,false,0);
    const points=Math.abs(run.x-target.x)<=1.25?150:100;
    run.score+=points;
    run.gate++;
    announce(run,(points===150?'가운데로 통과!':'부표 통과!')+' +'+points,1.55);
    return 'gate';
  }
}

export function moor(run) {
  if(run.phase!=='sailing'||!run.canDock) return false;
  run.phase='finished';
  run.score+=200;
  run.canDock=false;
  return true;
}
