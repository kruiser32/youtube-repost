// ==UserScript==
// @name         YouTube Samolepky
// @namespace    local.youtube.stickers
// @version      1.1
// @description  Panacek u loga YouTube (jen u tebe v prohlizeci)
// @updateURL    https://raw.githubusercontent.com/kruiser32/youtube-repost/main/youtube-stickers.user.js
// @downloadURL  https://raw.githubusercontent.com/kruiser32/youtube-repost/main/youtube-stickers.user.js
// @match        https://www.youtube.com/*
// @match        https://m.youtube.com/*
// @grant        GM_xmlhttpRequest
// @connect      raw.githubusercontent.com
// ==/UserScript==

(function () {
  'use strict';
  const VERSION = '1.1';
  const UPDATE_URL = 'https://raw.githubusercontent.com/kruiser32/youtube-repost/main/youtube-stickers.user.js';
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const cfg = Object.assign({ active: 'robot', moving: true, image: '', pos: null }, read('samolepkyCfg', {}));
  const save = () => write('samolepkyCfg', cfg);

  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const EASE = 'cubic-bezier(.22,1,.36,1)';
  const SPRING = 'cubic-bezier(.34,1.56,.64,1)';

  function el(tag, text, css, cls) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (css) node.style.cssText = css;
    if (cls) node.className = cls;
    return node;
  }

  // ---- vlastni panacci: hlava + dve nohy, at se daji hybat ----
  const NS = 'http://www.w3.org/2000/svg';
  const shape = (tag, attrs, parent) => {
    const n = document.createElementNS(NS, tag);
    Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v));
    parent.append(n);
    return n;
  };
  const CHARS = [
    { id: 'robot', name: 'Robot Bzučík', color: '#5b8cff', extra: (h) => { shape('line', { x1: 30, y1: 12, x2: 30, y2: 4, stroke: '#9fb6ff', 'stroke-width': 3 }, h); shape('circle', { cx: 30, cy: 4, r: 3.5, fill: '#ff5c8a' }, h); shape('rect', { x: 12, y: 11, width: 36, height: 28, rx: 6, fill: '#c9d6ff' }, h); } },
    { id: 'frog', name: 'Žabák Kvík', color: '#3fae5a', extra: (h) => { shape('circle', { cx: 19, cy: 14, r: 8, fill: '#6fd684' }, h); shape('circle', { cx: 41, cy: 14, r: 8, fill: '#6fd684' }, h); shape('ellipse', { cx: 30, cy: 28, rx: 21, ry: 15, fill: '#6fd684' }, h); } },
    { id: 'ghost', name: 'Duch Fufík', color: '#d9d2ff', extra: (h) => shape('path', { d: 'M11 42 V24 a19 19 0 0 1 38 0 V42 l-6 -5 -7 5 -6 -5 -6 5 -7 -5 z', fill: '#f4f1ff' }, h) },
    { id: 'cat', name: 'Kočka Mňouka', color: '#8b6fd6', extra: (h) => { shape('path', { d: 'M13 26 L14 6 L28 15 Z M47 26 L46 6 L32 15 Z', fill: '#b79cf2' }, h); shape('circle', { cx: 30, cy: 27, r: 18, fill: '#b79cf2' }, h); } },
    { id: 'shroom', name: 'Houbička Toni', color: '#e0a86b', extra: (h) => { shape('rect', { x: 17, y: 22, width: 26, height: 19, rx: 8, fill: '#ffe3c2' }, h); shape('path', { d: 'M8 26 a22 20 0 0 1 44 0 z', fill: '#e5484d' }, h); shape('circle', { cx: 20, cy: 17, r: 3, fill: '#fff' }, h); shape('circle', { cx: 37, cy: 13, r: 4, fill: '#fff' }, h); } },
  ];

  function swing(node, frames, duration, origin) {
    node.style.transformOrigin = origin;
    node.animate(frames, { duration, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' });
  }

  function move(node, frames, duration, origin) {
    node.style.transformBox = 'view-box';
    node.style.transformOrigin = origin;
    node.animate(frames, { duration, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' });
  }

  function figure(id, size, moving) {
    if (id === 'own' && cfg.image.startsWith('data:image/')) {
      const ratio = cfg.ratio || 1;
      const w = ratio > 1 ? size * 1.2 : size * 1.2 * ratio;
      const h = ratio > 1 ? (size * 1.2) / ratio : size * 1.2;
      const box = el('div', '', 'position:relative;margin:0 auto;width:' + w + 'px;height:' + h + 'px;');
      const neck = (cfg.neck || 0.4) * 100;
      const hips = Math.max(neck + 5, (cfg.hips || 0.72) * 100);
      const part = (top, right, bottom, left) => {
        const img = document.createElement('img');
        img.src = cfg.image;
        img.alt = '';
        img.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;clip-path:inset(' + top + '% ' + right + '% ' + bottom + '% ' + left + '%);';
        box.append(img);
        return img;
      };
      const leftLeg = part(hips - 2, 50, 0, 0);
      const rightLeg = part(hips - 2, 0, 0, 50);
      part(neck - 2, 0, 100 - hips, 0);
      const head = part(0, 0, 100 - neck, 0);
      if (moving) {
        swing(head, [{ transform: 'rotate(-9deg)' }, { transform: 'rotate(9deg)' }], 420, '50% ' + neck + '%');
        swing(leftLeg, [{ transform: 'rotate(16deg)' }, { transform: 'rotate(-6deg)' }], 420, '42% ' + hips + '%');
        swing(rightLeg, [{ transform: 'rotate(6deg)' }, { transform: 'rotate(-16deg)' }], 420, '58% ' + hips + '%');
      }
      return box;
    }
    const c = CHARS.find((x) => x.id === id) || CHARS[0];
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 60 66');
    svg.setAttribute('width', size);
    svg.setAttribute('height', size * 1.1);
    svg.style.overflow = 'visible';
    const left = shape('g', {}, svg);
    const right = shape('g', {}, svg);
    [[left, 22], [right, 38]].forEach(([leg, x]) => {
      shape('line', { x1: x, y1: 46, x2: x, y2: 60, stroke: c.color, 'stroke-width': 6, 'stroke-linecap': 'round' }, leg);
      shape('ellipse', { cx: x, cy: 62, rx: 6, ry: 3.5, fill: '#333' }, leg);
    });
    shape('rect', { x: 19, y: 36, width: 22, height: 16, rx: 7, fill: c.color }, svg);
    const head = shape('g', {}, svg);
    c.extra(head);
    [22, 38].forEach((x) => shape('circle', { cx: x, cy: 25, r: 3, fill: '#1b1530' }, head));
    shape('path', { d: 'M24 32 q6 5 12 0', fill: 'none', stroke: '#1b1530', 'stroke-width': 2, 'stroke-linecap': 'round' }, head);
    if (moving) {
      move(head, [{ transform: 'rotate(-11deg)' }, { transform: 'rotate(11deg)' }], 420, '30px 40px');
      move(left, [{ transform: 'rotate(22deg)' }, { transform: 'rotate(-8deg)' }], 420, '22px 46px');
      move(right, [{ transform: 'rotate(8deg)' }, { transform: 'rotate(-22deg)' }], 420, '38px 46px');
    }
    return svg;
  }

  // Samolepka sedi hned vedle loga YouTube; neklika se na ni
  const sticker = el('div', '', 'position:fixed;z-index:999998;pointer-events:none;display:none;', 'menic-ui');
  function draw() {
    sticker.replaceChildren();
    if (cfg.active !== 'none') sticker.append(figure(cfg.active, 40, cfg.moving));
    follow();
  }
  function follow() {
    const logo = [...document.querySelectorAll('ytd-topbar-logo-renderer, ytm-home-logo, c3-icon#home-icon, ytm-logo, .mobile-topbar-logo, a#logo')]
      .map((n) => n.getBoundingClientRect()).find((r) => r.width > 0 && r.bottom > 0 && r.top < 120);
    const show = logo && cfg.active !== 'none' && !document.fullscreenElement;
    sticker.style.display = show ? 'block' : 'none';
    if (show) {
      sticker.style.left = logo.right + 4 + 'px';
      sticker.style.top = Math.max(0, logo.top + logo.height / 2 - 24) + 'px';
    }
  }

  // Jednobarevne pozadi (napr. bile) smaze od okraju
  function removeBackground(d, w, h) {
    for (let i = 3; i < d.length; i += 4) if (d[i] < 250) return; // uz je pruhledne (PNG)
    const bg = [d[0], d[1], d[2]];
    const same = (p) => Math.abs(d[p * 4] - bg[0]) + Math.abs(d[p * 4 + 1] - bg[1]) + Math.abs(d[p * 4 + 2] - bg[2]) < 40;
    const todo = [];
    for (let x = 0; x < w; x++) todo.push(x, (h - 1) * w + x);
    for (let y = 0; y < h; y++) todo.push(y * w, y * w + w - 1);
    while (todo.length) {
      const p = todo.pop();
      if (!d[p * 4 + 3] || !same(p)) continue;
      d[p * 4 + 3] = 0;
      if (p % w) todo.push(p - 1);
      if (p % w < w - 1) todo.push(p + 1);
      if (p >= w) todo.push(p - w);
      if (p < w * (h - 1)) todo.push(p + w);
    }
  }

  // Odrizne prazdne okraje a odhadne krk jako nejuzsi misto mezi hlavou a telem
  function analyse(img) {
    const k = Math.min(1, 200 / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.width * k));
    c.height = Math.max(1, Math.round(img.height * k));
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0, c.width, c.height);
    const data = ctx.getImageData(0, 0, c.width, c.height);
    removeBackground(data.data, c.width, c.height);
    ctx.putImageData(data, 0, 0);
    let x0 = c.width, x1 = -1, y0 = c.height, y1 = -1;
    const rows = new Array(c.height).fill(0);
    for (let y = 0; y < c.height; y++) {
      for (let x = 0; x < c.width; x++) {
        if (data.data[(y * c.width + x) * 4 + 3] < 30) continue;
        rows[y]++;
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      }
    }
    if (x1 < 0) return null;
    const out = document.createElement('canvas');
    out.width = x1 - x0 + 1;
    out.height = y1 - y0 + 1;
    out.getContext('2d').drawImage(c, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
    let neck = 0.45, best = Infinity;
    for (let y = y0 + Math.round(out.height * 0.25); y < y0 + out.height * 0.6; y++) {
      if (rows[y] < best) { best = rows[y]; neck = (y - y0) / out.height; }
    }
    return { image: out.toDataURL('image/png'), ratio: out.width / out.height, neck, hips: Math.max(0.72, neck + 0.12) };
  }

  function upload(file) {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const found = analyse(img);
        if (!found) return notify('V obrázku nic nevidím.');
        Object.assign(cfg, found, { active: 'own' });
        if (!save()) return notify('Obrázek se nevešel do paměti.');
        draw(); listView(); notify('Obrázek přidán ✅ Krk a nohy můžeš doladit.');
      };
      img.onerror = () => notify('Tohle není obrázek.');
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  const uiStyle = el('style', `
    .menic-ui{font-family:sans-serif;box-sizing:border-box}
    .menic-ui *{box-sizing:border-box}
    .menic-btn{border:0;border-radius:20px;padding:10px 14px;font-weight:600;font-size:14px;font-family:sans-serif;color:#fff;background:#333;cursor:pointer;text-decoration:none;display:inline-block}
    @media (prefers-reduced-motion: no-preference){
      .menic-btn{transition:scale .3s ${SPRING},filter .2s,background .3s;animation:menic-pop .5s ${SPRING} backwards}
      .menic-btn:hover{scale:1.06;filter:brightness(1.2)}
      .menic-btn:active{scale:.9}
    }
    @keyframes menic-pop{from{opacity:0;scale:.4}}
  `);

  function leave(node, done) {
    if (calm()) return done();
    node.animate([{ opacity: 1, scale: '1' }, { opacity: 0, scale: '.85', translate: '0 12px' }], { duration: 220, easing: 'ease-in', fill: 'forwards' }).onfinish = done;
  }
  function enter(node) {
    if (!calm()) node.animate([{ opacity: 0, scale: '.85', translate: '0 14px' }, { opacity: 1, scale: '1', translate: '0 0' }], { duration: 340, easing: EASE });
  }
  function stagger(nodes) {
    if (!calm()) [...nodes].forEach((n, i) => n.animate([{ opacity: 0, translate: '0 12px' }, { opacity: 1, translate: '0 0' }], { duration: 300, delay: 40 + i * 40, easing: EASE, fill: 'backwards' }));
  }

  function notify(text) {
    const note = el('div', text, 'position:fixed;top:70px;left:50%;transform:translateX(-50%);z-index:1000001;max-width:90vw;background:#fff;color:#111;border-radius:14px;padding:12px 18px;font-weight:700;font-size:14px;box-shadow:0 8px 30px #0008;', 'menic-ui');
    document.body.append(note);
    enter(note);
    setTimeout(() => leave(note, () => note.remove()), 3000);
  }

  const bar = el('div', '', 'position:fixed;left:12px;bottom:200px;z-index:999999;display:flex;gap:8px;', 'menic-ui');
  const mainBtn = el('button', '⭐', 'background:#7c3aed;', 'menic-btn');
  const gearBtn = el('button', '⚙️', '', 'menic-btn');
  bar.append(mainBtn, gearBtn);
  const panel = el('div', '', 'position:fixed;z-index:999999;width:min(300px,90vw);overflow:auto;background:#212121;color:#fff;border-radius:16px;padding:12px;font-size:14px;display:none;box-shadow:0 10px 40px #000a;', 'menic-ui');

  function placeBar() {
    if (cfg.pos) {
      const x = Math.max(4, Math.min(cfg.pos.x * innerWidth, innerWidth - bar.offsetWidth - 4));
      const y = Math.max(4, Math.min(cfg.pos.y * innerHeight, innerHeight - bar.offsetHeight - 4));
      Object.assign(bar.style, { left: x + 'px', top: y + 'px', bottom: 'auto' });
    } else {
      Object.assign(bar.style, { left: '12px', top: 'auto', bottom: '200px' });
    }
    const r = bar.getBoundingClientRect();
    const top = r.top < innerHeight / 2;
    Object.assign(panel.style, {
      top: top ? r.bottom + 8 + 'px' : 'auto',
      bottom: top ? 'auto' : innerHeight - r.top + 8 + 'px',
      left: Math.max(4, Math.min(r.left, innerWidth - Math.min(300, innerWidth * 0.9) - 4)) + 'px',
      maxHeight: Math.max(160, (top ? innerHeight - r.bottom : r.top) - 16) + 'px',
    });
  }

  function makeDraggable(handle) {
    let start = null;
    let moved = false;
    handle.style.touchAction = 'none';
    handle.addEventListener('pointerdown', (e) => {
      const r = bar.getBoundingClientRect();
      start = { x: e.clientX, y: e.clientY, left: r.left, top: r.top };
      moved = false;
      handle.setPointerCapture(e.pointerId);
    });
    handle.addEventListener('pointermove', (e) => {
      if (!start) return;
      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      if (!moved && Math.hypot(dx, dy) < 8) return;
      moved = true;
      cfg.pos = { x: (start.left + dx) / innerWidth, y: (start.top + dy) / innerHeight };
      placeBar();
    });
    const end = () => { if (start && moved) save(); start = null; };
    handle.addEventListener('pointerup', end);
    handle.addEventListener('pointercancel', end);
    handle.addEventListener('click', (e) => { if (moved) { e.stopImmediatePropagation(); moved = false; } }, true);
  }

  let view = '';
  function show(name, build) {
    if (view === name) {
      view = '';
      return leave(panel, () => { panel.style.display = 'none'; panel.getAnimations().forEach((a) => a.cancel()); });
    }
    view = name;
    panel.getAnimations().forEach((a) => a.cancel());
    build();
    panel.style.display = 'block';
    placeBar();
    enter(panel);
    stagger(panel.children);
  }

  const title = (text) => el('div', text, 'font-weight:700;margin-bottom:10px;');
  const wide = 'width:100%;margin-bottom:8px;text-align:left;';

  function listView() {
    const toggle = el('button', cfg.moving ? '⏸️ Zastavit animaci' : '▶️ Spustit animaci', wide + 'background:#c00;text-align:center;', 'menic-btn');
    toggle.onclick = () => { cfg.moving = !cfg.moving; save(); draw(); listView(); };
    const grid = el('div', '', 'display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:8px;');
    const items = CHARS.concat(cfg.image ? [{ id: 'own', name: 'Můj obrázek' }] : []);
    items.forEach((c) => {
      const b = el('button', '', 'border-radius:14px;padding:8px 4px;text-align:center;' + (cfg.active === c.id ? 'background:#7c3aed;' : ''), 'menic-btn');
      b.append(figure(c.id, 44, cfg.moving), el('div', c.name, 'font-size:11px;margin-top:4px;'));
      b.onclick = () => { cfg.active = c.id; save(); draw(); listView(); };
      grid.append(b);
    });
    const none = el('button', 'Bez samolepky', wide + 'text-align:center;', 'menic-btn');
    none.onclick = () => { cfg.active = 'none'; save(); draw(); listView(); };
    const file = el('input', '', 'display:none;');
    file.type = 'file';
    file.accept = 'image/png,image/*';
    file.onchange = () => { if (file.files[0]) upload(file.files[0]); };
    const own = el('button', '＋ Vlastní obrázek', wide + 'text-align:center;', 'menic-btn');
    own.onclick = () => file.click();
    const slider = (label, key, min, max) => {
      const wrap = el('label', label, 'display:block;margin-bottom:8px;');
      const range = el('input', '', 'width:100%;');
      range.type = 'range';
      range.min = min;
      range.max = max;
      range.value = Math.round((cfg[key] || 0.5) * 100);
      range.oninput = () => { cfg[key] = range.value / 100; save(); draw(); };
      wrap.append(range);
      return wrap;
    };
    const tune = cfg.active === 'own' ? [slider('Kde končí hlava', 'neck', 15, 70), slider('Kde začínají nohy', 'hips', 40, 92)] : [];
    panel.replaceChildren(title('Samolepky'), toggle, grid, ...tune, none, own, file);
  }

  const newer = (a, b) => a.localeCompare(b, undefined, { numeric: true }) > 0;

  async function checkUpdate(manual) {
    let latest;
    try {
      const text = await new Promise((okay, fail) => {
        const url = UPDATE_URL + '?t=' + Date.now();
        if (typeof GM_xmlhttpRequest === 'function') {
          GM_xmlhttpRequest({ method: 'GET', url, timeout: 10000, onerror: fail, ontimeout: fail, onload: (r) => (r.status < 300 ? okay(r.responseText) : fail(r.status)) });
        } else {
          fetch(url).then((r) => (r.ok ? r.text().then(okay) : fail(r.status)), fail);
        }
      });
      latest = (text.match(/@version\s+([\d.]+)/) || [])[1];
    } catch (e) {
      if (manual) notify('Aktualizace se nepodařilo zkontrolovat.');
      return;
    }
    if (!latest || !newer(latest, VERSION)) {
      if (manual) notify('Máš nejnovější verzi ' + VERSION + ' ✅');
      return;
    }
    if (!manual && read('samolepkySkip', '') === latest) return;
    if (document.getElementById('samolepky-update')) return;
    const box = el('div', '', 'position:fixed;top:70px;left:50%;transform:translateX(-50%);z-index:1000002;width:min(300px,90vw);background:#212121;color:#fff;border-radius:16px;padding:16px;font-weight:600;font-size:15px;text-align:center;box-shadow:0 8px 30px #000a;', 'menic-ui');
    box.id = 'samolepky-update';
    const yes = el('a', 'Ano', 'background:#c00;margin:0 6px;', 'menic-btn');
    yes.href = UPDATE_URL;
    yes.target = '_blank';
    yes.rel = 'noopener';
    const no = el('button', 'Ne', 'margin:0 6px;', 'menic-btn');
    yes.onclick = () => leave(box, () => box.remove());
    no.onclick = () => { write('samolepkySkip', latest); leave(box, () => box.remove()); };
    box.append(el('div', 'Samolepky: nová verze ' + latest + '. Aktualizovat?', 'margin-bottom:12px;'), yes, no);
    document.body.append(box);
    enter(box);
  }

  function settingsView() {
    const check = el('button', 'Updates', 'background:#c00;', 'menic-btn');
    check.onclick = () => checkUpdate(true);
    const reset = el('button', 'Vrátit ikony dolů', '', 'menic-btn');
    reset.onclick = () => { cfg.pos = null; save(); placeBar(); };
    panel.replaceChildren(title('Settings'), el('div', 'Your version: ' + VERSION, 'margin-bottom:10px;'), check,
      el('div', 'Ikony přesuneš tak, že je podržíš a potáhneš.', 'margin:10px 0;opacity:.8;'), reset);
  }

  mainBtn.onclick = () => show('list', listView);
  gearBtn.onclick = () => show('settings', settingsView);
  makeDraggable(mainBtn);
  makeDraggable(gearBtn);
  document.head.append(uiStyle);
  document.body.append(sticker, bar, panel);
  draw();
  placeBar();
  addEventListener('resize', () => { placeBar(); follow(); });
  addEventListener('scroll', follow, { passive: true });
  setInterval(follow, 500);
  checkUpdate(false);
})();
