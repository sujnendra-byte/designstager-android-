/* DesignStager · Standard designs (website and app)
 * 1) Design labels: "FREE" becomes "STANDARD" (standard designs normally cost credits too).
 * 2) AI Document: "Use My Text" + "Use AI" off + a Standard design = 0 credits. The document is laid out in
 *    the browser from the user's own text and saved; the paid AI step is never called, so nothing is charged.
 *    PRO designs, and anything with AI, go through the normal (paid) generation unchanged.
 */
(function () {
  if (window.__dsStd) return;
  window.__dsStd = 1;

  /* ---------- 1) FREE -> STANDARD on design labels ---------- */
  function relabel(root) {
    var els = (root || document).querySelectorAll('[class*="tier"], [class*="badge"], [class*="tag"], i, small, span, b');
    for (var i = 0; i < els.length; i++) {
      var e = els[i];
      if (e.children.length || e.__dsStd) continue;
      if (/^\s*free\s*$/i.test(e.textContent || '') && /tier|free|badge|tag|ribbon|lbl|label/i.test(String(e.className || '') + ' ' + String((e.parentNode && e.parentNode.className) || ''))) {
        e.textContent = 'STANDARD'; e.__dsStd = 1;
      }
    }
  }
  function onPages() { return /\/ai-(document|presentation)|\/ai-studio|\/ai-charts/.test(location.pathname); }
  if (onPages()) {
    var t0 = 0;
    var mo = new MutationObserver(function () { clearTimeout(t0); t0 = setTimeout(function () { relabel(document); }, 120); });
    var startObs = setInterval(function () {
      if (!document.body) return;
      clearInterval(startObs);
      relabel(document);
      mo.observe(document.body, { childList: true, subtree: true });
    }, 50);
  }

  /* ---------- 2) AI Document: no AI + Standard design = free ---------- */
  if (!/\/ai-document/.test(location.pathname)) return;
  function $(s) { return document.querySelector(s); }
  function D() { return window.DSDOC; }
  function nonce() { return (window.wpApiSettings && window.wpApiSettings.nonce) || ''; }
  function state() {
    var d = D(); if (!d) return null;
    var mode = $('.dd-mode.on'), sw = $('#dd-uai'), ds = $('button.dd-ds.on'), tt = $('button.dd-tt-i.on'), th = $('.dd-th.on');
    var tpl = ds ? ds.getAttribute('data-tpl') : '';
    var std = false;
    try { std = !!tpl && !!d.isFreeDesign(tpl); } catch (e) { std = false; }
    return {
      preserve: !!mode && mode.getAttribute('data-mode') === 'preserve',
      aiOff: !!sw && sw.getAttribute('aria-checked') === 'false',
      tpl: tpl, std: std,
      type: tt ? tt.getAttribute('data-ttype') : '',
      theme: th ? (th.getAttribute('data-theme') || '') : '',
      text: (($('#dd-topic') || {}).value || '').trim()
    };
  }
  function isFree(s) { return s && s.preserve && s.aiOff && s.std && s.tpl && s.type; }

  // the price line under the form shows "Free · no AI used" while the free rule applies
  setInterval(function () {
    var s = state(); if (!s) return;
    var b = null;
    [].forEach.call(document.querySelectorAll('[data-credits]'), function (c) {
      var box = c.closest('div,p,section'), x = box && box.querySelector('b');
      if (!b && x && (/credit/i.test(x.textContent) || x.__dsOrig)) b = x;
    });
    if (!b) return;
    if (isFree(s)) { if (!b.__dsOrig) b.__dsOrig = b.textContent; if (b.textContent !== 'Free · no AI used') b.textContent = 'Free · no AI used'; }
    else if (b.__dsOrig && b.textContent === 'Free · no AI used') { b.textContent = b.__dsOrig; b.__dsOrig = ''; }
  }, 500);

  function uid() { return 'b' + Math.random().toString(36).slice(2, 9); }
  var BUL = /^([-*•●▪]|\d+[.)])\s+/;
  // lay out the user's text: same rules as the app
  function build(s) {
    var d = D(), base = d.sample(s.type, s.tpl) || {}, dz = d.design(s.tpl) || {};
    var doc = JSON.parse(JSON.stringify(base));
    doc.tpl = s.tpl; doc.theme = s.theme; doc.type = s.type;
    var lines = s.text.replace(/\r/g, '').split('\n').map(function (l) { return l.trim(); });
    var ne = lines.filter(Boolean);
    var fixed = dz.kind && dz.kind !== 'flow';
    if (fixed) {
      var q = ne.slice();
      var take = function () { return q.length ? q.shift().replace(BUL, '') : ''; };
      doc.blocks = (doc.blocks || []).map(function (b) {
        if (typeof b.text === 'string' && b.text && q.length) b.text = take();
        if (Array.isArray(b.items) && b.items.every(function (x) { return typeof x === 'string'; }) && q.length) {
          var its = [];
          while (q.length && (BUL.test(q[0]) || !its.length) && its.length < b.items.length + 4) its.push(take());
          if (its.length) b.items = its;
        }
        return b;
      });
      if (q.length) doc.blocks.push({ t: 'p', text: q.join(' ') });
      doc.title = ne[0] || doc.title;
    } else {
      var out = [], list = null, para = [], i = 0;
      var fp = function () { if (para.length) { out.push({ t: 'p', text: para.join(' ') }); para = []; } };
      var fl = function () { if (list) { out.push(list); list = null; } };
      if (ne.length > 1 && ne[0].length <= 120) { doc.title = ne[0].replace(/^#+\s*/, ''); i = lines.indexOf(ne[0]) + 1; }
      else doc.title = (ne[0] || doc.title || '').slice(0, 80);
      for (; i < lines.length; i++) {
        var l = lines[i];
        if (!l) { fp(); fl(); continue; }
        var h = l.match(/^(#{1,3})\s+(.*)$/);
        if (h) { fp(); fl(); out.push({ t: h[1].length === 1 ? 'h1' : 'h2', text: h[2] }); continue; }
        if (BUL.test(l)) { fp(); var k = /^\d+[.)]/.test(l) ? 'ol' : 'ul'; if (!list || list.t !== k) { fl(); list = { t: k, items: [] }; } list.items.push(l.replace(BUL, '')); continue; }
        fl();
        if (l.length <= 60 && !/[.!?:,;]$/.test(l) && lines[i + 1] && !para.length) { out.push({ t: 'h1', text: l }); continue; }
        para.push(l);
      }
      fp(); fl();
      doc.blocks = out.length ? out : [{ t: 'p', text: s.text }];
      doc.subtitle = '';
    }
    doc.blocks = doc.blocks.map(function (b) { b.id = b.id || uid(); if (/photo|image/i.test(String(b.t || ''))) b.src = ''; return b; });
    doc.cover = { q: '', pid: 0, url: '', src: '' };
    return doc;
  }
  // photos from the marketplace, like the website's own generator (phrase, then single words, then "business")
  var STOP = /^(with|from|that|this|your|about|flyer|report|document|weekend|their|into|over|more|some|what|when|where|which|will|have|been|were|they|them|than|then|also|only|each|very)$/;
  function search(q) {
    return fetch('/wp-json/ds/v1/mkt-slide-images?' + new URLSearchParams({ s: q, cat: 'images', per_page: '8', page: '1' }), { credentials: 'include', headers: { 'X-WP-Nonce': nonce() } })
      .then(function (r) { return r.json(); }).then(function (j) { return (j.items || []).filter(function (it) { return it && it.id && it.full; }); }).catch(function () { return []; });
  }
  function photos(doc) {
    var used = {}, tries = [], seen = {};
    var words = String(doc.title || '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(' ').filter(function (w) { return w.length > 3 && !STOP.test(w); }).sort(function (a, b) { return b.length - a.length; });
    tries = [doc.title].concat(words).concat(['business']).filter(function (q) { if (!q || seen[q]) return false; seen[q] = 1; return true; });
    var pool = null;
    function find(i) {
      if (i >= tries.length) return Promise.resolve([]);
      return search(tries[i]).then(function (items) { return items.length ? items : find(i + 1); });
    }
    return find(0).then(function (items) {
      pool = items.sort(function (a, b) { return (a.tier === 'free' ? 0 : 1) - (b.tier === 'free' ? 0 : 1); });
      var next = function () { var it = pool.filter(function (x) { return !used[x.id]; })[0] || pool[0]; if (it) used[it.id] = 1; return it; };
      var c = next(); if (c) doc.cover = { q: '', pid: c.id, url: c.full, src: '' };
      doc.blocks.forEach(function (b) { if (/photo|image/i.test(String(b.t || '')) && !b.src) { var x = next(); if (x) { b.src = x.full; b.pid = x.id; } } });
    });
  }
  var busy = false;
  document.addEventListener('click', function (e) {
    var go = e.target.closest && e.target.closest('#dd-go');
    if (!go || busy) return;
    var s = state();
    if (!isFree(s)) return;                       // anything else: the website's normal generation
    e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
    if (s.text.length < 40) { alert('Paste the text you want laid out (at least a few sentences).'); return; }
    busy = true;
    var old = go.textContent; go.textContent = 'Creating your document…'; go.disabled = true;
    var doc;
    try { doc = build(s); } catch (err) { busy = false; go.textContent = old; go.disabled = false; alert('This text could not be laid out. Please try again.'); return; }
    photos(doc).catch(function () {}).then(function () {
      return fetch('/wp-json/ds/v1/save-doc', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json', 'X-WP-Nonce': nonce() }, body: JSON.stringify({ doc_id: 0, doc: doc }) });
    }).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); }).then(function (x) {
      if (!x.ok || !x.j || !x.j.doc_id) throw new Error((x.j && (x.j.message || x.j.code)) || 'save');
      location.href = '/ai-document/?doc=' + x.j.doc_id;
    }).catch(function (err) {
      busy = false; go.textContent = old; go.disabled = false;
      var m = String(err && err.message || '');
      alert(/saved_full/.test(m) ? 'Your saved documents are full. Delete one in My Creations and try again.' : 'The document could not be saved. Please try again.');
    });
  }, true);
})();
