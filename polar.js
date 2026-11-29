const polarScenes = [
  {
    id: 'meltwater', place: '그린란드', title: '얼음 위에 강이 생겼어',
    kind: 'NASA 현장 촬영', focus: '푸른 물길을 따라가 봐. 얼음에서 나온 물은 어느 쪽으로 흐를까?',
    explanation: '그린란드의 땅을 덮은 얼음이 녹아 바다로 흘러가면 바닷물의 양이 늘어.',
    source: 'https://svs.gsfc.nasa.gov/11984/', credit: 'NASA 고다드 우주비행센터',
    record: '그린란드'
  },
  {
    id: 'shore-rise', place: '투발루', title: '바다가 말뚝의 흰 자국까지 올라와',
    kind: '관측값으로 재현한 해안', focus: '말뚝의 흰 자국을 봐. 처음에는 물 밖에 있었지? 마지막에는 어디에 있어?',
    explanation: '투발루 푸나푸티 주변의 해수면은 1993년부터 2024년까지 약 14cm 높아졌어. 육지의 얼음이 녹고, 따뜻해진 바닷물이 부풀면서 해수면이 올라가.',
    source: 'https://sealevel.nasa.gov/internal_resources/519/Funafuti_Tuvalu_combined.pdf', credit: 'NASA 해수면 변화 연구팀 · 푸나푸티 관측 자료',
    record: '투발루 해수면'
  },
  {
    id: 'arctic-drift', place: '북극해', title: '바다에 떠 있던 얼음은?',
    kind: '미국 지질조사국 연속 촬영', focus: '알래스카 해안에서 찍은 장면이야. 떠 있는 얼음 사이로 바다가 어떻게 드러나는지 봐.',
    explanation: '바다에 떠 있는 얼음은 이미 자기 무게만큼 바닷물을 밀어내고 있어. 이 얼음이 녹아도 해수면 높이는 거의 달라지지 않아.',
    source: 'https://www.usgs.gov/media/videos/time-lapse-photography-barter-island-alaska', credit: '미국 지질조사국 · 바터섬',
    record: '북극해'
  },
  {
    id: 'antarctic-front', place: '남극', title: '우주에서 본 빙하의 끝',
    kind: '위성 연속 관측', focus: '바위 해안은 같은 자리에 있어. 바다 쪽으로 뻗은 하얀 얼음의 끝은 어떻게 달라질까?',
    explanation: '파인아일랜드 빙하는 땅에서 바다로 흘러가. 바다 위에 떠 있는 빙붕에서 커다란 얼음이 떨어져 나가기도 해. 육지에 있던 얼음이 바다로 더 많이 흘러들면 해수면이 올라가.',
    source: 'https://svs.gsfc.nasa.gov/30914/', credit: 'Christopher A. Shuman (UMBC) · NASA 고다드 우주비행센터',
    record: '남극 해안'
  }
];

export function openPolar(initial = 'meltwater') {
  openModal(`<section class="polarCoast">
    <nav class="poleNav" aria-label="관찰할 장소">${polarScenes.map(scene => '<button type="button">'+scene.place+'</button>').join('')}</nav>
    <div class="poleTitle"><small></small><h2></h2></div>
    <figure class="coastFrame"><video playsinline muted preload="metadata"></video>
      <div id="shoreScale" hidden aria-hidden="true"><span>1993년 물높이</span></div>

    </figure>
    <div class="poleBody"><div class="coastPlayer"><button type="button" id="polarPlay">재생</button>
      <input id="polarTime" type="range" min="0" max="1000" value="0" aria-label="영상 위치">
      <output id="polarMoment"></output></div>
    <p id="polarFocus"></p><details><summary>해수면과 어떻게 이어질까?</summary><p id="polarScience"></p><a id="polarCredit" target="_blank" rel="noopener"></a></details>
    <form><label for="polarNote">장면을 보고 든 생각을 자유롭게 적어 봐.</label>
    <textarea id="polarNote" maxlength="850"></textarea><button class="primary">수첩에 담기</button></form></div>
  </section>`);
  const dialog = document.getElementById('dialog');
  dialog.classList.add('fieldDialog');
  const root = dialog.querySelector('.polarCoast');
  const find = selector => root.querySelector(selector);
  const film = find('video'), play = find('#polarPlay'), time = find('#polarTime');
  const input = find('textarea'), moment = find('output');
  const tabs = [...root.querySelectorAll('.poleNav button')];
  const drafts = new Map();
  let active = -1, fallback = false, after = false;
  const noteTitle = i => '극지방 관찰 · ' + polarScenes[i].record;
  const stamp = t => '0:' + String(Math.floor(t)).padStart(2, '0');

  function update() {
    const duration = Number.isFinite(film.duration) ? film.duration : 0;
    const elapsed = fallback ? (after ? 12 : 0) : film.currentTime;
    if (!fallback && duration) time.value = Math.round(1000 * elapsed / duration);
    play.textContent = fallback ? (after ? '처음 장면 보기' : '마지막 장면 보기') :
      !film.paused ? '멈추기' : film.ended ? '다시 보기' : elapsed > .1 ? '이어서 보기' : '영상 보기';
    if (polarScenes[active].id === 'shore-rise') {
      moment.textContent = elapsed <= 1.5 ? '1993년' : elapsed >= 10 ? '2024년 · 약 14cm 상승' : '31년 동안의 변화';
    } else {
      moment.textContent = fallback ? (after ? '마지막 장면' : '처음 장면') : stamp(elapsed);
    }
  }

  function showStill() {
    const path = 'field/' + polarScenes[active].id + (after ? '-end.webp' : '-start.webp');
    find('figure').style.backgroundImage = 'url("' + path + '")';
    film.hidden = true;
    time.disabled = true;
    update();
  }

  async function startFilm() {
    const current = active;
    try { await film.play(); }
    catch (error) {
      if (active !== current || error.name === 'AbortError' || error.name === 'NotAllowedError') return;
      fallback = true;
      showStill();
    }
  }

  function select(index, autoplay = false) {
    if (active >= 0) drafts.set(active, input.value);
    film.pause();
    active = index;
    fallback = after = false;
    const scene = polarScenes[index];
    tabs.forEach((tab, i) => tab.setAttribute('aria-pressed', String(index === i)));
    find('figure').style.backgroundImage = '';
    film.hidden = false;
    film.poster = 'field/' + scene.id + '-start.webp';
    film.src = 'field/' + scene.id + '.mp4';
    film.setAttribute('aria-label', scene.place + ' · ' + scene.title);
    find('#shoreScale').hidden = scene.id !== 'shore-rise';
    find('h2').textContent = scene.title;
    find('.poleTitle small').textContent = scene.kind;
    find('#polarFocus').textContent = scene.focus;
    find('#polarScience').textContent = scene.explanation;
    find('#polarCredit').href = scene.source;
    find('#polarCredit').textContent = scene.credit;
    find('details').open = false;
    input.value = drafts.get(index) ?? tripState.notes.find(note => note.title === noteTitle(index))?.text ?? '';
    time.disabled = false;
    time.value = 0;
    film.load();
    update();
    if (autoplay) startFilm();
  }

  film.onloadedmetadata = film.ontimeupdate = film.onplay = film.onpause = () => { if (active >= 0) update(); };
  film.onended = () => {
    if (active === 0 && dialog.open && document.activeElement !== input && !matchMedia('(prefers-reduced-motion: reduce)').matches) select(1, true);
    else update();
  };
  film.onerror = () => { fallback = true; after = false; showStill(); };
  play.onclick = () => {
    if (fallback) { after = !after; showStill(); return; }
    if (!film.paused) { film.pause(); return; }
    if (film.ended) film.currentTime = 0;
    startFilm();
  };
  time.oninput = () => {
    const fraction = Number(time.value) / 1000;
    film.pause();
    if (Number.isFinite(film.duration)) film.currentTime = fraction * film.duration;
  };
  tabs.forEach((tab, i) => tab.onclick = () => select(i, true));
  find('form').onsubmit = event => {
    event.preventDefault();
    drafts.set(active, input.value);
    if (![...drafts.values()].some(draft => draft.trim())) { input.focus(); return; }
    for (const [i, draft] of drafts) {
      const text = draft.trim();
      if (!text) continue;
      const title = noteTitle(i), saved = tripState.notes.find(note => note.title === title);
      if (saved) saved.text = text;
      else tripState.notes.push({title, text});
    }
    saveTrip();
    dialog.close();
    toast('수첩에 담았어.');
  };
  dialog.addEventListener('close', () => film.pause(), {once: true});
  select(Math.max(0, polarScenes.findIndex(scene => scene.id === initial)), !matchMedia('(prefers-reduced-motion: reduce)').matches);
}
