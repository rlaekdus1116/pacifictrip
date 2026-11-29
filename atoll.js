// Village and home use independent geometry and collision sets.
export function buildVillage({box,cylinder,house,palm,human,label,colliders}){
  const sand=cylinder(25,26,.65,'#e4d9aa',0,-.24,0,48);
  sand.scale.set(1.12,1,.6);
  const grass=cylinder(23,24,.32,'#a4af78',0,.06,-1,48);
  grass.scale.set(1.12,1,.57);
  box(45,.12,2.6,'#cfbea0',0,.29,2);
  for(let i=0;i<14;i++)box(3.6,.24,.86,'#a77e52',-19,.52,3+i*.91);
  for(let i=0;i<4;i++)for(const x of [-20.6,-17.4])cylinder(.13,.17,1.55,'#795a43',x,.22,4+i*3,8);
  box(2.5,.75,4.8,'#e3dfbc',-22,.15,13);
  house(13,-4,'#b9c9b5');house(2,-7,'#e6c29a');house(-17,-4,'#c3b496');
  // A flooded segment interrupts the old road. The higher path skirts the water.
  box(8,.12,5,'#65aeb2',0,.41,2);
  colliders.push({x:0,z:2,w:8,d:5});
  for(let i=0;i<7;i++)box(.75,.015,.07,'#d4efdf',-3+i, .485,1.2+(i%3)*.8);
  box(1.9,.2,13.5,'#d7c69c',-12,.32,-4.5);
  box(21,.2,1.9,'#d7c69c',-2,.32,-11);
  box(1.9,.2,12,'#d7c69c',8,.32,-5.5);
  label('가게',-15,4,-2);label('언덕길',-12,2.4,-10);
  box(3.2,1.5,2.6,'#e8d39b',7,1.1,-13);box(3.8,.25,3.2,'#75a392',7,2,-13);
  label('학교',7,3.2,-13);
  // Tidal inlet crosses the yard and reaches Manu's door.
  const pool=cylinder(4.8,4.8,.06,'#8fb7ae',13,.38,.2,40);pool.scale.z=.78;
  for(let i=0;i<12;i++)box(.5+i%3*.25,.015,.05,'#cce1cd',10+i%4*1.55,.43,-1.4+Math.floor(i/4)*1.05);
  human(14,1,'#d29169');label('마누의 집',13,5.5,-4);
  cylinder(1.55,1.55,2.6,'#a6b6ad',-9,1.52,-5,20);
  for(let i=0;i<5;i++)cylinder(1.58,1.58,.06,'#84998e',-9,.6+i*.45,-5,20);
  for(const [x,z] of [[-22,-5],[-14,-8],[-8,6],[0,9],[18,5],[21,-3],[8,-10]])palm(x,z,.85);
  for(let row=0;row<3;row++){
    box(5,.12,.63,'#846546',8,.33,5+row*.85);
    for(let i=0;i<8;i++){
      const x=5.8+i*.63,z=5+row*.85;
      cylinder(.035,.055,.54,'#668353',x,.6,z,5);
      const leaf=box(.47,.07,.38,i%4?'#688947':'#9b9654',x+.12,.84,z);
      leaf.rotation.z=.5;leaf.rotation.y=i;
    }
  }
  label('빗물통',-9,4,-5);label('마을 회관',2,6,-7);
}
export function buildHome({box,human,colliders}){
  box(23,.3,17,'#b79e82',0,.15,0);
  const wall=(w,d,x,z,h)=>{box(w,h,d,'#b8c2ad',x,h/2+.3,z);colliders.push({x,z,w,d})};
  wall(23,.35,0,-8.5,4.1);wall(.35,17,-11.5,0,3);wall(.35,17,11.5,0,2);
  for(let x=-10;x<=10;x+=1.35)box(.06,3.7,.06,'#a2ad96',x,2,-8.28);
  box(4.1,1.65,.16,'#abd1cf',-4,2.85,-8.18);box(.12,1.65,.22,'#f0e1bf',-4,2.85,-8);
  box(22.65,.07,16.6,'#89ada8',0,.55,0);
  for(let i=0;i<35;i++)box(.5+(i%4)*.31,.01,.045,'#bad2c9',-10+(i*3.7)%20,.595,-7+(i*2.43)%14);
  box(5,.28,2.3,'#947352',7,1.6,-5);for(const x of[5,9])for(const z of[-5.7,-4.3])box(.2,1.6,.2,'#85694c',x,.8,z);
  colliders.push({x:7,z:-5,w:5,d:2.3});
  box(1.2,1,.55,'#bf774d',7,2.18,-5);box(1.25,.07,.91,'#f4dfb4',3,.65,-2);
  box(1.1,.06,.83,'#89acac',3.18,.71,-1.87);human(4,-4,'#d39563');
}
