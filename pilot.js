import * as T from './vendor/three.module.js';
import {gates,dock,gap,boatSpeed,newRun,stepRun,moor} from './lagoon-course.js';

// The final approach is local to Funafuti. Use the game's existing WebGL context.
export function enterLagoon(renderer, arrive, restoreSize){
  openModal(`<section class="helm regatta">
    <div id="helmView"></div>
    <div class="pilotTop"><b id="gateCount"></b><span id="pilotScore"></span><span id="pilotHits" hidden></span></div>
    <div id="helmHint" role="status"></div>
    <div class="helmKeys" hidden><button id="port" aria-label="왼쪽으로 조종">◀</button>
      <button id="pace" aria-pressed="false">천천히</button><button id="moor" hidden>정박</button>
      <button id="starboard" aria-label="오른쪽으로 조종">▶</button></div>
    <div class="pilotPanel"><section><small>투발루 · 푸나푸티</small><h2>부표 사이로, 마누네 부두까지</h2>
      <p>배는 앞으로 나아가. 좌우로 조종해서 부표 사이를 여덟 번 지나가 봐. 처음엔 천천히 가다가 점점 빨라져.</p><button id="launchPilot">출항하기</button></section></div>
  </section>`);
  const dialog=document.getElementById('dialog'),view=document.getElementById('helmView');
  dialog.classList.add('fieldDialog');
  const canvas=renderer.domElement,holder=canvas.parentNode;
  view.append(canvas);
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(57,1,.1,540);
  scene.background=new T.Color(0xbbe2e8);scene.fog=new T.FogExp2(0xc3e4e4,.005);
  scene.add(new T.HemisphereLight(0xfff9e5,0x497f86,2.6));
  const sun=new T.DirectionalLight(0xffedd0,2.5);sun.position.set(-25,44,16);scene.add(sun);
  const box=new T.BoxGeometry(),mats=new Map();
  function make(geo,color,x,y,z,sx,sy,sz,parent=scene){
    if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color,roughness:.72}));
    const obj=new T.Mesh(geo,mats.get(color));obj.position.set(x,y,z);obj.scale.set(sx,sy,sz);parent.add(obj);return obj;
  }
  const seaGeo=new T.PlaneGeometry(420,460,68,78);seaGeo.rotateX(-Math.PI/2);
  const sea=make(seaGeo,0x269eab,0,-.18,-65,1,1,1);sea.material.roughness=.37;
  const round=new T.SphereGeometry(1,16,10),cone=new T.ConeGeometry(1,1,6);
  make(round,0xe6d4a6,7,-1,-119,62,2.1,12);
  for(let i=0;i<42;i++){
    const x=-47+2.5*i,z=-118-4*Math.sin(i*8);
    make(box,0x9b7e58,x,2,z,.45,4.6,.45).rotation.z=.08*Math.sin(i);
    for(let j=0;j<4;j++){const a=j*1.57+i;const leaf=make(round,0x467858,x+1.1*Math.cos(a),4.3,z+1.1*Math.sin(a),2,.27,.65);leaf.rotation.y=-a}
  }
  for(const x of [-18,4,22]){make(box,0xecd5b3,x,2,-114,5,3,4);make(cone,0xa56047,x,4,-114,4.4,1.9,4)}
  for(let i=0;i<16;i++)make(box,0xa57d54,6,1,-108+i*.9,4,.24,.84);

  const buoys=[];
  for(const gate of gates)for(const side of [-1,1]){
    const b=new T.Group();b.position.set(gate.x+side*gap,0,gate.z);scene.add(b);buoys.push(b);
    make(round,0xfff4d0,0,.2,0,.76,.82,.76,b);make(cone,side<0?0xd35b42:0x277969,0,1.1,0,.58,1,.58,b);
  }
  const hull=new T.Group();scene.add(hull);
  const shape=new T.Shape();shape.moveTo(-1.55,2.7);shape.lineTo(-1.45,-.5);shape.quadraticCurveTo(-1.2,-2.3,0,-3.6);shape.quadraticCurveTo(1.2,-2.3,1.45,-.5);shape.lineTo(1.55,2.7);shape.closePath();
  const hullGeo=new T.ExtrudeGeometry(shape,{depth:.5,bevelEnabled:true,bevelSize:.12,bevelThickness:.12,bevelSegments:2});hullGeo.rotateX(Math.PI/2);
  make(hullGeo,0xffebc4,0,.85,0,1,1,1,hull);make(box,0x9a7753,0,.91,0,2.35,.12,2,hull);make(box,0x486c73,0,1,1.5,2.5,.28,.45,hull);
  const root=view.parentElement,find=selector=>root.querySelector(selector);
  const panel=find('.pilotPanel'),keys=find('.helmKeys'),pace=find('#pace'),moorButton=find('#moor');
  const hint=find('#helmHint'),score=find('#pilotScore'),count=find('#gateCount');
  const flat=!renderer.isWebGLRenderer;
  const backdrop=new Image();if(flat)backdrop.src='field/lagoon.webp';
  const lights=[],targets=[...gates,dock];
  const stripeGeo=new T.PlaneGeometry(1,1);stripeGeo.rotateX(-Math.PI/2);
  for(let i=0;i<targets.length;i++){
    const goal=targets[i],last=i===gates.length;
    const material=new T.MeshBasicMaterial({color:last?0xffcc55:0x9affdd,transparent:true,opacity:.37,depthWrite:false});
    const stripe=new T.Mesh(stripeGeo,material);
    stripe.position.set(goal.x,.13,goal.z);stripe.scale.set(last?4.5:gap*2,1,last?6:1.1);
    scene.add(stripe);lights.push(stripe);
  }
  const ringGeo=new T.TorusGeometry(.70,.09,8,20);
  buoys.forEach(b=>{
    const ring=make(ringGeo,0xfffef2,0,.32,0,1,1,1,b);
    ring.rotation.x=Math.PI/2;
    make(box,0x614e41,0,1.8,0,.085,1.1,.085,b);
    make(box,0xffe9a9,.26,2.14,0,.52,.32,.065,b);
  });
  for(let i=0;i<6;i++)make(box,0xb98a59,0,1.02,-1.2+i*.44,1.9,.055,.055,hull);
  const wakeMat=new T.MeshBasicMaterial({color:0xfff9e4,transparent:true,opacity:.58,depthWrite:false});
  const wakeGeo=new T.RingGeometry(.88,1,38,1,Math.PI*.1,Math.PI*.8);
  wakeGeo.rotateX(Math.PI/2);
  const wakes=Array.from({length:8},()=>{const mesh=new T.Mesh(wakeGeo,wakeMat);scene.add(mesh);return mesh});
  const dockMat=new T.MeshBasicMaterial({color:0xffce57});
  for(const side of [-1,1]){
    const post=new T.Mesh(box,dockMat);post.position.set(dock.x+side*2.3,1.15,-95);post.scale.set(.28,2.1,.28);scene.add(post);
  }
  // Thin, broken highlights on the lagoon make forward movement visible.
  for(let i=0;i<150;i++){
    const xx=Math.sin(i*43.25)*27,zz=-106+(i*13.17)%240;
    make(box,i%2?0x51b9ba:0x81cdca,xx,.018,zz,.7+(i%6)*.32,.025,.05);
  }
  let run=newRun(),frame,closed=false,prev=performance.now(),impact=0,pulse=0,pulseDir=0;
  let width=0,height=0,left=false,right=false;
  const held=new Set();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const text=(element,value)=>{if(element.textContent!==value)element.textContent=value};
  function clear(){left=right=false;held.clear();pulse=0}
  function direction(){
    const l=left||held.has('KeyA')||held.has('ArrowLeft');
    const r=right||held.has('KeyD')||held.has('ArrowRight');
    return l||r?Number(r)-Number(l):pulse>0?pulseDir:0;
  }
  function bindSteer(button,side){
    button.onpointerdown=e=>{
      if(run.phase!=='sailing')return;
      e.preventDefault();button.setPointerCapture(e.pointerId);
      if(side<0)left=true;else right=true;
      pulse=.12;pulseDir=side;
    };
    button.onlostpointercapture=button.onpointerup=button.onpointercancel=()=>{if(side<0)left=false;else right=false};
    button.onclick=e=>{if(e.detail===0){pulse=.16;pulseDir=side}};
  }
  bindSteer(find('#port'),-1);bindSteer(find('#starboard'),1);
  function toggleSpeed(){
    if(run.phase!=='sailing'||run.gate===gates.length)return;
    run.slow=!run.slow;pace.setAttribute('aria-pressed',String(run.slow));
    text(pace,run.slow?'속도 올리기':'천천히');
  }
  function finish(){
    if(!moor(run))return;
    clear();keys.hidden=true;hint.hidden=true;panel.hidden=false;
    panel.innerHTML='<section><small>푸나푸티 부두</small><h2>정박 성공!</h2><p></p><button data-action="land">배에서 내려 마누 만나기</button><button class="again" data-action="again">다시 도전</button></section>';
    panel.querySelector('p').textContent=run.score+'점 · 부표 통과 '+gates.length+'회 · 충돌 '+run.hits+'회';
    panel.querySelector('[data-action="again"]').onclick=launch;
    panel.querySelector('[data-action="land"]').onclick=()=>{clean();arrive()};
    const title='푸나푸티 항해',record=tripState.notes.find(n=>n.title===title);
    const result='부표 '+gates.length+'곳 통과 · 정박 성공 · '+run.score+'점 · 충돌 '+run.hits+'회';
    if(record)record.text=result;else tripState.notes.push({title,text:result});
    saveTrip();
  }
  function launch(){
    run=newRun();run.phase='sailing';impact=0;clear();prev=performance.now();
    panel.hidden=true;keys.hidden=false;hint.hidden=false;pace.hidden=false;
    pace.setAttribute('aria-pressed','false');text(pace,'천천히');moorButton.hidden=true;
    find('#port').focus({preventScroll:true});
  }
  function key(e){
    if(run.phase!=='sailing')return;
    if(['ArrowLeft','ArrowRight','KeyA','KeyD'].includes(e.code)){
      e.preventDefault();
      if(e.type==='keydown'){
        held.add(e.code);
        if(!e.repeat){pulse=.12;pulseDir=['ArrowLeft','KeyA'].includes(e.code)?-1:1}
      }else held.delete(e.code);
    }else if(e.code==='Space'&&e.type==='keydown'&&!e.repeat){
      e.preventDefault();if(run.gate===gates.length)finish();else toggleSpeed();
    }
  }
  pace.onclick=toggleSpeed;moorButton.onclick=finish;find('#launchPilot').onclick=launch;
  function visibility(){clear();prev=performance.now()}
  window.addEventListener('keydown',key);window.addEventListener('keyup',key);
  window.addEventListener('blur',clear);document.addEventListener('visibilitychange',visibility);
  function clean(){
    if(closed)return;
    closed=true;cancelAnimationFrame(frame);clear();
    dialog.removeEventListener('close',clean);
    window.removeEventListener('keydown',key);window.removeEventListener('keyup',key);
    window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',visibility);
    holder.append(canvas);restoreSize();
    for(const geo of [box,round,cone,hullGeo,seaGeo,ringGeo,stripeGeo,wakeGeo])geo.dispose();
    mats.forEach(m=>m.dispose());lights.forEach(l=>l.material.dispose());dockMat.dispose();wakeMat.dispose();
  }
  dialog.addEventListener('close',clean,{once:true});
  const point=new T.Vector3();
  function projected(x,y,z){
    point.set(x,y,z).project(cam);
    return [(point.x+1)*canvas.width/2,(1-point.y)*canvas.height/2];
  }
  function flatFrame(t){
    const ctx=renderer.ctx,w=canvas.width,h=canvas.height;
    ctx.fillStyle='#64bcc4';ctx.fillRect(0,0,w,h);
    // Align the photographed bow with the tip of the collision hull on every aspect ratio.
    const bow=projected(run.x,.85,run.z-3.6);
    const plateWidth=Math.max(w*1.04,h*1.38);
    const plateLeft=bow[0]-plateWidth*.516;
    const tipRatio=156/281;
    function drawPlate(){
      const split=backdrop.height*tipRatio;
      ctx.drawImage(backdrop,0,0,backdrop.width,split,plateLeft,0,plateWidth,bow[1]);
      ctx.drawImage(backdrop,0,split,backdrop.width,backdrop.height-split,plateLeft,bow[1],plateWidth,h-bow[1]);
    }
    if(backdrop.naturalWidth)drawPlate();
    function polygon(vertices,fill){
      ctx.fillStyle=fill;ctx.beginPath();vertices.forEach(([x,y,z],i)=>{const p=projected(x,y,z);if(i)ctx.lineTo(...p);else ctx.moveTo(...p)});ctx.closePath();ctx.fill();
    }
    if(run.z>-99)polygon([[4,.8,-108],[8,.8,-108],[8,.8,-95],[4,.8,-95]],'#a47945');
    for(let i=targets.length-1;i>=0;i--){
      const g=targets[i];if(g.z>run.z+3)continue;
      const last=i===gates.length,span=last?2.3:gap;
      if(i===run.gate)polygon([[g.x-span,.1,g.z],[g.x+span,.1,g.z],[g.x+span,.1,g.z+(last?4:1)],[g.x-span,.1,g.z+(last?4:1)]],last?'#f6d76cbb':'#9bf3d6ab');
      if(last)continue;
      for(const side of [-1,1]){
        const [x,y]=projected(g.x+side*gap,.4+.14*Math.sin(t*.002+i),g.z);
        const size=Math.max(2,Math.abs(projected(g.x+side*gap+.78,.4,g.z)[0]-x));
        const shade=ctx.createRadialGradient(x-size*.4,y-size*.55,size*.08,x,y,size*1.4);
        shade.addColorStop(0,side===-1?'#ffae72':'#90e9be');shade.addColorStop(.52,side===-1?'#d9472e':'#248467');shade.addColorStop(1,side===-1?'#792d22':'#1b4d43');
        ctx.fillStyle='#224f5590';ctx.beginPath();ctx.ellipse(x,y+size,size*.95,size*.26,0,0,2*Math.PI);ctx.fill();
        ctx.fillStyle=shade;ctx.beginPath();ctx.ellipse(x,y,size,size*1.26,0,0,Math.PI*2);ctx.fill();
        ctx.fillStyle='#fff3d0';ctx.fillRect(x-size*.93,y,size*1.86,size*.34);
      }
    }
    if(backdrop.naturalWidth){
      ctx.save();ctx.beginPath();
      const outline=[[.516,0],[.551,.034],[.60,.11],[.646,.21],[.713,.44],[.849,1],[.15,1],[.295,.43],[.368,.21],[.418,.102],[.47,.041]];
      outline.forEach(([u,v],i)=>{const x=plateLeft+plateWidth*u,y=bow[1]+(h-bow[1])*v;if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y)});
      ctx.closePath();ctx.clip();drawPlate();ctx.restore();return;
    }
    const {x,z}=run;
    polygon([[x,.85,z-3.6],[x+1.48,.85,z-.5],[x+1.55,.85,z+2.7],[x-1.55,.85,z+2.7],[x-1.48,.85,z-.5]],'#ffe4aa');
    polygon([[x-1,.92,z-1],[x+1,.92,z-1],[x+1.2,.92,z+2.1],[x-1.2,.92,z+2.1]],'#a97648');
  }
  function tick(t){
    if(!dialog.open||!view.isConnected){clean();return}
    const dt=Math.max(0,Math.min(.18,(t-prev)/1000));prev=t;
    const steer=direction();pulse=Math.max(0,pulse-dt);
    if(!document.hidden){
      const steps=Math.max(1,Math.ceil(dt*90));
      for(let i=0;i<steps;i++){
        const event=stepRun(run,dt/steps,steer);
        if(event==='hit'){impact=1;if(navigator.vibrate)navigator.vibrate(50)}
      }
    }
    impact=Math.max(0,impact-dt*1.8);
    const atDock=run.gate===gates.length,goal=targets[run.gate],delta=goal.x-run.x;
    const distance=Math.max(0,Math.round(run.z-goal.z));
    text(count,atDock?'마을 부두':'부표 '+run.gate+' / '+gates.length);
    text(score,run.score+'점 · '+boatSpeed(run).toFixed(1)+' m/s');
    const hits=find('#pilotHits');hits.hidden=!run.hits;if(run.hits)text(hits,'충돌 '+run.hits+'회');
    if(run.phase==='sailing'){
      pace.hidden=atDock;moorButton.hidden=!atDock;moorButton.disabled=!run.canDock;
      const steerHint=Math.abs(delta)<1.45?'정면':delta<0?'◀ 왼쪽':'오른쪽 ▶';
      text(hint,run.canDock?'지금 정박!':run.feedbackTime>0?run.feedback:
        (atDock?'노란 정박 구역':'다음 부표')+' · '+steerHint+' · '+distance+' m');
      hint.dataset.tone=run.cooldown>0?'hit':run.canDock||run.feedbackTime>0?'pass':'';
    }
    const tilt=!reduced?Math.sin(t*.04)*impact*.22:0;
    root.classList.toggle('bumped',impact>.12);
    const pos=seaGeo.attributes.position;
    if(!flat){for(let i=0;i<pos.count;i++)pos.setY(i,.11*Math.sin(pos.getX(i)*.43+t*.0015)+.11*Math.sin(pos.getZ(i)*.55+t*.002));pos.needsUpdate=true}
    lights.forEach((marker,i)=>{marker.visible=i===run.gate});
    buoys.forEach((b,i)=>{b.position.y=.13*Math.sin(t*.002+i);b.rotation.z=.07*Math.sin(t*.0017+i)+(Math.floor(i/2)===run.gate?tilt:0)});
    wakes.forEach((wake,i)=>{const age=(i/8+t*.00038)%1;wake.visible=run.phase==='sailing';wake.position.set(run.x,.10,run.z+2.8+age*7);wake.scale.set(1.1+age*2,1,.8+age)});
    hull.position.set(run.x,.26+.07*Math.sin(t*.0024),run.z);hull.rotation.z=-steer*.07+tilt;
    const w=view.clientWidth,h=view.clientHeight;
    if(w&&h&&(width!==w||height!==h)){width=w;height=h;renderer.setSize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix()}
    const narrow=cam.aspect<.9;
    cam.position.set(run.x+tilt,6,run.z+(narrow?11.8:9.5));cam.lookAt(run.x,0,run.z-12);cam.updateMatrixWorld();
    if(flat)flatFrame(t);else renderer.render(scene,cam);window.captureClassScene?.(canvas);
    frame=requestAnimationFrame(tick);
  }
  hint.hidden=true;
  frame=requestAnimationFrame(tick);
}
