/* Sách COB1: nội dung 6 Unit kèm đáp án. Route: #/sach[/N[/S]] */
Views.book = function (root, args) {
  const B = DATA.book || [], esc = U.esc, s = Store.get();
  if (!B.length) { root.innerHTML = '<div class="card soon"><div class="ico">📖</div><h3>Chưa có nội dung sách</h3></div>'; return; }
  const last = s.bookPos || {};
  let uid = +args[0] || last.u || B[0].id, si = args[1] != null ? +args[1] : (+args[0] ? 0 : last.s || 0);
  let showAll = false;
  function draw() {
    const u = B.find(x => x.id === uid) || B[0]; uid = u.id;
    si = Math.max(0, Math.min(si, u.sections.length - 1));
    const sec = u.sections[si];
    s.bookPos = { u: uid, s: si }; const bs = (s.bookSeen = s.bookSeen || {})[uid] = s.bookSeen[uid] || []; if (!bs.includes(si)) bs.push(si); Store.save();
    history.replaceState(null, '', '#/sach/' + uid + '/' + si);
    root.innerHTML = `
    <div class="bk-head${s.bookFold ? ' fold' : ''}">
      <button class="bk-tg" type="button" aria-expanded="${!s.bookFold}" title="Thu gọn / mở phần đầu trang"><span class="eyebrow">Sách COB1</span><span class="bk-cur">Unit ${uid} · ${esc(sec.title)}</span><span class="bk-arr"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg></span></button>
      <div class="bk-hb"><div class="page-head"><div>
      <h1 class="page-title home-title">Unit ${uid}: ${esc(u.title)}</h1>
      <p class="page-sub">Đáp án được che mờ: bấm vào từng ô để xem, hoặc bấm “Đáp án” ở mỗi bài.</p></div>
      <div class="chips">${B.map(x => `<button class="chip ${x.id === uid ? 'on' : ''}" data-u="${x.id}">Unit ${x.id}</button>`).join('')}</div></div>
      <div class="bk-tabs">${u.sections.map((x, i) => `<button class="${i === si ? 'on' : ''}" data-s="${i}">${esc(x.title)}</button>`).join('')}</div></div>
    </div>
    <article class="card bk ${showAll ? '' : 'hide-ans'}">
      <div class="bk-bar"><h2>${esc(sec.title)}</h2>${sec.answers ? `<button class="btn sm" id="all">${showAll ? '🙈 Ẩn đáp án' : '👁 Hiện tất cả đáp án'}</button>` : ''}</div>
      ${sec.html}
      <div class="bk-nav">${si > 0 ? `<button class="btn sm" data-s="${si - 1}">← ${esc(u.sections[si - 1].title)}</button>` : '<span></span>'}
      ${si < u.sections.length - 1 ? `<button class="btn sm primary" data-s="${si + 1}">${esc(u.sections[si + 1].title)} →</button>` : (B.find(x => x.id === uid + 1) ? `<button class="btn sm primary" data-u="${uid + 1}">Unit ${uid + 1} →</button>` : '')}</div>
    </article>`;
    root.querySelectorAll('[data-u]').forEach(b => b.onclick = () => { uid = +b.dataset.u; si = 0; draw(); window.scrollTo(0, 0); });
    root.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { si = +b.dataset.s; draw(); window.scrollTo(0, 0); });
    root.querySelector('.bk-tg').onclick = () => { s.bookFold = !s.bookFold; Store.save(); draw(); };
    const all = root.querySelector('#all'); if (all) all.onclick = () => { showAll = !showAll; draw(); };
    const art = root.querySelector('.bk');
    art.querySelectorAll('.bk-ex').forEach(ex => {
      if (!ex.querySelector('.ans,.ans-in')) return;
      const b = document.createElement('button'); b.className = 'bk-rv'; b.type = 'button'; b.textContent = 'Đáp án';
      b.onclick = () => { const on = !b.classList.contains('on'); b.classList.toggle('on', on); ex.querySelectorAll('.ans,.ans-in').forEach(a => a.classList.toggle('show', on)); };
      ex.querySelector('h3').appendChild(b);
    });
    art.addEventListener('click', e => { const a = e.target.closest('.ans,.ans-in'); if (a) a.classList.toggle('show'); });
    art.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.classList.contains('ans-in')) e.target.classList.toggle('show'); });
    art.querySelectorAll('.bk-box.script').forEach(box => {
      const f = document.createElement('button'); f.className = 'bk-fold'; f.type = 'button';
      const set = on => { box.classList.toggle('fold', on); f.textContent = on ? '📄 Xem script (có đáp án)' : '🙈 Ẩn script'; };
      f.onclick = () => set(!box.classList.contains('fold'));
      (box.querySelector('.bk-box-t') || box.firstChild).after(f); set(!showAll);
    });
    art.querySelectorAll('.bk-say').forEach(b => b.onclick = () => {
      if (b.classList.contains('on')) { U.stopSpeak(); return; }
      art.querySelectorAll('.bk-say.on').forEach(x => { x.classList.remove('on'); x.textContent = '🔊 Nghe'; });
      const box = b.parentElement, txt = [...box.querySelectorAll('p,li')].map(p => p.textContent).join(' ');
      b.classList.add('on'); b.textContent = '⏹ Dừng';
      U.speak(txt, () => { b.classList.remove('on'); b.textContent = '🔊 Nghe'; });
    });
  }
  draw();
  return () => U.stopSpeak();
};
