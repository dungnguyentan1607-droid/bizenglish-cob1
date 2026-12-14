/* Linh vật: chào theo buổi, nhắc học dựa trên tiến độ của tài khoản. Không gọi AI. Chọn linh vật trong hộp tài khoản (Store.pref('mascot')). */
window.Mascot = (function () {
  const esc = U.esc;
  let el, bub, name = '', cur, prevVisit = 0, tips = [], idx = 0, greeted = false, idleT = 0, last = Date.now();
  const SVG = `<svg viewBox="0 0 120 120" aria-hidden="true"><defs>
    <radialGradient id="mgB" cx="40%" cy="35%" r="75%"><stop offset="0" stop-color="#D9D2F7"/><stop offset=".55" stop-color="#B8AEE3"/><stop offset="1" stop-color="#838BCC"/></radialGradient>
    <linearGradient id="mgC" x1="0" x2="1"><stop offset="0" stop-color="#3B3F6E"/><stop offset="1" stop-color="#2E3156"/></linearGradient></defs>
    <ellipse cx="60" cy="113" rx="28" ry="4" fill="#838BCC" opacity=".25"/>
    <ellipse cx="46" cy="104" rx="9" ry="5" fill="#6B73B9"/><ellipse cx="74" cy="104" rx="9" ry="5" fill="#6B73B9"/>
    <ellipse cx="22" cy="76" rx="7" ry="11" transform="rotate(25 22 76)" fill="#A9A2DE"/>
    <g class="arm-r"><ellipse cx="98" cy="74" rx="7" ry="11" transform="rotate(-25 98 74)" fill="#A9A2DE"/></g>
    <ellipse cx="60" cy="68" rx="40" ry="37" fill="url(#mgB)"/>
    <ellipse cx="60" cy="82" rx="23" ry="17" fill="#FEFDF9" opacity=".85"/>
    <path d="M55 92 L60 97 L65 92 L60 88 Z" fill="#C7F3F6" stroke="#8FD9DE" stroke-width="1"/>
    <path d="M42 31 h36 v9 a4 4 0 0 1 -4 4 h-28 a4 4 0 0 1 -4 -4z" fill="url(#mgC)"/>
    <polygon points="60,15 98,27 60,39 22,27" fill="url(#mgC)"/>
    <path d="M60 27 L88 31 L88 45" stroke="#C7F3F6" stroke-width="2.6" fill="none" stroke-linecap="round"/><circle cx="88" cy="47" r="3.6" fill="#FADCFE"/>
    <g class="eye"><ellipse cx="46" cy="62" rx="6" ry="7.5" fill="#2E3156"/><circle cx="48.3" cy="59" r="2.2" fill="#fff"/></g>
    <g class="eye"><ellipse cx="74" cy="62" rx="6" ry="7.5" fill="#2E3156"/><circle cx="76.3" cy="59" r="2.2" fill="#fff"/></g>
    <ellipse cx="37" cy="73" rx="6" ry="3.5" fill="#F4A6F2" opacity=".75"/><ellipse cx="83" cy="73" rx="6" ry="3.5" fill="#F4A6F2" opacity=".75"/>
    <path d="M53 72 Q60 79 67 72" stroke="#2E3156" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`;
  const LIST = [
    ['bizzy', 'Bizzy', 'mũ tốt nghiệp', 'float'], ['narwhal', 'Nana', 'kỳ lân biển', 'swim'], ['panda', 'Bông', 'gấu trúc', 'float'],
    ['bat', 'Mimi', 'dơi tím', 'fly'], ['sheep', 'Mây', 'cừu bông', 'float'], ['sloth', 'Lười', 'con lười', 'float'],
    ['axolotl', 'Đào', 'kỳ giông hồng', 'swim'], ['jelly', 'Bubu', 'sứa', 'swim'], ['hamster', 'Mochi', 'chuột hamster', 'float'],
    ['chick', 'Chíp', 'gà con', 'fly'], ['cow', 'Sữa', 'bò sữa', 'float'], ['snail', 'Mầm', 'ốc sên', 'float'], ['bird', 'Lam', 'chim xanh', 'fly']
  ].map(a => ({ id: a[0], name: a[1], kind: a[2], move: a[3] }));
  const find = id => LIST.find(m => m.id === id) || LIST[0];
  const art = m => m.id === 'bizzy' ? SVG : `<img src="css/img/linh-vat/${m.id}.png" alt="" draggable="false">`;
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const GREET = [
    [5, 11, ['Chào buổi sáng, {n}! ☀️ Bắt đầu ngày mới bằng vài từ vựng nhé?', 'Sáng tốt lành, {n}! Đầu óc đang tỉnh táo, làm 20 câu trắc nghiệm là hợp nhất.']],
    [11, 14, ['Chào buổi trưa, {n}! 🍱 Nghỉ trưa xong mình ôn nhẹ một bài đọc nhé.', 'Trưa rồi {n} ơi, ăn uống đầy đủ rồi học tiếp nha!']],
    [14, 18, ['Chào buổi chiều, {n}! Buổi chiều luyện nghe là vừa đẹp đó 🎧', 'Chiều nay mình chinh phục thêm vài câu khó nhé, {n}!']],
    [18, 23, ['Chào buổi tối, {n}! 🌙 Ôn lại câu sai trước khi nghỉ nhé.', 'Tối rồi, {n} làm một bài kéo thả nhẹ nhàng không?']],
    [23, 29, ['Khuya rồi đó {n} 😴 Học thêm chút thôi rồi ngủ sớm nha.', 'Cú đêm à {n}? Ôn 10 từ rồi đi ngủ, mai nhớ lâu hơn đó!']]
  ];
  function greet() {
    let h = new Date().getHours(); if (h < 5) h += 24;
    return pick(GREET.find(g => h >= g[0] && h < g[1])[2]).replace('{n}', name);
  }
  function build() {
    const s = Store.get(), today = !!s.days[Store.today()], st = Store.streak(), wrong = U.wrongKeys().length;
    const last = s.history[0], total = (DATA.vocab || []).length, known = Object.keys(s.known).length;
    const away = prevVisit ? Math.floor((Date.now() - prevVisit) / 864e5) : -1;
    const L = [];
    L.push({ t: greet() });
    if (away >= 3) L.push({ t: `Lâu quá không gặp! ${away} ngày rồi đó 🥺 Mình bắt đầu lại nhẹ nhàng nhé.`, c: [['Ôn từ vựng', '#/tu-vung']] });
    else if (away === -1) L.push({ t: `Lần đầu gặp nhau! Mình là ${cur.name}, sẽ nhắc bạn học mỗi ngày. Bấm vào mình bất cứ lúc nào nhé 💜`, c: [['Xem lộ trình', '#/lo-trinh']] });
    if (today) L.push({ t: `Hôm nay bạn học rồi, chuỗi 🔥 ${st} ngày. Giỏi lắm!` });
    else if (st > 0) L.push({ t: `Chuỗi 🔥 ${st} ngày sắp đứt! Làm một bài ngắn để giữ chuỗi nhé.`, c: [['Làm 20 câu', '#/lam-bai/trac-nghiem']] });
    if (wrong) L.push({ t: `Bạn còn ${wrong} câu làm sai đang chờ ôn lại. Ôn ngay khi còn nhớ nhé!`, c: [['Ôn câu sai', '#/lam-bai/cau-sai']] });
    if (!last) L.push({ t: 'Bạn chưa làm bài nào. Thử một đề thi thử để biết mình đang ở đâu nhé!', c: [['Đề thi thử', '#/lam-bai/kiem-tra'], ['Ôn tập', '#/on-tap']] });
    else if (last.pct < 50) L.push({ t: `Bài gần nhất "${last.title}" được ${last.pct}%. Không sao, mình xem lại giải thích rồi làm lại nhé 💪`, c: [['Lịch sử', '#/lich-su']] });
    else if (last.pct >= 80) L.push({ t: `Bài gần nhất được ${last.pct}%! Sẵn sàng thử đề thi thử 100 điểm chưa?`, c: [['Đề thi thử', '#/lam-bai/kiem-tra']] });
    if (total) L.push({ t: known >= total ? `Bạn thuộc hết ${total} từ rồi! Quá đỉnh 🎉` : `Bạn đã thuộc ${known}/${total} từ. Thêm 10 từ hôm nay nhé!`, c: [['Học từ mới', '#/tu-vung']] });
    return L;
  }
  function show(i) {
    idx = (i + tips.length) % tips.length;
    const tp = tips[idx];
    el.classList.remove('unread');
    bub.classList.remove('hidden');
    bub.innerHTML = `<button class="m-x" title="Đóng">✕</button><div class="m-name">${esc(cur.name)}</div><div class="m-text"><span class="m-typing"><i></i><i></i><i></i></span></div>`;
    bub.querySelector('.m-x').onclick = hide;
    setTimeout(() => {
      if (bub.classList.contains('hidden')) return;
      bub.querySelector('.m-text').textContent = tp.t;
      if (tp.c) bub.insertAdjacentHTML('beforeend', `<div class="m-chips">${tp.c.map(c => `<a href="${c[1]}">${esc(c[0])}</a>`).join('')}</div>`);
      bub.querySelectorAll('.m-chips a').forEach(a => a.onclick = hide);
    }, 550);
  }
  function hide() { bub.classList.add('hidden'); }
  function anim(c, ms) { el.classList.remove(c); void el.offsetWidth; el.classList.add(c); setTimeout(() => el.classList.remove(c), ms || 1600); }
  function set(id) {
    cur = find(id);
    const b = el.querySelector('.m-bot');
    b.title = cur.name; b.dataset.move = cur.move;
    b.querySelector('.m-body').innerHTML = art(cur);
    if (!bub.classList.contains('hidden')) bub.querySelector('.m-name').textContent = cur.name;
  }
  function init(n, prev) {
    name = n; prevVisit = prev;
    if (el) el.remove();
    el = document.createElement('div'); el.className = 'mascot';
    el.innerHTML = `<div class="m-bubble hidden"></div><button class="m-bot"><span class="m-shadow"></span><span class="m-fly"><span class="m-body"></span></span><span class="m-dot"></span></button>`;
    document.body.appendChild(el);
    bub = el.querySelector('.m-bubble');
    set(Store.pref('mascot'));
    el.querySelector('.m-bot').onclick = () => { anim('hop', 1000); tips = build(); show(idx + 1); };
    ['click', 'keydown', 'scroll', 'mousemove', 'touchstart'].forEach(e => addEventListener(e, () => { last = Date.now(); }, { passive: true }));
    clearInterval(idleT);
    idleT = setInterval(() => { if (Date.now() - last > 120000 && bub.classList.contains('hidden') && !document.body.classList.contains('exam-mode')) { last = Date.now(); el.classList.add('unread'); anim('hop', 1000); }
      else if (Math.random() < .2 && !document.body.classList.contains('exam-mode') && !document.hidden) anim('swoop', 2600); }, 15000);
  }
  function onRoute(r) {
    if (!el) return;
    const slot = r === 'home' && document.getElementById('mascotSlot');
    (slot || document.body).appendChild(el);
    el.classList.toggle('docked', !!slot);
    el.classList.toggle('mini', r !== 'home');
    if (r === 'home' && !greeted) { greeted = true; tips = build(); setTimeout(() => { show(0); anim('wave'); }, 700); }
    else if (r !== 'home') hide();
  }
  function choose(id) { if (!el) return; Store.pref('mascot', id); set(id); anim('hop', 1000); }
  function rename(n) { name = n; }
  return { init, onRoute, choose, rename, LIST, art, current: () => cur && cur.id };
})();
