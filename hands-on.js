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

const plays = { home, water, garden };
export const hasPlay = id => id in plays;
export function play(id, open, done) { plays[id](open, done); }
