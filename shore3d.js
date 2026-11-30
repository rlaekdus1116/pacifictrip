/* 투발루 해안 3D — 해수면이 오르면 같은 마을이 어떻게 달라지는지 직접 돌려 본다.
   길이 단위는 m. 모래밭은 1m 들어갈 때 5cm 높아지는 완만한 땅(환초는 아주 낮고 평평하다).
   관측: 1993→2024 약 14cm (NASA 푸나푸티 관측). 예측: NASA 2023 평가의 범위 안에서 2050년 약 30cm, 2100년 약 80cm로 그렸다. */
import * as T from './vendor/three.module.js';

const marks = [[1993, 0], [2024, .14], [2050, .30], [2100, .80]];
const SLOPE = .05, TOP = 1.15;
const ground = z => z > 0 ? -z * .09 : Math.min(TOP, -z * SLOPE);
export function riseAt(year) {
  for (let i = 1; i < marks.length; i++) if (year <= marks[i][0]) { const [y0, r0] = marks[i - 1], [y1, r1] = marks[i]; return r0 + (r1 - r0) * (year - y0) / (y1 - y0); }
  return marks.at(-1)[1];
}
export function describe(year) {
  const y = Math.round(year), cm = Math.round(riseAt(year) * 100);
  if (y <= 1993) return '1993년 · 기준 물높이';
  if (y <= 2024) return y + '년 · 1993년보다 약 ' + cm + 'cm 높음' + (y === 2024 ? ' (관측)' : '');
  return y + '년 · 약 ' + cm + 'cm 높음 (예측)';
}

export function mountShore(figure, onChange) {
  const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  const wrap = document.createElement('div'); wrap.className = 'shore3d';
  const tag = document.createElement('div'); tag.className = 'shoreTag'; tag.textContent = '1993년 물높이';
  const tip = document.createElement('div'); tip.className = 'shoreTip'; tip.textContent = '화면을 좌우로 끌면 돌려 볼 수 있어';
  wrap.append(renderer.domElement, tag, tip); figure.append(wrap);

  const scene = new T.Scene(); scene.background = new T.Color(0xbfe3ee); scene.fog = new T.Fog(0xcfeaf0, 45, 120);
  const cam = new T.PerspectiveCamera(42, 16 / 9, .1, 300);
  scene.add(new T.HemisphereLight(0xfffbea, 0x6f9aa0, 2.3));
  const sun = new T.DirectionalLight(0xfff0d0, 2.4); sun.position.set(-14, 22, 12); scene.add(sun);
  const mats = new Map(), owned = [];
  const mat = (color, opt = {}) => { const k = color + JSON.stringify(opt); if (!mats.has(k)) mats.set(k, new T.MeshStandardMaterial({ color, roughness: .85, ...opt })); return mats.get(k); };
  const add = (geo, m, x, y, z, parent = scene) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); parent.add(o); owned.push(geo); return o; };

  /* 땅: 바다(+z) → 모래밭 → 낮은 섬 안쪽(−z) */
  const land = new T.PlaneGeometry(90, 70, 60, 70); land.rotateX(-Math.PI / 2);
  const lp = land.attributes.position, colors = [];
  const sand = new T.Color(0xead9ae), grass = new T.Color(0x9fbf7c), wetSand = new T.Color(0xcdb98a), c = new T.Color();
  for (let i = 0; i < lp.count; i++) {
    const x = lp.getX(i), z = lp.getZ(i) - 10, h = ground(z) + .04 * Math.sin(x * .7) * Math.cos(z * .5) * (z < 0 ? 1 : 0);
    lp.setZ(i, z); lp.setY(i, h);
    if (z > -1) c.copy(wetSand); else if (z > -9) c.copy(sand); else c.copy(sand).lerp(grass, Math.min(1, (-z - 9) / 5));
    colors.push(c.r, c.g, c.b);
  }
  land.setAttribute('color', new T.Float32BufferAttribute(colors, 3)); land.computeVertexNormals();
  add(land, new T.MeshStandardMaterial({ vertexColors: true, roughness: .95 }), 0, 0, 0);

  /* 바다 */
  const seaGeo = new T.PlaneGeometry(160, 120, 70, 50); seaGeo.rotateX(-Math.PI / 2);
  const seaMat = new T.MeshStandardMaterial({ color: 0x2aa7b8, roughness: .25, metalness: .05, transparent: true, opacity: .78 });
  const sea = add(seaGeo, seaMat, 0, 0, 10);
  const foamMat = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .75, depthWrite: false });
  const foamGeo = new T.PlaneGeometry(90, .45); foamGeo.rotateX(-Math.PI / 2);
  const foam = add(foamGeo, foamMat, 0, 0, 0);

  /* 눈금 말뚝: 흰 띠가 1993년 물높이 */
  const post = new T.Group(); post.position.set(2.6, 0, 1.2); scene.add(post);
  add(new T.CylinderGeometry(.09, .09, 2.6, 12), mat(0x7a5a3a), 0, .2, 0, post);
  add(new T.CylinderGeometry(.105, .105, .07, 12), mat(0xffffff), 0, 0, 0, post);
  for (let i = 1; i <= 5; i++) add(new T.CylinderGeometry(.1, .1, .025, 12), mat(i === 5 ? 0xd9472e : 0xf0b429), 0, i * .2, 0, post);

  /* 집 (낮은 기둥 위) · 물탱크 */
  function house(x, z, wall, roof, s = 1) {
    const g = new T.Group(); g.position.set(x, ground(z), z); g.scale.setScalar(s); scene.add(g);
    for (const [px, pz] of [[-1.6, -1.2], [1.6, -1.2], [-1.6, 1.2], [1.6, 1.2]]) add(new T.BoxGeometry(.18, .5, .18), mat(0x8a6b48), px, .25, pz, g);
    add(new T.BoxGeometry(3.8, .14, 3), mat(0xa98659), 0, .55, 0, g);
    add(new T.BoxGeometry(3.5, 1.9, 2.7), mat(wall), 0, 1.57, 0, g);
    const r = add(new T.CylinderGeometry(.02, 2.25, 1.1, 4, 1), mat(roof), 0, 3.07, 0, g); r.rotation.y = Math.PI / 4; r.scale.set(1.25, 1, 1);
    add(new T.BoxGeometry(.75, 1.35, .06), mat(0x5b4631), -.7, 1.3, 1.36, g); add(new T.BoxGeometry(.8, .6, .06), mat(0xbfe6f2), .8, 1.7, 1.36, g);
    for (let i = 0; i < 3; i++) add(new T.BoxGeometry(.9, .1, .32), mat(0xa98659), -.7, .12 + i * .16, 1.75 + (2 - i) * .3, g);
    return g;
  }
  house(-3.2, -9.5, 0xf4e6c8, 0xb5533c); house(6.5, -17, 0xdcebe6, 0x3f7f8c, .9); house(-13, -19, 0xf2d9c0, 0x8a6b48, .85);
  add(new T.CylinderGeometry(.75, .75, 1.5, 16), mat(0x4f8f9e), -.4, ground(-10.5) + .75, -10.8);

  /* 야자수 · 배 · 사람(키 약 1.3m) */
  function palm(x, z, lean) {
    const g = new T.Group(); g.position.set(x, ground(z), z); g.rotation.z = lean; scene.add(g);
    add(new T.CylinderGeometry(.11, .17, 5, 7), mat(0x8c6f4a), 0, 2.5, 0, g);
    for (let i = 0; i < 7; i++) { const leaf = add(new T.SphereGeometry(1, 8, 5), mat(0x3f8a55), 0, 5, 0, g); leaf.scale.set(1.5, .08, .36); leaf.rotation.y = i * .9; leaf.rotation.z = -.35; leaf.position.x = Math.cos(i * .9) * 1.2; leaf.position.z = -Math.sin(i * .9) * 1.2; leaf.position.y = 4.8; }
  }
  palm(-8, -5, .12); palm(9.5, -8, -.1); palm(-1, -15, .06); palm(13, -14, .1); palm(-16, -10, -.08);
  const boat = new T.Group(); boat.position.set(-5.5, ground(-1.6) + .18, -1.6); boat.rotation.y = .5; scene.add(boat);
  add(new T.BoxGeometry(3.2, .4, 1), mat(0xffebc4), 0, 0, 0, boat); add(new T.BoxGeometry(2.6, .1, .8), mat(0x9a7753), 0, .2, 0, boat);
  const kid = new T.Group(); kid.position.set(.6, ground(-4), -4); scene.add(kid);
  add(new T.CylinderGeometry(.13, .15, .62, 10), mat(0x3b5b88), 0, .31, 0, kid); add(new T.CylinderGeometry(.19, .16, .5, 10), mat(0xf2b441), 0, .85, 0, kid); add(new T.SphereGeometry(.16, 12, 10), mat(0xc98f62), 0, 1.24, 0, kid);
  for (let i = 0; i < 9; i++) add(new T.BoxGeometry(.5, .5, .5), mat(0x5fa55a), 4.5 + (i % 3) * .8, ground(-12) + .25, -12 - Math.floor(i / 3) * .8);

  let year = 1993, playing = false, angle = .62, drag = null, raf = 0, last = performance.now(), closed = false;
  const target = new T.Vector3(.5, 1.5, -7), probe = new T.Vector3();
  function size() { const w = wrap.clientWidth, h = wrap.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  const ro = new ResizeObserver(size); ro.observe(wrap);
  wrap.onpointerdown = e => { drag = { x: e.clientX, a: angle }; wrap.setPointerCapture(e.pointerId); tip.hidden = true; };
  wrap.onpointermove = e => { if (drag) angle = Math.max(-.25, Math.min(1.35, drag.a - (e.clientX - drag.x) * .006)); };
  wrap.onpointerup = wrap.onpointercancel = () => { drag = null; };
  function tick(t) {
    if (closed) return;
    const dt = Math.min(.1, (t - last) / 1000); last = t;
    if (playing) { year = Math.min(2100, year + dt * 9); if (year >= 2100) playing = false; onChange?.(); }
    const level = riseAt(year), sp = seaGeo.attributes.position;
    for (let i = 0; i < sp.count; i++) sp.setY(i, .018 * Math.sin(sp.getX(i) * .9 + t * .0016) + .014 * Math.sin(sp.getZ(i) * 1.3 + t * .0021));
    sp.needsUpdate = true; sea.position.y = level;
    foam.position.set(0, level + .012, -level / SLOPE + .12 * Math.sin(t * .0014)); foamMat.opacity = .55 + .2 * Math.sin(t * .0028);
    const r = 13; cam.position.set(target.x + r * Math.sin(angle), 2.7, target.z + 7 + r * Math.cos(angle) * .78); cam.lookAt(target);
    renderer.render(scene, cam);
    probe.set(2.6, 0, 1.2).project(cam); const w = wrap.clientWidth, h = wrap.clientHeight;
    tag.style.transform = 'translate(' + ((probe.x + 1) * w / 2 + 12) + 'px,' + ((1 - probe.y) * h / 2 - 12) + 'px)'; tag.hidden = level < .03;
    raf = requestAnimationFrame(tick);
  }
  size(); raf = requestAnimationFrame(tick);
  return {
    get year() { return year; }, get playing() { return playing; },
    set(y) { playing = false; year = Math.max(1993, Math.min(2100, y)); onChange?.(); },
    toggle() { if (!playing && year >= 2099.5) year = 1993; playing = !playing; onChange?.(); },
    dispose() { closed = true; cancelAnimationFrame(raf); ro.disconnect(); owned.forEach(g => g.dispose()); mats.forEach(m => m.dispose()); seaMat.dispose(); foamMat.dispose(); renderer.dispose(); renderer.forceContextLoss?.(); wrap.remove(); }
  };
}
