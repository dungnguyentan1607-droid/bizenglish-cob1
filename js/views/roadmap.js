/* Lộ trình: sidebar 6 Unit + chặng: nhóm từ vựng → Sách → Nghe/Đọc/Kéo thả của Unit → Trắc nghiệm 20 câu → Kiểm tra Unit */
Views.roadmap = function (root, args) {
  const units = DATA.units.filter(u => u.id <= 6);
  let uid = +args[0] || 1;
  const s = Store.get();
  const groups = id => {
    const list = DATA.vocab.filter(v => v.unit === id), g = [];
    for (let i = 0; i < list.length; i += 10) g.push(list.slice(i, i + 10));
    return g;
  };
  const prog = id => { const l = DATA.vocab.filter(v => v.unit === id); return { k: l.filter(v => s.known[v.id]).length, n: l.length }; };
  const bestOf = (type, u) => { const r = s.history.filter(x => x.type === type && +x.arg === u); return r.length ? Math.max(...r.map(x => x.pct)) : null; };
  const node = (no, p, kicker, title, body, href, cta) => `<div class="node ${p >= 100 ? 'done' : ''}"><div class="ring" style="--p:${Math.min(100, p)}"><span>${no}</span></div><div class="node-card"><div class="kicker">${kicker}</div><h3>${title}</h3>${body}<a class="pill-link" href="${href}">${cta} →</a></div></div>`;
  function steps(u, n) {
    const bk = (DATA.book || []).find(b => b.id === u), seenB = ((s.bookSeen || {})[u] || []).length, nb = bk ? bk.sections.length : 0;
    const sk = [['listen', 'phan-nghe', '🎧', DATA.listening], ['readtest', 'phan-doc', '📖', DATA.readtest], ['dd', 'keo-tha', '🧩', DATA.dragdrop]].flatMap(([k, r, ico, a]) => a.filter(x => x.unit === u).map(x => ({ k, r, ico, x })));
    const skDone = sk.filter(o => Store.isSeen(o.k, o.x.id)).length, tn = bestOf('trac-nghiem', u), kt = bestOf('unit', u);
    let no = n;
    return (bk ? node(U.pad(++no), nb ? seenB / nb * 100 : 0, 'Sách COB1', 'Bài tập trong sách Unit ' + u, `<p class="muted">${seenB}/${nb} mục đã mở · đáp án che mờ, bấm để xem.</p>`, '#/sach/' + u, 'Mở sách') : '')
      + (sk.length ? node(U.pad(++no), skDone / sk.length * 100, 'Luyện kỹ năng', 'Nghe · Đọc · Kéo thả của Unit ' + u, `<div class="chips rm-sk">${sk.map(o => `<a class="chip ${Store.isSeen(o.k, o.x.id) ? 'done' : ''}" href="#/lam-bai/${o.r}/${o.x.id}">${Store.isSeen(o.k, o.x.id) ? '✓' : o.ico} ${U.esc(o.x.title)}</a>`).join('')}</div>`, '#/on-tap', `${skDone}/${sk.length} bài đã làm · xem tất cả`) : '')
      + node(U.pad(++no), tn || 0, 'Trắc nghiệm', '20 câu từ vựng Unit ' + u, `<p class="muted">${tn == null ? 'Chưa làm.' : 'Điểm cao nhất ' + tn + '%.'} Đạt 100% để hoàn thành chặng.</p>`, '#/lam-bai/trac-nghiem/' + u, 'Làm 20 câu')
      + node('✓', kt || 0, 'Kiểm tra Unit', '30 câu · 30 phút', `<p class="muted">${kt == null ? 'Chưa làm.' : 'Điểm cao nhất ' + kt + '%.'} Nên làm sau khi xong các chặng trên.</p>`, '#/lam-bai/unit/' + u, 'Làm bài kiểm tra');
  }
  function draw() {
    const u = units.find(x => x.id === uid), gs = groups(uid), pr = prog(uid);
    root.innerHTML = `
    <div class="page-head"><div>
      <div class="eyebrow">Lộ trình từ vựng</div>
      <h1 class="page-title">Unit ${uid}</h1>
      <p class="page-sub">${U.esc(u.vi)}</p></div>
      <div class="tabs"><a class="on" href="#/lo-trinh/${uid}">Theo Unit</a><a href="#/hoc-lieu">Tất cả từ vựng</a></div></div>
    <div class="split">
      <aside class="side">
        <div class="side-head"><div class="kicker" style="color:var(--accent)">Lộ trình</div><h2>Chọn chặng học</h2><div>Mỗi Unit: từ vựng → sách → kỹ năng → trắc nghiệm → kiểm tra</div></div>
        <div class="side-list">${units.map(x => { const p = prog(x.id); return `<div class="lvl ${x.id === uid ? 'on' : ''}" data-u="${x.id}"><div class="badge">U${x.id}</div><div style="flex:1"><b>${U.esc(x.title)}</b><small>${p.k}/${p.n} từ đã thuộc</small><div class="bar"><i style="width:${p.n ? p.k / p.n * 100 : 0}%"></i></div></div></div>`; }).join('')}</div>
      </aside>
      <section class="panel">
        <div class="panel-head"><div class="badge">U${uid}</div><div><h2>${U.esc(u.title)}</h2><div class="muted">${pr.n} từ · ${gs.length} nhóm từ · sách · luyện kỹ năng · trắc nghiệm · kiểm tra</div></div></div>
        <div class="path">${gs.map((g, i) => {
          const k = g.filter(v => s.known[v.id]).length, p = Math.round(k / g.length * 100);
          return `<div class="node ${p === 100 ? 'done' : ''}"><div class="ring" style="--p:${p}"><span>${U.pad(i + 1)}</span></div>
          <a class="node-card" href="#/hoc-lieu/u${uid}/g${i}"><div class="kicker">Nhóm từ</div><h3>${U.esc(g[0].en)} … ${U.esc(g[g.length - 1].en)}</h3><span class="pill-link">Học ${g.length} từ · ${k}/${g.length} đã thuộc →</span></a></div>`;
        }).join('')}${steps(uid, gs.length)}</div>
      </section>
    </div>`;
    root.querySelectorAll('.lvl').forEach(el => el.onclick = () => { uid = +el.dataset.u; history.replaceState(null, '', '#/lo-trinh/' + uid); draw(); });
  }
  draw();
};
