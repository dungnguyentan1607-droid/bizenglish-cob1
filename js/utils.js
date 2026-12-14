/* Tiện ích dùng chung */
window.U = (function () {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const sample = (a, n) => shuffle(a).slice(0, n);
  const pad = n => String(n).padStart(2, '0');
  const fmtTime = s => { s = Math.max(0, Math.round(s)); const m = Math.floor(s / 60); return pad(m) + ':' + pad(s % 60); };
  const fmtDate = t => { const d = new Date(t); return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); };
  let tt;
  const toast = msg => { const el = document.getElementById('toast'); el.textContent = msg; el.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('show'), 2200); };
  const unitName = id => { const u = (DATA.units || []).find(x => x.id === id); return u ? 'Unit ' + id + ': ' + u.title : ''; };
  const vocabByEn = () => { const m = {}; (DATA.vocab || []).forEach(v => m[v.en.toLowerCase()] = v); return m; };
  const L = ['A', 'B', 'C', 'D', 'E', 'F'];
  const SP = 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
  let spkId = 0;
  const voice = (lang = 'en-GB') => { const v = SP ? speechSynthesis.getVoices() : [], re = new RegExp(lang.replace('-', '[-_]'), 'i'); return v.find(x => re.test(x.lang) && /natural|online/i.test(x.name)) || v.find(x => re.test(x.lang)) || v.find(x => /^en/i.test(x.lang)); };
  const stopSpeak = () => { spkId++; if (SP) speechSynthesis.cancel(); };
  const speak = (text, done, rate, lang = 'en-GB') => {
    if (!SP) { toast('Trình duyệt này không hỗ trợ đọc. Hãy dùng Chrome hoặc Edge.'); if (done) done(); return; }
    stopSpeak(); const id = spkId, parts = String(text).match(/[^.!?]+[.!?]*\s*/g) || [text], v = voice(lang);
    let i = 0;
    const next = () => { if (id !== spkId) return; if (i >= parts.length) { if (done) done(); return; } const u = new SpeechSynthesisUtterance(parts[i++].trim()); u.lang = lang; if (v) u.voice = v; u.rate = rate || 0.95; u.onend = u.onerror = next; speechSynthesis.speak(u); };
    next();
  };
  const wrongKeys = () => { const ok = { m: DATA.mcq, l: DATA.listening, dd: DATA.dragdrop, rt: DATA.readtest }; return Object.keys(Store.get().wrong).filter(k => { const [p, id] = k.split(':'); return ok[p] && ok[p].some(x => x.id === id); }); };
  return { wrongKeys, esc, shuffle, sample, pad, fmtTime, fmtDate, toast, unitName, vocabByEn, L, speak, stopSpeak };
})();
window.Views = window.Views || {};
window.DATA = window.DATA || {};
DATA.vocab = DATA.vocab || []; DATA.book = DATA.book || []; DATA.units = DATA.units || []; DATA.mcq = DATA.mcq || []; DATA.dragdrop = DATA.dragdrop || []; DATA.samples = DATA.samples || [];
DATA.listening = DATA.listening || []; DATA.readtest = DATA.readtest || []; DATA.writing = DATA.writing || { rubrics: {}, tasks: [] };
