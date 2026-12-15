// ==UserScript==
// @name         YouTube Tmave barvy
// @namespace    local.youtube.colors
// @version      1.0
// @description  Vlastni barevny motiv YouTube (jen u tebe v prohlizeci)
// @updateURL    https://raw.githubusercontent.com/kruiser32/youtube-repost/main/youtube-colors.user.js
// @downloadURL  https://raw.githubusercontent.com/kruiser32/youtube-repost/main/youtube-colors.user.js
// @match        https://www.youtube.com/*
// @match        https://m.youtube.com/*
// @grant        GM_xmlhttpRequest
// @connect      raw.githubusercontent.com
// ==/UserScript==

(function () {
  'use strict';
  const VERSION = '1.0';
  const UPDATE_URL = 'https://raw.githubusercontent.com/kruiser32/youtube-repost/main/youtube-colors.user.js';
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const cfg = Object.assign({ active: 'default', custom: [], pos: null }, read('barvyCfg', {}));
  const save = () => write('barvyCfg', cfg);

  const THEMES = [
    { id: 'default', name: 'Výchozí' },
    { id: 'night', name: 'Půlnoc', bg: '#0b1020', card: '#161d38', text: '#e8ecff', accent: '#5b8cff' },
    { id: 'purple', name: 'Fialová', bg: '#150a24', card: '#251340', text: '#f3e9ff', accent: '#b388ff' },
    { id: 'pink', name: 'Růžová', bg: '#240a18', card: '#401330', text: '#ffe9f4', accent: '#ff5c9a' },
    { id: 'forest', name: 'Les', bg: '#08180f', card: '#10301c', text: '#e6ffee', accent: '#3fd37a' },
    { id: 'fire', name: 'Oheň', bg: '#1c0b05', card: '#3a1a0a', text: '#fff0e6', accent: '#ff8a3d' },
  ];
  const themes = () => THEMES.concat(cfg.custom);
  const hex = (c) => /^#[0-9a-f]{6}$/i.test(c || '');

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

  // Prepise barvy YouTube (promenne + hlavni plochy). Nektere casti stranky se mohou lisit.
  const pageStyle = el('style');
  function apply() {
    const th = themes().find((x) => x.id === cfg.active);
    if (!th || !hex(th.bg)) { pageStyle.textContent = ''; return; }
    const v = (n, c) => '--' + n + ':' + c + ' !important;';
    pageStyle.textContent = ':root,html,html[dark],html[system-icons]{' +
      ['yt-spec-base-background', 'yt-spec-general-background-a', 'yt-spec-general-background-b', 'yt-spec-general-background-c', 'yt-spec-brand-background-solid', 'yt-spec-additive-background'].map((n) => v(n, th.bg)).join('') +
      ['yt-spec-raised-background', 'yt-spec-menu-background', 'yt-spec-badge-chip-background', 'yt-spec-button-chip-background', 'yt-spec-10-percent-layer'].map((n) => v(n, th.card)).join('') +
      ['yt-spec-text-primary', 'yt-spec-text-secondary', 'yt-spec-icon-active-other', 'yt-spec-static-brand-white'].map((n) => v(n, th.text)).join('') +
      ['yt-spec-call-to-action', 'yt-spec-themed-blue', 'yt-spec-brand-button-background', 'yt-spec-wordmark-text'].map((n) => v(n, th.accent)).join('') +
      '}' +
      'html,body,ytd-app,ytm-app,#background,ytd-masthead,#masthead-container,ytm-mobile-topbar-renderer,ytm-pivot-bar-renderer,ytd-mini-guide-renderer,tp-yt-app-drawer,#guide-content{background:' + th.bg + ' !important;}' +
      'ytd-rich-grid-media,ytm-rich-item-renderer,ytd-playlist-panel-renderer,ytd-comments{--yt-spec-text-primary:' + th.text + ';}' +
      'a#endpoint:hover,ytd-guide-entry-renderer[active]{background:' + th.card + ' !important;}' +
      'yt-formatted-string,#video-title,span.yt-core-attributed-string,.media-item-headline{color:' + th.text + ' !important;}' +
      '#progress.ytd-thumbnail-overlay-resume-playback-renderer,.ytp-play-progress,.ytp-swatch-background-color,.YtProgressBarLineProgressBarPlayed{background:' + th.accent + ' !important;}';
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

  const bar = el('div', '', 'position:fixed;left:12px;bottom:260px;z-index:999999;display:flex;gap:8px;', 'menic-ui');
  const mainBtn = el('button', '🎨', 'background:#7c3aed;', 'menic-btn');
  const gearBtn = el('button', '⚙️', '', 'menic-btn');
  bar.append(mainBtn, gearBtn);
  const panel = el('div', '', 'position:fixed;z-index:999999;width:min(300px,90vw);overflow:auto;background:#212121;color:#fff;border-radius:16px;padding:12px;font-size:14px;display:none;box-shadow:0 10px 40px #000a;', 'menic-ui');

  function placeBar() {
    if (cfg.pos) {
      const x = Math.max(4, Math.min(cfg.pos.x * innerWidth, innerWidth - bar.offsetWidth - 4));
      const y = Math.max(4, Math.min(cfg.pos.y * innerHeight, innerHeight - bar.offsetHeight - 4));
      Object.assign(bar.style, { left: x + 'px', top: y + 'px', bottom: 'auto' });
    } else {
      Object.assign(bar.style, { left: '12px', top: 'auto', bottom: '260px' });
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
    panel.replaceChildren(title('Tmavé barvy'));
    themes().forEach((th) => {
      const row = el('div', '', 'display:flex;gap:6px;align-items:flex-start;');
      
      const b = el('button', (cfg.active === th.id ? '✅ ' : '') + th.name, wide + (cfg.active === th.id ? 'background:#7c3aed;' : ''), 'menic-btn');
      if (hex(th.bg)) { b.style.background = th.card; b.style.color = th.text; b.style.border = '2px solid ' + th.accent; }
      b.onclick = () => { cfg.active = th.id; save(); apply(); listView(); notify(th.name + ' ✅'); };
      row.append(b);
      if (cfg.custom.includes(th)) {
        const del = el('button', '✕', '', 'menic-btn');
        del.setAttribute('aria-label', 'Smazat');
        del.onclick = () => leave(row, () => { cfg.custom = cfg.custom.filter((x) => x !== th); if (cfg.active === th.id) cfg.active = 'default'; save(); apply(); listView(); });
        row.append(del);
      }
      panel.append(row);
    });
    const plus = el('button', '＋ Vlastní barvy', wide + 'background:#c00;text-align:center;', 'menic-btn');
    plus.onclick = () => { addView(); stagger(panel.children); };
    panel.append(plus);
  }

  function addView() {
    const inp = 'width:100%;margin:2px 0 8px;padding:8px;border-radius:8px;border:0;background:#fff;color:#111;font-size:14px;';
    const name = el('input', '', inp); name.placeholder = 'např. Moje téma'; name.maxLength = 24;
    const pick = (label, value) => { const w = el('label', label, 'display:block;'); const i = el('input', '', inp + 'height:40px;'); i.type = 'color'; i.value = value; w.append(i); return [w, i]; };
    const [wb, bg] = pick('Pozadí', '#101820');
    const [wc, card] = pick('Karty a nabídky', '#1c2a38');
    const [wt, text] = pick('Text', '#f0f6ff');
    const [wa, accent] = pick('Zvýraznění', '#ff5c8a');
    const prev = el('div', 'Takhle to bude vypadat', 'padding:14px;border-radius:12px;margin:4px 0 10px;font-weight:700;');
    const refresh = () => { prev.style.background = bg.value; prev.style.color = text.value; prev.style.border = '3px solid ' + accent.value; };
    [bg, card, text, accent].forEach((n) => n.addEventListener('input', refresh)); refresh();
    const ok = el('button', 'Uložit', 'background:#c00;margin-right:8px;', 'menic-btn');
    ok.onclick = () => {
      const th = { id: 'c' + Date.now(), name: name.value.trim() || 'Moje téma', bg: bg.value, card: card.value, text: text.value, accent: accent.value };
      cfg.custom.push(th); cfg.active = th.id; save(); apply(); listView(); stagger(panel.children);
    };
    const back = el('button', 'Zpět', '', 'menic-btn');
    back.onclick = () => { listView(); stagger(panel.children); };
    panel.replaceChildren(title('＋ Vlastní barvy'), (() => { const w = el('label', 'Název'); w.append(name); return w; })(), wb, wc, wt, wa, prev, ok, back);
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
    if (!manual && read('barvySkip', '') === latest) return;
    if (document.getElementById('barvy-update')) return;
    const box = el('div', '', 'position:fixed;top:70px;left:50%;transform:translateX(-50%);z-index:1000002;width:min(300px,90vw);background:#212121;color:#fff;border-radius:16px;padding:16px;font-weight:600;font-size:15px;text-align:center;box-shadow:0 8px 30px #000a;', 'menic-ui');
    box.id = 'barvy-update';
    const yes = el('a', 'Ano', 'background:#c00;margin:0 6px;', 'menic-btn');
    yes.href = UPDATE_URL;
    yes.target = '_blank';
    yes.rel = 'noopener';
    const no = el('button', 'Ne', 'margin:0 6px;', 'menic-btn');
    yes.onclick = () => leave(box, () => box.remove());
    no.onclick = () => { write('barvySkip', latest); leave(box, () => box.remove()); };
    box.append(el('div', 'Tmavé barvy: nová verze ' + latest + '. Aktualizovat?', 'margin-bottom:12px;'), yes, no);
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
