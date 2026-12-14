/* Trung tâm ôn tập: đề thi thử, đề mẫu, luyện từng phần */
Views.practice = function (root) {
  const D = DATA, esc = U.esc;
  const wrong = U.wrongKeys().length;
  let unit = 0;
  const unitChips = () => `<div class="chips" style="margin:14px 0 4px"><button class="chip ${!unit ? 'on' : ''}" data-u="0">Tất cả Unit</button>${D.units.filter(u => u.id <= 6).map(u => `<button class="chip ${unit === u.id ? 'on' : ''}" data-u="${u.id}">Unit ${u.id}</button>`).join('')}</div>`;
  const item = (kind, route, id, label) => `<a class="chip ${Store.isSeen(kind, id) ? 'done' : ''}" href="#/lam-bai/${route}/${id}" title="${esc(label)}">${Store.isSeen(kind, id) ? '✓ ' : ''}${esc(label)}</a>`;
  const prog = (kind, arr) => `${arr.filter(x => Store.isSeen(kind, x.id)).length}/${arr.length} bài đã làm`;
  const skill = (ico, name, kicker, desc, btn, chips) => `<div class="card skill"><div class="skill-h"><span class="ico">${ico}</span><div><h3>${name}</h3><div class="kicker">${kicker}</div></div></div><p class="muted">${desc}</p>${btn}${chips ? `<div class="chips">${chips}</div>` : ''}</div>`;
  const listenGroup = (name, desc, type, arr) => `<div class="lg"><div class="lg-h"><b>${name}</b><span class="muted">${desc} · ${prog('listen', arr)}</span><a class="btn sm primary" href="#/lam-bai/phan-nghe/${type}">Làm bài chưa làm →</a></div><div class="chips">${arr.map(l => item('listen', 'phan-nghe', l.id, l.title)).join('')}</div></div>`;
  function draw() {
    const q = unit ? '/' + unit : '';
    root.innerHTML = `
    <div class="page-head"><div><div class="eyebrow">Ôn tập</div><h1 class="page-title">Luyện thi COB1</h1>
      <p class="page-sub">Giao diện làm bài mô phỏng bài thi trên máy: có đồng hồ, bảng số câu, đánh dấu câu cần xem lại. Mỗi lần làm, hệ thống ưu tiên bài bạn chưa làm để tránh lặp đề.</p></div></div>

    <div class="card hero-test">
      <div class="hero-l"><div class="kicker" style="color:var(--accent)">Đề thi thử · 100 điểm · 90 phút</div><h2>Nghe – Kéo thả – Trắc nghiệm – Đọc – Viết</h2>
        <p class="muted">Cấu trúc theo đề mẫu COB1. Mỗi bài nghe được phát tối đa 2 lần. Phần viết bạn tự chấm theo thang điểm và đối chiếu bài mẫu.</p>
        <div style="display:flex;gap:10px;flex-wrap:wrap"><a class="btn primary" href="#/lam-bai/kiem-tra">Làm đề ngẫu nhiên →</a>${D.samples.map(s => `<a class="btn" href="#/lam-bai/de-mau/${s.n}">${esc(s.title)}</a>`).join('')}</div></div>
      <div class="hero-r">
        <div class="skill-row"><span>🎧 Nghe 1</span><b>5 câu</b><em>trắc nghiệm</em><i>10đ</i></div>
        <div class="skill-row"><span>🎧 Nghe 2</span><b>10 câu</b><em>điền một từ vào ghi chú</em><i>10đ</i></div>
        <div class="skill-row"><span>🧩 Kéo thả</span><b>10 câu</b><em>12 từ cho 10 chỗ trống</em><i>10đ</i></div>
        <div class="skill-row"><span>🔘 Trắc nghiệm</span><b>20 câu</b><em>từ vựng 6 Unit</em><i>30đ</i></div>
        <div class="skill-row"><span>📖 Đọc</span><b>10 câu</b><em>4 trắc nghiệm · 4 T/F/NG · 2 tìm từ</em><i>20đ</i></div>
        <div class="skill-row"><span>✍️ Viết</span><b>1 bài</b><em>thư / email công việc</em><i>20đ</i></div>
      </div></div>

    <h2 class="sec-t">Luyện từng phần</h2>
    <div class="grid g2">
      ${skill('🎧', 'Nghe', `${D.listening.length} bài · ${prog('listen', D.listening)}`, 'Trình duyệt đọc bài bằng giọng tiếng Anh (hội thoại có 2 giọng). Nghe không giới hạn, đổi được tốc độ; xem transcript sau khi làm.', listenGroup('🔘 Nghe trắc nghiệm', '5 câu chọn đáp án · giống Nghe 1 trong đề', 'trac-nghiem', D.listening.filter(l => l.mcq)) + listenGroup('✏️ Nghe điền từ', '10 chỗ trống, mỗi chỗ một từ · giống Nghe 2 trong đề', 'dien-tu', D.listening.filter(l => !l.mcq)), '')}
      ${skill('🧩', 'Kéo thả', `${D.dragdrop.length} đoạn · ${prog('dd', D.dragdrop)}`, 'Kéo 10 từ trong Word Bank (12 từ, 2 từ thừa) vào đoạn văn. Trên điện thoại: chạm chỗ trống rồi chạm từ.', '<a class="btn sm primary" href="#/lam-bai/keo-tha">Làm bài chưa làm →</a>', D.dragdrop.map(d => item('dd', 'keo-tha', d.id, d.title)).join(''))}
      ${skill('📖', 'Đọc', `${D.readtest.length} bài · ${prog('readtest', D.readtest)}`, '10 câu: 4 trắc nghiệm, 4 True / False / Not Given và 2 câu tìm một từ trong bài. 20 phút.', '<a class="btn sm primary" href="#/lam-bai/phan-doc">Làm bài chưa làm →</a>', D.readtest.map(r => item('readtest', 'phan-doc', r.id, r.title)).join(''))}
      ${skill('🔘', 'Trắc nghiệm', `${D.mcq.length} câu · 20 câu mỗi lượt`, 'Chọn đáp án đúng nhất, xem giải thích ngay sau mỗi câu. Lọc theo Unit.', unitChips() + `<a class="btn sm primary" href="#/lam-bai/trac-nghiem${q}">Làm 20 câu →</a> <a class="btn sm" href="#/lam-bai/unit/${unit || 1}">Kiểm tra Unit ${unit || 1} (30 câu)</a>`)}
      ${skill('✍️', 'Viết', `${D.writing.tasks.length} đề · ${prog('write', D.writing.tasks)}`, 'Viết thư / email công việc theo thông tin cho sẵn, 30 phút. Có thang chấm 20 điểm và bài mẫu để tự chấm.', '<a class="btn sm primary" href="#/lam-bai/phan-viet">Làm đề chưa làm →</a>', D.writing.tasks.map(w => item('write', 'phan-viet', w.id, w.title)).join(''))}
    </div>

    <h2 class="sec-t">Bài tập khác</h2>
    <div class="grid g3">
      <a class="card mode" href="#/noi-tu${q}"><span class="ico">🔗</span><div class="kicker">${D.vocab.length} từ</div><h3>Nối từ</h3><span class="muted">Nối từ tiếng Anh với nghĩa tiếng Việt, 10 cặp mỗi lượt.</span></a>
      <a class="card mode" href="#/sach"><span class="ico">📘</span><div class="kicker">6 Unit</div><h3>Sách COB1</h3><span class="muted">Bài tập trong sách kèm đáp án.</span></a>
      <a class="card mode" href="#/lam-bai/cau-sai"><span class="ico">♻️</span><div class="kicker">${wrong} câu</div><h3>Ôn câu đã sai</h3><span class="muted">Luyện lại mọi câu bạn từng làm sai: nghe, kéo thả, trắc nghiệm, đọc.</span></a>
    </div>`;
    root.querySelectorAll('[data-u]').forEach(b => b.onclick = () => { unit = +b.dataset.u; draw(); });
  }
  draw();
};
