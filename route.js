// Walk the short direct route when possible. Otherwise follow free grid cells around buildings.
export function walkingRoute(start, touch, houses) {
  const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
  const free=(x,z)=>!houses.some(h=>Math.abs(x-h.x)<h.w/2+.36 && Math.abs(z-h.z)<h.d/2+.36);
  const clear=(a,b)=>{
    const steps=Math.max(1,Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)*8));
    for(let i=1;i<=steps;i++)if(!free(a.x+(b.x-a.x)*i/steps,a.z+(b.z-a.z)*i/steps))return false;
    return true;
  };
  const goal={x:clamp(touch.x,-26,26),z:clamp(touch.z,-23,24)};
  if(clear(start,goal))return [goal];
  const queue=[start],parents=[-1],seen=new Set();
  let closest=0,distance=Infinity;
  for(let i=0;i<queue.length;i++){
    const a=queue[i],d=Math.hypot(a.x-goal.x,a.z-goal.z);
    if(d<distance){distance=d;closest=i}
    if(d<1.5 && clear(a,goal)){parents.push(i);closest=queue.push(goal)-1;break}
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const b={x:Math.round(a.x)+dx,z:Math.round(a.z)+dz}, key=b.x+','+b.z;
      if(seen.has(key)||b.x < -26||b.x>26||b.z < -23||b.z>24||!clear(a,b))continue;
      seen.add(key);parents.push(i);queue.push(b);
    }
  }
  const route=[];for(let i=closest;i>0;i=parents[i])route.push(queue[i]);
  return route.reverse();
}
