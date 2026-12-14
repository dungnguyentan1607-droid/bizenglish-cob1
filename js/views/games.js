/* Trò chơi: #/tro-choi[/ghep-cum|chinh-ta|xep-chu|dua-60s] (Nối từ ở #/noi-tu). Kỷ lục lưu ở Store.best */
Views.games = function (root, args) {
  const D = DATA, esc = U.esc, G = args[0] || '';
  let unit = 0, timers = [];
  const clear = () => { timers.forEach(clearInterval); timers = []; U.stopSpeak(); };
  const best = g => Store.get().games[g] || 0;
  const GAMES = [
    ['noi-tu', '🔗', 'Nối từ', 'Nối 10 từ tiếng Anh với nghĩa tiếng Việt.', '#/noi-tu'],
    ['ghep-cum', '🧷', 'Ghép cụm A–B', 'Ghép nửa đầu với nửa sau để thành cụm từ (collocation) hay gặp trong đề.'],
    ['chinh-ta', '🎧', 'Nghe chép chính tả', 'Nghe máy đọc một từ hoặc cụm từ rồi gõ lại cho đúng chính tả.'],
    ['xep-chu', '🔤', 'Xếp chữ cái', 'Sắp xếp các chữ cái bị xáo trộn thành từ đúng, có gợi ý nghĩa tiếng Việt.'],
    ['dua-60s', '⏱️', 'Đua 60 giây', 'Chọn nghĩa đúng của càng nhiều từ càng tốt trong 60 giây.']
  ];
  const vocab = () => D.vocab.filter(v => !unit || v.unit === unit);
  const STOP = /^(a|an|the|to|be|in|on|at|of|for|with|by|and|or|it|is|as)$/i;
  const colloc = () => {
    const m = {};
    [D.mcq, D.listening, D.readtest, D.dragdrop].forEach(a => a.forEach(x => (x.extra || []).forEach(e => {
      if ((!unit || x.unit === unit) && /^[A-Za-z'-]+( [A-Za-z'-]+){1,3}$/.test(e.en) && !/ (and|or) /.test(e.en) && !STOP.test(e.en.split(' ')[0])) m[e.en.toLowerCase()] = e;
    })));
    return Object.values(m);
  };
  const chips = () => `<div class="chips">${[0, 1, 2, 3, 4, 5, 6, 7].map(u => `<button class="chip ${unit === u ? 'on' : ''}" data-u="${u}">${u ? (u === 7 ? 'Bổ sung' : 'Unit ' + u) : 'Tất cả'}</button>`).join('')}</div>`;
  const head = (g, sub) => { const x = GAMES.find(y => y[0] === g); return `<div class="page-head"><div><div class="eyebrow">Trò chơi · Kỷ lục ${best(g)} điểm</div><h1 class="page-title">${x[1]} ${x[2]}</h1><p class="page-sub">${sub}</p></div><div class="chips"><a class="btn sm" href="#/tro-choi">← Tất cả trò chơi</a></div></div>${chips()}`; };
  const endCard = (g, pts, detail) => { const r = Store.best(g, pts); return `<div class="card gm-end"><div class="ico">${r.isNew ? '🏆' : '🎯'}</div><h2>${pts} điểm</h2><p class="muted">${detail}</p><p>${r.isNew ? '<b>Kỷ lục mới!</b>' : 'Kỷ lục của bạn: <b>' + r.best + '</b> điểm'}</p><button class="btn primary" id="again">Chơi lượt mới</button></div>`; };
  const bindChips = start => root.querySelectorAll('[data-u]').forEach(b => b.onclick = () => { clear(); unit = +b.dataset.u; start(); });

  function hub() {
    root.innerHTML = `<div class="page-head"><div><div class="eyebrow">Trò chơi</div><h1 class="page-title">Vừa chơi vừa nhớ từ</h1><p class="page-sub">Mỗi trò lọc được theo Unit. Điểm cao nhất được lưu làm kỷ lục trên máy này.</p></div></div>
    <div class="grid g3">${GAMES.map(([g, ico, name, desc, href]) => `<a class="card mode" href="${href || '#/tro-choi/' + g}"><span class="ico">${ico}</span><div class="kicker">${g === 'noi-tu' ? 'Không tính kỷ lục' : 'Kỷ lục ' + best(g) + ' điểm'}</div><h3>${name}</h3><span class="muted">${desc}</span></a>`).join('')}</div>`;
  }

  function pairs() {
    const pool = colloc();
    if (pool.length < 8) { root.innerHTML = head('ghep-cum', '') + '<p class="muted">Chưa đủ cụm từ cho lựa chọn này.</p>'; bindChips(pairs); return; }
    const items = [], L = new Set(), R = new Set();
    U.shuffle(pool).forEach(e => { if (items.length >= 8) return; const w = e.en.split(' '), a = w[0].toLowerCase(), b = w.slice(1).join(' ').toLowerCase(); if (L.has(a) || R.has(b)) return; L.add(a); R.add(b); items.push({ a, b, e }); });
    let pick = null, ok = 0, bad = 0; const t0 = Date.now();
    root.innerHTML = head('ghep-cum', 'Chọn nửa đầu bên trái rồi chọn nửa sau bên phải. Mỗi lần ghép sai bị trừ điểm.') + `
      <div class="card" style="margin-top:16px"><div class="chips" style="margin-bottom:14px"><span class="chip" id="sc">Đúng 0/8 · Sai 0</span></div>
      <div class="match"><div class="mcol" id="L">${U.shuffle(items).map(x => `<button class="mitem" data-i="${items.indexOf(x)}">${esc(x.a)} …</button>`).join('')}</div>
      <div class="mcol" id="R">${U.shuffle(items).map(x => `<button class="mitem" data-i="${items.indexOf(x)}">… ${esc(x.b)}</button>`).join('')}</div></div>
      <div id="log" class="gm-log"></div></div>`;
    bindChips(pairs);
    const Ls = root.querySelectorAll('#L .mitem'), Rs = root.querySelectorAll('#R .mitem'), sc = root.querySelector('#sc');
    Ls.forEach(b => b.onclick = () => { Ls.forEach(x => x.classList.remove('sel')); b.classList.add('sel'); pick = b; });
    Rs.forEach(b => b.onclick = () => {
      if (!pick) { U.toast('Chọn nửa đầu bên trái trước'); return; }
      if (pick.dataset.i === b.dataset.i) {
        const x = items[+b.dataset.i]; pick.classList.replace('sel', 'ok'); b.classList.add('ok'); pick = null; ok++;
        root.querySelector('#log').insertAdjacentHTML('afterbegin', `<div><b>${esc(x.e.en)}</b> – ${esc(x.e.vi)}</div>`);
        if (ok === 8) { const pts = Math.max(0, 80 - bad * 5 + Math.max(0, 20 - Math.floor((Date.now() - t0) / 6000))); root.querySelector('.card').insertAdjacentHTML('afterend', endCard('ghep-cum', pts, `8 cụm đúng · ${bad} lần ghép sai · ${Math.round((Date.now() - t0) / 1000)} giây`)); root.querySelector('#again').onclick = pairs; }
      } else { bad++; b.classList.add('bad'); setTimeout(() => b.classList.remove('bad'), 350); }
      sc.textContent = `Đúng ${ok}/8 · Sai ${bad}`;
    });
  }

  function dictation() {
    const pool = vocab().filter(v => /^[A-Za-z][A-Za-z '-]{1,28}$/.test(v.en)), list = U.sample(pool, 10);
    let i = 0, ok = 0, missed = [];
    const norm = s => s.trim().toLowerCase().replace(/\s+/g, ' ').replace(/[’]/g, "'");
    function show() {
      if (i >= list.length) { root.innerHTML = head('chinh-ta', '') + endCard('chinh-ta', ok * 10, `Đúng ${ok}/10 từ${missed.length ? ' · Cần ôn: ' + missed.map(esc).join(', ') : ''}`); bindChips(dictation); root.querySelector('#again').onclick = dictation; return; }
      const v = list[i];
      root.innerHTML = head('chinh-ta', 'Bấm 🔊 để nghe (nghe lại bao nhiêu lần cũng được), gõ từ rồi nhấn Enter. Gợi ý là nghĩa tiếng Việt.') + `
        <div class="card gm-box"><div class="kicker">Từ ${i + 1}/10 · đúng ${ok}</div><div class="bar"><i style="width:${i * 10}%"></i></div>
        <div class="gm-hint">${esc(v.vi)}${v.pos ? ` <span class="muted">(${esc(v.pos)})</span>` : ''}</div>
        <div class="chips" style="justify-content:center"><button class="btn primary" id="say">🔊 Nghe</button><button class="btn" id="slow">🐢 Nghe chậm</button></div>
        <input class="gm-in" id="in" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Gõ từ bạn nghe được">
        <div class="chips" style="justify-content:center"><button class="btn primary" id="chk">Kiểm tra</button><button class="btn" id="skip">Bỏ qua</button></div><div id="fb" class="gm-fb"></div></div>`;
      bindChips(dictation);
      const inp = root.querySelector('#in'), fb = root.querySelector('#fb'), next = () => { i++; show(); };
      root.querySelector('#say').onclick = () => U.speak(v.en, null, 0.9);
      root.querySelector('#slow').onclick = () => U.speak(v.en, null, 0.55);
      const reveal = good => {
        if (good) ok++; else missed.push(v.en);
        fb.className = 'gm-fb ' + (good ? 'ok' : 'no'); fb.innerHTML = `${good ? '✓ Chính xác!' : '✗ Đáp án:'} <b>${esc(v.en)}</b> ${esc(v.ipa || '')}<br><button class="btn sm primary" id="nx">Từ tiếp theo →</button>`;
        inp.disabled = true; root.querySelector('#chk').disabled = root.querySelector('#skip').disabled = true;
        const nx = root.querySelector('#nx'); nx.onclick = next; nx.focus();
      };
      root.querySelector('#chk').onclick = () => { if (!inp.value.trim()) { inp.focus(); return; } reveal(norm(inp.value) === norm(v.en)); };
      root.querySelector('#skip').onclick = () => reveal(false);
      inp.onkeydown = e => { if (e.key === 'Enter') root.querySelector('#chk').click(); };
      inp.focus(); U.speak(v.en, null, 0.9);
    }
    show();
  }

  function anagram() {
    const pool = vocab().filter(v => /^[a-z]{4,12}$/.test(v.en)), list = U.sample(pool, 10);
    let i = 0, ok = 0;
    function show() {
      if (i >= list.length) { root.innerHTML = head('xep-chu', '') + endCard('xep-chu', ok * 10, `Xếp đúng ${ok}/${list.length} từ`); bindChips(anagram); root.querySelector('#again').onclick = anagram; return; }
      const v = list[i]; let letters; do { letters = U.shuffle(v.en.split('')); } while (letters.join('') === v.en && new Set(letters).size > 1);
      const used = [];
      root.innerHTML = head('xep-chu', 'Bấm các chữ cái theo đúng thứ tự. Bấm chữ đã đặt để gỡ ra.') + `
        <div class="card gm-box"><div class="kicker">Từ ${i + 1}/${list.length} · đúng ${ok}</div><div class="bar"><i style="width:${i / list.length * 100}%"></i></div>
        <div class="gm-hint">${esc(v.vi)}${v.pos ? ` <span class="muted">(${esc(v.pos)})</span>` : ''}</div>
        <div class="tiles slots" id="slots"></div><div class="tiles" id="pool"></div>
        <div class="chips" style="justify-content:center"><button class="btn" id="clr">Xóa hết</button><button class="btn" id="skip">Bỏ qua</button></div><div id="fb" class="gm-fb"></div></div>`;
      bindChips(anagram);
      const fb = root.querySelector('#fb');
      const draw = () => {
        root.querySelector('#slots').innerHTML = v.en.split('').map((c, k) => used[k] != null ? `<button class="tile" data-k="${k}">${esc(letters[used[k]])}</button>` : '<span class="tile empty"></span>').join('');
        root.querySelector('#pool').innerHTML = letters.map((c, k) => `<button class="tile ${used.includes(k) ? 'used' : ''}" data-p="${k}" ${used.includes(k) ? 'disabled' : ''}>${esc(c)}</button>`).join('');
        root.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { used.push(+b.dataset.p); draw(); check(); });
        root.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { used.splice(+b.dataset.k, 1); draw(); });
      };
      const done = good => { if (good) ok++; fb.className = 'gm-fb ' + (good ? 'ok' : 'no'); fb.innerHTML = `${good ? '✓ Chính xác!' : 'Đáp án:'} <b>${esc(v.en)}</b> ${esc(v.ipa || '')}<br><button class="btn sm primary" id="nx">Từ tiếp theo →</button>`; root.querySelectorAll('.tile,#clr,#skip').forEach(b => b.disabled = true); const nx = root.querySelector('#nx'); nx.onclick = () => { i++; show(); }; nx.focus(); U.speak(v.en); };
      const check = () => { if (used.length < v.en.length) return; const w = used.map(k => letters[k]).join(''); if (w === v.en) done(true); else { fb.className = 'gm-fb no'; fb.textContent = 'Chưa đúng, bấm chữ đã đặt để sửa.'; } };
      root.querySelector('#clr').onclick = () => { used.length = 0; fb.textContent = ''; draw(); };
      root.querySelector('#skip').onclick = () => done(false);
      draw();
    }
    show();
  }

  function race() {
    const pool = vocab().filter(v => v.vi.length < 60);
    let ok = 0, bad = 0, left = 60, cur;
    root.innerHTML = head('dua-60s', 'Đồng hồ chạy ngay khi bấm Bắt đầu. Mỗi câu đúng 1 điểm, chọn sai không bị trừ nhưng mất thời gian.') + `
      <div class="card gm-box"><div class="gm-race"><span class="chip" id="tm">⏱ 60 giây</span><span class="chip" id="sc">Đúng 0 · Sai 0</span></div><div id="q"><button class="btn primary" id="go">Bắt đầu →</button></div></div>`;
    bindChips(race);
    const q = root.querySelector('#q');
    const end = () => { clear(); root.querySelector('.gm-box').outerHTML = endCard('dua-60s', ok, `Đúng ${ok} · Sai ${bad} trong 60 giây`); root.querySelector('#again').onclick = race; };
    const ask = () => {
      cur = pool[Math.floor(Math.random() * pool.length)];
      const opts = U.shuffle([cur].concat(U.sample(pool.filter(v => v.vi !== cur.vi), 3)));
      q.innerHTML = `<div class="gm-word">${esc(cur.en)}</div><div class="gm-opts">${opts.map(o => `<button class="mitem" data-id="${o.id}">${esc(o.vi)}</button>`).join('')}</div>`;
      q.querySelectorAll('.mitem').forEach(b => b.onclick = () => {
        if (b.dataset.id === cur.id) { ok++; ask(); } else { bad++; b.classList.add('bad'); b.disabled = true; }
        root.querySelector('#sc').textContent = `Đúng ${ok} · Sai ${bad}`;
      });
    };
    root.querySelector('#go').onclick = () => {
      if (pool.length < 4) { U.toast('Chưa đủ từ cho lựa chọn này'); return; }
      ask(); timers.push(setInterval(() => { left--; root.querySelector('#tm').textContent = `⏱ ${left} giây`; if (left <= 0) end(); }, 1000));
    };
  }

  const run = { 'ghep-cum': pairs, 'chinh-ta': dictation, 'xep-chu': anagram, 'dua-60s': race }[G];
  if (run) run(); else hub();
  return clear;
};
