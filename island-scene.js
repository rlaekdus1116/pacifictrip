// An orthographic tabletop scene. Draw solid faces back to front so tablets
// without WebGL get the same scene and the same touch target positions.
export const zones = [-4, 0, 4];
export const plots = Array.from({length:12}, (_, i) => ({
  x: (i % 4 - 1.5) * 2.6, z: Math.floor(i / 4) * 2.5 - 2
}));

export function landscape(canvas, farm) {
  const ctx = canvas.getContext('2d');
  let scaleX, scaleY, width, height;
  function project([x,y,z]) {
    return [width * .5 + (x + z * .13) * scaleX, height * .57 + (.61*z - .91*y - .065*x) * scaleY];
  }
  function draw(state, seconds) {
    width = canvas.clientWidth; height = canvas.clientHeight;
    if (!width || !height) return;
    const ratio = Math.min(devicePixelRatio || 1, 1.6);
    if (canvas.width !== Math.round(width*ratio) || canvas.height !== Math.round(height*ratio)) {
      canvas.width = Math.round(width*ratio); canvas.height = Math.round(height*ratio);
    }
    scaleX = width/16; scaleY = height/9.75;
    ctx.setTransform(ratio,0,0,ratio,0,0);
    const sky = ctx.createLinearGradient(0,0,0,height);
    sky.addColorStop(0,'#cff2e5'); sky.addColorStop(.4,'#79d8cc'); sky.addColorStop(1,'#298b9e');
    ctx.fillStyle=sky; ctx.fillRect(0,0,width,height);
    const faces=[];
    function face(points,color,layer=0) {
      const depth=points.reduce((s,[x,y,z])=>s-.13*x+.67*y+z,0)/points.length;
      faces.push({points,color,depth:depth+layer});
    }
    function box(x,y,z,w,h,d,palette,layer=0) {
      const l=x-w/2,r=x+w/2,b=z-d/2,f=z+d/2,t=y+h;
      face([[l,y,b],[l,y,f],[l,t,f],[l,t,b]],palette[2],layer);
      face([[l,y,f],[r,y,f],[r,t,f],[l,t,f]],palette[1],layer);
      face([[l,t,b],[r,t,b],[r,t,f],[l,t,f]],palette[0],layer);
    }
    function leaf(x,y,z,a,length,breadth,color,back) {
      const dx=Math.cos(a),dz=Math.sin(a);
      const tip=[x+dx*length,y+.18,z+dz*length];
      const mid=[x+dx*length*.48,y+.36,z+dz*length*.48];
      for (const side of [-1,1]) face([[x,y,z],mid,tip,[mid[0]-dz*breadth*side,y+.19,mid[2]+dx*breadth*side]],side<0?color:back);
    }
    const sand=['#f5dc9d','#d3aa73','#b98e63'], wood=['#fbd3a0','#b87c53','#8e624a'];
    box(0,-.48,.15,13,.52,10,sand,-18);
    for(let i=0;i<36;i++){
      const x=(i*1.87)%18-9,z=(i*3.33)%16-8;
      if(Math.abs(x)<6.7 && Math.abs(z)<5.4)continue;
      const drift=Math.sin(seconds*1.4+i)*.28;
      face([[x+drift,-.3,z],[x+.64+drift,-.3,z],[x+.82+drift,-.3,z+.08],[x+.18+drift,-.3,z+.08]],'#d1f2df',-25);
    }
    function hut(x,z,market){
      box(x,0,z,3.15,1.55,1.75,market?wood:['#ffeac0','#ffda9c','#cda77c']);
      box(x-.75,.14,z+.9,.6,1.12,.07,['#76523c','#76523c','#533e31']);
      box(x+.6,.71,z+.91,.79,.56,.09,['#eaf5eb','#4c8693','#386475']);
      for(let i=0;i<8;i++){
        const l=x-1.9+i*.475,r=l+.48;
        const col=market?(i%2?'#fff0bf':'#de6550'):'#b85e51';
        face([[l,1.56,z+1.25],[r,1.56,z+1.25],[r,2.45,z],[l,2.45,z]],col,1);
        face([[l,2.45,z],[r,2.45,z],[r,1.56,z-1.2],[l,1.56,z-1.2]],market?col:'#d98160',.4);
      }
    }
    hut(farm?3.8:2.6,-4.6,farm);
    if(!farm)hut(-2.4,-4.2,false);
    for(const x of [-5.8,5.9]){
      box(x,0,-3.4,.25,2.35,.28,wood);
      for(let j=0;j<7;j++)leaf(x,2.35,-3.4,j*.9+seconds*.012,1.35,.32,'#52965f','#2d785d');
    }
    function tuber(x,y,z,small){
      const w=small ? .19 : .31,h=small ? .38 : .58;
      const center=[x,y+h/2,z];
      const ring=Array.from({length:7},(_,j)=>[x+Math.cos(j*.898)*w,center[1],z+Math.sin(j*.898)*w]);
      for(let j=0;j<7;j++){
        const pair=[ring[j],ring[(j+1)%7]];
        face([...pair,[x,y+h,z]],['#d9a779','#cea077','#b58462'][j%3]);
        face([...pair,[x,y,z]],'#8e604c');
      }
    }
    // Timber shutters, stilts, a bench and a slatted counter give the huts scale.
    const hx=farm?3.8:2.6;
    for(const dx of [-1.35,1.35])box(hx+dx,0,-3.3,.13,1.55,.13,wood);
    for(let j=0;j<5;j++)box(hx+.6,.75+j*.105,-3.65,.78,.035,.05,wood);
    box(hx,.45,-3.22,2.9,.15,.65,wood);
    if(farm){
      for(let i=0;i<4;i++)tuber(hx-.75+i*.4,.55,-3.16,false);
      const travel=state.departed==null?0:Math.min(1,(performance.now()-state.departed)/1600);
      const bx=5.45-travel*1.65,bz=3.8-travel*6.7;
      box(bx,.04,bz,1.28,.42,.84,['#eec887','#a66e41','#b38355']);
      for(let i=0;i<(state.load||0);i++)tuber(bx-.32+(i%2)*.51,.4,bz+(i<2?-.17:.15),false);
      if(state.reveal && performance.now()<state.reveal.until){
        const p=plots[state.reveal.index];
        tuber(p.x,.45,p.z,state.reveal.bad);
      }
    }
    if(farm){
      for(let row=0;row<3;row++)box(0,.02,-2+row*2.5,10.7,.2,1.85,['#986e50','#745137','#7d593f'],-4);
      plots.forEach(({x,z},i)=>{
        if(state.picked[i]){
          box(x,.21,z,.85,.035,.48,['#5d4639','#78573e','#78573e']);return;
        }
        for(let j=0;j<5;j++){
          const a=j*1.26+i*.6;
          box(x+Math.cos(a)*.15,.19,z+Math.sin(a)*.15,.07,.49,.08,wood);
          leaf(x,.68,z,a+.06*Math.sin(seconds+i),.87,.37,'#69a851','#368359');
        }
      });
    }else{
      const tide=state.ended ? .87 : .1+state.elapsed/30*.65;
      box(0,-.1,3.5,12.6,tide,3.2,['#63c9c4','#328da5','#49acb6'],-3);
      if (state.ended) {
        box(0,.03,-1.25,10.9,.13,4.9,['#80cfca','#409dab','#359da6'],-3);
      }
      zones.forEach((x,i)=>{
        box(x,.02,.8,3.65,.32,1.5,['#d9bc91','#ac8863','#bf9972']);
        if (!state.open[i]) {
          for(let j=0;j<3;j++)box(x+(j-1)*.92,.34,.8,.9,.42,.73,sand);
          box(x,.76,.8,1.5,.31,.65,sand);
        } else {
          for(let j=0;j<5;j++){
            const z=1.9-((seconds*1.9+j*.58)%3.3);
            box(x+Math.sin(j*4)*.55,.34,z,.58,.06,.43,['#a2f4e8','#77d9dd','#71d1dc']);
          }
        }
      });
    }
    faces.sort((a,b)=>a.depth-b.depth);
    for(const {points,color} of faces){
      ctx.beginPath(); points.forEach((p,i)=>{const [x,y]=project(p);if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y)});
      ctx.closePath();ctx.fillStyle=color;ctx.fill();ctx.strokeStyle=color;ctx.lineWidth=.6;ctx.stroke();
    }
  }
  return {draw,project};
}
