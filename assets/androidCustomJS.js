(function () {
  if (window.__kf) return; window.__kf = true;
  var BLOCK = /(youtube\.com|youtube-nocookie\.com|youtu\.be|ashreinu|[\/.]jem(\.|\/|edia|$)|(^|[\/.])sie\.org|chabad\.org)/i;
  // leave other pages (the Google PDF viewer) exactly as they are, only keep the blocking
  if (!/(^|\.)mafteiach\.app$|^127\.0\.0\.1$/.test(location.hostname)) {
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href]');
      if (a && BLOCK.test(a.href)) { e.preventDefault(); e.stopImmediatePropagation(); }
    }, true);
    return;
  }
  document.documentElement.classList.add('kf-site');
  var REAL = 'a[href],button,input,select,textarea,summary';
  var cur = null;
  var siv = Element.prototype.scrollIntoView;
  // stop the site from jumping around on its own
  Element.prototype.scrollIntoView = function () {
    if (this.closest && this.closest('.side-nav')) return;
    return siv.apply(this, arguments);
  };

  // viewport size in the same units as getBoundingClientRect (safe with CSS zoom)
  var probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;pointer-events:none;visibility:hidden';
  document.documentElement.appendChild(probe);
  function view() { return probe.getBoundingClientRect(); }

  function visible(el, r) {
    if (r.width < 2 || r.height < 2) return false;
    var cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.opacity === '0') return false;
    if (!el.closest('.side-nav,.tabs') && (r.right <= 1 || r.left >= view().width - 1)) return false;
    for (var p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      var s = getComputedStyle(p);
      if ((p.clientHeight < 2 && s.overflowY !== 'visible') || s.opacity === '0') return false;
    }
    return true;
  }

  function shown(el) {
    if (!el) return false;
    var r = el.getBoundingClientRect(), v = view();
    var l = Math.max(r.left, 0), rt = Math.min(r.right, v.width), t = Math.max(r.top, 0), bt = Math.min(r.bottom, v.height);
    if (rt - l < 40 || bt - t < v.height * 0.3) return false;
    for (var p = el; p && p !== document.body; p = p.parentElement) {
      var cs = getComputedStyle(p);
      if (cs.visibility === 'hidden' || cs.display === 'none' || cs.opacity === '0') return false;
    }
    var hit = document.elementFromPoint((l + rt) / 2, (t + bt) / 2);
    return !!hit && el.contains(hit);
  }

  function menuPanel() {
    var a = document.querySelector('a[href="/about"]');
    return a && a.parentElement;
  }

  // search page: big fields and our own pop-up grid instead of the tiny dropdowns
  var NONE = '\u2014', ALL = '\u05D4\u05DB\u05DC'; // dash, "all"
  function enhanceSearch() {
    [].forEach.call(document.querySelectorAll('main.search-page select'), function (sel) {
      var b = sel.parentElement.querySelector('.kf-pick');
      if (!b) {
        b = document.createElement('button'); b.type = 'button'; b.className = 'kf-pick';
        sel.parentElement.appendChild(b); sel.classList.add('kf-hidden');
      }
      var o = sel.options[sel.selectedIndex];
      var text = o && o.value ? o.text : NONE;
      if (b.textContent !== text) b.textContent = text;
      b.onclick = function (e) { e.preventDefault(); openPicker(sel, b); };
    });
    var q = document.querySelector('main.search-page #query');
    if (q) q.placeholder = '\u05DE\u05D9\u05DC\u05D5\u05EA \u05D7\u05D9\u05E4\u05D5\u05E9';
  }
  var pickFrom = null; window.__kfBack = function () { if (!document.getElementById('kf-pick')) return false; closePicker(); return true; };
  function openPicker(sel, button) {
    if (document.getElementById('kf-pick')) return;
    pickFrom = button;
    var d = document.createElement('div'); d.id = 'kf-pick'; d.dir = 'rtl';
    var label = sel.parentElement.querySelector('label');
    var h = document.createElement('h3'); h.textContent = label ? label.textContent : ''; d.appendChild(h);
    var grid = document.createElement('div'); grid.className = 'kf-grid kf-' + sel.name; d.appendChild(grid);
    var chosen;
    [].forEach.call(sel.options, function (o, i) {
      var c = document.createElement('button'); c.type = 'button';
      c.textContent = o.value ? o.text : ALL;
      if (!o.value) c.className = 'kf-all';
      if (i === sel.selectedIndex) { c.className += ' kf-on'; chosen = c; }
      c.onclick = function () {
        sel.selectedIndex = i;
        sel.dispatchEvent(new Event('change', { bubbles: true }));
        closePicker(); enhanceSearch();
      };
      grid.appendChild(c);
    });
    document.body.appendChild(d);
    focus(chosen || grid.firstChild, true);
  }
  function closePicker() {
    var d = document.getElementById('kf-pick');
    if (d) d.remove();
    if (pickFrom) focus(pickFrom, true);
  }

  // whatever is open on top traps the focus
  function overlay() {
    var picker = document.getElementById('kf-pick');
    if (picker) return picker;
    var help = document.getElementById('kf-help');
    if (help) return help;
    var sheet = document.querySelector('#bottom-sheet.tw-bottom-0');
    if (sheet) return sheet;
    if (shown(menuPanel())) return menuPanel();
    var v = view(), xs = [0.15, 0.5, 0.85];
    for (var i = 0; i < xs.length; i++) {
      var el = document.elementFromPoint(window.innerWidth * xs[i], window.innerHeight * 0.7);
      for (; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
        if (el.tagName === 'MAIN' || el.querySelector('main') || el.closest('main') || el.closest('.side-nav')) break;
        if (getComputedStyle(el).position === 'fixed' && el.getBoundingClientRect().height > v.height * 0.45) return el;
      }
    }
    return null;
  }

  function candidates(o) {
    var hidden = [menuPanel(), document.getElementById('bottom-sheet')];
    var root = o || document.body, vh = view().height, list = [];
    root.querySelectorAll(REAL + ',[onclick],[role=button],div,li,span,h1,h2,h3,h4,h5,tr,i,img,label').forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) return;
      var real = el.matches(REAL + ',[onclick],[role=button]');
      if (!real) {
        if (r.top > vh * 3 || r.bottom < -vh * 2) return;
        if (getComputedStyle(el).cursor !== 'pointer') return;
        if (el.parentElement && getComputedStyle(el.parentElement).cursor === 'pointer') return;
      }
      if (r.height > vh * 0.6) return;
      if (el.matches('a[href]') && BLOCK.test(el.href)) return;
      if (hidden.some(function (h) { return h && h !== o && h.contains(el); })) return;
      if (visible(el, r)) list.push(el);
    });
    var set = new Set(list);
    return list.filter(function (el) {
      if (!el.matches(REAL)) {
        if (el.querySelector(REAL)) return false;
        for (var p = el.parentElement; p; p = p.parentElement) if (set.has(p)) return false;
      } else {
        for (var q = el.parentElement; q; q = q.parentElement) if (set.has(q) && q.matches(REAL)) return false;
      }
      return true;
    });
  }

  function zone(el, o) {
    if (o && o.contains(el)) return 2;
    if (el.closest('header')) return 0;
    if (el.closest('.side-nav')) return 3;
    if (el.closest('.tabs-wrapper,.tabs')) return 1;
    if (el.closest('main')) return 2;
    var t = document.querySelector('.tabs-wrapper');
    return t && el.getBoundingClientRect().top < t.getBoundingClientRect().top ? 0 : 2;
  }

  function rows() {
    var o = overlay();
    var items = candidates(o).map(function (el) {
      var r = el.getBoundingClientRect();
      return { el: el, z: zone(el, o), x: r.left + r.width / 2, y: r.top + r.height / 2, h: r.height };
    }).sort(function (a, b) { return a.z - b.z || a.y - b.y; });
    var out = [];
    items.forEach(function (it) {
      var row = out[out.length - 1];
      if (row && row.z === it.z && Math.abs(it.y - row.y) < Math.min(it.h, row.h) * 0.6) row.items.push(it);
      else out.push({ z: it.z, y: it.y, h: it.h, items: [it] });
    });
    out.forEach(function (r) { r.items.sort(function (a, b) { return a.x - b.x; }); });
    return out;
  }

  function focus(el, fast) {
    [].forEach.call(document.querySelectorAll('.kf-focus'), function (e) { e.classList.remove('kf-focus'); });
    if (document.activeElement && document.activeElement !== el && document.activeElement.blur) document.activeElement.blur();
    cur = el;
    if (!el) return;
    el.classList.add('kf-focus');
    if (el.id === 'query') el.focus({ preventScroll: true }); // ready to type
    siv.call(el, { block: 'nearest', inline: 'nearest', behavior: fast ? 'instant' : 'smooth' });
  }

  function find(rs) {
    for (var i = 0; i < rs.length; i++)
      for (var j = 0; j < rs[i].items.length; j++)
        if (rs[i].items[j].el === cur) return { r: i, c: j };
    return null;
  }

  // really on screen: not scrolled out of its list and not under the header / tabs
  function onScreen(el) {
    var r = el.getBoundingClientRect(), v = view(), y = r.top + r.height / 2, top = 0, bottom = v.height;
    for (var p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      if (getComputedStyle(p).overflowY === 'visible') continue;
      var pr = p.getBoundingClientRect();
      top = Math.max(top, pr.top); bottom = Math.min(bottom, pr.bottom);
    }
    if (el.closest('main')) [].forEach.call(document.querySelectorAll('header, .tabs-wrapper'), function (h) {
      top = Math.max(top, h.getBoundingClientRect().bottom);
    });
    return y > top && y < bottom;
  }

  function firstContent(rs) {
    for (var i = 0; i < rs.length; i++) {
      if (rs[i].z !== 2) continue;
      var items = rs[i].items.filter(function (it) { return onScreen(it.el); });
      if (items.length) return items[items.length - 1].el; // right-most (Hebrew)
    }
    return rs[0] && rs[0].items[rs[0].items.length - 1].el;
  }

  var lastPos = null;
  function remember() {
    if (!cur || !cur.isConnected || !cur.getClientRects().length) return;
    var r = cur.getBoundingClientRect();
    lastPos = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }
  function gone(el) {
    return !el || !el.isConnected || !el.getClientRects().length || getComputedStyle(el).visibility === 'hidden';
  }
  // the highlighted thing disappeared: stay in the same place on screen
  function recover(rs) {
    var best = null, d = Infinity;
    if (lastPos) rs.forEach(function (row) {
      if (row.z !== 2) return;
      row.items.forEach(function (it) {
        var n = Math.abs(it.y - lastPos.y) * 3 + Math.abs(it.x - lastPos.x);
        if (n < d && onScreen(it.el)) { d = n; best = it.el; }
      });
    });
    return best || firstContent(rs);
  }

  function scroller() {
    var el = cur && zone(cur, overlay()) === 2 ? cur.parentElement : null;
    function can(e) { return e.scrollHeight > e.clientHeight + 4 && /(auto|scroll)/.test(getComputedStyle(e).overflowY); }
    for (; el && el !== document.body; el = el.parentElement) if (can(el)) return el;
    var all = [].slice.call(document.querySelectorAll('#bottom-sheet.tw-bottom-0 #bottom-sheet-body, main, main > *:not(.side-nav)'));
    return all.filter(can)[0] || document.scrollingElement;
  }

  function vertical(dir, fast) {
    var rs = rows(), at = find(rs);
    if (!at) { focus(recover(rs), fast); return; }
    var next = rs[at.r + dir], here = rs[at.r], v = view();
    // long text with nothing to select: scroll through it first
    var far = next && (dir > 0 ? next.y > v.height * 1.3 : next.y < -v.height * 0.3);
    if (here.z === 2 && (!next || next.z !== 2 || far)) {
      var s = scroller(), more = dir > 0 ? s.scrollTop + s.clientHeight < s.scrollHeight - 4 : s.scrollTop > 4;
      if (more) { s.scrollBy({ top: dir * s.clientHeight * 0.5, behavior: fast ? 'instant' : 'smooth' }); return; }
    }
    if (!next) return;
    var pick = next.items.filter(function (i) { return (next.z === 1 || next.z === 3) && i.el.classList.contains('active'); })[0];
    if (!pick) {
      var x = here.items[at.c].x;
      pick = next.items.slice().sort(function (a, b) { return Math.abs(a.x - x) - Math.abs(b.x - x); })[0];
    }
    focus(pick.el, fast);
  }

  function horizontal(dir, fast) {
    var rs = rows(), at = find(rs);
    if (!at) { focus(recover(rs), fast); return; }
    var n = rs[at.r].items[at.c + dir];
    if (n) { focus(n.el, fast); return; }
    if (overlay()) return;
    var sc = scroller();
    if (zoom > 1 && sc.scrollWidth > sc.clientWidth + 4) { sc.scrollBy({ left: dir * sc.clientWidth * 0.5, behavior: 'smooth' }); return; }
    if (rs[at.r].z !== 2 || rs[at.r].items.length !== 1) return;
    var tabs = [].slice.call(document.querySelectorAll('.tab-button'));
    var i = tabs.indexOf(document.querySelector('.tab-button.active'));
    var t = i >= 0 && tabs[i - dir]; // Hebrew order: Left = next tab
    if (t) { cur.classList.remove('kf-focus'); cur = null; t.click(); }
  }

  function icon(name) {
    var i = [].slice.call(document.querySelectorAll('.material-icons')).filter(function (e) { return e.textContent.trim() === name; })[0];
    return i && (i.closest('a,button,[onclick]') || i);
  }

  // zoom the text / file (not the header or years)
  var zoom = 1;
  try { zoom = parseFloat(localStorage.kfZoom) || 1; } catch (x) {}
  function targets() {
    return [].slice.call(document.querySelectorAll(document.querySelector('#bottom-sheet.tw-bottom-0') ?
      '#bottom-sheet-body > *' : 'main > *:not(.side-nav)'));
  }
  function applyZoom() { targets().forEach(function (el) { var z = zoom === 1 ? '' : String(zoom); if (el.style.zoom !== z) el.style.zoom = z; }); }
  function setZoom(step) {
    zoom = Math.round(Math.min(2.5, Math.max(0.7, zoom + step)) * 100) / 100;
    try { localStorage.kfZoom = zoom; } catch (x) {}
    applyZoom(); toast(Math.round(zoom * 100) + '%');
  }
  var toastTimer;
  function toast(text) {
    var t = document.getElementById('kf-toast');
    if (!t) { t = document.createElement('div'); t.id = 'kf-toast'; document.body.appendChild(t); }
    t.textContent = text; t.style.display = 'block';
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.style.display = 'none'; }, 900);
  }

  // first-run instructions
  function showHelp() {
    if (document.getElementById('kf-help')) return;
    var rows = [['\u25B2 \u25BC', 'Move and scroll'], ['\u25C0 \u25B6', 'Switch tabs / years'], ['OK', 'Open'],
      ['Left soft', 'Search'], ['Right soft', 'Menu'], ['Back', 'Close / go back'], ['*  #', 'Zoom in / out'],
      ['1 - 4', 'Jump to a tab'], ['5', 'Years'], ['0', 'Back to top'], ['8', 'Show this page']];
    var d = document.createElement('div'); d.id = 'kf-help'; d.dir = 'ltr';
    d.innerHTML = '<h2>How to use the keys</h2><div class="kf-list">' + rows.map(function (r) {
      return '<p><b>' + r[0] + '</b><span>' + r[1] + '</span></p>'; }).join('') + '</div><button type="button">OK - Start</button>';
    d.querySelector('button').onclick = closeHelp;
    document.body.appendChild(d);
    focus(d.querySelector('button'), true);
  }
  function closeHelp() {
    var d = document.getElementById('kf-help');
    if (d) d.remove();
    try { localStorage.kfHelp = '1'; } catch (x) {}
    cur = null; focus(firstContent(rows()), true);
  }

  // remember how the page looked while closed, so anything can be closed again
  var saved = null;
  function snapshot() {
    if (overlay()) return;
    saved = [];
    (function walk(el) {
      if (el.tagName === 'MAIN') return;
      saved.push([el, el.getAttribute('class'), el.getAttribute('style')]);
      for (var c = el.firstElementChild; c; c = c.nextElementSibling) walk(c);
    })(document.body);
  }
  function restore() {
    (saved || []).forEach(function (s) {
      ['class', 'style'].forEach(function (name, i) {
        if (s[0].getAttribute(name) === s[i + 1]) return;
        if (s[i + 1] === null) s[0].removeAttribute(name); else s[0].setAttribute(name, s[i + 1]);
      });
    });
  }

  var closing = false;
  function closeOverlay() {
    var o = overlay();
    if (!o) return;
    if (o.id === 'kf-help') { closeHelp(); return; }
    if (o.id === 'kf-pick') { closePicker(); return; }
    if (o.id === 'bottom-sheet' && window.closeBottomSheet) { window.closeBottomSheet(); return; }
    closing = true;
    var steps = [
      function () { var x = [].slice.call(o.querySelectorAll('.material-icons')).filter(function (i) { return i.textContent.trim() === 'close'; })[0]; if (x) x.click(); },
      function () { var m = icon('menu'); if (m) m.click(); },
      restore
    ];
    (function next(i) {
      if (!overlay() || i >= steps.length) { closing = false; cur = null; focus(firstContent(rows()), true); return; }
      steps[i]();
      setTimeout(function () { next(i + 1); }, 350);
    })(0);
  }

  // Back closes what is open instead of leaving the app
  var pushed = false, ignore = false;
  function sync() {
    var o = overlay();
    if (o && o.id === 'kf-pick') return; if (o && !pushed && !closing) { history.pushState({ kf: 1 }, ''); pushed = true; }
    else if (!o && pushed) { pushed = false; if (history.state && history.state.kf) { ignore = true; history.back(); } }
    if (o && (!cur || !o.contains(cur))) focus(firstContent(rows()), true);
  }
  window.addEventListener('popstate', function (e) {
    if (ignore) { ignore = false; e.stopImmediatePropagation(); return; }
    if (pushed) { pushed = false; e.stopImmediatePropagation(); closeOverlay(); }
  }, true);
  document.addEventListener('click', function (e) {
    var o = overlay();
    if (!o) { if (!(e.target.closest && e.target.closest('main'))) snapshot(); }
    else if (e.target.closest && e.target.closest('a[href]') && o.contains(e.target)) pushed = false; // following a link
  }, true);

  function headerButton(name) {
    var b = icon(name);
    if (b) return b;
    var top = rows().filter(function (r) { return r.z === 0; })[0];
    return top && top.items[name === 'menu' ? top.items.length - 1 : 0].el;
  }
  function press(name) {
    var o = overlay();
    if (o) { closeOverlay(); return; }
    var b = headerButton(name);
    if (b) { snapshot(); b.click(); }
  }

  var lastDone = 0, down = {}, hold = null;
  function mark(el) {
    if (el === cur) return;
    [].forEach.call(document.querySelectorAll('.kf-focus'), function (x) { x.classList.remove('kf-focus'); });
    cur = el;
    el.classList.add('kf-focus');
  }
  function startHold(dir) {
    var rs = rows(), at = find(rs);
    if (!at || rs[at.r].z !== 2) return false;
    var s = scroller();
    if (!(dir > 0 ? s.scrollTop + s.clientHeight < s.scrollHeight - 4 : s.scrollTop > 4)) return false;
    var items = [], now = performance.now();
    rs.forEach(function (r) { if (r.z === 2) r.items.forEach(function (i) { items.push(i.el); }); });
    hold = { dir: dir, s: s, items: items, pos: s.scrollTop, start: now, last: now, seen: now, marked: 0 };
    requestAnimationFrame(glide);
    return true;
  }
  function glide() {
    if (!hold) return;
    var now = performance.now(), s = hold.s;
    if (now - hold.seen > 800) { endHold(); return; } // key-up got lost
    var speed = s.clientHeight * (now - hold.start > 1500 ? 2.8 : 1.4) / 1000; // faster the longer you hold
    hold.pos += hold.dir * speed * Math.min(now - hold.last, 60);
    hold.last = now;
    s.scrollTop = hold.pos;
    if (Math.abs(s.scrollTop - hold.pos) > 3) hold.pos = s.scrollTop; // reached the end
    if (now - hold.marked > 120) { hold.marked = now; follow(); }
    requestAnimationFrame(glide);
  }
  // move the highlight along with the glide
  function follow(retried) {
    var v = view(), top = 0, bottom = v.height;
    if (hold.s !== document.scrollingElement) { var b = hold.s.getBoundingClientRect(); top = Math.max(top, b.top); bottom = Math.min(bottom, b.bottom); }
    if (!overlay()) [].forEach.call(document.querySelectorAll('header, .tabs-wrapper'), function (h) { top = Math.max(top, h.getBoundingClientRect().bottom); });
    var want = top + (bottom - top) * (hold.dir > 0 ? 0.65 : 0.35), best = null, d = Infinity;
    for (var i = 0; i < hold.items.length; i++) {
      var r = hold.items[i].getBoundingClientRect(), y = r.top + r.height / 2;
      if (r.height && y > top && y < bottom && Math.abs(y - want) < d) { d = Math.abs(y - want); best = hold.items[i]; }
    }
    if (best) { mark(best); return; }
    if (retried) return; // ran past what we had listed: list again, once
    hold.items = [];
    rows().forEach(function (r) { if (r.z === 2) r.items.forEach(function (i) { hold.items.push(i.el); }); });
    follow(true);
  }
  function endHold() {
    if (!hold) return;
    follow(); hold = null; remember(); lastDone = performance.now();
  }
  window.addEventListener('keyup', function (e) {
    delete down[e.key];
    if (hold && /^Arrow(Up|Down)$/.test(e.key)) endHold();
  }, true);
  window.addEventListener('keydown', function (e) {
    // a held arrow glides on its own: the repeats themselves must cost nothing
    var arrow = /^Arrow/.test(e.key);
    var again = arrow && (e.repeat || (down[e.key] && e.timeStamp - down[e.key] < 700)); // old WebView may not set repeat
    if (arrow) down[e.key] = e.timeStamp;
    if (again && !document.getElementById('kf-help')) {
      var handled = true;
      if (hold) hold.seen = performance.now();
      else if (/Left|Right/.test(e.key) && cur && cur.parentElement && cur.parentElement.classList.contains('side-nav')) {
        var next = e.key === 'ArrowLeft' ? cur.nextElementSibling : cur.previousElementSibling; // years run right to left
        if (next) { mark(next); siv.call(next, { block: 'nearest', inline: 'nearest', behavior: 'instant' }); }
      }
      else if (performance.now() - lastDone > 250) handled = /Up|Down/.test(e.key) && startHold(e.key === 'ArrowDown' ? 1 : -1);
      if (handled) { e.preventDefault(); e.stopImmediatePropagation(); return; }
    }
    remember();
    var typing = /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName);
    var k = e.key, used = true, fast = e.repeat;
    if (document.getElementById('kf-help')) {
      if (k === 'Enter' || k === 'F1' || k === 'F2') closeHelp();
      else if (k === 'ArrowDown' || k === 'ArrowUp') document.querySelector('#kf-help .kf-list').scrollBy({ top: k === 'ArrowDown' ? 80 : -80, behavior: 'smooth' });
      e.preventDefault(); e.stopImmediatePropagation(); return;
    }
    if (k === 'F1') press('search');
    else if (k === 'F2') press('menu');
    else if (k === 'ArrowDown') vertical(1, fast);
    else if (k === 'ArrowUp') vertical(-1, fast);
    else if (typing) return;
    else if (k === 'ArrowLeft') horizontal(-1, fast);
    else if (k === 'ArrowRight') horizontal(1, fast);
    else if (k === 'Enter') {
      if (cur && cur.isConnected) {
        cur.click();
        if (/^(INPUT|TEXTAREA|SELECT)$/.test(cur.tagName)) cur.focus();
        setTimeout(function () { if (gone(cur)) focus(recover(rows())); }, 450);
      } else vertical(1);
    }
    else if (/^[1-4]$/.test(k)) { var t = document.querySelectorAll('.tab-button')[k - 1]; if (t) { focus(t); t.click(); } }
    else if (k === '5') { var y = document.querySelector('.side-nav .active') || document.querySelector('.side-nav a'); if (y) focus(y); }
    else if (k === '0') { var s = scroller(); s.scrollTo({ top: 0, behavior: 'smooth' }); setTimeout(function () { focus(firstContent(rows())); }, 400); }
    else if (k === '*') setZoom(0.15);
    else if (k === '#') setZoom(-0.15);
    else if (k === '8') showHelp();
    else used = false;
    if (used) { e.preventDefault(); e.stopImmediatePropagation(); }
    lastDone = performance.now();
  }, true);

  // Drive files open in the app's own PDF reader
  function preview(u) {
    var m = /drive\.google\.com\/(?:file\/d\/|open\?id=)([\w-]+)/.exec(u || '');
    return m && 'kfpdf://open/' + m[1];
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    var p = a && preview(a.href);
    if (p) { e.preventDefault(); e.stopImmediatePropagation(); location.href = p; }
  }, true);

  function stop(e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (a && BLOCK.test(a.href)) { e.preventDefault(); e.stopImmediatePropagation(); }
  }
  document.addEventListener('click', stop, true);
  document.addEventListener('auxclick', stop, true);
  var open = window.open;
  window.open = function (u) {
    if (u && BLOCK.test(u)) return null;
    var p = preview(String(u || ''));
    if (p) { location.href = p; return null; }
    return open.apply(window, arguments);
  };

  function clean() {
    document.querySelectorAll('iframe,embed,object,lite-youtube,audio,video,source').forEach(function (el) {
      var s = (el.src || el.getAttribute('data-src') || el.data || '') + '';
      if (el.tagName === 'LITE-YOUTUBE' || BLOCK.test(s)) el.remove();
    });
    document.querySelectorAll('.side-nav .smooth_scroll_into_view').forEach(function (el) { el.classList.remove('smooth_scroll_into_view'); });
  }
  // follow what the site changes: highlight, zoom, Back handling
  var again;
  function changed(list) {
    if (list.some(function (m) { return m.type === 'childList'; })) { clean(); enhanceSearch(); }
    clearTimeout(again);
    again = setTimeout(function () {
      if (cur && !cur.isConnected) { focus(recover(rows()), true); showActiveYear(); }
      document.documentElement.classList.add('kf-site');
      enhanceSearch();
      if (zoom !== 1) applyZoom();
    }, 300);
  }
  clean();
  new MutationObserver(changed).observe(document.documentElement, { childList: true, subtree: true });
  var check1, check2;
  document.addEventListener('click', function () {
    clearTimeout(check1); clearTimeout(check2);
    check1 = setTimeout(sync, 400); check2 = setTimeout(sync, 1100);
  }, true);

  function showActiveYear() {
    var a = document.querySelector('.side-nav .active');
    if (a) siv.call(a, { block: 'nearest', inline: 'center' });
  }
  setTimeout(function () { showActiveYear(); enhanceSearch(); applyZoom();
    var seen = false; try { seen = !!localStorage.kfHelp; } catch (x) {}
    if (!seen) showHelp(); else if (!cur) focus(firstContent(rows()), true);
  }, 500);
})();