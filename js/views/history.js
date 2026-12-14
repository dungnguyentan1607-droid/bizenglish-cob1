/* Lịch sử làm bài: biểu đồ điểm, điểm theo kỹ năng, lọc theo loại, làm lại */
Views.history = function (root) {
  const esc = U.esc, H = Store.get().history;
  const TYPES = { 'kiem-tra': 'Đề thi thử', 'de-mau': 'Đề mẫu', 'trac-nghiem': 'Trắc nghiệm', unit: 'Kiểm tra Unit', 'phan-nghe': 'Nghe', 'keo-tha': 'Kéo thả', 'phan-doc': 'Đọc', 'phan-viet': 'Viết', 'cau-sai': 'Ôn câu sai', matching: 'Nối từ' };
  const SKILL = { 'Listening 1': 'Nghe', 'Listening 2': 'Nghe', 'Drag and drop': 'Kéo thả', 'Multiple choice': 'Trắc nghiệm', Reading: 'Đọc', Writing: 'Viết', 'phan-nghe': 'Nghe', 'keo-tha': 'Kéo thả', 'trac-nghiem': 'Trắc nghiệm', unit: 'Trắc nghiệm', 'phan-doc': 'Đọc', 'phan-viet': 'Viết' };
  const redo = x => x.type === 'matching' ? '#/noi-tu' : TYPES[x.type] ? '#/lam-bai/' + x.type + (x.arg ? '/' + x.arg : '') : '';
  const col = p => p >= 80 ? 'var(--ok)' : p >= 50 ? 'var(--warn)' : 'var(--bad)';
  let filter = '';
  const skills = () => {
    const acc = {};
    const add = (k, p) => { if (!k) return; (acc[k] = acc[k] || []).push(p); };
    H.forEach(x => { if (x.parts) x.parts.forEach(([n, got, pts]) => { if (!(n === 'Writing' && !got)) add(SKILL[n], got / pts * 100); }); else add(SKILL[x.type], x.pct); });
    return ['Nghe', 'Kéo thả', 'Trắc nghiệm', 'Đọc', 'Viết'].map(k => [k, acc[k] ? Math.round(acc[k].slice(0, 10).reduce((a, b) => a + b, 0) / Math.min(10, acc[k].length)) : null, acc[k] ? acc[k].length : 0]);
  };
  const chart = list => {
    const pts = list.slice(0, 20).reverse();
    if (pts.length < 2) return '<p class="muted">Làm ít nhất 2 bài để xem biểu đồ.</p>';
    const W = 640, Hh = 230, x = i => 30 + i * (W - 50) / (pts.length - 1), y = p => 10 + (100 - p) * (Hh - 30) / 100;
    return `<svg class="hs-chart" viewBox="0 0 ${W} ${Hh}" role="img" aria-label="Biểu đồ điểm các lần làm gần nhất">
      ${[0, 50, 80, 100].map(p => `<line x1="30" x2="${W - 20}" y1="${y(p)}" y2="${y(p)}" stroke="var(--line)" stroke-dasharray="${p % 100 ? '4 4' : '0'}"/><text x="0" y="${y(p) + 4}" fill="var(--dim)" font-size="11">${p}%</text>`).join('')}
      <polyline fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round" points="${pts.map((r, i) => x(i) + ',' + y(r.pct)).join(' ')}"/>
      ${pts.map((r, i) => `<circle cx="${x(i)}" cy="${y(r.pct)}" r="4.5" fill="${col(r.pct)}"><title>${esc(r.title)} · ${r.pct}% · ${U.fmtDate(r.t)}</title></circle>`).join('')}</svg>`;
  };
  function draw() {
    const list = H.filter(x => !filter || x.type === filter), avg = list.length ? Math.round(list.reduce((a, x) => a + x.pct, 0) / list.length) : 0;
    const full = H.filter(x => x.type === 'kiem-tra' || x.type === 'de-mau'), bestFull = full.length ? Math.max(...full.map(x => x.score)) : null;
    const used = [...new Set(H.map(x => x.type))].filter(t => TYPES[t]), wrongN = U.wrongKeys().length;
    root.innerHTML = `
    <div class="page-head"><div><div class="eyebrow">Lịch sử</div><h1 class="page-title">Lịch sử làm bài</h1>
      <p class="page-sub">Lưu trên máy này theo tài khoản của bạn (tối đa 200 lần gần nhất).</p></div>
      <a class="btn primary" href="#/lam-bai/cau-sai">♻️ Ôn ${wrongN} câu đã sai →</a></div>
    <div class="grid g4">
      <div class="card tint-1"><div class="kicker">Số lần làm</div><div class="stat">${H.length}</div><div class="muted">chuỗi ${Store.streak()} ngày liên tiếp</div></div>
      <div class="card tint-2"><div class="kicker">Điểm trung bình</div><div class="stat">${avg}%</div><div class="muted">${filter ? esc(TYPES[filter]) : 'mọi loại bài'}</div></div>
      <div class="card tint-3"><div class="kicker">Đề thi thử cao nhất</div><div class="stat">${bestFull != null ? bestFull : '—'}<span class="muted" style="font-size:20px">${bestFull != null ? '/100' : ''}</span></div><div class="muted">${full.length} lần làm đề</div></div>
      <div class="card tint-4"><div class="kicker">Câu cần ôn</div><div class="stat">${wrongN}</div><a class="pill-link" href="#/lam-bai/cau-sai">Ôn lại →</a></div>
    </div>
    <div class="grid g2" style="margin-top:20px">
      <div class="card"><div class="kicker">Điểm ${Math.min(20, list.length)} lần gần nhất</div><div style="margin-top:12px">${chart(list)}</div></div>
      <div class="card"><div class="kicker">Theo kỹ năng · trung bình 10 lần gần nhất</div><div class="hs-sk">${skills().map(([k, p, n]) => `<div><span>${k}</span><div class="bar"><i style="width:${p || 0}%"></i></div><b style="color:${p == null ? 'var(--dim)' : col(p)}">${p == null ? '—' : p + '%'}</b></div>`).join('')}</div>
        <p class="muted" style="font-size:14px;margin:12px 0 0">Gồm cả điểm từng phần trong đề thi thử. Phần Viết chỉ tính khi bạn đã tự chấm.</p></div>
    </div>
    <div class="chips" style="margin:22px 0 12px"><button class="chip ${!filter ? 'on' : ''}" data-f="">Tất cả</button>${used.map(t => `<button class="chip ${filter === t ? 'on' : ''}" data-f="${t}">${TYPES[t]}</button>`).join('')}</div>
    <div class="card" style="padding:8px">${list.map(x => `<div class="vrow hs-row"><div><div class="en">${esc(x.title)}</div><div class="muted" style="font-size:14px">${esc(TYPES[x.type] || '')} · ${U.fmtDate(x.t)}${x.secs ? ' · ' + U.fmtTime(x.secs) : ''}</div>${x.parts ? `<div class="hs-parts">${x.parts.map(([n, g, p]) => `<span>${esc(n)} <b>${g}/${p}</b></span>`).join('')}</div>` : ''}</div>
      <div>${x.score}/${x.total} ${x.unit || 'câu'}</div><div style="font-weight:800;color:${col(x.pct)}">${x.pct}%</div>${redo(x) ? `<a class="btn sm" href="${redo(x)}">Làm lại</a>` : '<span></span>'}</div>`).join('') || '<p class="muted" style="padding:20px">Chưa có bài nào. <a class="pill-link" href="#/on-tap">Bắt đầu ôn tập →</a></p>'}</div>`;
    root.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { filter = b.dataset.f; draw(); });
  }
  draw();
};
