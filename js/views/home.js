Views.home = function (root) {
  const s = Store.get(), esc = U.esc;
  const total = (DATA.vocab || []).length, known = Object.keys(s.known).length;
  const last = s.history[0], wrongN = U.wrongKeys().length, st = Store.streak();
  const name = (window.SESSION && SESSION.name) || '';
  root.innerHTML = `
  <div class="page-head"><div>
    <div id="mascotSlot" class="mascot-slot"></div>
    <div class="eyebrow">Business English</div>
    <h1 class="page-title home-title">Chào mừng trở lại${name ? `, <span class="grad">${esc(name)}</span>` : ''}</h1>
    <p class="page-sub">Ôn từ vựng kinh tế – kinh doanh – quản trị và luyện đủ các phần của đề COB1: Nghe – Kéo thả – Trắc nghiệm – Đọc – Viết.</p>
  </div><a class="btn primary" href="#/lam-bai/kiem-tra">Làm đề thi thử →</a></div>
  <div class="grid g4">
    <div class="card tint-1"><div class="kicker">Chuỗi ngày học</div><div class="stat"><span style="${st ? '' : 'filter:grayscale(1);opacity:.5'}">🔥</span>${st}</div><div class="muted">ngày liên tiếp</div></div>
    <div class="card tint-2"><div class="kicker">Từ đã thuộc</div><div class="stat">${known}<span class="muted" style="font-size:22px">/${total}</span></div><div class="bar"><i style="width:${total ? known / total * 100 : 0}%"></i></div></div>
    <div class="card tint-3"><div class="kicker">Điểm gần nhất</div><div class="stat">${last ? last.pct + '%' : '—'}</div><div class="muted">${last ? esc(last.title) : 'Chưa có bài nào'}</div></div>
    <div class="card tint-4"><div class="kicker">Câu hay sai</div><div class="stat">${wrongN}</div><a class="pill-link" href="#/lam-bai/cau-sai">Ôn lại câu sai →</a></div>
  </div>
  <div class="grid g3" style="margin-top:20px">
    <a class="card mode" href="#/lo-trinh"><span class="ico">🧭</span><h3>Lộ trình 6 Unit</h3><span class="muted">Học theo từng chặng: từ vựng → sách → trắc nghiệm → kiểm tra Unit.</span></a>
    <a class="card mode" href="#/on-tap"><span class="ico">✍️</span><h3>Ôn tập</h3><span class="muted">Nghe · Kéo thả · Trắc nghiệm · Đọc · Viết · Đề thi thử 100 điểm.</span></a>
    <a class="card mode" href="#/sach"><span class="ico">📖</span><h3>Sách COB1</h3><span class="muted">Nội dung 6 Unit kèm đáp án, bài đọc và script bài nghe.</span></a>
  </div>`;
};
