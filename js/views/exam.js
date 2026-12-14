/* Engine làm bài kiểu IELTS (computer-delivered). Route: #/lam-bai/<kind>[/arg]
   kind: kiem-tra | de-mau/N | trac-nghiem[/unit] | unit/N | cau-sai
         phan-nghe[/id] | keo-tha[/id] (= duc-lo) | phan-doc[/id] | phan-viet[/id] */
Views.exam = function (root, args) {
  const kind = args[0] === 'duc-lo' ? 'keo-tha' : (args[0] || 'kiem-tra'), arg = args[1];
  const D = DATA;
  const NOSHUF = /^(all|both|none|neither)\b/i;
  const SPEECH = 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
  const TFNG = ['T', 'F', 'NG'], TFO = ['True', 'False', 'Not Given'];
  const SUBH = { mcq: 'Choose the best answer, A, B, C or D.', tfng: 'Decide if each statement is True, False or Not Given.', find: 'Find ONE WORD in the passage to complete each sentence.', gap: 'Complete the notes. Write ONE WORD ONLY for each answer.' };
  const fmt = U.esc, fmt1 = n => (Math.round(n * 10) / 10).toString();

  /* ---------- Dựng đề ---------- */
  function mcqQ(m, keep) {
    let opts = m.options.map((t, i) => ({ t, i }));
    if (!keep && !opts.some(o => NOSHUF.test(o.t))) opts = U.shuffle(opts);
    const at = i => opts.findIndex(o => o.i === i);
    return { key: 'm:' + m.id, kind: 'mcq', stem: m.stem, options: opts.map(o => o.t), answer: at(m.answer), acc: (m.accept || []).map(at), explain: m.explain, extra: m.extra || [], unit: m.unit, review: m.needsReview };
  }
  const subQ = (o, key, unit, keep) => Object.assign(mcqQ({ id: '', stem: o.q, options: o.o, answer: o.a, accept: o.acc, explain: o.e, unit, needsReview: o.needsReview }, keep), { key, sub: 'mcq' });
  const only = (qs, keys) => keys ? qs.filter(q => keys.has(q.key)) : qs;
  function audSents(script) {
    const out = [], sp = []; let v = 0;
    script.split('\n').forEach(line => {
      const m = line.match(/^\s*([A-Z][\w'. ]{0,24}):\s*(.*)$/); let t = line.trim();
      if (m) { if (!sp.includes(m[1])) sp.push(m[1]); v = sp.indexOf(m[1]) % 2; t = m[2]; }
      (t.match(/[^.!?]+[.!?]*["')]*\s*/g) || []).forEach(s => { s = s.trim(); if (s) out.push({ t: s, v }); });
    });
    return out;
  }
  function listenPart(l, keys, keep) {
    const qs = [], gaps = [], sents = l.script.split(/(?<=[.!?])\s+|\n/);
    (l.mcq || []).forEach((m, i) => qs.push(subQ(m, 'l:' + l.id + ':m' + i, l.unit, keep)));
    const notes = (l.notes || '').replace(/\{\{([^}]+)\}\}/g, (m, w) => { gaps.push(w); return '{{' + (gaps.length - 1) + '}}'; });
    const lines = notes.split('\n');
    gaps.forEach((w, gi) => {
      const re = new RegExp('(^|[^\\w-])' + w + '($|[^\\w-])', 'i');
      const ln = (lines.find(s => s.includes('{{' + gi + '}}')) || '').replace(/^(## |- )/, '').replace(/\*\*/g, '').replace(/\{\{(\d+)\}\}/g, (m, n) => +n === gi ? '_____' : gaps[+n]);
      qs.push({ key: 'l:' + l.id + ':g' + gi, kind: 'gap', sub: 'gap', gi, stem: ln, answer: w, explain: 'Trong bài nghe: "' + (sents.find(s => re.test(s)) || '').trim() + '"', extra: [], unit: l.unit });
    });
    return { type: 'listen', label: 'Listening', short: 'Nghe', title: l.title, lesson: l, notes, gaps, qs: only(qs, keys), extra: l.extra || [], au: { state: 'idle', idx: 0, plays: 0, sents: audSents(l.script) } };
  }
  function ddPart(d, keys) {
    const words = [], text = d.text.replace(/\{\{([^}]+)\}\}/g, (m, w) => { words.push(w); return '{{' + words.length + '}}'; });
    const qs = words.map((w, i) => ({ key: 'dd:' + d.id + ':' + (i + 1), kind: 'dd', n: i + 1, answer: w, explain: (d.explain || {})[w] || '', extra: [], unit: d.unit }));
    return { type: 'dd', label: 'Drag and drop', short: 'Kéo thả', title: d.title, text, words, wordBank: U.shuffle(words.concat(d.distractors || [])), qs: only(qs, keys), extra: d.extra || [] };
  }
  function readTestPart(r, keys, keep) {
    const qs = [], k = 'rt:' + r.id + ':';
    r.mcq.forEach((m, i) => qs.push(Object.assign(subQ(m, k + 'm' + i, r.unit, keep), { kind: 'read' })));
    r.tf.forEach((t, i) => qs.push({ key: k + 't' + i, kind: 'read', sub: 'tfng', stem: t.q, options: TFO, answer: TFNG.indexOf(t.a), acc: (t.acc || []).map(a => TFNG.indexOf(a)), explain: t.e, extra: [], unit: r.unit, review: t.needsReview }));
    r.find.forEach((f, i) => qs.push({ key: k + 'f' + i, kind: 'find', sub: 'find', stem: f.q, answer: f.a, explain: f.e, extra: [], unit: r.unit, review: f.needsReview }));
    return { type: 'read', label: 'Reading', short: 'Đọc', title: r.title, passage: r.passage, extra: r.extra || [], qs: only(qs, keys) };
  }
  function writePart(t) {
    return { type: 'write', label: 'Writing', short: 'Viết', title: t.title, task: t, extra: [], qs: [{ key: 'w:' + t.id, kind: 'write', stem: t.title, explain: '', extra: [], unit: 0 }] };
  }
  const mcqPart = (list, title, keep) => ({ type: 'mcq', label: 'Multiple choice', short: 'MCQ', title: title || 'Chọn đáp án đúng nhất', qs: list.map(m => mcqQ(m, keep)), extra: [] });
  const pick = (k, arr, id) => { const want = id && arr.find(x => x.id === id); if (want) return want; if (!arr.length) return null; const pid = Store.pickUnseen(k, arr.map(y => y.id)); return arr.find(x => x.id === pid); };
  const pickUnit = u => D.mcq.filter(m => !u || m.unit === u);
  const byId = (arr, id) => arr.find(x => x.id === id);
  function build() {
    let title, parts = [], mins = 0, instant = false, grades = null, seen = [], maxPlays = 0, note = '';
    const fullTest = (l1, l2, dd, mcqs, rd, w, keep) => {
      mins = 90; maxPlays = 2;
      const P = [[l1, 'listen', x => Object.assign(listenPart(x, null, keep), { label: 'Listening 1', short: 'Nghe 1' }), 'Listening 1', 10],
        [l2, 'listen', x => Object.assign(listenPart(x, null, keep), { label: 'Listening 2', short: 'Nghe 2' }), 'Listening 2', 10],
        [dd, 'dd', ddPart, 'Drag and drop', 10], [mcqs.length ? mcqs : null, '', x => mcqPart(x, '', keep), 'Multiple choice', 30],
        [rd, 'readtest', x => readTestPart(x, null, keep), 'Reading', 20], [w, 'write', writePart, 'Writing', 20]];
      grades = [];
      P.forEach(([x, sk, mk, name, pts]) => { if (!x) return; parts.push(mk(x)); if (sk) seen.push([sk, x.id]); grades.push({ name, pts, parts: [parts.length - 1], write: sk === 'write' }); });
    };
    if (kind === 'trac-nghiem') {
      const u = +arg || 0; title = 'Trắc nghiệm' + (u ? ' – Unit ' + u : ''); instant = true;
      parts.push(mcqPart(U.sample(pickUnit(u), 20)));
    } else if (kind === 'unit') {
      const u = +arg; title = 'Kiểm tra Unit ' + u; mins = 30;
      parts.push(mcqPart(U.sample(pickUnit(u), 30), 'Trắc nghiệm'));
    } else if (kind === 'keo-tha') {
      const d = pick('dd', D.dragdrop, arg); title = 'Kéo thả từ vào đoạn văn'; mins = 12;
      if (d) { parts.push(ddPart(d)); seen.push(['dd', d.id]); }
    } else if (kind === 'phan-nghe') {
      const pool = arg === 'trac-nghiem' ? D.listening.filter(x => x.mcq) : arg === 'dien-tu' ? D.listening.filter(x => !x.mcq) : D.listening;
      const l = pick('listen', pool, arg); title = 'Luyện nghe';
      if (l) { parts.push(listenPart(l)); seen.push(['listen', l.id]); }
    } else if (kind === 'phan-doc') {
      const r = pick('readtest', D.readtest, arg); title = 'Luyện đọc (10 câu)'; mins = 20;
      if (r) { parts.push(readTestPart(r)); seen.push(['readtest', r.id]); }
    } else if (kind === 'phan-viet') {
      const w = pick('write', D.writing.tasks, arg); title = 'Luyện viết'; mins = 30;
      if (w) { parts.push(writePart(w)); seen.push(['write', w.id]); grades = [{ name: 'Writing', pts: 20, parts: [0], write: true }]; }
    } else if (kind === 'cau-sai') {
      const set = new Set(U.wrongKeys()); title = 'Ôn câu đã sai'; instant = true;
      D.listening.forEach(l => parts.push(listenPart(l, set)));
      D.dragdrop.forEach(d => parts.push(ddPart(d, set)));
      parts.push(mcqPart(U.sample(D.mcq.filter(m => set.has('m:' + m.id)), 30), 'Các câu từng làm sai'));
      D.readtest.forEach(r => parts.push(readTestPart(r, set)));
    } else if (kind === 'de-mau') {
      const s = D.samples.find(x => x.n === +arg) || D.samples[0];
      if (s) {
        title = s.title; note = s.note;
        fullTest(byId(D.listening, s.listen[0]), byId(D.listening, s.listen[1]), byId(D.dragdrop, s.dd), s.mcq.map(id => byId(D.mcq, id)).filter(Boolean), byId(D.readtest, s.read), byId(D.writing.tasks, s.write), true);
      }
    } else {
      title = 'Đề thi thử COB1';
      fullTest(pick('listen', D.listening.filter(l => l.mcq)), pick('listen', D.listening.filter(l => l.notes && !l.mcq)), pick('dd', D.dragdrop), U.sample(D.mcq, 20), pick('readtest', D.readtest), pick('write', D.writing.tasks));
    }
    const keepIx = parts.map((p, i) => p.qs.length ? i : -1).filter(i => i >= 0);
    if (grades) grades = grades.filter(g => keepIx.includes(g.parts[0])).map(g => Object.assign(g, { parts: [keepIx.indexOf(g.parts[0])] }));
    parts = parts.filter(p => p.qs.length);
    let no = 1; parts.forEach((p, pi) => p.qs.forEach(q => { q.no = no++; q.part = pi; }));
    return { title, parts, secs: mins * 60, instant, grades, max: grades ? grades.reduce((a, g) => a + g.pts, 0) : 0, seen, maxPlays, note };
  }
  const S = build();
  const all = S.parts.flatMap(p => p.qs);
  const autoQs = all.filter(q => q.kind !== 'write');
  if (!all.length) { root.innerHTML = `<div class="card"><h3>Chưa có câu hỏi cho dạng bài này.</h3><p class="muted">Dữ liệu chưa được nạp hoặc bạn chưa có câu sai nào.</p><a class="btn" href="#/on-tap">← Về Ôn tập</a></div>`; return; }

  /* ---------- Trạng thái ---------- */
  const ans = {}, flag = {}; let cur = 0, active = null, fs = 17, left = S.secs, t0 = Date.now(), iv = null, done = false, locked = {};
  const isText = q => q.kind === 'dd' || q.kind === 'gap' || q.kind === 'find';
  const isFilled = q => ans[q.key] != null && String(ans[q.key]).trim() !== '';

  /* ---------- Âm thanh (Web Speech API, mỗi bài nghe một trạng thái, hội thoại 2 giọng) ---------- */
  let gen = 0, rate = 1, vSel = '';
  const AU = () => S.parts[cur] && S.parts[cur].au;
  const enVoices = () => SPEECH ? speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang)) : [];
  function pickVoice() { const vs = enVoices(); return vs.find(v => v.voiceURI === vSel) || vs.find(v => /en-GB/i.test(v.lang)) || vs.find(v => /en-US/i.test(v.lang)) || vs[0]; }
  function voice2(a) { const vs = enVoices().filter(v => v !== a); return vs.find(v => a && v.lang === a.lang) || vs[0]; }
  function silence() { gen++; if (SPEECH) speechSynthesis.cancel(); }
  function stopAudio() { silence(); S.parts.forEach(p => { if (p.au) { p.au.state = 'idle'; p.au.idx = 0; } }); }
  function pauseAll() { S.parts.forEach(p => { if (p.au && p.au.state === 'play') p.au.state = 'pause'; }); silence(); }
  function speakFrom(au, i) {
    silence(); au.idx = i; au.state = 'play'; const g = gen;
    (function next() {
      if (g !== gen) return;
      if (au.idx >= au.sents.length) { au.state = 'idle'; au.idx = 0; audUI(); return; }
      const s = au.sents[au.idx], v = pickVoice(), v2 = voice2(v), vv = s.v ? (v2 || v) : v, u = new SpeechSynthesisUtterance(s.t);
      if (vv) { u.voice = vv; u.lang = vv.lang; } else u.lang = 'en-GB';
      if (s.v && !v2) u.pitch = 0.7; u.rate = rate;
      u.onend = () => { if (g === gen) { au.idx++; next(); } };
      u.onerror = () => { if (g === gen) { au.state = 'idle'; audUI(); } };
      speechSynthesis.speak(u); audUI();
    })();
  }
  function audPlay() {
    const au = AU(); if (!SPEECH || !au) return;
    if (au.state === 'play') pauseAll();
    else if (au.state === 'pause') speakFrom(au, au.idx);
    else { if (S.maxPlays && au.plays >= S.maxPlays) { U.toast('Bạn đã dùng hết lượt nghe của bài này'); return; } au.plays++; speakFrom(au, 0); }
    audUI();
  }
  function audStop() { const au = AU(); if (au && au.state !== 'idle') { silence(); au.state = 'idle'; au.idx = 0; } audUI(); }
  function audUI() {
    const b = root.querySelector('#aplay'), au = AU(); if (!b || !au) return;
    b.textContent = au.state === 'play' ? '⏸ Tạm dừng' : au.state === 'pause' ? '▶ Tiếp tục' : (au.plays ? '↻ Nghe lại' : '▶ Phát');
    b.disabled = au.state === 'idle' && S.maxPlays && au.plays >= S.maxPlays;
    const st = root.querySelector('#astat'); if (st) st.textContent = S.maxPlays ? `Lượt nghe: ${au.plays}/${S.maxPlays}` : (au.plays ? `Đã nghe ${au.plays} lần` : '');
    const pg = root.querySelector('#aprog'); if (pg) pg.style.width = (au.state === 'idle' ? 0 : au.idx / au.sents.length * 100) + '%';
  }
  function voiceOpts() { const sel = root.querySelector('#avoice'); if (!sel) return; const vs = enVoices(), cv = pickVoice(); sel.innerHTML = vs.map(v => `<option value="${fmt(v.voiceURI)}" ${cv && cv.voiceURI === v.voiceURI ? 'selected' : ''}>${fmt(v.name)} (${fmt(v.lang)})</option>`).join('') || '<option>Không có giọng tiếng Anh</option>'; }
  if (SPEECH) speechSynthesis.onvoiceschanged = voiceOpts;
  const scriptHTML = l => (l.scriptNote ? `<p class="sc-note">${fmt(l.scriptNote)}</p>` : '') + `<div class="aud-script">${fmt(l.script).replace(/\n/g, '<br>')}</div>`;

  /* ---------- Giao diện ---------- */
  const okAns = (q, v) => v === q.answer || (q.acc || []).includes(v);
  const flagBtn = q => `<button class="flagbtn ${flag[q.key] ? 'on' : ''}" data-f="${q.key}" title="Đánh dấu xem lại (F)">⚑</button>`;
  const rvBadge = q => q.review ? '<span class="rv-badge" title="Đáp án gốc còn nghi vấn, web chấm đúng cả đáp án hợp lý">⚠ cần rà</span>' : '';
  function qHTML(q) {
    if (q.kind === 'dd' || q.kind === 'gap' || q.kind === 'write') return '';
    if (q.kind === 'find') return `<div class="q ${flag[q.key] ? 'flagged' : ''}" id="q${q.no}" data-k="${q.key}"><div class="q-head"><span class="qno">${q.no}</span><span class="qstem">${fmt(q.stem).replace(/_{3,}/, `<input class="gap fw" data-gk="${q.key}" value="${fmt(ans[q.key] || '')}" autocomplete="off" autocapitalize="off" spellcheck="false">`)}</span>${flagBtn(q)}</div></div>`;
    const lk = locked[q.key];
    return `<div class="q ${flag[q.key] ? 'flagged' : ''}" id="q${q.no}" data-k="${q.key}">
      <div class="q-head"><span class="qno">${q.no}</span><span class="qstem">${fmt(q.stem)}</span>${flagBtn(q)}</div>
      <div class="opts">${q.options.map((o, i) => {
        let c = ans[q.key] === i ? 'sel' : '';
        if (lk) c += okAns(q, i) ? ' right' : (ans[q.key] === i ? ' wrong' : '');
        return `<label class="opt ${c}" data-k="${q.key}" data-i="${i}"><span class="ol">${U.L[i]}</span><span>${fmt(o)}</span></label>`;
      }).join('')}</div>
      ${lk ? `<div class="fb ${okAns(q, ans[q.key]) ? 'ok' : 'no'}"><b>${okAns(q, ans[q.key]) ? 'Chính xác!' : 'Chưa đúng — đáp án: ' + U.L[q.answer] + '. ' + fmt(q.options[q.answer])}</b> ${rvBadge(q)}<div>${fmt(q.explain)}</div></div>` : ''}</div>`;
  }
  function qsHTML(qs) {
    let last = null, out = '';
    qs.forEach(q => {
      if (q.sub && q.sub !== last && q.sub !== 'gap') { const g = qs.filter(x => x.sub === q.sub); out += `<div class="sub-h">${SUBH[q.sub]}<span>Questions ${g[0].no}–${g[g.length - 1].no}</span></div>`; last = q.sub; }
      out += qHTML(q);
    });
    return out;
  }
  function ddHTML(p) {
    const mine = new Set(p.qs.map(q => ans[q.key]).filter(Boolean));
    const text = p.text.split(/\n+/).map(par => '<p>' + fmt(par).replace(/\{\{(\d+)\}\}/g, (m, n) => {
      const q = p.qs.find(x => x.n === +n); if (!q) return `<b class="gfix">${fmt(p.words[n - 1])}</b>`;
      return `<span class="blank ${active === q.key ? 'act' : ''} ${isFilled(q) ? 'fill' : ''}" id="q${q.no}" data-b="${q.key}" ${isFilled(q) ? `draggable="true" data-w="${fmt(ans[q.key])}"` : ''}><i>${q.no}</i>${isFilled(q) ? fmt(ans[q.key]) : ''}</span>`;
    }) + '</p>').join('');
    return { passage: `<div class="passage"><h2>${fmt(p.title)}</h2>${text}</div>`, bank: `<div class="bank" id="bank"><div class="bank-t">Word Bank</div><div class="bank-w">${p.wordBank.map(w => `<button class="word ${mine.has(w) ? 'used' : ''}" draggable="true" data-w="${fmt(w)}">${fmt(w)}</button>`).join('')}</div><p class="hint">Kéo từ thả vào chỗ trống, hoặc bấm vào chỗ trống rồi bấm từ. Mỗi từ chỉ dùng một lần, có 2 từ thừa. Bấm lại chỗ đã điền (hoặc kéo từ về Word Bank) để xóa.</p></div>` };
  }
  function notesHTML(p) {
    const gq = p.qs.filter(q => q.kind === 'gap'); if (!gq.length) return '';
    const gap = n => { const q = gq.find(x => x.gi === n); return q ? `<span class="gapw" id="q${q.no}"><i>${q.no}</i><input class="gap" data-gk="${q.key}" value="${fmt(ans[q.key] || '')}" autocomplete="off" autocapitalize="off" spellcheck="false"></span>` : `<b class="gfix">${fmt(p.gaps[n])}</b>`; };
    const body = p.notes.split('\n').map(line => {
      let t = fmt(line).replace(/\{\{(\d+)\}\}/g, (m, n) => gap(+n));
      if (/^## /.test(line)) return `<h4 class="nt-h">${t.slice(3)}</h4>`;
      if (/^\*\*.*\*\*$/.test(line.trim())) return `<div class="nt-b">${t.trim().slice(2, -2)}</div>`;
      if (/^- /.test(line)) return `<div class="nt-li">${t.slice(2)}</div>`;
      const sp = line.match(/^([A-Z][\w'. ]{0,24}):\s/); if (sp) t = `<b>${fmt(sp[1])}:</b> ` + t.slice(fmt(sp[0]).length);
      return line.trim() ? `<div class="nt-l">${t}</div>` : '';
    }).join('');
    return `<div class="sub-h">${SUBH.gap}<span>Questions ${gq[0].no}–${gq[gq.length - 1].no}</span></div><div class="q notes">${p.lesson.notesTitle ? `<h4 class="nt-h">${fmt(p.lesson.notesTitle)}</h4>` : ''}${body}</div>`;
  }
  /* Bảng phát âm nổi: kéo được, thu nhỏ được, không chiếm chỗ của câu hỏi */
  let awMin = false, awPos = null, hideBanner = false, splitPct = 50;
  function audioHTML(p) {
    if (!SPEECH) return `<div class="aw-h" id="awh"><span class="aw-grip">⠿</span><span class="aw-t">🎧 Không hỗ trợ đọc tự động – dùng Chrome/Edge hoặc đọc transcript</span><button class="aw-x" id="awmin">${awMin ? '+' : '–'}</button></div><div class="aw-b">${scriptHTML(p.lesson)}</div>`;
    return `<div class="aw-h" id="awh"><span class="aw-grip" title="Kéo để di chuyển">⠿</span><button class="abtn main sm" id="aplay">▶ Phát</button><span class="aw-t">🎧 ${fmt(p.title)}</span><span id="astat" class="astat"></span><button class="aw-x" id="awmin" title="Thu nhỏ / mở rộng">${awMin ? '+' : '–'}</button></div>
      <div class="aw-b"><div class="aud-c"><button class="abtn sm" id="astop">⏹ Dừng</button>
        <label>Tốc độ <select id="aspd">${[0.8, 0.9, 1, 1.1, 1.25].map(r => `<option value="${r}" ${rate === r ? 'selected' : ''}>${r}×</option>`).join('')}</select></label>
        <label>Giọng <select id="avoice"></select></label></div>
        <div class="aud-bar"><i id="aprog"></i></div>
        ${S.maxPlays ? '' : `<details class="aud-d"><summary>Xem transcript (nên xem sau khi làm bài)</summary>${scriptHTML(p.lesson)}</details>`}</div>`;
  }
  function renderAud() {
    const aw = root.querySelector('#aw'), p = S.parts[cur]; if (!aw) return;
    if (!p.au) { aw.style.display = 'none'; return; }
    aw.style.display = ''; aw.innerHTML = audioHTML(p); aw.classList.toggle('min', awMin);
    if (awPos) { aw.style.left = awPos.x + 'px'; aw.style.top = awPos.y + 'px'; aw.style.right = 'auto'; aw.style.bottom = 'auto'; }
    const g = id => aw.querySelector(id);
    if (g('#aplay')) { g('#aplay').onclick = audPlay; g('#astop').onclick = audStop; g('#aspd').onchange = e => { rate = +e.target.value; }; g('#avoice').onchange = e => { vSel = e.target.value; }; voiceOpts(); audUI(); }
    g('#awmin').onclick = () => { awMin = !awMin; aw.classList.toggle('min', awMin); g('#awmin').textContent = awMin ? '+' : '–'; };
    g('#awh').onpointerdown = e => {
      if (e.target.closest('button')) return;
      const r = aw.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
      const mv = ev => { awPos = { x: Math.max(0, Math.min(innerWidth - 80, ev.clientX - dx)), y: Math.max(0, Math.min(innerHeight - 40, ev.clientY - dy)) }; aw.style.left = awPos.x + 'px'; aw.style.top = awPos.y + 'px'; aw.style.right = 'auto'; aw.style.bottom = 'auto'; };
      const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); };
      addEventListener('pointermove', mv); addEventListener('pointerup', up); e.preventDefault();
    };
  }
  function writeHTML(p) {
    const t = p.task, rub = D.writing.rubrics[t.topic], q = p.qs[0];
    const info = `<table class="wtab">${t.info.map(r => `<tr><th>${fmt(r[0])}</th><td>${fmt(r[1])}</td></tr>`).join('')}</table>`;
    const tips = `<details class="aud-d"><summary>Thang chấm & cụm từ gợi ý</summary><ul class="wtips">${rub.items.map(i => `<li><b>${fmt(i.name)}</b> (${i.marks}) – ${fmt(i.hint)}</li>`).join('')}</ul><div class="wph">${rub.phrases.map(x => `<span>${fmt(x)}</span>`).join('')}</div></details>`;
    return { left: `<div class="passage"><h2>${fmt(t.title)}</h2><p>${fmt(t.brief)}</p>${info}${t.note ? `<p class="sc-note">${fmt(t.note)}</p>` : ''}${tips}</div>`, right: `<div class="wr"><div class="wr-meta"><b>Your answer</b><span id="wcount">0 từ</span><span>Gợi ý tối thiểu ${rub.minWords} từ</span></div><textarea id="wta" class="wta" spellcheck="false" placeholder="Viết thư / email của bạn tại đây (subject, lời chào, nội dung, kết thư)…">${fmt(ans[q.key] || '')}</textarea></div>` };
  }
  const INSTR = { dd: 'Drag the words from the Word Bank into the gaps. There are two extra words.', read: 'Read the passage and answer the questions below.', listen: 'Listen to the recording and answer the questions. Use the player in the corner.', write: 'Write your answer in the box on the right. Use the information in the task.', mcq: 'Choose the best answer, A, B, C or D.' };
  function partHTML(p, pi) {
    const rng = p.type === 'write' ? 'Writing task' : 'Questions ' + p.qs[0].no + '–' + p.qs[p.qs.length - 1].no;
    const head = hideBanner ? '' : `<div class="part-banner slim"><span><b>Part ${pi + 1}</b> · ${fmt(p.label)} · ${rng}${S.maxPlays && p.au ? ` · nghe tối đa ${S.maxPlays} lần` : ''}</span><span class="instr">${INSTR[p.type]}</span><button class="bn-x" id="bnx" title="Ẩn (hiện lại bằng nút ⓘ trên thanh trên)">✕</button></div>`;
    const split = (l, r, cls, rc) => head + `<div class="split-pane"><div class="pane left ${cls || ''}" style="flex:0 0 ${splitPct}%">${l}</div><div class="gutter" title="Kéo để đổi độ rộng · bấm đúp để về giữa"></div><div class="pane right ${rc || ''}">${r}</div></div>`;
    if (p.type === 'mcq') return head + `<div class="one-col">${qsHTML(p.qs)}</div>`;
    if (p.type === 'listen') return head + `<div class="one-col">${p.qs.some(q => q.kind === 'gap') ? '' : `<h3 class="lt">${fmt(p.title)}</h3>`}${qsHTML(p.qs)}${notesHTML(p)}</div>`;
    if (p.type === 'dd') { const c = ddHTML(p); return split(c.passage, c.bank, '', 'ddb'); }
    if (p.type === 'write') { const w = writeHTML(p); return split(w.left, w.right, 'wl'); }
    return split(`<div class="passage"><h2>${fmt(p.title)}</h2>${p.passage.split(/\n+/).map(t => `<p>${fmt(t)}</p>`).join('')}</div>`, qsHTML(p.qs));
  }
  function paletteHTML() {
    return S.parts.map((p, pi) => `<div class="pal-part ${pi === cur ? 'on' : ''}"><span class="pal-l" data-p="${pi}">${fmt(p.short)}</span>${p.qs.map(q => `<button class="pn ${isFilled(q) ? 'done' : ''} ${flag[q.key] ? 'fl' : ''}" data-go="${q.no}" data-p="${pi}">${q.kind === 'write' ? '✎' : q.no}</button>`).join('')}</div>`).join('');
  }
  function shell() {
    root.innerHTML = `<div class="ex" style="--fs:${fs}px">
      <div class="ex-top"><div class="ex-l"><b>biz.</b> <span>ENGLISH HUB</span></div><div class="ex-c">${fmt(S.title)}</div>
        <div class="ex-r"><span class="timer" id="timer"></span><button class="tbtn" id="tbn" title="Ẩn/hiện tiêu đề Part">ⓘ</button><button class="tbtn" id="fm" title="Giảm cỡ chữ">A−</button><button class="tbtn" id="fp" title="Tăng cỡ chữ">A+</button><button class="btn sm submit" id="submit">Nộp bài ✓</button><button class="tbtn" id="quit" title="Thoát">✕</button></div></div>
      <div class="ex-main" id="main"></div><div class="aud-float" id="aw" style="display:none"></div>
      <div class="ex-bot"><div class="pal" id="pal"></div><div class="nav2"><button class="tbtn" id="pv">←</button><button class="tbtn" id="nx">→</button></div></div></div>`;
    root.querySelector('#fm').onclick = () => { fs = Math.max(12, fs - 1); root.querySelector('.ex').style.setProperty('--fs', fs + 'px'); };
    root.querySelector('#fp').onclick = () => { fs = Math.min(32, fs + 1); root.querySelector('.ex').style.setProperty('--fs', fs + 'px'); };
    root.querySelector('#quit').onclick = () => { if (confirm('Thoát bài làm? Kết quả sẽ không được lưu.')) { stopAudio(); go('/on-tap'); } };
    root.querySelector('#submit').onclick = confirmSubmit;
    root.querySelector('#tbn').onclick = () => { hideBanner = !hideBanner; showPart(cur); };
    root.querySelector('#pv').onclick = () => showPart(cur - 1);
    root.querySelector('#nx').onclick = () => showPart(cur + 1);
    showPart(0);
  }
  function showPart(i, scrollNo) {
    if (i < 0 || i >= S.parts.length) return;
    if (i !== cur && AU() && AU().state === 'play') pauseAll();
    const moved = i !== cur || !root.querySelector('#aw').innerHTML; cur = i;
    const main = root.querySelector('#main'); main.innerHTML = partHTML(S.parts[i], i); bind(); pal();
    if (moved) renderAud();
    if (scrollNo) { const el = main.querySelector('#q' + scrollNo); if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    root.querySelector('#pv').disabled = i === 0; root.querySelector('#nx').disabled = i === S.parts.length - 1;
  }
  function pal() { root.querySelector('#pal').innerHTML = paletteHTML(); const on = root.querySelector('.pal-part.on'); if (on) on.parentElement.scrollLeft = Math.max(0, on.offsetLeft - on.parentElement.offsetLeft - 40); root.querySelectorAll('#pal [data-go]').forEach(b => b.onclick = () => { const p = +b.dataset.p; if (p !== cur) showPart(p, +b.dataset.go); else { const el = root.querySelector('#q' + b.dataset.go); if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } }); root.querySelectorAll('#pal .pal-l').forEach(b => b.onclick = () => showPart(+b.dataset.p)); }
  function refresh() { const sc = root.querySelectorAll('.pane,.one-col'); const tops = [...sc].map(e => e.scrollTop), wy = scrollY; showPart(cur); root.querySelectorAll('.pane,.one-col').forEach((e, i) => e.scrollTop = tops[i] || 0); scrollTo(0, wy); }
  const wc = s => (String(s).trim().match(/\S+/g) || []).length;
  function place(k, w) {
    const p = S.parts[cur]; p.qs.forEach(x => { if (ans[x.key] === w) delete ans[x.key]; });
    if (k) ans[k] = w; else return refresh();
    const nxt = p.qs.find(x => !isFilled(x)); active = nxt ? nxt.key : k; refresh();
  }
  function bind() {
    const q = k => all.find(x => x.key === k);
    root.querySelectorAll('.opt').forEach(el => el.onclick = () => {
      const k = el.dataset.k; if (locked[k]) return; ans[k] = +el.dataset.i; active = k; if (S.instant) locked[k] = true; refresh();
    });
    root.querySelectorAll('.q').forEach(el => el.addEventListener('click', () => active = el.dataset.k));
    root.querySelectorAll('[data-f]').forEach(b => b.onclick = e => { e.stopPropagation(); flag[b.dataset.f] = !flag[b.dataset.f]; refresh(); });
    root.querySelectorAll('[data-b]').forEach(b => {
      b.onclick = () => { const k = b.dataset.b; if (isFilled(q(k)) && active === k) delete ans[k]; active = k; refresh(); };
      b.ondragover = e => { e.preventDefault(); b.classList.add('over'); };
      b.ondragleave = () => b.classList.remove('over');
      b.ondrop = e => { e.preventDefault(); const w = e.dataTransfer.getData('text/plain'); if (w) place(b.dataset.b, w); };
    });
    root.querySelectorAll('[draggable][data-w]').forEach(b => b.ondragstart = e => { e.dataTransfer.setData('text/plain', b.dataset.w); e.dataTransfer.effectAllowed = 'move'; });
    const bank = root.querySelector('#bank');
    if (bank) { bank.ondragover = e => e.preventDefault(); bank.ondrop = e => { e.preventDefault(); const w = e.dataTransfer.getData('text/plain'); if (w) place(null, w); }; }
    root.querySelectorAll('.word').forEach(b => b.onclick = () => {
      const p = S.parts[cur], k = active && p.qs.some(x => x.key === active) ? active : (p.qs.find(x => !isFilled(x)) || {}).key;
      if (k) place(k, b.dataset.w);
    });
    root.querySelectorAll('.gap').forEach(inp => inp.oninput = () => { const was = isFilled(q(inp.dataset.gk)); ans[inp.dataset.gk] = inp.value; if (was !== isFilled(q(inp.dataset.gk))) pal(); });
    const ta = root.querySelector('#wta');
    if (ta) { const cnt = () => root.querySelector('#wcount').textContent = wc(ta.value) + ' từ'; cnt(); ta.oninput = () => { const k = S.parts[cur].qs[0].key, was = isFilled(q(k)); ans[k] = ta.value; cnt(); if (was !== isFilled(q(k))) pal(); }; }
    const bx = root.querySelector('#bnx'); if (bx) bx.onclick = () => { hideBanner = true; showPart(cur); };
    const g = root.querySelector('.gutter'); if (g) {
      const sp = g.parentElement, l = sp.querySelector('.left'), setW = v => { splitPct = v; l.style.flex = '0 0 ' + v + '%'; };
      g.onpointerdown = e => {
        g.setPointerCapture(e.pointerId); g.classList.add('drag'); e.preventDefault();
        g.onpointermove = ev => { const r = sp.getBoundingClientRect(); setW(Math.min(85, Math.max(15, (ev.clientX - r.left) / r.width * 100))); };
        g.onpointerup = g.onpointercancel = () => { g.onpointermove = null; g.classList.remove('drag'); };
      };
      g.ondblclick = () => setW(50);
    }
  }
  const onKey = e => {
    if (done || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    const k = e.key.toLowerCase(), q = all.find(x => x.key === active);
    if (q && q.options && 'abcd'.includes(k) && k.length === 1) { const i = 'abcd'.indexOf(k); if (i < q.options.length && !locked[q.key]) { ans[q.key] = i; if (S.instant) locked[q.key] = true; refresh(); } }
    else if (k === 'f' && q) { flag[q.key] = !flag[q.key]; refresh(); }
    else if (e.key === 'ArrowRight') showPart(cur + 1); else if (e.key === 'ArrowLeft') showPart(cur - 1);
  };
  addEventListener('keydown', onKey);

  /* ---------- Đồng hồ ---------- */
  function tick() {
    const el = root.querySelector('#timer'); if (!el) return;
    if (S.secs) { left = S.secs - (Date.now() - t0) / 1000; el.innerHTML = '⏱ ' + U.fmtTime(left) + '<span class="tl"> còn lại</span>'; el.classList.toggle('low', left < 300); if (left <= 0) { finish(); } }
    else el.textContent = '⏱ ' + U.fmtTime((Date.now() - t0) / 1000);
  }
  iv = setInterval(tick, 500); tick();

  /* ---------- Nộp bài & kết quả ---------- */
  function confirmSubmit() {
    const blank = all.filter(q => !isFilled(q)).length, fl = all.filter(q => flag[q.key]).length;
    const m = document.createElement('div'); m.className = 'modal';
    m.innerHTML = `<div class="modal-box"><h3>Nộp bài?</h3><p>${blank ? `Bạn còn <b>${blank}</b> câu/phần chưa trả lời.` : 'Bạn đã trả lời tất cả các câu.'}${fl ? ` Có <b>${fl}</b> câu đang đánh dấu xem lại.` : ''}</p><div class="mb"><button class="btn sm" id="no">Tiếp tục làm</button><button class="btn sm primary" id="yes">Nộp bài</button></div></div>`;
    document.body.appendChild(m); m.querySelector('#no').onclick = () => m.remove(); m.querySelector('#yes').onclick = () => { m.remove(); finish(); };
  }
  const norm = s => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');
  const correct = q => isText(q) ? String(q.answer).split('|').map(norm).includes(norm(ans[q.key])) : q.kind === 'write' ? false : ans[q.key] != null && okAns(q, ans[q.key]);
  let rec = null, wmarks = 0, wGraded = false;
  const gradeGot = g => { if (g.write) return g.pts * wmarks / 20; const qs = g.parts.flatMap(i => S.parts[i].qs); return qs.length ? qs.filter(correct).length / qs.length * g.pts : 0; };
  const totalPts = () => S.grades.reduce((a, g) => a + gradeGot(g), 0);
  const verdictOf = pct => pct >= 85 ? 'Xuất sắc!' : pct >= 65 ? 'Khá tốt' : pct >= 45 ? 'Cần ôn thêm' : 'Hãy ôn lại từ vựng';
  function recUpdate() { if (rec && S.grades) { const t = totalPts(); rec.score = Math.round(t * 10) / 10; rec.total = S.max; rec.unit = 'điểm'; rec.pct = Math.round(t / S.max * 100); rec.parts = S.grades.map(g => [g.name, Math.round(gradeGot(g) * 10) / 10, g.pts]); Store.save(); } }
  function finish() {
    if (done) return; done = true; clearInterval(iv); removeEventListener('keydown', onKey); stopAudio();
    document.querySelectorAll('.modal').forEach(m => m.remove());
    const ok = autoQs.filter(correct).length, used = Math.round((Date.now() - t0) / 1000);
    autoQs.forEach(q => Store.markWrong(q.key, correct(q)));
    S.seen.forEach(s => Store.markSeen(s[0], s[1]));
    rec = { t: Date.now(), title: S.title, type: kind, arg: kind === 'de-mau' || kind === 'unit' || kind === 'trac-nghiem' ? arg : undefined, pct: autoQs.length ? Math.round(ok / autoQs.length * 100) : 0, score: ok, total: autoQs.length, secs: used };
    Store.addHistory(rec); recUpdate();
    document.body.classList.remove('exam-mode'); results(ok, used);
  }
  function scoreHead(ok) {
    if (S.grades) return `<span>${fmt1(totalPts())}</span>/${S.max} <span style="color:var(--accent)">điểm</span>`;
    return `${ok}/${autoQs.length} <span style="color:var(--accent)">${autoQs.length ? Math.round(ok / autoQs.length * 100) : 0}%</span>`;
  }
  function gradeCards() {
    if (S.grades) return S.grades.map(g => { const got = gradeGot(g); return `<div class="card"><div class="kicker">${fmt(g.name)}</div><div class="stat">${fmt1(got)}/${g.pts}</div><div class="bar"><i style="width:${got / g.pts * 100}%"></i></div>${g.write && !wGraded ? '<div class="muted" style="margin-top:8px;font-size:14px">Chưa tự chấm — chấm ở phần Writing bên dưới</div>' : ''}</div>`; }).join('');
    return S.parts.map((p, i) => { const c = p.qs.filter(correct).length; return `<div class="card"><div class="kicker">Part ${i + 1} · ${fmt(p.label)}</div><div class="stat">${c}/${p.qs.length}</div><div class="bar"><i style="width:${c / p.qs.length * 100}%"></i></div></div>`; }).join('');
  }
  function writeReview(p) {
    const t = p.task, rub = D.writing.rubrics[t.topic], my = ans[p.qs[0].key] || '';
    return `<div class="card wr-res"><div class="kicker">Writing · ${fmt(rub.name)}</div><h3 style="margin:6px 0 12px;font-size:22px">${fmt(t.title)}</h3>
      <div class="muted" style="margin-bottom:8px">Bài của bạn · ${wc(my)} từ</div><pre class="wr-text">${my.trim() ? fmt(my) : '(bỏ trống)'}</pre>
      <h4 style="margin:22px 0 8px">Tự chấm điểm theo thang chấm</h4><p class="muted" style="margin-bottom:10px">So bài của bạn với bài mẫu, rồi chọn điểm cho từng mục. Điểm sẽ được cộng vào tổng và lưu vào lịch sử.</p>
      <table class="rub">${rub.items.map((it, i) => `<tr><td><b>${fmt(it.name)}</b><div class="muted">${fmt(it.hint)}</div></td><td class="rs"><select data-ri="${i}">${(() => { let o = ''; for (let v = 0; v <= it.marks; v += 0.5) o += `<option value="${v}">${v}</option>`; return o; })()}</select> / ${it.marks}</td></tr>`).join('')}</table>
      <div class="wsum">Điểm Writing: <b id="wsum">0</b> / 20</div>
      <details class="model" open><summary>Bài mẫu</summary>${t.modelNote ? `<p class="muted">${fmt(t.modelNote)}</p>` : ''}<pre class="wr-text">${fmt(t.model)}</pre></details></div>`;
  }
  function results(ok, used) {
    const extras = [], seen = {};
    S.parts.forEach(p => { (p.extra || []).concat(...p.qs.map(q => q.extra || [])).forEach(x => { if (!seen[x.en]) { seen[x.en] = 1; extras.push(x); } }); });
    const head = S.grades ? 'Điểm' : verdictOf(autoQs.length ? ok / autoQs.length * 100 : 0);
    root.innerHTML = `<div class="res">
      <div class="page-head"><div><div class="eyebrow">Kết quả · ${fmt(S.title)}</div><h1 class="page-title" id="sc">${scoreHead(ok)}</h1><p class="page-sub" id="verdict">${S.grades ? '' : head + ' · '}Thời gian: ${U.fmtTime(used)}</p>${S.note ? `<p class="page-sub sc-note">${fmt(S.note)}</p>` : ''}</div>
        <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn primary" onclick="location.reload()">${kind === 'de-mau' ? 'Làm lại đề này' : 'Làm lại đề mới'}</button><a class="btn" href="#/on-tap">Về Ôn tập</a></div></div>
      <div class="grid g3" id="gc" style="margin-bottom:24px">${gradeCards()}</div>
      ${extras.length ? `<div class="card ex-box"><div class="kicker" style="color:var(--accent)">Cụm từ nên học thêm</div><div class="extras">${extras.slice(0, 16).map(x => `<div class="ex-item"><b>${fmt(x.en)}</b><span>${fmt(x.vi)}</span><button class="btn sm" data-add="${fmt(x.en)}" data-vi="${fmt(x.vi)}">+ Thêm vào sổ</button></div>`).join('')}</div></div>` : ''}
      ${autoQs.length ? '<div class="chips" style="margin-bottom:16px"><button class="chip on" data-fl="all">Tất cả</button><button class="chip" data-fl="bad">Chỉ câu sai</button></div>' : ''}
      <div id="rv">${S.parts.map((p, pi) => {
        const h = `<h3 style="margin:26px 0 12px;font-size:24px">Part ${pi + 1} · ${fmt(p.label)}: ${fmt(p.title)}</h3>`;
        if (p.type === 'write') return h + writeReview(p);
        const tr = p.type === 'listen' ? `<details class="card transcript"><summary>Transcript bài nghe</summary>${scriptHTML(p.lesson)}</details>` : '';
        return h + tr + p.qs.map(q => {
          const good = correct(q), my = ans[q.key];
          const mine = isText(q) ? (isFilled(q) ? fmt(my) : '(bỏ trống)') : (my != null ? U.L[my] + '. ' + fmt(q.options[my]) : '(bỏ trống)');
          const right = isText(q) ? fmt(String(q.answer).split('|')[0]) : U.L[q.answer] + '. ' + fmt(q.options[q.answer]) + (q.acc || []).map(a => ' / ' + U.L[a] + '. ' + fmt(q.options[a])).join('');
          const label = q.kind === 'dd' ? `Chỗ trống (${q.n})` : fmt(q.stem);
          return `<div class="card rv ${good ? 'good' : 'bad'}" data-good="${good ? 1 : 0}"><div class="rv-h"><span class="qno ${good ? 'g' : 'b'}">${q.no}</span><span>${label} ${rvBadge(q)}</span></div>
          <div class="rv-a"><div>Bạn chọn: <b class="${good ? 'tg' : 'tb'}">${mine}</b></div>${good ? '' : `<div>Đáp án đúng: <b class="tg">${right}</b></div>`}</div>
          <div class="rv-e"><b>${good ? 'Giải thích' : 'Vì sao sai / đúng'}:</b> ${fmt(q.explain || 'Chưa có giải thích.')}</div>
          <button class="btn sm" data-rep="${q.key}">⚠ Báo lỗi câu này</button></div>`;
        }).join('');
      }).join('')}</div></div>`;
    root.querySelectorAll('[data-add]').forEach(b => b.onclick = () => { U.toast(Store.addNotebook({ en: b.dataset.add, vi: b.dataset.vi }) ? 'Đã thêm vào sổ' : 'Đã có trong sổ'); });
    root.querySelectorAll('[data-rep]').forEach(b => b.onclick = () => { Store.report(b.dataset.rep, ''); U.toast('Đã ghi nhận để rà soát'); });
    root.querySelectorAll('[data-fl]').forEach(b => b.onclick = () => { root.querySelectorAll('[data-fl]').forEach(x => x.classList.toggle('on', x === b)); root.querySelectorAll('.rv').forEach(c => c.classList.toggle('hidden', b.dataset.fl === 'bad' && c.dataset.good === '1')); });
    root.querySelectorAll('[data-ri]').forEach(sel => sel.onchange = () => {
      wmarks = [...root.querySelectorAll('[data-ri]')].reduce((a, s) => a + +s.value, 0); wGraded = true;
      root.querySelector('#wsum').textContent = fmt1(wmarks);
      root.querySelector('#sc').innerHTML = scoreHead(ok); root.querySelector('#gc').innerHTML = gradeCards(); recUpdate();
      const vd = root.querySelector('#verdict'); if (vd && S.grades) vd.textContent = verdictOf(totalPts() / S.max * 100) + ' · Thời gian: ' + U.fmtTime(used);
    });
    scrollTo(0, 0);
  }
  shell();
  return () => { clearInterval(iv); removeEventListener('keydown', onKey); stopAudio(); };
};
