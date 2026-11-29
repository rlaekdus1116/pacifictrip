/* 여행 순서 띠 — 지금 몇 번째인지 큰 숫자로 보여 준다 */
(() => {
 const names=['안내원','해변','거북·산호','배 타기','마누네 집','빗물통','마을 회의','세계에 알리기'];
 const bar=document.getElementById('journeySteps');if(!bar)return;
 names.forEach((name,i)=>{const li=document.createElement('li');li.innerHTML='<b>'+(i+1)+'</b><span>'+name+'</span>';bar.append(li)});
 function paint(){
  const stage=Math.max(0,Math.min(7,window.tripState?.stage||0));
  const back=document.getElementById('backMap');if(back){const done=(window.tripState?.stage||0)>=7;back.textContent=done?'지도 탐험 더 하기':'지도 보기';back.classList.toggle('moreAtlas',done)}
  [...bar.children].forEach((li,i)=>{li.className=i<stage?'past':i===stage?'now':'';if(i===stage)li.setAttribute('aria-current','step');else li.removeAttribute('aria-current')});
 }
 window.addEventListener('trip-saved',paint);paint();
})();
