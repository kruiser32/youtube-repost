// ==UserScript==
// @name         YouTube Menic textu
// @namespace    local.youtube.text
// @version      1.0
// @description  Zmeni pismo na YouTube (jen u tebe v prohlizeci)
// @updateURL    https://raw.githubusercontent.com/kruiser32/youtube-repost/main/youtube-text.user.js
// @downloadURL  https://raw.githubusercontent.com/kruiser32/youtube-repost/main/youtube-text.user.js
// @match        https://www.youtube.com/*
// @match        https://m.youtube.com/*
// @grant        GM_xmlhttpRequest
// @connect      raw.githubusercontent.com
// ==/UserScript==

(function () {
  'use strict';
  const VERSION = '1.0';
  const UPDATE_URL = 'https://raw.githubusercontent.com/kruiser32/youtube-repost/main/youtube-text.user.js';
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* bez ulozeni */ } };
  const cfg = Object.assign({ active: 'normal', custom: [], pos: null }, read('menicCfg', {}));
  const save = () => write('menicCfg', cfg);

  const BASIC = [
    { id: 'normal', name: 'Normální text', font: '' },
    { id: 'minecraft', name: 'Minecraft text', font: 'Pixelify Sans' },
    { id: 'girl', name: 'Girl text', font: 'Pacifico', color: '#ff6fb5' },
    { id: 'anime', name: 'Anime text', font: 'M PLUS Rounded 1c', bold: true },
    { id: 'manga', name: 'Manga text', font: 'Bangers' },
  ];
  const FONTS = ['Press Start 2P', 'Caveat', 'Lobster', 'Patrick Hand', 'Indie Flower', 'Dancing Script'].concat(BASIC.map((s) => s.font).filter(Boolean));
  const styles = () => BASIC.concat(cfg.custom);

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

  const loaded = {};
  function loadFont(font) {
    if (!font || loaded[font] || !FONTS.includes(font)) return;
    loaded[font] = true;
    const link = el('link');
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=' + encodeURIComponent(font).replace(/%20/g, '+') + '&display=swap';
    link.onerror = () => { loaded[font] = false; notify('Písmo se nepodařilo načíst.'); };
    document.head.append(link);
  }
  const family = (s) => (FONTS.includes(s.font) ? '"' + s.font + '", sans-serif' : '');
  const color = (s) => (/^#[0-9a-f]{6}$/i.test(s.color || '') ? s.color : '');

  // Pravidlo pro cely YouTube (nase vlastni okna vynecha)
  const pageStyle = el('style');
  function apply() {
    const s = styles().find((x) => x.id === cfg.active) || BASIC[0];
    loadFont(s.font);
    let rules = '';
    if (family(s)) rules += 'font-family:' + family(s) + ' !important;';
    if (color(s)) rules += 'color:' + color(s) + ' !important;';
    if (s.bold) rules += 'font-weight:700 !important;';
    if (s.italic) rules += 'font-style:italic !important;';
    pageStyle.textContent = rules ? 'body *:not(svg):not(svg *):not(.menic-ui):not(.menic-ui *){' + rules + '}' : '';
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

  const bar = el('div', '', 'position:fixed;left:12px;bottom:140px;z-index:999999;display:flex;gap:8px;', 'menic-ui');
  const mainBtn = el('button', 'Aa', 'background:#7c3aed;', 'menic-btn');
  const gearBtn = el('button', '⚙️', '', 'menic-btn');
  bar.append(mainBtn, gearBtn);
  const panel = el('div', '', 'position:fixed;z-index:999999;width:min(300px,90vw);overflow:auto;background:#212121;color:#fff;border-radius:16px;padding:12px;font-size:14px;display:none;box-shadow:0 10px 40px #000a;', 'menic-ui');

  function placeBar() {
    if (cfg.pos) {
      const x = Math.max(4, Math.min(cfg.pos.x * innerWidth, innerWidth - bar.offsetWidth - 4));
      const y = Math.max(4, Math.min(cfg.pos.y * innerHeight, innerHeight - bar.offsetHeight - 4));
      Object.assign(bar.style, { left: x + 'px', top: y + 'px', bottom: 'auto' });
    } else {
      Object.assign(bar.style, { left: '12px', top: 'auto', bottom: '140px' });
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
    panel.replaceChildren(title('Měnič textu'));
    styles().forEach((s) => {
      loadFont(s.font);
      const row = el('div', '', 'display:flex;gap:6px;align-items:flex-start;');
      const b = el('button', (cfg.active === s.id ? '✅ ' : '') + s.name, wide + (cfg.active === s.id ? 'background:#7c3aed;' : ''), 'menic-btn');
      if (family(s)) b.style.fontFamily = family(s);
      if (color(s)) b.style.color = color(s);
      if (s.italic) b.style.fontStyle = 'italic';
      b.onclick = () => { cfg.active = s.id; save(); apply(); listView(); notify(s.name + ' ✅'); };
      row.append(b);
      if (cfg.custom.includes(s)) {
        const del = el('button', '✕', '', 'menic-btn');
        del.setAttribute('aria-label', 'Smazat');
        del.onclick = () => leave(row, () => {
          cfg.custom = cfg.custom.filter((x) => x !== s);
          if (cfg.active === s.id) cfg.active = 'normal';
          save(); apply(); listView();
        });
        row.append(del);
      }
      panel.append(row);
    });
    const plus = el('button', '＋ Vlastní styl', wide + 'background:#c00;text-align:center;', 'menic-btn');
    plus.onclick = () => { addView(); stagger(panel.children); };
    panel.append(plus);
  }

  function addView() {
    const input = 'width:100%;margin:2px 0 8px;padding:8px;border-radius:8px;border:0;background:#fff;color:#111;font-size:14px;';
    const field = (label, node) => { const w = el('label', label, 'display:block;'); w.append(node); return w; };
    const name = el('input', '', input);
    name.placeholder = 'např. Můj styl';
    name.maxLength = 24;
    const font = el('select', '', input);
    FONTS.forEach((f) => { const o = el('option', f); o.value = f; font.append(o); });
    const col = el('input', '', input + 'height:40px;');
    col.type = 'color';
    col.value = '#8be9ff';
    const useCol = el('input'); useCol.type = 'checkbox';
    const bold = el('input'); bold.type = 'checkbox';
    const italic = el('input'); italic.type = 'checkbox';
    const check = (node, text) => { const w = el('label', '', 'display:flex;gap:8px;margin-bottom:8px;'); w.append(node, el('span', text)); return w; };
    const preview = el('div', 'Ahoj! Příliš žluťoučký kůň', 'padding:12px;margin:4px 0 10px;background:#333;border-radius:10px;font-size:18px;transition:color .3s;');
    const refresh = () => {
      loadFont(font.value);
      preview.style.fontFamily = '"' + font.value + '", sans-serif';
      preview.style.color = useCol.checked ? col.value : '#fff';
      preview.style.fontWeight = bold.checked ? '700' : '400';
      preview.style.fontStyle = italic.checked ? 'italic' : 'normal';
    };
    [font, col, useCol, bold, italic].forEach((n) => n.addEventListener('input', refresh));
    const ok = el('button', 'Uložit styl', 'background:#c00;margin-right:8px;', 'menic-btn');
    ok.onclick = () => {
      const s = { id: 'c' + Date.now(), name: name.value.trim() || 'Můj styl', font: font.value, color: useCol.checked ? col.value : '', bold: bold.checked, italic: italic.checked };
      cfg.custom.push(s);
      cfg.active = s.id;
      save(); apply(); listView(); stagger(panel.children);
    };
    const back = el('button', 'Zpět', '', 'menic-btn');
    back.onclick = () => { listView(); stagger(panel.children); };
    panel.replaceChildren(title('＋ Vlastní styl'), field('Název', name), field('Písmo', font), check(useCol, 'Vlastní barva'), col, check(bold, 'Tučné'), check(italic, 'Kurzíva'), preview, ok, back);
    refresh();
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
    if (!manual && read('menicSkip', '') === latest) return;
    if (document.getElementById('menic-update')) return;
    const box = el('div', '', 'position:fixed;top:70px;left:50%;transform:translateX(-50%);z-index:1000002;width:min(300px,90vw);background:#212121;color:#fff;border-radius:16px;padding:16px;font-weight:600;font-size:15px;text-align:center;box-shadow:0 8px 30px #000a;', 'menic-ui');
    box.id = 'menic-update';
    const yes = el('a', 'Ano', 'background:#c00;margin:0 6px;', 'menic-btn');
    yes.href = UPDATE_URL;
    yes.target = '_blank';
    yes.rel = 'noopener';
    const no = el('button', 'Ne', 'margin:0 6px;', 'menic-btn');
    yes.onclick = () => leave(box, () => box.remove());
    no.onclick = () => { write('menicSkip', latest); leave(box, () => box.remove()); };
    box.append(el('div', 'Měnič textu: nová verze ' + latest + '. Aktualizovat?', 'margin-bottom:12px;'), yes, no);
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
  document.head.append(uiStyle, pageStyle);
  document.body.append(bar, panel);
  apply();
  placeBar();
  addEventListener('resize', placeBar);
  checkUpdate(false);
})();
