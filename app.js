const $=s=>document.querySelector(s);window.$=$;const dialog=$('#dialog');let modalFinish=null;
window.openModal=(html,after)=>{window.dispatchEvent(new Event('modal-open'));$('#dialog').classList.remove('photoDialog','fieldDialog');modalFinish=after||null;$('#dialogContent').innerHTML=html;if(!dialog.open)dialog.showModal()};$('#closeDialog').onclick=()=>dialog.close();dialog.addEventListener('close',()=>{if(modalFinish){const fn=modalFinish;modalFinish=null;fn()}});
window.toast=t=>{$('#toast').textContent=t;$('#toast').style.display='block';clearTimeout(window.toastTimer);window.toastTimer=setTimeout(()=>$('#toast').style.display='none',2500)};
const visit=new URLSearchParams(location.search).get('visit');
const classRoom=new URLSearchParams(location.search).get('room');
if(classRoom)document.getElementById('brandHome').href='?room='+encodeURIComponent(classRoom);
const previewActivity=new URLSearchParams(location.search).get('preview');
const homeVisit=!classRoom&&(Boolean(previewActivity)||['home','beach','forum','sail','helm'].includes(visit));
const demoClass=classRoom&&!window.OC_CONFIG?.firebase?.apiKey;const tripStorage=()=>homeVisit||demoClass?sessionStorage:localStorage;
const tripKey=classRoom?'pacific-notebook-'+classRoom:homeVisit?'oceania-visit-'+(previewActivity||visit)+'-v3':'oceania-trip-v1';
const safeRead=()=>{try{const s=JSON.parse(tripStorage().getItem(tripKey))||{};return {atlas:Array.isArray(s.atlas)?s.atlas:[],field:s.field&&typeof s.field==='object'?s.field:{},brain:s.brain&&[0,1].includes(s.brain.role)&&[0,1].every(i=>Array.isArray(s.brain.turns?.[i]))?s.brain:undefined,leg:Number.isInteger(s.leg)?Math.max(0,Math.min(3,s.leg)):0,stage:Number.isInteger(s.stage)?Math.max(0,Math.min(7,s.stage)):(homeVisit?4:0),notes:Array.isArray(s.notes)?s.notes.filter(n=>n&&typeof n.title==='string'&&typeof n.text==='string').slice(0,20):[],reflection:typeof s.reflection==='string'?s.reflection:''}}catch{return{stage:0,notes:[],reflection:''}}};window.tripState=safeRead();window.saveTrip=()=>{try{tripStorage().setItem(tripKey,JSON.stringify(tripState))}catch{}$('#recordCount').textContent=tripState.notes.length;window.dispatchEvent(new Event('trip-saved'))};saveTrip();
const stops=[
 ['대보초 안내소','photos/10.webp'],['해변','field/coast.webp'],['거북과 산호','field/bite.webp'],
 ['푸나푸티 항해','field/lagoon.webp'],['마누의 집','field/home.webp'],['빗물을 기다리는 가족','field/rain.webp'],
 ['토란밭과 마을 회의','field/council.webp'],['세계 청소년 기후 포럼','field/atoll.webp']
];
window.showRecords=()=>{
 openModal('<section class="pocketBook"><h2>내 여행 수첩</h2><div class="journeyPages"></div><div class="savedNotes"></div><label for="reflection">여행을 마치며 남기는 말</label><textarea id="reflection"></textarea><button class="primary" id="saveReflection">저장</button></section>');
 const list=$('.journeyPages');
 stops.forEach(([title,pic],i)=>{
  const card=document.createElement('article');card.className=i===tripState.stage?'currentStop':'';
  const im=new Image();im.src=pic;im.alt='';const caption=document.createElement('div');
  const name=document.createElement('b');name.textContent=title;const status=document.createElement('small');
  status.textContent=i<tripState.stage?'다녀온 곳':i===tripState.stage?'현재 위치':'다음 여정';
  caption.append(name,status);card.append(im,caption);list.append(card);
 });
 const saved=$('.savedNotes');
 const entries=[...(tripState.atlas?.length?[{title:'지도에서 본 곳',text:tripState.atlas.join(' · ')}]:[]),...tripState.notes];
 for(const n of entries){const detail=document.createElement('details'),summary=document.createElement('summary'),p=document.createElement('p');summary.textContent=n.title;p.textContent=n.text;detail.append(summary,p);saved.append(detail)}
 $('#reflection').value=tripState.reflection||'';
 $('#saveReflection').onclick=()=>{tripState.reflection=$('#reflection').value;saveTrip();dialog.close();toast('수첩에 담았어.')};
};
$('#recordBtn').onclick=showRecords;
$('#fullBtn').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.().catch(()=>toast('이 브라우저에서는 전체화면을 지원하지 않아.'))};
let selectedItem=null,atlasOpened=false;let tab='places',sat=false,geo,land;const map=L.map('map',{zoomControl:false,minZoom:2,maxZoom:17,worldCopyJump:true,zoomSnap:.25}).setView([-26,149],4);L.control.zoom({position:'bottomleft'}).addTo(map);L.control.scale({position:'bottomleft',imperial:false}).addTo(map);const overlays=L.layerGroup().addTo(map);let failures=0;const imagery=L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{attribution:'Imagery © Esri, Maxar, Earthstar Geographics',maxZoom:18});imagery.on('tileerror',()=>{if(++failures>8&&sat){sat=false;map.removeLayer(imagery);$('#map').classList.remove('satellite');land?.setStyle({fillOpacity:.95,color:'#779d85'});$('#baseBtn').textContent='위성지도';$('#tileNotice').hidden=false;setTimeout(()=>$('#tileNotice').hidden=true,6000)}});const home=()=>map.fitBounds([[-48,110],[-7,181]],{padding:[20,20]});
const data={places:[
['오스트레일리아',-25,134,'국가','하나의 대륙을 차지하는 큰 나라야.','수도는 캔버라야. 내륙은 건조하고, 많은 사람이 동쪽과 남동쪽 해안에 살아.',4],['뉴질랜드',-41,173,'국가','북섬과 남섬이 중심인 섬나라야.','수도는 웰링턴이야. 두 판이 만나는 곳에 있어 지진이 일어나.',5],['시드니',-33.8688,151.2093,'도시','오스트레일리아 동쪽 해안의 항구 도시야.','오페라 하우스와 큰 항구로 유명해. 수도는 아니야.',10],['멜버른',-37.8136,144.9631,'도시','오스트레일리아 남동쪽의 큰 도시야.','문화와 스포츠가 발달했어. 시드니보다 남쪽에 있어.',10],['오클랜드',-36.8485,174.7633,'도시','뉴질랜드 북섬에 있는 큰 도시야.','바다와 항구를 가까이에서 만날 수 있어. 뉴질랜드의 수도는 웰링턴이야.',10],['투발루',-8.52,179.2,'태평양의 섬나라','높이가 낮은 산호섬들로 이루어진 나라야.','높은 파도와 만조에 침수될 수 있어. 해수면이 높아지면 침수 위험도 커져.',10]],
nature:[
['사막',-24.3,124.5,'그레이트샌디 사막','비가 적게 내려 땅이 아주 건조해.','오스트레일리아 서부와 내륙에는 넓은 사막이 있어. 그레이트빅토리아 사막도 대표적이야.',6],['중앙 저지의 평원',-29,141,'넓고 낮은 땅','낮고 평평한 땅이 넓게 펼쳐져 있어.','물 공급이 가능한 곳에서는 농사와 목축을 해. 남쪽에는 머리·달링강 유역이 있어.',6],['그레이트디바이딩산맥',-29.8,151.5,'동쪽의 긴 산맥','동쪽 해안을 따라 길게 이어진 산지야.','바다에서 불어온 습한 공기가 산을 오르며 비를 내려. 내륙으로 갈수록 더 건조해져.',6],['대찬정분지',-25,141,'땅속의 물 창고','넓은 분지 아래에 지하수가 저장돼 있어.','땅속의 물을 끌어 올려 생활과 목축에 써. 물이 항상 저절로 솟는 것은 아니고, 아껴 써야 해.',6],['대보초',-18.3,147.7,'그레이트배리어리프','북동쪽 바다에 길게 이어진 산호초야.','많은 바다 생물의 집이야. 바닷물이 너무 뜨거워지면 산호가 하얗게 변하는 백화가 일어날 수 있어.',8],['뉴질랜드 북섬',-38.7,176.1,'화산과 지열','화산과 뜨거운 온천을 만날 수 있어.','타우포 화산 지대가 있어. 지구 내부의 열인 지열을 전기 생산에도 이용해. 북섬과 남섬 모두 지진이 일어나.',7],['뉴질랜드 남섬',-43.5,170.3,'산맥과 빙하','높은 산맥과 빙하가 펼쳐져 있어.','서던알프스산맥에 많은 빙하가 있어. 남섬에도 판의 경계를 따라 지진이 일어나. 북섬에도 작은 빙하가 있어.',7]],
climate:[
['북부 · 열대',-14,133,'덥고 비가 많은 계절','일 년 내내 덥고, 우기와 건기가 나타나.','적도와 가까워 햇빛을 많이 받아. 우기는 비가 많은 계절, 건기는 비가 적은 계절이야.',5],['내륙 · 건조',-25,130,'비가 적은 땅','넓은 사막과 풀이 드문 땅이 있어.','비가 적고 물이 부족해. 사막 주변에는 건조한 초원이 펼쳐져 있어.',5],['해안 · 온대',-35,150,'비교적 온화한 해안','동부와 남부 해안은 내륙보다 살기 온화해.','동부는 대체로 습윤하고, 남서부·일부 남부는 여름이 건조해. 해안 전체의 기후가 똑같지는 않아.',5],['뉴질랜드 · 온대',-41,173,'바다의 영향을 받는 기후','대체로 온화하고 비가 고르게 내려.','서쪽은 비가 많고, 산맥 동쪽은 상대적으로 건조해. 높은 산지는 춥고 눈과 빙하가 있어.',5],['태평양 섬 · 열대',-8.52,179.2,'따뜻한 바다의 섬','투발루 같은 열대의 섬은 일 년 내내 따뜻해.','비가 많이 내리지만 가뭄도 겪어. 빗물을 모으는 시설은 중요한 물 공급원이야.',5]],
resources:[
['철광석',-22.3,118.7,'오스트레일리아 서부','철을 만들어 건물과 자동차에 써.','2024년 말 확인된 경제성 있는 자원량(EDR)이야. 앞으로 채굴할 수 있는 양은 기술과 가격에 따라 달라져. 세계 자원량의 약 30%야.',5,'585억 2,200만 톤',30],['리튬',-33.86,116.06,'오스트레일리아 서부','전기차와 휴대전화 배터리에 써.','2024년 말 확인된 경제성 있는 자원량(EDR), 리튬 성분 기준이야. 세계 자원량의 약 28%야. 매년 생산하는 양과는 달라.',5,'879만 9,000톤',28],['금',-30.75,121.47,'오스트레일리아 서부 등','장신구와 전자제품에 써.','2024년 말 확인된 경제성 있는 자원량(EDR), 금 성분 기준이야. 대표 산지로 서부의 칼굴리가 있어.',5,'12,955톤'],['석탄',-23.5,148.2,'오스트레일리아 동부','발전과 철을 만드는 데 많이 써.','퀸즐랜드주와 뉴사우스웨일스주가 대표 산지야. 석탄을 태우면 온실가스가 나와. 흑탄의 자원량을 표시했어. 갈탄의 확인된 자원량은 740억 3,900만 톤이야.',5,'729억 8,500만 톤',9],['뉴질랜드의 에너지',-38.6,176.1,'지열과 수력','땅속 열과 흐르는 물로 전기를 만들어.','지열은 주로 북섬에서, 수력은 남섬의 산과 강을 중심으로 이용해. 땅속 광물의 양과는 다른 에너지 자원이야.',6]]};
const climateColors=['#80ba8c','#e8b56d','#89b7a1','#89b7a1','#80ba8c'];
function marker(item,kind){return L.marker([item[1],item[2]],{icon:L.divIcon({className:'',html:`<div class="pin ${kind}"><i></i><span>${item[0]}</span></div>`,iconSize:[130,28],iconAnchor:[5,12]})}).on('click',()=>select(item)).addTo(overlays)}
function select(item,fly=true){
 selectedItem=item;
 document.querySelectorAll('.place').forEach(b=>b.classList.toggle('chosen',b.dataset.name===item[0]));
 if(fly){
  map.flyTo([item[1],item[2]],item[6],{duration:.6});
  tripState.atlas ||= [];if(!tripState.atlas.includes(item[0])){tripState.atlas.push(item[0]);saveTrip()}atlasSeen();
 }
 const c=$('#infoCard');c.hidden=false;
 const mineral=minerals[item[0]];
 const topic=item[0]==='석탄'?'석탄 · 흑탄':item[0];
 c.innerHTML=`<button class="cardClose" aria-label="닫기">×</button><div class="atlasTitle"><small>${item[3]}</small><h2>${topic}</h2></div>${photoCard(item[0])}<p>${item[4]}</p>${mineral?`<div class="oreSummary"><small>오스트레일리아 · 2024년 말</small><h3>확인된 자원량</h3><strong>${item[7]}</strong><b>세계 ${mineral.rank}위</b></div><dl class="oreRows"><div><dt>채굴 계획에 포함된 매장량</dt><dd>${mineral.reserve}</dd></div><div><dt>2024년 수출액</dt><dd>${mineral.value} 호주 달러</dd></div></dl>`:tab==='resources'?'<div class="energyPair"><div><b>북섬 · 지열</b><p>땅속 열로 생긴 증기가 발전기를 돌려.</p></div><div><b>남섬 · 수력</b><p>높은 곳에서 떨어지는 물이 발전기를 돌려.</p></div></div>':`<p class="placeFact">${item[5]}</p>`}
 ${tab==='nature'?'<button class="detailBtn" id="seeSatellite">위성사진 확대</button>':''}`;
 c.querySelectorAll('[data-photo-index]').forEach(b=>b.onclick=()=>showPhoto(item[0],Number(b.dataset.photoIndex)));
 c.querySelector('.cardClose').onclick=()=>{c.hidden=true;emitView()};
 emitView();
 if($('#seeSatellite'))$('#seeSatellite').onclick=()=>{if(!sat)toggleBase();map.setZoom(Math.max(map.getZoom(),8))};
}
function toggleBase(){sat=!sat;failures=0;if(sat)imagery.addTo(map);else map.removeLayer(imagery);$('#baseBtn').textContent=sat?'기본지도':'위성지도';$('#map').classList.toggle('satellite',sat);land?.setStyle({fillOpacity:sat?0:.95,color:sat?'#ffffff55':'#779d85'});}
function render(){overlays.clearLayers();$('#infoCard').hidden=true;$('#placeList').innerHTML='';$('#mapLegend').innerHTML='';$('#mapCaption').innerHTML='<b>'+({places:'국가와 도시',nature:'위에서 보는 자연',climate:'색으로 보는 기후',resources:'땅속에 숨은 자원'}[tab])+'</b>';document.querySelectorAll('[data-tab]').forEach(b=>{b.classList.toggle('active',b.dataset.tab===tab);b.setAttribute('aria-selected',b.dataset.tab===tab)});data[tab].forEach((item,i)=>{const b=document.createElement('button');b.className='place';b.dataset.name=item[0];b.innerHTML=`<span class="dot" ${tab==='climate'?`style="background:${climateColors[i]};border-color:${climateColors[i]}"`:''}></span>${item[0]}<small>${tab==='places'?item[3]:''}</small>`;const thumb=photoList(item[0])[0];if(thumb){const im=document.createElement('img');im.src=thumb.src;im.alt='';im.className='atlasMini';b.querySelector('.dot').replaceWith(im)}b.onclick=()=>select(item);$('#placeList').append(b);marker(item,tab)});atlasSeen();
if(tab==='nature'){if(!sat)toggleBase();L.polyline([[-16,145.5],[-20,147.3],[-25,150],[-30,151.5],[-34,150],[-37,147]],{color:'#ffe0aa',weight:5,opacity:.75}).addTo(overlays);L.polyline([[-11,144],[-15,146],[-18,148],[-23,152]],{color:'#72f1d8',weight:5,dashArray:'3 8'}).addTo(overlays);L.polygon([[-20,139],[-22,145],[-28,147],[-32,141],[-29,135],[-24,135]],{color:'#7db8ea',fillOpacity:.15,weight:2,dashArray:'4 6'}).addTo(overlays);$('#mapLegend').innerHTML=''}
if(tab==='climate'){if(sat)toggleBase();if(geo)drawClimate();$('#mapLegend').innerHTML='<span><i style="background:#79b58b"></i>열대</span><span><i style="background:#e5bd7b"></i>건조</span><span><i style="background:#89b8af"></i>온대</span>'}


}
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;home();render();emitView()});$('#baseBtn').onclick=toggleBase;$('#resetMap').onclick=()=>{home();$('#infoCard').hidden=true;emitView()};
fetch('world.json').then(r=>r.json()).then(j=>{geo=j;land=L.geoJSON(j,{style:{color:'#779d85',weight:1.4,fillColor:'#dce6cd',fillOpacity:.95},onEachFeature:(f,l)=>l.on('click',()=>{let item=data.places.find(i=>({'Australia':'오스트레일리아','New Zealand':'뉴질랜드','Tuvalu':'투발루'}[f.properties.name])===i[0]);if(item)select(item);else{const names={'Papua New Guinea':'파푸아뉴기니','Fiji':'피지','Solomon Islands':'솔로몬 제도','Vanuatu':'바누아투','Tonga':'통가','Samoa':'사모아','Kiribati':'키리바시','Nauru':'나우루','Palau':'팔라우','Marshall Islands':'마셜 제도'};toast(names[f.properties.name]||f.properties.name)}})}).addTo(map);land.bringToBack();L.polyline([[-2.6,141],[-9.1,141]],{color:'#779d85',weight:1.6,dashArray:'5 5',interactive:false}).addTo(map);L.marker([-5.2,140.6],{interactive:false,keyboard:false,icon:L.divIcon({className:'borderNote',html:'서쪽은 인도네시아(아시아)',iconSize:[170,18],iconAnchor:[172,9]})}).addTo(map);render();home()}).catch(()=>toast('지도를 불러오지 못했어. 새로고침해 줘.'));
window.setMode=mode=>{$('#welcome').hidden=true;const game=mode==='game';$('#atlas').hidden=game;$('#game').hidden=!game;$('#atlasBtn').classList.toggle('selected',!game);$('#travelBtn').classList.toggle('selected',game);if(game){if(window.startGame)window.startGame();else{$('#gameLoading').innerHTML='3D 화면을 불러오지 못했어. 새로고침해 줘.'}}else{window.pauseGame?.();setTimeout(()=>{map.invalidateSize();if(!atlasOpened){atlasOpened=true;if(!selectedItem)map.fitBounds([[-48,110],[-7,181]],{padding:[20,20],animate:false})}},30)}};$('#atlasBtn').onclick=()=>setMode('atlas');$('#travelBtn').onclick=$('#startTrip').onclick=()=>setMode('game');$('#backMap').onclick=()=>setMode('atlas');
let photos={},gallery=null;const escapeHTML=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
fetch('photos.json').then(r=>{if(!r.ok)throw Error();return r.json()}).then(j=>{photos=j;if($('#infoCard').hidden)render();if(selectedItem&&!$('#infoCard').hidden)select(selectedItem,false)}).catch(()=>toast('사진을 불러오지 못했어. 지도를 살펴본 뒤 다시 열어 줘.'));
function photoList(name){const p=photos[name];return (Array.isArray(p)?p:p?[p]:[]).filter(p=>p.src)}
function photoCard(name){const a=photoList(name);if(!a.length)return '';return `<button class="photoThumb" data-photo-index="0" aria-label="${name} 사진 ${a.length}장 보기"><img src="${a[0].src}" alt="${escapeHTML(a[0].caption)}"><span>${a.length>1?'사진 '+a.length+'장 보기':'사진 크게 보기'}</span></button>${a.length>1?`<div class="cardFilm">${a.slice(1,4).map((p,i)=>`<button data-photo-index="${i+1}" aria-label="${escapeHTML(p.caption)}"><img src="${p.src}" alt="${escapeHTML(p.caption)}" loading="lazy"></button>`).join('')}</div>`:''}`}
function showPhoto(name,index=0){const items=photoList(name);if(!items.length)return;gallery={name,items,index:Math.max(0,Math.min(index,items.length-1))};openModal('<div class="eyebrow">자연을 가까이</div><h2 id="galleryName"></h2><div class="galleryStage"><img id="galleryImage" class="photoLarge" alt=""><div id="photoError" hidden>사진을 불러오지 못했어. 다른 사진을 골라 줘.</div></div><div class="galleryBar"><button id="prevPhoto">이전 사진</button><span id="photoCount" aria-live="polite"></span><button id="nextPhoto">다음 사진</button></div><h3 id="photoCaption"></h3><div id="galleryThumbs"></div><details class="photoCredit"><summary>사진 출처</summary><p id="photoCreditText"></p><a id="photoSource" target="_blank" rel="noopener">원본 사진과 이용 조건</a></details>');$('#dialog').classList.add('photoDialog');$('#galleryName').textContent=name;$('#prevPhoto').onclick=()=>movePhoto(-1);$('#nextPhoto').onclick=()=>movePhoto(1);$('#galleryThumbs').innerHTML=items.map((p,i)=>`<button data-gallery-thumb="${i}" aria-label="${i+1}번째 사진: ${escapeHTML(p.caption)}"><img src="${p.src}" alt="" loading="lazy"></button>`).join('');$('#galleryThumbs').querySelectorAll('button').forEach(b=>b.onclick=()=>{gallery.index=Number(b.dataset.galleryThumb);paintPhoto()});let touchX;const stage=$('.galleryStage');stage.addEventListener('touchstart',e=>touchX=e.touches[0].clientX,{passive:true});stage.addEventListener('touchend',e=>{const delta=e.changedTouches[0].clientX-touchX;if(Math.abs(delta)>50)movePhoto(delta<0?1:-1)},{passive:true});paintPhoto();}
function movePhoto(delta){if(!gallery)return;gallery.index=(gallery.index+delta+gallery.items.length)%gallery.items.length;paintPhoto()}
function paintPhoto(){if(!gallery)return;const p=gallery.items[gallery.index],im=$('#galleryImage');$('#photoError').hidden=true;im.hidden=false;im.onload=()=>im.hidden=false;im.onerror=()=>{im.hidden=true;$('#photoError').hidden=false};im.src=p.src;im.alt=p.caption;$('#photoCaption').textContent=p.caption;$('#photoCount').textContent=(gallery.index+1)+' / '+gallery.items.length;$('#photoCreditText').textContent=p.credit||'Wikimedia Commons · 저작자와 이용 조건은 원본에서 확인';$('#photoSource').href=p.filePage||p.page;$('#prevPhoto').hidden=$('#nextPhoto').hidden=gallery.items.length<2;$('#galleryThumbs').querySelectorAll('button').forEach((b,i)=>{b.classList.toggle('active',i===gallery.index);b.setAttribute('aria-pressed',i===gallery.index)});}
document.addEventListener('keydown',e=>{if(!dialog.open||!dialog.classList.contains('photoDialog')||!gallery)return;if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();movePhoto(e.key==='ArrowRight'?1:-1)}});
dialog.addEventListener('close',()=>{if(dialog.open)return;gallery=null;dialog.classList.remove('photoDialog','fieldDialog')});
const minerals={
 '철광석':{rank:1,production:1,reserve:'232억 1,700만 톤',value:'1,273억 9,900만',note:'수출액에는 철광석·조강·철 스크랩이 포함돼.'},
 '리튬':{rank:2,production:1,reserve:'460만 1,000톤',value:'50억 9,500만',note:'리튬 성분 무게 기준. 수출액은 리튬 광석·정광 기준이야.'},
 '금':{rank:1,production:3,reserve:'4,785톤',value:'356억 9,500만',note:'금 성분 무게 기준이야.'},
 '석탄':{rank:4,production:5,reserve:'127억 600만 톤',value:'851억 2,500만',note:'흑탄 기준. 갈탄과 구분해. 갈탄의 확인된 자원량은 세계 2위야.'}
};
function resourceCard(name){const m=minerals[name];return m?`<div class="resourceRanks"><span>자원량 <b>세계 ${m.rank}위</b></span><span>생산량 <b>세계 ${m.production}위</b></span></div><div class="reserveRow"><span>채굴 계획이 확인된 매장량</span><strong>${m.reserve}</strong></div><div class="valueRow"><span>2024년 수출액 · 호주 달러</span><strong>${m.value} 달러</strong></div>`:''}
function resourceDetails(name){const m=minerals[name];return m?`<p>2024년 말 기준. 자원량은 경제성이 확인된 범위, 매장량은 채굴 계획과 조건이 확인된 범위야. 세계 순위는 자원량 기준이야.</p><p>${m.note} 수출액은 한 해 동안 판 금액이지 땅속 자원의 총가격은 아니야.</p><a href="https://www.ga.gov.au/aimr2025/commodity-summaries" target="_blank" rel="noopener">호주 지질조사국 자료</a>`:''}
function drawClimate(){
 const west=105,east=185,north=0,south=-50,W=1200;const merc=l=>Math.log(Math.tan(Math.PI/4+l*Math.PI/360));const yN=merc(north),yS=merc(south),H=(yN-yS)/(80*Math.PI/180)*W;
 const xy=(lon,lat)=>[(lon-west)/(east-west)*W,(yN-merc(lat))/(yN-yS)*H];const pt=(lon,lat)=>xy(lon,lat).map(v=>v.toFixed(2)).join(' ');
 const shape=f=>{const polys=f.geometry.type==='MultiPolygon'?f.geometry.coordinates:[f.geometry.coordinates];return polys.map(poly=>poly.map(r=>'M'+r.map(v=>pt(...v)).join(' L')+' Z').join(' ')).join(' ')};
 const au=geo.features.find(f=>f.properties.name==='Australia');let svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs><clipPath id="land"><path d="${shape(au)}"/></clipPath></defs>`;
 geo.features.filter(f=>f!==au).forEach(f=>svg+=`<path d="${shape(f)}" fill="${f.properties.name==='New Zealand'?'#89b8af':'#79b58b'}" stroke="#f5f4e4" stroke-width="1"/>`);
 svg+=`<g clip-path="url(#land)"><path d="${shape(au)}" fill="#e5bd7b"/>
 <path d="M${pt(110,-5)} L${pt(155,-5)} L${pt(153,-25)} C${pt(146,-23)} ${pt(144,-19)} ${pt(137,-21)} C${pt(130,-23)} ${pt(125,-21)} ${pt(120,-23)} L${pt(110,-21)} Z" fill="#b8cb91"/>
 <path d="M${pt(110,-5)} L${pt(153,-5)} L${pt(148,-19)} C${pt(144,-19)} ${pt(142,-16)} ${pt(137,-18)} C${pt(130,-20)} ${pt(129,-16)} ${pt(125,-17)} C${pt(120,-19)} ${pt(118,-21)} ${pt(110,-19)} Z" fill="#79b58b"/>
 <path d="M${pt(153,-20)} C${pt(148,-24)} ${pt(150,-28)} ${pt(147,-31)} C${pt(145,-34)} ${pt(140,-34)} ${pt(137,-34)} C${pt(135,-35)} ${pt(134,-36)} ${pt(131,-36)} L${pt(132,-50)} L${pt(161,-50)} L${pt(161,-20)} Z" fill="#89b8af"/>
 <path d="M${pt(110,-28)} C${pt(116,-29)} ${pt(118,-31)} ${pt(121,-33)} C${pt(124,-34)} ${pt(126,-33)} ${pt(129,-35)} L${pt(130,-45)} L${pt(110,-45)} Z" fill="#89b8af"/></g><path d="${shape(au)}" fill="none" stroke="#f8f4de" stroke-width="1.1"/></svg>`;
 L.imageOverlay('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg),[[south,west],[north,east]],{interactive:false,opacity:.95,zIndex:250}).addTo(overlays);
}

/* 지도 도장 — 눌러 본 곳에 표시하고 몇 곳 봤는지 센다 */
function atlasSeen(){
 const seen=new Set(tripState.atlas||[]),all=Object.values(data).flat().map(i=>i[0]);
 document.querySelectorAll('#placeList .place').forEach(b=>b.classList.toggle('seen',seen.has(b.dataset.name)));
 document.querySelectorAll('[data-tab]').forEach(b=>{const list=data[b.dataset.tab]||[],n=list.filter(i=>seen.has(i[0])).length;b.dataset.count=n+'/'+list.length;b.classList.toggle('done',n===list.length)});
 const n=all.filter(x=>seen.has(x)).length,box=document.getElementById('atlasCount');
 if(box){box.querySelector('b').textContent=n+' / '+all.length+'곳';box.querySelector('i').style.width=(n/all.length*100)+'%';box.classList.toggle('full',n===all.length)}
}

/* 같이 보기 — 지금 보는 탭·장소를 알리고(emitView), 선생님 화면을 따라간다(atlasShow) */
let applyingView=false;
function emitView(){if(!applyingView)window.dispatchEvent(new CustomEvent('atlas-view',{detail:{tab,place:$('#infoCard').hidden?'':selectedItem?.[0]||''}}))}
window.atlasShow=(t,name)=>{
 if(!data[t])return;applyingView=true;
 try{
  if(t!==tab){tab=t;render()}
  const item=name&&data[tab].find(i=>i[0]===name);
  if(item)select(item);else{$('#infoCard').hidden=true;home()}
 }finally{applyingView=false}
};

/* 왼쪽 목록 접기·펴기 */
(()=>{const b=document.createElement('button');b.id='asideToggle';b.type='button';$('#map').parentElement.append(b);
 const paint=()=>{const off=$('#atlas').classList.contains('asideOff');b.textContent=off?'›':'‹';b.setAttribute('aria-label',off?'목록 펴기':'목록 접기');b.title=off?'목록 펴기':'목록 접기'};
 b.onclick=()=>{$('#atlas').classList.toggle('asideOff');paint();setTimeout(()=>map.invalidateSize(),220)};paint()})();
