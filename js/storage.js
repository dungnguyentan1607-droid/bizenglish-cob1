/* Lưu tiến độ bằng localStorage, tách theo tài khoản (an toàn khi bị chặn) */
window.Store = (function () {
  const BASE = 'bizenglish.cob1.v1';
  let KEY = BASE, mem = null;
  const blank = () => ({ history: [], wrong: {}, known: {}, box: {}, notebook: [], reports: [], days: {}, nodeDone: {}, seen: {}, games: {}, tr: {}, prefs: {}, lastVisit: 0 });
  const dkey = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  function load() {
    if (mem) return mem;
    try { mem = Object.assign(blank(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { mem = blank(); }
    return mem;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) { } }
  const api = {
    use(user) { KEY = BASE + ':' + user; mem = null; },
    get: () => load(),
    save,
    today: () => dkey(new Date()),
    visit() { const s = load(), prev = s.lastVisit || 0; s.lastVisit = Date.now(); save(); return prev; },
    touchDay() { const s = load(); const d = dkey(new Date()); s.days[d] = (s.days[d] || 0) + 1; save(); },
    streak() {
      const s = load(), d = new Date(); let n = 0;
      if (!s.days[dkey(d)]) d.setDate(d.getDate() - 1);
      while (s.days[dkey(d)]) { n++; d.setDate(d.getDate() - 1); }
      return n;
    },
    addHistory(rec) { const s = load(); s.history.unshift(rec); s.history = s.history.slice(0, 200); api.touchDay(); save(); },
    markWrong(key, ok) { const s = load(); if (ok) { if (s.wrong[key]) { s.wrong[key]--; if (s.wrong[key] <= 0) delete s.wrong[key]; } } else s.wrong[key] = (s.wrong[key] || 0) + 1; save(); },
    isSeen(kind, id) { return (load().seen[kind] || []).includes(id); },
    markSeen(kind, id) { const s = load(); const a = s.seen[kind] = s.seen[kind] || []; if (!a.includes(id)) { a.push(id); save(); } },
    pickUnseen(kind, ids) {
      const s = load(); let pool = ids.filter(id => !(s.seen[kind] || []).includes(id));
      if (!pool.length) { s.seen[kind] = (s.seen[kind] || []).filter(id => !ids.includes(id)); save(); pool = ids; }
      return pool[Math.floor(Math.random() * pool.length)];
    },
    best(game, pts) { const s = load(), old = s.games[game] || 0; if (pts > old) { s.games[game] = pts; save(); } api.touchDay(); return { best: Math.max(old, pts), isNew: pts > old && pts > 0 }; },
    pref(k, v) { const s = load(); if (v === undefined) return s.prefs[k]; s.prefs[k] = v; save(); },
    trGet(t) { return load().tr[t]; },
    trSet(t, v) { const s = load(), k = Object.keys(s.tr); if (k.length >= 300) delete s.tr[k[0]]; s.tr[t] = v; save(); },
    toggleKnown(id) { const s = load(); if (s.known[id]) delete s.known[id]; else s.known[id] = 1; save(); return !!s.known[id]; },
    addNotebook(item) { const s = load(); if (!s.notebook.find(x => x.en.toLowerCase() === item.en.toLowerCase())) { s.notebook.push(item); save(); return true; } return false; },
    removeNotebook(en) { const s = load(); s.notebook = s.notebook.filter(x => x.en !== en); save(); },
    report(key, note) { const s = load(); s.reports.push({ key, note: note || '', t: Date.now() }); save(); },
    exportJSON() { return JSON.stringify(load(), null, 1); },
    importJSON(txt) { const o = JSON.parse(txt); mem = Object.assign(blank(), o); save(); },
    reset() { mem = blank(); save(); }
  };
  return api;
})();
