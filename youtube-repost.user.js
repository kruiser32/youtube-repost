// ==UserScript==
// @name         YouTube Repost (osobni seznam)
// @namespace    local.youtube.repost
// @version      1.7
// @description  Repost s animaci, profilovkou a volitelne skupinou kamaradu
// @updateURL    https://raw.githubusercontent.com/kruiser32/youtube-repost/main/youtube-repost.user.js
// @downloadURL  https://raw.githubusercontent.com/kruiser32/youtube-repost/main/youtube-repost.user.js
// @match        https://www.youtube.com/*
// @match        https://m.youtube.com/*
// @grant        GM_xmlhttpRequest
// @connect      firebasedatabase.app
// @connect      firebaseio.com
// @connect      raw.githubusercontent.com
// ==/UserScript==

(function () {
  'use strict';
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const load = () => read('myReposts', []);
  const cfg = Object.assign({ id: 'u' + Math.random().toString(36).slice(2, 12), name: '', handle: '', group: '', avatar: '', seen: {} }, read('repostCfg', {}));
  const saveCfg = () => write('repostCfg', cfg);
  saveCfg();
  let friends = {}; // { videoId: { userId: repost } }

  const GROUP = /^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)?\.(firebasedatabase\.app|firebaseio\.com)\/groups\/[A-Za-z0-9_-]{16,}$/;

  function request(method, url, body) {
    const data = body === undefined ? undefined : JSON.stringify(body);
    if (typeof GM_xmlhttpRequest === 'function') {
      return new Promise((ok, fail) => GM_xmlhttpRequest({
        method, url, data, onerror: fail, ontimeout: fail, timeout: 10000,
        onload: (r) => { if (r.status >= 300) return fail(r.status); try { ok(JSON.parse(r.responseText)); } catch (e) { fail(e); } },
      }));
    }
    return fetch(url, { method, body: data }).then((r) => { if (!r.ok) throw r.status; return r.json(); });
  }

  function videoId() {
    const shorts = location.pathname.match(/^\/shorts\/([\w-]+)/);
    if (shorts) return shorts[1];
    return location.pathname === '/watch' ? new URLSearchParams(location.search).get('v') : null;
  }

  function videoAuthor() {
    const a = [...document.querySelectorAll('ytd-watch-metadata a[href^="/@"], ytm-slim-owner-renderer a[href^="/@"], ytd-reel-video-renderer a[href^="/@"], a[href^="/@"]')]
      .find((x) => x.getClientRects().length);
    return a ? a.getAttribute('href').split('/')[1].toLowerCase() : '';
  }

  function el(tag, text, css) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (css) node.style.cssText = css;
    if (tag === 'button' || (tag === 'a' && css && css.includes('border-radius:20px'))) node.className = 'yr-btn';
    return node;
  }

  // ---- animace (vypnou se, kdyz ma zarizeni omezeny pohyb) ----
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const EASE = 'cubic-bezier(.22,1,.36,1)';
  const SPRING = 'cubic-bezier(.34,1.56,.64,1)';
  const style = el('style', `
    @media (prefers-reduced-motion: no-preference) {
      .yr-btn{transition:scale .3s ${SPRING},filter .2s,box-shadow .3s;animation:yr-pop .5s ${SPRING} backwards}
      .yr-btn:hover{scale:1.08;filter:brightness(1.15);box-shadow:0 6px 20px #0007}
      .yr-btn:active{scale:.9}
      .yr-panel{animation:yr-open .35s ${EASE} backwards}
      .yr-who{animation:yr-left .45s ${SPRING} backwards}
      .yr-row{transition:translate .25s ${EASE},opacity .2s}
      .yr-row:hover{translate:4px 0}
      .yr-panel input{transition:box-shadow .25s,scale .25s ${EASE}}
      .yr-panel input:focus{box-shadow:0 0 0 3px #c00;scale:1.02}
      .yr-panel details[open]>:not(summary){animation:yr-up .35s ${EASE} backwards}
    }
    @keyframes yr-pop{from{opacity:0;scale:.4}}
    @keyframes yr-open{from{opacity:0;scale:.85;translate:0 14px}}
    @keyframes yr-left{from{opacity:0;translate:-40px 0}}
    @keyframes yr-up{from{opacity:0;translate:0 10px}}
  `);

  // Plynule zmizeni prvku
  function leave(node, done) {
    if (calm()) return done();
    node.animate([{ opacity: 1, scale: '1', translate: '0 0' }, { opacity: 0, scale: '.85', translate: '0 12px' }], { duration: 220, easing: 'ease-in', fill: 'forwards' }).onfinish = done;
  }

  let panelOpen = false;
  function setPanel(open) {
    panelOpen = open;
    panel.getAnimations().forEach((a) => a.cancel());
    if (!open) return leave(panel, () => { panel.style.display = 'none'; panel.getAnimations().forEach((a) => a.cancel()); });
    panel.style.display = 'block';
    if (calm()) return;
    panel.animate([{ opacity: 0, scale: '.85', translate: '0 14px' }, { opacity: 1, scale: '1', translate: '0 0' }], { duration: 320, easing: EASE });
    [...panel.children].forEach((c, i) => c.animate([{ opacity: 0, translate: '0 12px' }, { opacity: 1, translate: '0 0' }], { duration: 300, delay: 60 + i * 40, easing: EASE, fill: 'backwards' }));
  }

  function avatar(person, size) {
    const base = 'width:' + size + 'px;height:' + size + 'px;border-radius:50%;flex:none;border:2px solid #fff;box-sizing:border-box;';
    if (/^https:\/\/yt3\.(ggpht|googleusercontent)\.com\//.test(person.avatar || '')) {
      const img = el('img', '', base);
      img.src = person.avatar;
      return img;
    }
    return el('span', (person.name || 'Ty').slice(0, 1).toUpperCase(), base + 'display:inline-flex;align-items:center;justify-content:center;background:#7c3aed;color:#fff;font:700 ' + size / 2.2 + 'px sans-serif;');
  }

  const me = () => ({ name: cfg.name || 'Ty', avatar: cfg.avatar });
  const btnCss = 'border:0;border-radius:20px;padding:10px 14px;font:600 14px sans-serif;cursor:pointer;color:#fff;';
  const bar = el('div', '', 'position:fixed;right:12px;bottom:80px;z-index:999999;display:flex;gap:8px;');
  const repostBtn = el('button', '🔁 Repost', btnCss + 'background:#c00;');
  const listBtn = el('button', '📋', btnCss + 'background:#333;');
  const panel = el('div', '', 'position:fixed;right:12px;bottom:135px;z-index:999999;width:min(320px,90vw);max-height:55vh;overflow:auto;background:#212121;color:#fff;border-radius:12px;padding:12px;font:14px sans-serif;display:none;');
  const who = el('div', '', 'position:fixed;left:12px;bottom:80px;z-index:999998;max-width:60vw;display:none;align-items:center;gap:6px;background:#212121ee;color:#fff;border-radius:99px;padding:5px 12px 5px 6px;font:600 13px sans-serif;');
  const VERSION = '1.7';
  const UPDATE_URL = 'https://raw.githubusercontent.com/kruiser32/youtube-repost/main/youtube-repost.user.js';
  const newer = (a, b) => a.localeCompare(b, undefined, { numeric: true }) > 0;

  // Zepta se Ano/Ne. Po "Ano" otevre novou verzi a Tampermonkey nabidne instalaci.
  async function checkUpdate(manual) {
    let latest;
    try {
      const text = await new Promise((ok, fail) => {
        const url = UPDATE_URL + '?t=' + Date.now();
        if (typeof GM_xmlhttpRequest === 'function') {
          GM_xmlhttpRequest({ method: 'GET', url, timeout: 10000, onerror: fail, ontimeout: fail, onload: (r) => (r.status < 300 ? ok(r.responseText) : fail(r.status)) });
        } else {
          fetch(url).then((r) => (r.ok ? r.text().then(ok) : fail(r.status)), fail);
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
    if (!manual && read('repostSkip', '') === latest) return;
    if (document.getElementById('repost-update')) return;
    const box = el('div', '', 'position:fixed;top:70px;left:50%;transform:translateX(-50%);z-index:1000002;width:min(300px,90vw);background:#212121;color:#fff;border-radius:16px;padding:16px;font:600 15px sans-serif;text-align:center;box-shadow:0 8px 30px #000a;');
    box.id = 'repost-update';
    const yes = el('a', 'Ano', btnCss + 'background:#c00;display:inline-block;text-decoration:none;margin:0 6px;');
    yes.href = UPDATE_URL;
    yes.target = '_blank';
    yes.rel = 'noopener';
    const no = el('button', 'Ne', btnCss + 'background:#444;margin:0 6px;');
    yes.onclick = () => leave(box, () => box.remove());
    no.onclick = () => { write('repostSkip', latest); leave(box, () => box.remove()); };
    box.append(el('div', 'Je nová verze ' + latest + '. Aktualizovat?', 'margin-bottom:12px;'), yes, no);
    document.body.append(box);
    if (!calm()) box.animate([{ opacity: 0, scale: '.6', translate: '0 -30px' }, { opacity: 1, scale: '1', translate: '0 0' }], { duration: 500, easing: SPRING });
  }

  const gearBtn = el('button', '⚙️', btnCss + 'background:#333;');
  bar.append(repostBtn, listBtn, gearBtn);
  gearBtn.onclick = () => {
    const check = el('button', 'Updates', btnCss + 'background:#c00;');
    check.onclick = () => checkUpdate(true);
    const reset = el('button', 'Vrátit ikony dolů', btnCss + 'background:#444;');
    reset.onclick = () => {
      const from = bar.getBoundingClientRect();
      delete cfg.pos;
      saveCfg();
      placeBar();
      const to = bar.getBoundingClientRect();
      if (!calm()) bar.animate([{ translate: from.left - to.left + 'px ' + (from.top - to.top) + 'px' }, { translate: '0 0' }], { duration: 500, easing: EASE });
    };
    const open = panel.dataset.view !== 'settings' || !panelOpen;
    panel.replaceChildren(el('div', 'Settings', 'font-weight:700;margin-bottom:8px;'), el('div', 'Your version: ' + VERSION, 'margin-bottom:10px;'), check,
      el('div', 'Ikony přesuneš tak, že podržíš ⚙️ a potáhneš.', 'margin:10px 0;opacity:.8;'), reset);
    panel.dataset.view = 'settings';
    setPanel(open);
    placeBar();
  };
  makeDraggable(gearBtn);

  // Ikony se daji pretahnout kamkoli: podrz ozubene kolo a tahni
  function placeBar() {
    if (cfg.pos) {
      const x = Math.max(4, Math.min(cfg.pos.x * innerWidth, innerWidth - bar.offsetWidth - 4));
      const y = Math.max(4, Math.min(cfg.pos.y * innerHeight, innerHeight - bar.offsetHeight - 4));
      Object.assign(bar.style, { left: x + 'px', top: y + 'px', right: 'auto', bottom: 'auto' });
    } else {
      Object.assign(bar.style, { left: 'auto', top: 'auto', right: '12px', bottom: '80px' });
    }
    // Okno se otevre pod ikonami, kdyz jsou nahore, jinak nad nimi
    const r = bar.getBoundingClientRect();
    const top = r.top < innerHeight / 2;
    Object.assign(panel.style, {
      top: top ? r.bottom + 8 + 'px' : 'auto',
      bottom: top ? 'auto' : innerHeight - r.top + 8 + 'px',
      right: 'auto',
      left: Math.max(4, Math.min(r.right - panel.offsetWidth, innerWidth - panel.offsetWidth - 4)) + 'px',
      maxHeight: Math.max(120, (top ? innerHeight - r.bottom : r.top) - 16) + 'px',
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
    const end = () => { if (start && moved) saveCfg(); start = null; };
    handle.addEventListener('pointerup', end);
    handle.addEventListener('pointercancel', end);
    // Po pretazeni uz neotevirat nastaveni
    handle.addEventListener('click', (e) => { if (moved) { e.stopImmediatePropagation(); moved = false; } }, true);
  }

  // Zmena poradi repostu
  function move(index, step) {
    const list = load();
    const to = index + step;
    if (to < 0 || to >= list.length) return;
    [list[index], list[to]] = [list[to], list[index]];
    const tops = () => new Map([...panel.querySelectorAll('[data-mine]')].map((n) => [n.dataset.id, n.getBoundingClientRect().top]));
    const before = tops();
    write('myReposts', list);
    render();
    placeBar();
    if (calm()) return;
    panel.querySelectorAll('[data-mine]').forEach((n) => {
      const dy = before.get(n.dataset.id) - n.getBoundingClientRect().top;
      if (dy) n.animate([{ translate: '0 ' + dy + 'px' }, { translate: '0 0' }], { duration: 380, easing: EASE });
    });
  }

  function arrows(index, count) {
    const box = el('div', '', 'display:flex;gap:4px;');
    [['▲', -1, 'Nahoru'], ['▼', 1, 'Dolů']].forEach(([icon, step, label]) => {
      const b = el('button', icon, 'background:#444;color:#fff;border:0;border-radius:8px;padding:6px 9px;cursor:pointer;');
      b.setAttribute('aria-label', label);
      b.disabled = index + step < 0 || index + step >= count;
      if (b.disabled) b.style.opacity = '.3';
      b.onclick = () => move(index, step);
      box.append(b);
    });
    return box;
  }

  // Kdo video repostnul (ty a kamaradi)
  function showWho() {
    const id = videoId();
    const others = Object.entries(friends[id] || {}).filter(([u]) => u !== cfg.id).map(([, r]) => r);
    const mine = load().some((v) => v.id === id);
    const people = (mine ? [me()] : []).concat(others);
    who.replaceChildren();
    who.style.display = id && people.length ? 'flex' : 'none';
    if (!people.length) return;
    people.slice(0, 4).forEach((p) => who.append(avatar(p, 28)));
    const names = (mine ? ['Ty'] : []).concat(others.map((p) => String(p.name || 'Kamarád')));
    who.append(el('span', names.slice(0, 3).join(', ') + (names.length > 3 ? ' +' + (names.length - 3) : '') + ' · repost'));
  }

  function update() {
    const id = videoId();
    repostBtn.style.display = id ? '' : 'none';
    const text = load().some((v) => v.id === id) ? '✅ Repostnuto' : '🔁 Repost';
    if (repostBtn.textContent !== text) {
      repostBtn.textContent = text;
      if (!calm()) repostBtn.animate([{ scale: '.7' }, { scale: '1.15' }, { scale: '1' }], { duration: 420, easing: EASE });
    }
    showWho();
  }

  function animate() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const layer = el('div', '', 'position:fixed;inset:0;z-index:1000000;pointer-events:none;display:flex;align-items:center;justify-content:center;');
    const big = el('div', '🔁', 'font-size:110px;position:absolute;');
    const face = avatar(me(), 72);
    face.style.position = 'absolute';
    layer.append(big, face);
    for (let i = 0; i < 14; i++) {
      const dot = el('i', '', 'position:absolute;width:10px;height:10px;border-radius:50%;background:hsl(' + i * 26 + ' 90% 60%);');
      layer.append(dot);
      const a = (i / 14) * Math.PI * 2;
      dot.animate([{ transform: 'translate(0,0) scale(1)' }, { transform: 'translate(' + Math.cos(a) * 140 + 'px,' + Math.sin(a) * 140 + 'px) scale(0)' }], { duration: 900, delay: 250, fill: 'both', easing: 'ease-out' });
    }
    document.body.append(layer);
    big.animate([{ transform: 'scale(0) rotate(-180deg)', opacity: 0 }, { transform: 'scale(1.2) rotate(0)', opacity: 1, offset: 0.4 }, { transform: 'scale(1) rotate(180deg)', opacity: 0 }], { duration: 1300, fill: 'both' });
    face.animate([{ transform: 'scale(0)' }, { transform: 'scale(0)', offset: 0.35 }, { transform: 'scale(1.25)', offset: 0.55 }, { transform: 'scale(1)', offset: 0.7 }, { transform: 'translateY(-90px) scale(.6)', opacity: 0 }], { duration: 1600, fill: 'both' });
    setTimeout(() => layer.remove(), 1700);
  }

  function notify(text) {
    const note = el('div', text, 'position:fixed;top:70px;left:50%;transform:translateX(-50%);z-index:1000001;max-width:90vw;background:#fff;color:#111;border-radius:14px;padding:12px 18px;font:700 14px sans-serif;box-shadow:0 8px 30px #0008;');
    document.body.append(note);
    if (!calm()) note.animate([{ opacity: 0, translate: '0 -40px', scale: '.8' }, { opacity: 1, translate: '0 0', scale: '1' }], { duration: 450, easing: SPRING });
    setTimeout(() => leave(note, () => note.remove()), 5000);
  }

  function row(v, extra) {
    const r = el('div', '', 'display:flex;gap:8px;margin-bottom:8px;align-items:center;');
    r.className = 'yr-row';
    r.dataset.id = v.id;
    const link = el('a', String(v.title || v.id), 'flex:1;color:#8ab4f8;');
    link.href = 'https://www.youtube.com/watch?v=' + encodeURIComponent(v.id);
    r.append(link);
    if (extra) r.prepend(extra);
    return r;
  }

  function field(label, key, hint) {
    const input = el('input', '', 'width:100%;box-sizing:border-box;margin:2px 0 8px;padding:8px;border-radius:8px;border:0;');
    input.value = cfg[key];
    input.placeholder = hint;
    input.dataset.key = key;
    const wrap = el('label', label, 'display:block;');
    wrap.append(input);
    return wrap;
  }

  function render() {
    panel.replaceChildren(el('div', 'Moje reposty', 'font-weight:700;margin-bottom:8px;'));
    const list = load();
    if (!list.length) panel.append(el('div', 'Zatím nic.'));
    list.forEach((v, i) => {
      const r = row(v);
      r.dataset.mine = '1';
      r.append(arrows(i, list.length));
      panel.append(r);
    });

    panel.append(el('div', 'Reposty kamarádů', 'font-weight:700;margin:12px 0 8px;'));
    const all = Object.entries(friends).flatMap(([id, users]) => Object.entries(users).filter(([u]) => u !== cfg.id).map(([, r]) => Object.assign({}, r, { id })));
    if (!all.length) panel.append(el('div', cfg.group ? 'Zatím nic.' : 'Nejdřív nastav skupinu.'));
    all.sort((a, b) => b.time - a.time).slice(0, 30).forEach((r) => panel.append(row(r, avatar(r, 26))));

    const box = el('details', '', 'margin-top:12px;');
    const save = el('button', 'Uložit', btnCss + 'background:#c00;');
    box.append(el('summary', '⚙️ Nastavení'), field('Přezdívka', 'name', 'např. Kuba'), field('Tvůj kanál (nepovinné)', 'handle', '@tvujkanal'), field('Odkaz skupiny (nepovinné)', 'group', 'https://…/groups/tajny-kod'), save);
    save.onclick = () => {
      const values = {};
      box.querySelectorAll('input').forEach((i) => { values[i.dataset.key] = i.value.trim().replace(/\/+$/, ''); });
      if (values.group && !GROUP.test(values.group)) return notify('Odkaz skupiny nevypadá správně.');
      Object.assign(cfg, values);
      saveCfg();
      friends = {};
      notify('Uloženo ✅');
      sync();
      update();
    };
    panel.append(box);
  }

  async function sync() {
    if (!GROUP.test(cfg.group)) return;
    try {
      friends = (await request('GET', cfg.group + '/reposts.json')) || {};
    } catch (e) { return; }
    const mine = cfg.handle.toLowerCase();
    Object.entries(friends).forEach(([id, users]) => Object.entries(users).forEach(([u, r]) => {
      const key = id + ':' + u;
      if (u === cfg.id || !mine || r.author !== mine || cfg.seen[key]) return;
      cfg.seen[key] = 1;
      saveCfg();
      notify('🔔 ' + String(r.name || 'Někdo') + ' repostuje tvoje video: ' + String(r.title || ''));
    }));
    showWho();
  }

  // Prida (nebo odebere) video v tvem YouTube playlistu "Reposty" klikanim v nabidce Ulozit
  const wait = async (find) => {
    for (let i = 0; i < 25; i++) {
      const found = find();
      if (found) return found;
      await new Promise((r) => setTimeout(r, 200));
    }
    return null;
  };
  const visible = (selector) => [...document.querySelectorAll(selector)].filter((n) => n.getClientRects().length);
  const SAVE = /^(save|uložit|uložiť|speichern)/i;
  const saveControl = () => visible('button[aria-label]').find((b) => SAVE.test(b.getAttribute('aria-label')))
    || visible('ytd-menu-service-item-renderer, yt-list-item-view-model, ytm-menu-service-item-renderer').find((n) => SAVE.test(n.innerText.trim()));

  async function toPlaylist(add) {
    let save = saveControl();
    if (!save) {
      const more = visible('button[aria-label]').find((b) => /^(more actions|další akce|ďalšie akcie|weitere aktionen)/i.test(b.getAttribute('aria-label')));
      if (more) { more.click(); save = await wait(saveControl); }
    }
    let item = null;
    if (save) {
      (save.querySelector('button') || save).click();
      item = await wait(() => visible('ytd-playlist-add-to-option-renderer, ytm-playlist-add-to-option-renderer, yt-list-item-view-model')
        .find((n) => n.innerText.trim().split('\n')[0].trim().toLowerCase() === 'reposty'));
    }
    if (item) {
      const flag = item.querySelector('[aria-pressed],[aria-checked]') || item;
      const state = flag.getAttribute('aria-pressed') || flag.getAttribute('aria-checked');
      if (state !== String(add)) (item.querySelector('button, tp-yt-paper-checkbox') || item).click();
      notify(add ? '📁 Uloženo do playlistu Reposty' : 'Odebráno z playlistu Reposty');
    } else {
      notify('Do playlistu to nešlo. Dej ručně Uložit → Reposty.');
    }
    await new Promise((r) => setTimeout(r, 600));
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, bubbles: true }));
  }

  repostBtn.onclick = async () => {
    const id = videoId();
    if (!id) return;
    const had = load().some((v) => v.id === id);
    const list = load().filter((v) => v.id !== id);
    const item = { id, title: document.title.replace(/ - YouTube$/, '').slice(0, 200) };
    if (!had) list.unshift(item);
    if (!write('myReposts', list)) return notify('Nešlo uložit.');
    if (!had) animate();
    update();
    if (panel.style.display !== 'none' && panel.dataset.view !== 'settings') render();
    toPlaylist(!had);
    if (!GROUP.test(cfg.group)) return;
    try {
      await request(had ? 'DELETE' : 'PUT', cfg.group + '/reposts/' + id + '/' + cfg.id + '.json',
        had ? undefined : { name: cfg.name || 'Kamarád', avatar: cfg.avatar, title: item.title, author: videoAuthor(), time: Date.now() });
      sync();
    } catch (e) { notify('Kamarádům se to neodeslalo.'); }
  };

  listBtn.onclick = () => {
    const open = !panelOpen || panel.dataset.view === 'settings';
    panel.dataset.view = 'list';
    if (open) render();
    setPanel(open);
    placeBar();
  };

  // Da Repost vedle tlacitka Sdilet; kdyz ho nenajde, necha ho vpravo dole
  function place() {
    const shorts = location.pathname.startsWith('/shorts/');
    const share = [...document.querySelectorAll('button[aria-label]')].find((b) => {
      if (!/^(share|sdílet|zdieľať|teilen)/i.test(b.getAttribute('aria-label'))) return false;
      const r = b.getBoundingClientRect();
      return r.width > 0 && (!shorts || (r.top >= 0 && r.bottom <= innerHeight));
    });
    if (share && videoId()) {
      const wrap = share.closest('yt-button-view-model,ytd-button-renderer,button-view-model') || share;
      if (wrap.nextElementSibling !== repostBtn) {
        repostBtn.style.cssText = btnCss + 'background:#c00;flex:none;align-self:center;white-space:nowrap;margin:' + (shorts ? '8px auto;padding:8px;font-size:11px;' : '0 8px;');
        wrap.after(repostBtn);
      }
    } else if (repostBtn.parentNode !== bar) {
      repostBtn.style.cssText = btnCss + 'background:#c00;';
      bar.prepend(repostBtn);
    }
    const own = document.querySelector('#avatar-btn img');
    if (own && own.src.startsWith('https://') && cfg.avatar !== own.src) { cfg.avatar = own.src; saveCfg(); }
  }

  panel.className = 'yr-panel';
  who.className = 'yr-who';
  document.body.append(style, bar, panel, who);
  update();
  placeBar();
  addEventListener('resize', placeBar);
  sync();
  checkUpdate(false);
  setInterval(() => { place(); update(); }, 800);
  setInterval(sync, 30000);
})();
