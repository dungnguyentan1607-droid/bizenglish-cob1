/* Dịch nhanh khi bôi đen (≤ 1 câu): từ/cụm có trong dữ liệu → nghĩa môn học ngay; còn lại → Auth.api translate (cache theo tài khoản).
   Tắt khi đang làm đề thi thử, đề mẫu, kiểm tra Unit. */
(function () {
  const esc = U.esc;
  let map = null, box = null, tm = null, last = '';
  const off = () => document.body.classList.contains('gated') || (document.body.classList.contains('exam-mode') && /^#\/lam-bai\/(kiem-tra|de-mau|unit)(\/|$)/.test(location.hash));
  function build() {
    map = {};
    [DATA.mcq, DATA.listening, DATA.readtest, DATA.dragdrop].forEach(a => (a || []).forEach(x => (x.extra || []).forEach(e => { const k = e.en.toLowerCase(); if (!map[k]) map[k] = { en: e.en, vi: e.vi }; })));
    (DATA.vocab || []).forEach(v => { const o = { en: v.en, vi: v.vi, ipa: v.ipa, pos: v.pos, def: v.def }; map[v.en.toLowerCase()] = o; const b = v.en.replace(/\s*\(.*?\)\s*/g, ' ').trim().toLowerCase(); if (b && !map[b]) map[b] = o; });
  }
  function find(t) {
    if (!map) build();
    const k = t.toLowerCase();
    if (map[k]) return map[k];
    if (/\s/.test(k) && k.split(' ').length > 4) return null;
    for (const [re, rp] of [[/ies$/, 'y'], [/es$/, ''], [/s$/, ''], [/ied$/, 'y'], [/ed$/, ''], [/ed$/, 'e'], [/ing$/, ''], [/ing$/, 'e']]) { const c = k.replace(re, rp); if (c !== k && map[c]) return map[c]; }
    return null;
  }
  const hide = () => { if (box) { box.remove(); box = null; } };
  function place(rect) {
    const w = box.offsetWidth, h = box.offsetHeight;
    box.style.left = Math.max(8, Math.min(innerWidth - w - 8, rect.left + rect.width / 2 - w / 2)) + 'px';
    box.style.top = (rect.top - h - 10 >= 8 ? rect.top - h - 10 : Math.min(innerHeight - h - 8, rect.bottom + 10)) + 'px';
  }
  function show(text, rect) {
    hide();
    box = document.createElement('div'); box.className = 'qt'; box.setAttribute('role', 'dialog');
    const hit = find(text), one = !/\s/.test(text) || !!hit;
    const body = hit ? `<div class="qt-vi">${esc(hit.vi)}</div>${hit.ipa || hit.pos ? `<div class="qt-m">${esc(hit.pos ? '(' + hit.pos + ') ' : '')}${esc(hit.ipa || '')}</div>` : ''}${hit.def ? `<div class="qt-m">${esc(hit.def)}</div>` : ''}<div class="qt-src">Nghĩa theo từ vựng COB1</div>` : '<div class="qt-vi qt-wait">Đang dịch…</div>';
    box.innerHTML = `<div class="qt-h"><b>${esc(hit ? hit.en : text)}</b><button data-x title="Đóng">✕</button></div>${body}
      <div class="qt-a"><button data-say>🔊 Nghe</button>${one ? '<button data-add>＋ Sổ tay</button>' : ''}</div>`;
    document.body.appendChild(box); place(rect);
    box.querySelector('[data-x]').onclick = hide;
    box.querySelector('[data-say]').onclick = () => U.speak(text);
    const add = box.querySelector('[data-add]');
    if (add) add.onclick = () => { const vi = box.querySelector('.qt-vi').textContent; if (box.querySelector('.qt-wait')) return; U.toast(Store.addNotebook({ en: hit ? hit.en : text, vi }) ? 'Đã thêm vào sổ tay' : 'Đã có trong sổ tay'); };
    if (!hit) translate(text, box, rect);
  }
  async function translate(text, b, rect) {
    const put = (html, err) => { if (box !== b) return; const el = b.querySelector('.qt-vi'); el.className = 'qt-vi' + (err ? ' qt-err' : ''); el.innerHTML = html; place(rect); };
    const c = Store.trGet(text);
    if (c) { put(esc(c)); return; }
    try {
      const r = await Auth.api({ action: 'translate', text });
      if (!r || !r.ok || !r.vi) throw new Error(r && r.msg || '');
      Store.trSet(text, r.vi); put(esc(r.vi));
    } catch (e) { put(esc(e.message && !(e instanceof TypeError) ? e.message : 'Không dịch được (mất kết nối hoặc máy chủ bận).') + ' Tra từ vựng COB1 vẫn dùng được.', true); }
  }
  function check() {
    if (off()) { hide(); return; }
    const sel = getSelection(), t = sel ? String(sel).replace(/\s+/g, ' ').trim().replace(/^[^\p{L}\p{N}']+|[^\p{L}\p{N}')]+$/gu, '') : '';
    if (!t) { last = ''; return; }
    if (t === last && box) return;
    const n = sel.anchorNode && (sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement);
    if (!n || n.closest('input,textarea,.qt,.topbar,.ex-top')) return;
    if (t.length > 250 || !/[a-z]/i.test(t) || /[ăâđêôơưàáảãạèẻẽẹìíỉĩịòóỏõọùúủũụỳýỷỹỵ]/i.test(t) || /[.!?]\s+\S/.test(t) || t.length < 2) return;
    last = t;
    const r = sel.getRangeAt(0).getBoundingClientRect();
    if (!r.width && !r.height) return;
    show(t, r);
  }
  document.addEventListener('selectionchange', () => { clearTimeout(tm); tm = setTimeout(check, 450); });
  document.addEventListener('mousedown', e => { if (box && !box.contains(e.target)) { hide(); last = ''; } });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') hide(); });
  addEventListener('hashchange', () => { hide(); map = null; });
  addEventListener('scroll', () => hide(), true);
})();
