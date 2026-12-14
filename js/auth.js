/* Đăng nhập qua Apps Script (sheet tai-khoan-cob1) → giải mã enc/data.js → chạy app. Phiên lưu trên máy đến khi đăng xuất.
   API_URL trống = chế độ thử: dữ liệu chưa mã hóa, mật khẩu 1234, mã mời hợp lệ: demo, banA, banB. */
(function () {
  const SKEY = 'bizcob1.session', esc = U.esc, gate = document.getElementById('gate');
  const DEV = !window.API_URL;
  let ses = null;
  try { ses = JSON.parse(localStorage.getItem(SKEY) || 'null'); if (ses) delete ses.key; } catch (e) { }
  const save = () => { try { localStorage.setItem(SKEY, JSON.stringify(ses)); } catch (e) { } };
  const drop = () => { ses = null; try { localStorage.removeItem(SKEY); } catch (e) { } };
  const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  async function unlock(k) {
    if (DEV) return;
    if (!window.crypto || !crypto.subtle) throw new Error('nosubtle');
    const key = await crypto.subtle.importKey('raw', b64(k), 'AES-GCM', false, ['decrypt']);
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(ENC.iv) }, key, b64(ENC.ct));
    Object.assign(window.DATA, JSON.parse(new TextDecoder().decode(pt)));
  }
  function mock(b) {
    const norm = s => String(s || '').trim().toLowerCase(), u = norm(b.user), ref = norm(b.ref), known = ['demo', 'bana', 'banb'];
    return new Promise(res => setTimeout(() => {
      if (b.action === 'session') return res(b.token ? { ok: true, name: u, key: '' } : { ok: false, revoked: true, msg: 'Hãy đăng nhập lại.' });
      if (b.action === 'translate') return res(b.token ? { ok: true, vi: '[Bản dịch thử – chạy thật sau khi nối Apps Script] ' + b.text } : { ok: false, msg: 'Hết phiên' });
      if (!u || b.pass !== '1234') return res({ ok: false, msg: 'Sai tên đăng nhập hoặc mật khẩu.' });
      if (b.action === 'change') return res({ ok: true, token: 'dev' });
      const refMsg = !ref ? '' : ref === u ? 'Không dùng được tên của chính bạn làm mã mời.' : known.includes(ref) ? 'Đã ghi nhận mã mời: ' + ref + '.' : 'Mã mời "' + ref + '" không có trong danh sách, chưa được ghi.';
      res({ ok: true, user: u, name: u, key: '', token: 'dev', refMsg });
    }, 350));
  }
  async function api(body) {
    if (DEV) return mock(body);
    const r = await fetch(API_URL, { method: 'POST', body: JSON.stringify(body) });
    return r.json();
  }
  window.Auth = { api: body => api(Object.assign({ token: ses && ses.token, user: ses && ses.user }, body)) };
  const errMsg = e => e.message === 'nosubtle' ? 'Trình duyệt này không mở được nội dung. Hãy dùng link chính thức (https) trên Chrome, Edge hoặc Safari bản mới.'
    : e.name === 'OperationError' ? 'Web vừa được cập nhật. Hãy tải lại trang (Ctrl+F5) rồi đăng nhập lại.'
    : e instanceof TypeError ? 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.' : e.message;
  const pw = (id, ac, extra) => `<div class="pw"><input class="field" type="password" id="${id}" autocomplete="${ac}" required ${extra || ''}><button type="button" data-eye title="Hiện/ẩn mật khẩu">👁</button></div>`;
  const disp = () => Store.pref('nick') || ses.name;
  function showName() {
    const ab = document.getElementById('acctBtn');
    ab.innerHTML = '👤 <span class="lbl">' + esc(disp()) + '</span>'; ab.title = 'Tài khoản: ' + ses.user;
    window.SESSION = { user: ses.user, name: disp() };
  }
  const eyes = el => el.querySelectorAll('[data-eye]').forEach(b => b.onclick = () => { const i = b.previousElementSibling; i.type = i.type === 'password' ? 'text' : 'password'; });

  function start(refMsg) {
    Store.use(ses.user);
    const prev = Store.visit();
    const ab = document.getElementById('acctBtn');
    showName(); ab.onclick = account; ab.classList.remove('hidden');
    gate.classList.add('hidden'); gate.innerHTML = ''; document.body.classList.remove('gated');
    if (window.Mascot) Mascot.init(disp(), prev);
    startApp();
    if (refMsg) setTimeout(() => U.toast(refMsg), 600);
    let last = Date.now();
    const recheck = () => { if (Date.now() - last < 120000) return; last = Date.now(); api({ action: 'session', user: ses.user, token: ses.token }).then(r => { if (r && r.revoked) kick(r.msg); }, () => { }); };
    setInterval(() => { last = 0; recheck(); }, 15 * 60000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) recheck(); });
  }
  function kick(msg) {
    drop(); if (window.speechSynthesis) speechSynthesis.cancel();
    try { sessionStorage.setItem('bizcob1.msg', msg || ''); } catch (e) { }
    location.hash = ''; location.reload();
  }

  function login(msg) {
    document.body.classList.add('gated');
    gate.classList.remove('hidden');
    gate.innerHTML = `<div class="gate-art"><div class="gate-bg sharp"></div><div class="gate-bg blur"></div><div class="gate-tint"></div></div>
      <div class="gate-cap"><div class="brand-main">biz<b>.</b></div><div class="brand-sub">ENGLISH HUB · COB1</div><p>Ôn thi Tiếng Anh chuyên ngành 1: từ vựng, nghe, đọc, trắc nghiệm, viết và đề thi thử.</p></div>
      <form class="gate-box" id="lf">
      <div class="kicker">Business English · COB1</div>
      <h2>Đăng nhập</h2><p class="gate-note">Dùng tài khoản bạn được cấp khi mua khóa ôn.</p>
      <label for="lu">Tên tài khoản</label><input class="field" id="lu" autocomplete="username" autocapitalize="none" spellcheck="false" required>
      <label for="lp">Mật khẩu</label>${pw('lp', 'current-password')}
      <label for="lr">Mã mời <small>có thể bỏ qua</small></label><input class="field" id="lr" autocapitalize="none" spellcheck="false" placeholder="Tên tài khoản người giới thiệu bạn">
      <button class="btn primary" type="submit">Vào học →</button>
      <div class="gate-msg">${esc(msg || '')}</div>
      <p class="gate-note">Quên mật khẩu hoặc chưa có tài khoản? Nhắn cho người bán để được cấp.</p>
      ${DEV ? '<div class="gate-dev">Chế độ thử trên máy: tên bất kỳ, mật khẩu <b>1234</b>. Mã mời thử: demo, banA, banB.</div>' : ''}</form>`;
    eyes(gate);
    const f = gate.querySelector('#lf'), m = f.querySelector('.gate-msg'), b = f.querySelector('[type=submit]');
    f.querySelector('#lu').focus();
    f.onsubmit = async e => {
      e.preventDefault(); m.className = 'gate-msg ok'; m.textContent = 'Đang kiểm tra…'; b.disabled = true;
      try {
        const r = await api({ action: 'login', user: f.querySelector('#lu').value, pass: f.querySelector('#lp').value, ref: f.querySelector('#lr').value });
        if (!r.ok) throw new Error(r.msg || 'Đăng nhập không thành công.');
        await unlock(r.key);
        ses = { user: r.user, name: r.name, token: r.token }; save();
        start(r.refMsg);
      } catch (err) { m.className = 'gate-msg'; m.textContent = errMsg(err); b.disabled = false; }
    };
  }

  function account() {
    const d = document.createElement('div'); d.className = 'gate ov';
    d.innerHTML = `<form class="gate-box"><button type="button" class="gate-x" data-x title="Đóng">✕</button>
      <div class="kicker">Tài khoản</div><h2 data-nm>${esc(disp())}</h2><p class="gate-note">Tên đăng nhập: <b>${esc(ses.user)}</b> · mã mời của bạn để giới thiệu bạn bè: <b>${esc(ses.user)}</b></p>
      <label for="nk">Biệt danh của bạn <small>web sẽ gọi bạn bằng tên này</small></label>
      <div class="nick"><input class="field" id="nk" maxlength="24" autocomplete="off" placeholder="${esc(ses.name)}" value="${esc(Store.pref('nick') || '')}"><button type="button" class="btn" data-nk>Lưu</button></div>
      ${window.Mascot ? `<label>Linh vật đồng hành <small data-mn></small></label><div class="m-pick">${Mascot.LIST.map(m => `<button type="button" data-m="${m.id}" title="${esc(m.name)} · ${esc(m.kind)}">${Mascot.art(m)}</button>`).join('')}</div>` : ''}
      <div class="acct-links"><a class="btn" href="#/cong-cu" data-x>📒 Sổ tay, câu đã báo lỗi, sao lưu <span>→</span></a><a class="btn" href="#/lich-su" data-x>🕘 Lịch sử làm bài <span>→</span></a></div>
      <h3 style="margin-top:22px;font-size:22px">Đổi mật khẩu</h3>
      <label>Mật khẩu hiện tại</label>${pw('o', 'current-password')}
      <label>Mật khẩu mới (4–50 ký tự)</label>${pw('n1', 'new-password', 'minlength="4" maxlength="50"')}
      <label>Nhập lại mật khẩu mới</label>${pw('n2', 'new-password', 'minlength="4" maxlength="50"')}
      <button class="btn primary" type="submit">Đổi mật khẩu</button><div class="gate-msg"></div>
      <button type="button" class="btn" data-out style="justify-content:center">Đăng xuất</button></form>`;
    document.body.appendChild(d); eyes(d);
    const f = d.querySelector('form'), m = d.querySelector('.gate-msg'), b = f.querySelector('[type=submit]'), v = id => f.querySelector('#' + id).value;
    const close = () => d.remove();
    d.querySelectorAll('[data-x]').forEach(x => x.addEventListener('click', close));
    d.onclick = e => { if (e.target === d) close(); };
    const nk = f.querySelector('#nk'), mn = d.querySelector('[data-mn]');
    const saveNick = () => {
      const v = nk.value.replace(/\s+/g, ' ').trim().slice(0, 24); nk.value = v;
      Store.pref('nick', v); showName(); d.querySelector('[data-nm]').textContent = disp();
      if (window.Mascot) Mascot.rename(disp());
      const g = document.querySelector('.home-title .grad'); if (g) g.textContent = disp();
      U.toast(v ? 'Đã lưu biệt danh: ' + v : 'Đã bỏ biệt danh, web sẽ gọi bạn là ' + ses.name);
    };
    d.querySelector('[data-nk]').onclick = saveNick;
    nk.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); saveNick(); } };
    const mark = () => {
      const c = Mascot.current();
      d.querySelectorAll('[data-m]').forEach(b => b.classList.toggle('on', b.dataset.m === c));
      const m = Mascot.LIST.find(x => x.id === c); if (m && mn) mn.textContent = m.name + ' · ' + m.kind;
    };
    d.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { Mascot.choose(b.dataset.m); mark(); });
    if (mn) mark();
    d.querySelector('[data-out]').onclick = () => { drop(); location.hash = ''; location.reload(); };
    f.onsubmit = async e => {
      e.preventDefault(); m.className = 'gate-msg';
      if (v('n1') !== v('n2')) { m.textContent = 'Hai lần nhập mật khẩu mới không khớp.'; return; }
      if (v('n1') === v('o')) { m.textContent = 'Mật khẩu mới phải khác mật khẩu hiện tại.'; return; }
      m.className = 'gate-msg ok'; m.textContent = 'Đang lưu…'; b.disabled = true;
      try {
        const r = await api({ action: 'change', user: ses.user, pass: v('o'), newPass: v('n1') });
        if (!r.ok) throw new Error(r.msg || 'Không đổi được mật khẩu.');
        if (r.token) { ses.token = r.token; save(); }
        f.reset(); m.className = 'gate-msg ok'; m.textContent = 'Đã đổi mật khẩu. Lần sau hãy đăng nhập bằng mật khẩu mới.';
      } catch (err) { m.className = 'gate-msg'; m.textContent = errMsg(err); }
      b.disabled = false;
    };
  }

  if (!DEV && !window.ENC) { gate.classList.remove('hidden'); gate.innerHTML = '<div class="gate-box"><h2>Thiếu dữ liệu</h2><p class="muted">Không tải được nội dung bài học. Hãy tải lại trang.</p></div>'; return; }
  let note = '';
  try { note = sessionStorage.getItem('bizcob1.msg') || ''; sessionStorage.removeItem('bizcob1.msg'); } catch (e) { }
  if (!ses || !ses.user || !ses.token) { drop(); login(note); return; }
  gate.classList.remove('hidden'); document.body.classList.add('gated');
  gate.innerHTML = '<div class="gate-box"><h2>Đang mở…</h2><p class="gate-note">Đang kiểm tra tài khoản.</p></div>';
  api({ action: 'session', user: ses.user, token: ses.token, open: 1 }).then(async r => {
    if (!r || !r.ok) { drop(); login(r && r.msg || 'Hãy đăng nhập lại.'); return; }
    await unlock(r.key); ses.name = r.name || ses.name; save(); start();
  }).catch(err => {
    if (err instanceof TypeError) { gate.innerHTML = '<div class="gate-box"><h2>Chưa kết nối được</h2><p class="gate-note">Web cần mạng để kiểm tra tài khoản mỗi lần mở. Kiểm tra kết nối rồi thử lại.</p><button class="btn primary" onclick="location.reload()">Thử lại</button></div>'; return; }
    drop(); login(errMsg(err));
  });
})();
