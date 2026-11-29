/* 학급 기록 저장소 — Firebase(Firestore) 또는 체험 모드(이 브라우저 localStorage)
   Firestore 구조
     ocRooms/{code}                     { name, created, moveAll:{id,activity}, open(0~3 지도 탭까지, 4 = 3D 여행까지), lead:{on,tab,place,id} 선생님 같이 보기 }
     ocRooms/{code}/notebooks/{student} { nickname, revision, payload(JSON 문자열), updated, move:{id,activity} }
     ocRooms/{code}/posts/{student}     { nickname, first(0|1|null), picture, speech, updated } — 학생끼리 보는 것(회의 선택·사진 발표)만
*/
window.ClassStore = (() => {
  const cfg = (window.OC_CONFIG || {}).firebase || {};
  const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(4)), b => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32]).join('') + String(Date.now() % 100).padStart(2, '0');
  const parse = s => { try { return typeof s === 'string' ? JSON.parse(s) : (s || {}); } catch { return {}; } };
  const latest = (...moves) => moves.filter(m => m && m.id).sort((a, b) => b.id - a.id)[0] || { id: 0 };
  const row = (id, d, room) => ({ student: id, nickname: d.nickname || '', payload: parse(d.payload), updated: d.updated || 0, requested: latest(room?.moveAll, d.move).id });

  /* ── 체험 모드 ── */
  function local() {
    const K = 'oc-demo:';
    const read = () => { try { return JSON.parse(localStorage.getItem(K + 'db')) || { rooms: {} }; } catch { return { rooms: {} }; } };
    const subs = new Set();
    const write = db => { localStorage.setItem(K + 'db', JSON.stringify(db)); subs.forEach(f => f()); };
    addEventListener('storage', e => { if (e.key === K + 'db') subs.forEach(f => f()); });
    const watch = f => { subs.add(f); f(); return () => subs.delete(f); };
    return {
      mode: 'local',
      async listRooms() { return Object.entries(read().rooms).map(([code, r]) => ({ code, name: r.name, created: r.created })).sort((a, b) => b.created - a.created); },
      async createRoom(name) { const db = read(), code = newCode(); db.rooms[code] = { name, created: Date.now(), notebooks: {} }; write(db); return code; },
      async getRoom(code) { const r = read().rooms[code]; return r ? { name: r.name } : null; },
      async findByName(code, nickname) { const nb = read().rooms[code]?.notebooks || {}; const id = Object.keys(nb).find(k => nb[k].nickname === nickname); return id ? { student: id, payload: parse(nb[id].payload) } : null; },
      async save(code, student, data) { const db = read(), r = db.rooms[code]; if (!r) throw Error('room'); const old = r.notebooks[student] || {}; if ((old.revision || 0) >= data.revision) return; r.notebooks[student] = { ...old, ...data }; write(db); },
      async sendMove(code, target, activity) { const db = read(), r = db.rooms[code], m = { id: Date.now(), activity }; if (target === 'all') r.moveAll = m; else if (r.notebooks[target]) r.notebooks[target].move = m; else throw Error('학생을 다시 골라 주세요.'); write(db); },
      watchMove(code, student, cb) { return watch(() => { const r = read().rooms[code]; cb(latest(r?.moveAll, r?.notebooks?.[student]?.move)); }); },
      watchRecords(code, cb) { return watch(() => { const r = read().rooms[code]; cb(Object.entries(r?.notebooks || {}).map(([id, d]) => row(id, d, r)).sort((a, b) => a.nickname.localeCompare(b.nickname, 'ko'))); }); },
      async savePost(code, student, data) { const db = read(), r = db.rooms[code]; if (!r) return; (r.posts ||= {})[student] = data; write(db); },
      async setOpen(code, n) { const db = read(); db.rooms[code].open = n; write(db); },
      async setLead(code, lead, open) { const db = read(), r = db.rooms[code]; r.lead = lead; if (open > (r.open || 0)) r.open = open; write(db); },
      watchRoom(code, cb) { return watch(() => cb(read().rooms[code] || {})); },
      watchPosts(code, cb) { return watch(() => cb(Object.entries(read().rooms[code]?.posts || {}).map(([id, d]) => ({ student: id, ...d })))); }
    };
  }

  /* ── Firebase ── */
  async function firebase(onConn) {
    const { initializeApp } = await import('https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js');
    const m = await import('https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js');
    const db = m.getFirestore(initializeApp(cfg, 'oceania'));
    const roomRef = code => m.doc(db, 'ocRooms', code);
    const nbCol = code => m.collection(db, 'ocRooms', code, 'notebooks');
    const nbRef = (code, s) => m.doc(db, 'ocRooms', code, 'notebooks', s);
    const ok = () => onConn && onConn(true), bad = e => { console.warn(e); onConn && onConn(false); };
    return {
      mode: 'firebase',
      async listRooms() { const q = await m.getDocs(m.collection(db, 'ocRooms')); return q.docs.map(d => ({ code: d.id, name: d.data().name, created: d.data().created || 0 })).sort((a, b) => b.created - a.created); },
      async createRoom(name) { const code = newCode(); await m.setDoc(roomRef(code), { name, created: Date.now() }); return code; },
      async getRoom(code) { const s = await m.getDoc(roomRef(code)); return s.exists() ? { name: s.data().name } : null; },
      async findByName(code, nickname) { const q = await m.getDocs(m.query(nbCol(code), m.where('nickname', '==', nickname), m.limit(1))); const d = q.docs[0]; return d ? { student: d.id, payload: parse(d.data().payload) } : null; },
      async save(code, student, data) { await m.setDoc(nbRef(code, student), data, { merge: true }); ok(); },
      async sendMove(code, target, activity) { const mv = { id: Date.now(), activity }; if (target === 'all') await m.setDoc(roomRef(code), { moveAll: mv }, { merge: true }); else await m.updateDoc(nbRef(code, target), { move: mv }); },
      watchMove(code, student, cb) {
        let room = null, mine = null;
        const fire = () => cb(latest(room, mine));
        const a = m.onSnapshot(roomRef(code), s => { ok(); room = s.data()?.moveAll || null; fire(); }, bad);
        const b = m.onSnapshot(nbRef(code, student), s => { mine = s.data()?.move || null; fire(); }, bad);
        return () => { a(); b(); };
      },
      watchRecords(code, cb) {
        let room = {}, docs = [];
        const fire = () => cb(docs.map(d => row(d.id, d.data(), room)).sort((x, y) => x.nickname.localeCompare(y.nickname, 'ko')));
        const a = m.onSnapshot(roomRef(code), s => { ok(); room = s.data() || {}; fire(); }, bad);
        const b = m.onSnapshot(nbCol(code), q => { ok(); docs = q.docs; fire(); }, bad);
        return () => { a(); b(); };
      },
      async savePost(code, student, data) { await m.setDoc(m.doc(db, 'ocRooms', code, 'posts', student), data); },
      async setOpen(code, n) { await m.setDoc(roomRef(code), { open: n }, { merge: true }); },
      async setLead(code, lead, open) { await m.setDoc(roomRef(code), open == null ? { lead } : { lead, open }, { merge: true }); },
      watchRoom(code, cb) { return m.onSnapshot(roomRef(code), snap => { ok(); cb(snap.data() || {}); }, bad); },
      watchPosts(code, cb) { return m.onSnapshot(m.collection(db, 'ocRooms', code, 'posts'), q => cb(q.docs.map(d => ({ student: d.id, ...d.data() }))), bad); }
    };
  }

  let made;
  return {
    hasKey: !!cfg.apiKey,
    open(onConn) {
      if (!made) made = cfg.apiKey ? firebase(onConn).catch(e => { console.error(e); onConn && onConn(false); return local(); }) : Promise.resolve(local());
      return made;
    }
  };
})();
