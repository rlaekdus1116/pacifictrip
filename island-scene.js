import { plants, quay, depot, gaps } from './island-round.js';

const W=1000,H=1000*640/1080,unit=W/19;
const elevation=15/Math.hypot(16,15),vertical=16/Math.hypot(16,15);
export const project=(x,y,z=0)=>[W/2+unit*x,H/2-unit*(y*elevation+z*vertical)];
export const unproject=(px,py)=>({x:(px-W/2)/unit,y:(H/2-py)/(unit*elevation)});
export const boardSize={w:W,h:H};
export async function loadIsland(farm){
  const tiles=['bag','leaves','tuber',...['00','01','02','10','11','12'].map(k=>'runner'+k)];
  const names=[farm?'garden':'harbor','pieces'];
  const images=Object.fromEntries(await Promise.all(names.map(async name=>{
    const im=new Image();im.src=new URL('./art/island/'+name+'.webp',import.meta.url);
    await im.decode();return [name,im];
  })));
  tiles.forEach((name,i)=>images[name]=i*128);
  return images;
}
const tau=Math.PI*2;
export function drawIsland(canvas,images,model,t){
  const s=model.s, c=canvas.getContext('2d'),farm=s.farm;
  const width=Math.max(1,Math.round(canvas.clientWidth*Math.min(devicePixelRatio,1.5)));
  const height=Math.max(1,Math.round(canvas.clientHeight*Math.min(devicePixelRatio,1.5)));
  if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
  c.setTransform(width/W,0,0,height/H,0,0);c.drawImage(images[farm?'garden':'harbor'],0,0,W,H);
  function ellipse(x,y,rx,ry,color){c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau);c.fill()}
  function marker(x,y,r,col,phase=0){
    c.save();c.strokeStyle=col;c.lineWidth=3;c.setLineDash([7,4]);c.lineDashOffset=-phase*12;
    c.beginPath();c.ellipse(x,y,r,r*.49,0,0,tau);c.stroke();c.restore()
  }
  function badge(x,y,text,fill='#183e43',fg='#fff4cf',font=16){
    c.font='bold '+font+'px system-ui,sans-serif';const w=c.measureText(text).width+18;
    c.fillStyle=fill;c.beginPath();c.roundRect(x-w/2,y-font-3,w,font+10,8);c.fill();
    c.fillStyle=fg;c.textAlign='center';c.fillText(text,x,y);c.textAlign='left'
  }
  function sprite(name,x,y,size,bob=0,flip=false){
    c.save();c.translate(x,y+bob);c.scale(flip?-1:1,1);
    // Sprite camera is centred 0.76 m above the ground.
    c.drawImage(images.pieces,images[name],0,128,128,-size*.5,-size*(.5+.76*vertical/2.45),size,size);c.restore();
  }
  const objects=[];
  const put=(y,draw)=>objects.push({y,draw});
  // Moving sun glints on the lagoon.
  for(let i=0;i<38;i++){
    const x=(i*163.4+t*7)%W,y=H-24+(i%6)*4+Math.sin(i+t)*3;
    ellipse(x,y,4+(i%4)*2,1,'rgba(225,255,244,'+(.18+.12*Math.sin(t+i))+')')
  }
  if(farm){
    plants.forEach((p,i)=>{const [x,y]=project(p.x,p.y,.18);
      put(p.y,()=>{
        if(s.crop[i].picked){ellipse(x,y,13,5,'#73563f');ellipse(x+4,y-2,5,2,'#98785b');return}
        ellipse(x,y+1,23,7,'#564e424d');
        if(s.focus===i || s.goal?.i===i)marker(x,y,29,'#ffed9e',t);
        const lean=s.focus===i&&model.pulling?s.pull:0;
        sprite('leaves',x+Math.sin(t*25)*lean*2,y,unit*2.6,Math.sin(t*1.6+i)*1.3-lean*12)
      })
    });
    const [mx,my]=project(quay.x,quay.y);
    marker(mx,my,29,s.basket.length?'#fff18e':'#f4e6be',t);
    badge(mx,my-86,'장터','#593d32','#fff0bd');
    if(s.elapsed>16){
      const amount=s.elapsed>36?2:1;
      for(let j=0;j<amount;j++){
        const [fx,fy]=project(-4.9+j*.42,-3.35+j*.5);
        for(let k=0;k<6;k++)ellipse(fx+k*9,fy+Math.sin(k+t)*2,8,2,'#dcf2df96');
      }
    }
  }else{
    const [dx,dy]=project(depot.x,depot.y);
    marker(dx,dy,35,'#fff4bd',t);badge(dx,dy-28,'포대 창고','#514331');
    const wave=s.attacks[s.waveIndex];
    gaps.forEach((p,i)=>{
      const [x,y]=project(p.x,p.y);
      const threat=wave?.threats.find(v=>v.lane===i);
      const warn=threat&&wave.at-s.elapsed<=4.8;
      marker(x,y,41,warn?'#ff9c58':'#fff2c7',t);
      for(let j=0;j<s.wall[i];j++)sprite('bag',x+(j?12:-7),y-j*8,unit*2.28);
      if(warn){
        const distance=Math.min(1,(wave.at-s.elapsed)/4.8);
        const wy=y+distance*115+4;
        const volume=c.createLinearGradient(0,wy-7,0,wy+27);
        volume.addColorStop(0,'#b2f5e6');volume.addColorStop(.23,'#5acac6');volume.addColorStop(.62,'#298ba8');volume.addColorStop(1,'#63bfbd26');
        c.beginPath();for(let k=-64;k<=64;k+=4){
          const crest=wy+Math.sin(k*.052+t*2.8)*4+Math.pow(Math.abs(k)/64,2)*6;
          if(k===-64)c.moveTo(x+k,crest);else c.lineTo(x+k,crest)
        }
        c.quadraticCurveTo(x+70,wy+32,x+35,wy+29);c.quadraticCurveTo(x,wy+24,x-53,wy+30);c.closePath();c.fillStyle=volume;c.fill();
        for(let k=0;k<4;k++){
          c.beginPath();c.moveTo(x-58,wy+k*4);
          for(let d=-58;d<=58;d+=4)c.lineTo(x+d,wy+k*4+Math.sin(d*.065+t*3)*3);
          c.strokeStyle=['#439fbd','#6edbd6','#b4f7e7','#f3ffeb'][k];c.lineWidth=6-k*.7;c.stroke()
        }
        badge(x,wy+26,'물살 ×'+threat.power,'#8a3d30','#fff3d8',14)
      }
      badge(x,y-37,['서쪽','가운데','동쪽'][i]+' '+s.wall[i]+'/2',warn?'#913e32':'#25544e','#fff6cb',14);
      if(s.damage[i]){
        for(let k=0;k<4;k++)ellipse(x+Math.sin(k*3)*13,y-39-k*13,25-k*2+Math.min(5,s.damage[i]),6,'#66b8bb90');
      }
    });
    for(const h of s.hits){
      const [x,y]=project(gaps[h.lane].x,gaps[h.lane].y),age=s.elapsed-h.at;
      for(let j=0;j<17;j++){const a=j*2.399;ellipse(x+Math.cos(a)*age*63,y-12-age*(1.5-age)*65+Math.sin(a)*age*22,3.7-age,4.8-age,'#edfff3')}
    }
  }
  if(s.goal){const [x,y]=project(s.goal.x,s.goal.y);marker(x,y,12,'#fffce5',t)}
  put(s.y-.12,()=>{
    const [x,y]=project(s.x,s.y,.09),step=s.moving?1+Math.floor(t*(s.elapsed<s.dashUntil?13:8))%2:0;
    ellipse(x,y+1,19,7,'#35413840');
    sprite('runner'+(s.dy>.25?1:0)+step,x,y,unit*2.73,s.moving?-Math.abs(Math.sin(t*10))*3:Math.sin(t*2)*.8,s.dx<0);
    const n=farm?s.basket.length:s.bags;
    if(n)sprite(farm?'tuber':'bag',x+14,y-10,unit*1.35);
    if(s.focus!==null && model.pulling)marker(x,y+4,18+s.pull*9,'#ffe799',t);
  });
  objects.sort((a,b)=>b.y-a.y);for(const obj of objects)obj.draw();
  for(const f of s.fx){
    const age=s.elapsed-f.at;if(age>1.24)continue;
    const [x,y]=project(f.x,f.y,.8);c.save();c.globalAlpha=Math.min(1,2*(1.25-age));
    if(['salt','root'].includes(f.kind)&&farm)sprite('tuber',x,y-20-age*28,83);
    badge(x,y-36-age*20,f.text,f.kind==='salt'?'#875146':'#16574a');
    c.restore()
  }
}
