/* 투발루 섬에서 직접 해 보는 활동 — 사진을 보고 글을 쓰기 전에 먼저 한다.
   home  : 물이 차오르기 전에 물건을 선반에 올리기
   water : 한 방울씩 떨어지는 물을 받아, 모자란 물을 어디에 쓸지 정하기
   garden: 토란 뿌리를 살펴 짠물 피해가 어디서부터인지 찾기
   결과는 여행 수첩(notes)에 남아 교사 화면에서도 보인다. */
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const note = (title, text) => { const old = tripState.notes.find(n => n.title === title); if (old) old.text = text; else tripState.notes.push({ title, text }); saveTrip(); };
const alive = node => node.isConnected && document.getElementById('dialog').open;

function frame(open, kicker, title, lead) {
  open('<section class="handsOn"><header><small></small><h2></h2><p></p></header><div class="handStage"></div><footer></footer></section>');
  const root = document.querySelector('#dialogContent .handsOn');
  root.querySelector('small').textContent = kicker; root.querySelector('h2').textContent = title; root.querySelector('p').textContent = lead;
  return { root, stage: root.querySelector('.handStage'), foot: root.querySelector('footer'), lead: root.querySelector('p') };
}
function finishButton(foot, done) { const b = el('button', 'primary', '사진으로 자세히 보기'); b.onclick = done; foot.replaceChildren(b); b.focus({ preventScroll: true }); }

/* ── 마누의 집: 물이 차오른다 ── */
function home(open, done) {
  const ui = frame(open, '투발루 · 마누의 집', '물이 들어온다! 무엇부터 올릴까', '물건을 눌러 선반에 올려. 한 번에 하나씩만 들 수 있어서 전부 지키기는 어려워.');
  const things = [['신발', 4], ['쌀자루', 10], ['책가방', 17], ['라디오', 25], ['사진첩', 33], ['이불', 41]];
  ui.stage.classList.add('room');
  const shelf = el('div', 'shelf'); shelf.append(el('span', null, '높은 선반'));
  const water = el('div', 'tide'), start = el('button', 'primary startHand', '시작');
  ui.stage.append(shelf, water, start);
  const tiles = things.map(([name, height], i) => { const b = el('button', 'thing', name); b.style.left = (6 + i * 15.5) + '%'; b.style.bottom = height + '%'; b.dataset.h = height; b.disabled = true; ui.stage.append(b); return b; });
  let level = 0, busy = false, last = 0, running = false;
  const saved = [], wet = [];
  tiles.forEach(b => b.onclick = () => {
    if (busy || !running || b.classList.contains('wet')) return;
    busy = true; b.classList.add('carry'); b.disabled = true;
    setTimeout(() => { if (!alive(b)) return; b.classList.remove('carry'); b.classList.add('safe'); b.style.left = ''; b.style.bottom = ''; shelf.append(b); saved.push(b.textContent); busy = false; }, 2200);
  });
  function tick(t) {
    if (!alive(water)) return;
    level = Math.min(52, level + (t - last) / 1000 * 4.5); last = t; water.style.height = level + '%';
    tiles.forEach(b => { if (!b.classList.contains('safe') && !b.classList.contains('carry') && !b.classList.contains('wet') && level > Number(b.dataset.h) + 4) { b.classList.add('wet'); b.disabled = true; wet.push(b.textContent); } });
    if (saved.length + wet.length < things.length) { requestAnimationFrame(tick); return; }
    running = false;
    ui.lead.textContent = wet.length ? '지킨 것 ' + saved.length + '개, 젖은 것 ' + wet.length + '개(' + wet.join(', ') + '). 마누네 가족은 큰 만조 때마다 이 일을 해.' : '모두 올렸어! 그래도 마누네 가족은 큰 만조 때마다 이 일을 되풀이해.';
    note('마누의 집 · 물건 올리기', '선반에 올린 것: ' + (saved.join(', ') || '없음') + ' / 젖은 것: ' + (wet.join(', ') || '없음'));
    finishButton(ui.foot, done);
  }
  start.onclick = () => { start.remove(); tiles.forEach(b => b.disabled = false); running = true; last = performance.now(); requestAnimationFrame(tick); };
}

/* ── 빗물통: 한 방울씩 ── */
function water(open, done) {
  const ui = frame(open, '투발루 · 빗물통', '한 방울씩 떨어지는 물 받기', '20초 동안 떨어지는 물방울을 눌러 받아 봐.');
  ui.stage.classList.add('tank');
  const spout = el('div', 'spout'), cup = el('div', 'cupCount', '받은 물 0컵'), clock = el('div', 'handClock', '20'), start = el('button', 'primary startHand', '시작');
  ui.stage.append(spout, cup, clock, start);
  let cups = 0, left = 20, timer, dripper;
  function drip() {
    if (!alive(spout)) return;
    const d = el('button', 'drop'); d.setAttribute('aria-label', '물방울 받기'); d.style.left = (30 + Math.random() * 40) + '%';
    d.onpointerdown = () => { cups++; cup.textContent = '받은 물 ' + cups + '컵'; d.remove(); };
    d.onanimationend = () => d.remove(); ui.stage.append(d);
  }
  start.onclick = () => {
    start.remove(); drip(); dripper = setInterval(drip, 1150);
    timer = setInterval(() => { if (!alive(spout)) { clearInterval(timer); clearInterval(dripper); return; } clock.textContent = --left; if (left <= 0) { clearInterval(timer); clearInterval(dripper); share(); } }, 1000);
  };
  function share() {
    ui.stage.querySelectorAll('.drop').forEach(d => d.remove());
    const needs = [['마실 물', 8], ['밥 짓기', 6], ['씻기', 10], ['토란밭', 12]], total = needs.reduce((s, n) => s + n[1], 0), used = needs.map(() => 0);
    ui.root.querySelector('h2').textContent = '받은 물 ' + cups + '컵, 오늘 필요한 물 ' + total + '컵';
    ui.lead.textContent = '가족 네 명이 하루에 쓰는 물이야. 받은 물을 어디에 쓸지 정해 봐.';
    ui.stage.className = 'handStage shareWater'; ui.stage.replaceChildren();
    const remain = el('strong', 'remain'), go = el('button', 'primary', '이렇게 쓰기');
    const rows = needs.map(([name, need], i) => {
      const row = el('div', 'useRow'), minus = el('button', null, '−'), plus = el('button', null, '+'), num = el('b'), bar = el('i');
      minus.setAttribute('aria-label', name + ' 줄이기'); plus.setAttribute('aria-label', name + ' 늘리기');
      minus.onclick = () => { if (used[i] > 0) { used[i]--; paint(); } }; plus.onclick = () => { if (used[i] < need && rest() > 0) { used[i]++; paint(); } };
      const track = el('div', 'useBar'); track.append(bar); row.append(el('span', null, name), minus, track, plus, num); ui.stage.append(row); return { num, bar, need };
    });
    const rest = () => cups - used.reduce((a, b) => a + b, 0);
    function paint() { rows.forEach((r, i) => { r.num.textContent = used[i] + ' / ' + r.need + '컵'; r.bar.style.width = (used[i] / r.need * 100) + '%'; }); remain.textContent = '남은 물 ' + rest() + '컵'; go.disabled = rest() > 0 && used.some((u, i) => u < needs[i][1]); }
    ui.stage.append(remain); ui.foot.replaceChildren(go); paint();
    go.onclick = () => {
      const short = needs.filter((n, i) => used[i] < n[1]).map((n, i) => n[0]);
      ui.lead.textContent = short.length ? '물이 모자라서 ' + short.join(', ') + '에는 다 쓰지 못했어. 비가 오지 않으면 내일도 똑같아.' : '오늘은 물이 넉넉했어. 하지만 비가 오지 않는 날이 이어지면 달라져.';
      note('빗물통 · 물 나누기', '받은 물 ' + cups + '컵(필요 ' + total + '컵) → ' + needs.map((n, i) => n[0] + ' ' + used[i] + '/' + n[1]).join(', '));
      ui.stage.querySelectorAll('button').forEach(b => b.disabled = true); finishButton(ui.foot, done);
    };
  }
}

/* ── 토란밭: 뿌리 살펴보기 ── */
function garden(open, done) {
  const ui = frame(open, '투발루 · 토란밭', '토란 뿌리를 살펴보자', '토란을 하나씩 눌러 뿌리가 괜찮은지 봐. 왼쪽이 바다 쪽이야.');
  ui.stage.classList.add('taroField');
  ui.stage.append(el('span', 'seaSide', '바다 쪽'), el('span', 'landSide', '섬 안쪽'));
  const grid = el('div', 'taroGrid'); ui.stage.append(grid);
  const salty = [1, 1, 1, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 0, 0, 0]; let checked = 0;
  salty.forEach(bad => {
    const b = el('button', 'taro'); b.setAttribute('aria-label', '토란 뿌리 살펴보기'); grid.append(b);
    b.onclick = () => {
      if (b.disabled) return; b.disabled = true; b.classList.add(bad ? 'salt' : 'fine'); b.textContent = bad ? '짠물' : '건강'; checked++;
      if (checked < salty.length) { ui.lead.textContent = '살펴본 토란 ' + checked + ' / ' + salty.length; return; }
      const n = salty.filter(Boolean).length;
      ui.lead.textContent = salty.length + '포기 중 ' + n + '포기의 뿌리가 짠물에 상했어. 바다 쪽 줄부터 번지고 있어. 바닷물이 땅속으로 스며든 거야.';
      note('토란밭 · 뿌리 살펴보기', salty.length + '포기 중 ' + n + '포기가 짠물 피해 (바다 쪽부터)');
      finishButton(ui.foot, done);
    };
  });
}

/* ── 고르고 이유 쓰기 (떠날까 남을까 · 땅이 잠겨도 나라일까) ── */
const MIN = 20;
function classBars(box, key, options) {
  if (!window.classLive?.on) return;
  const stop = window.classLive.watchPosts(posts => {
    if (!box.isConnected) { stop(); return; }
    const n = options.map(o => posts.filter(p => p[key] === o).length), sum = n.reduce((a, b) => a + b, 0); if (!sum) return;
    box.replaceChildren(el('strong', null, '우리 반 ' + sum + '명의 선택'));
    options.forEach((o, i) => { const row = el('div', 'voteRow'), bar = el('i'); bar.style.width = Math.round(n[i] / sum * 100) + '%'; row.append(el('span', null, o), bar, el('b', null, n[i] + '명')); box.append(row); });
  });
  document.getElementById('dialog').addEventListener('close', stop, { once: true });
}
function decide(open, done, key, cfg) {
  const record = (tripState.field ||= {})[key] ||= { answer: '' };
  const ui = frame(open, cfg.kicker, cfg.title, cfg.lead);
  ui.stage.className = 'handStage decide';
  const facts = el('ul', 'facts'); cfg.facts.forEach(f => facts.append(el('li', null, f))); ui.stage.append(facts);
  if (cfg.extra) cfg.extra(ui.stage, record);
  ui.stage.append(el('h3', null, cfg.ask));
  const picks = el('div', 'picks'); ui.stage.append(picks);
  const buttons = cfg.options.map(o => { const b = el('button', null, o); b.type = 'button'; b.setAttribute('aria-pressed', String(record.choice === o)); b.onclick = () => { record.choice = o; buttons.forEach(x => x.setAttribute('aria-pressed', String(x === b))); saveTrip(); refresh(); }; picks.append(b); return b; });
  const label = el('label', null, '그렇게 고른 이유를 써 봐.'), input = el('textarea'); input.maxLength = 850; input.value = record.answer || ''; label.htmlFor = input.id = 'decideWhy';
  const go = el('button', 'primary'), votes = el('div', 'classVote');
  ui.stage.append(label, input); ui.foot.append(go);
  function refresh() { const n = input.value.trim().length; go.disabled = !record.choice || n < MIN; go.textContent = !record.choice ? '먼저 하나를 골라 줘' : n < MIN ? MIN + '자 이상 써 봐 (' + n + '/' + MIN + ')' : '수첩에 담고 계속'; }
  input.oninput = () => { record.answer = input.value; saveTrip(); refresh(); };
  go.onclick = () => {
    record.finished = true; note(cfg.note, record.choice + ' — ' + input.value.trim());
    buttons.forEach(b => b.disabled = true); input.readOnly = true;
    if (!window.classLive?.on) { done(); return; }
    ui.stage.append(votes); classBars(votes, key, cfg.options); votes.scrollIntoView({ block: 'nearest' });
    const next = el('button', 'primary', '계속'); next.onclick = done; ui.foot.replaceChildren(next);
  };
  refresh();
}
const stay = (open, done) => decide(open, done, 'stay', {
  kicker: '투발루 · 마누네 저녁', title: '떠날까, 남을까', note: '떠날까 남을까',
  lead: '저녁을 먹다가 아빠가 호주 이주 추첨 이야기를 꺼냈어. (마누네 가족은 지어낸 인물이야. 아래 사실은 실제야.)',
  facts: ['투발루와 호주는 2023년에 팔레필리 조약을 맺었고, 2024년부터 효력이 생겼어.', '이 조약으로 해마다 최대 280명의 투발루 사람이 추첨으로 뽑혀 호주에서 살고, 일하고, 공부할 수 있어.', '2025년 첫 추첨에는 신청이 며칠 만에 3,000명을 넘었어.'],
  extra: stage => { const talk = el('div', 'voices'); [['아빠', '호주에 가면 일자리도, 병원도 있어. 너희 학교도.'], ['할머니', '여기에 조상들이 묻혀 있단다. 나는 이 땅을 떠나고 싶지 않구나.'], ['누나', '가더라도 돌아올 수 있잖아. 그런데 다들 떠나면 섬에는 누가 남지?'], ['마누', '친구들이랑 헤어지기 싫어. 그런데 집에 물이 또 들어오면…']].forEach(([who, line]) => { const p = el('p'); p.append(el('b', null, who), document.createTextNode(line)); talk.append(p); }); stage.append(talk); },
  ask: '네가 마누네 가족이라면?', options: ['추첨에 신청한다', '신청하지 않고 남는다', '가족 중 일부만 신청한다']
});
const nation = (open, done) => decide(open, done, 'nation', {
  kicker: '투발루 · 나라의 미래', title: '땅이 잠겨도 나라일까', note: '땅이 잠겨도 나라일까',
  lead: '나라가 되려면 보통 영토, 국민, 주권이 있어야 한다고 해. 투발루는 그 가운데 영토를 잃을 수 있어.',
  facts: ['투발루는 2022년에 나라의 모습과 문화를 디지털로 옮겨 남기는 "디지털 국가" 계획을 발표했어.', '2023년에는 헌법을 고쳐, 바다가 땅을 덮어도 투발루라는 나라와 바다의 경계는 계속된다고 적었어.', '호주는 조약에서 해수면이 올라도 투발루가 계속 나라라는 점을 인정했어.'],
  extra: (stage, record) => {
    stage.append(el('h3', null, '땅이 모두 잠긴다면, 세 가지는 어떻게 될까? 하나씩 눌러 봐.'));
    const grid = el('div', 'elements'), states = ['?', '남는다', '사라진다']; record.parts ||= [0, 0, 0];
    [['영토', '사람들이 사는 땅과 바다'], ['국민', '투발루 사람들'], ['주권', '스스로 결정하는 힘']].forEach(([name, hint], i) => { const b = el('button'); b.type = 'button'; const paint = () => { b.replaceChildren(el('b', null, name), el('small', null, hint), el('em', null, states[record.parts[i]])); b.dataset.state = record.parts[i]; }; b.onclick = () => { record.parts[i] = (record.parts[i] + 1) % 3; paint(); saveTrip(); }; paint(); grid.append(b); });
    stage.append(grid);
  },
  ask: '땅이 물에 잠긴 투발루를, 세계는 나라로 인정해야 할까?', options: ['계속 나라로 인정해야 한다', '나라로 보기 어렵다', '새로운 방식이 필요하다']
});

const plays = { home, water, garden, stay, nation };
export const choiceOnly = id => id === 'stay' || id === 'nation';
export const hasPlay = id => id in plays;
export function play(id, open, done) { plays[id](open, done); }
