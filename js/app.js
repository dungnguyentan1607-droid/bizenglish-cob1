/* Router bằng hash:  #/route/arg1/arg2 — chạy sau khi đăng nhập (startApp) */
window.Views = window.Views || {};
(function () {
  const soon = (title, ico, txt) => root => { root.innerHTML = `<div class="page-head"><div><div class="eyebrow">Sắp có</div><h1 class="page-title">${title}</h1></div></div><div class="card soon"><div class="ico">${ico}</div><h3 style="font-size:28px;margin:12px 0 8px">Đang xây dựng</h3><p class="muted">${txt}</p></div>`; };
  Views.book = Views.book || soon('Sách COB1', '📖', 'Nội dung 6 Unit kèm đáp án đang được soạn.');
  Views.games = Views.games || soon('Trò chơi', '🎮', 'Nối từ, ghép cụm A–B, nghe chép chính tả, xếp chữ, đua 60 giây.');
  const routes = {
    '': 'home', 'lo-trinh': 'roadmap', 'on-tap': 'practice', 'sach': 'book', 'tu-vung': 'vocab', 'hoc-lieu': 'vocab',
    'tro-choi': 'games', 'cong-cu': 'tools', 'lich-su': 'history', 'lam-bai': 'exam', 'noi-tu': 'matching'
  };
  const app = document.getElementById('app');
  let cleanup = null;
  window.go = h => { location.hash = h; };
  function render() {
    if (cleanup) { try { cleanup(); } catch (e) { } cleanup = null; }
    const parts = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
    const name = routes[parts[0] || ''] || 'home';
    document.body.classList.toggle('exam-mode', name === 'exam');
    const cur = parts[0] === 'hoc-lieu' ? 'tu-vung' : parts[0] === 'lam-bai' || parts[0] === 'noi-tu' ? 'on-tap' : (parts[0] || 'home');
    document.querySelectorAll('#nav a').forEach(a => a.classList.toggle('active', a.dataset.r === cur));
    window.scrollTo(0, 0);
    app.innerHTML = '';
    const v = Views[name];
    if (!v) { app.innerHTML = '<p class="muted">Màn hình chưa có.</p>'; return; }
    try { cleanup = v(app, parts.slice(1)) || null; } catch (e) { console.error(e); app.innerHTML = '<div class="card"><h3>Có lỗi xảy ra</h3><pre class="muted">' + U.esc(e.stack || e) + '</pre></div>'; }
    if (window.Mascot) Mascot.onRoute(name);
  }
  window.startApp = function () { window.addEventListener('hashchange', render); render(); };

  const b = document.getElementById('themeBtn'), h = document.documentElement;
  const set = t => { h.dataset.theme = t; b.textContent = t === 'dark' ? '☀️' : '🌙'; b.title = t === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'; try { localStorage.setItem('bizcob1.theme', t); } catch (e) { } };
  set(h.dataset.theme === 'dark' ? 'dark' : 'light');
  b.onclick = () => set(h.dataset.theme === 'dark' ? 'light' : 'dark');
})();
