/* DesignStager · AI Charts, simple input (same on the website and in the app)
 * One box for numbers, a pasted table or a description; the page works out which it is.
 * A "Use AI" switch replaces "Update with AI / Preserve my text"; "Upload file" keeps CSV / Excel upload.
 * It only rearranges the chart page's own controls: the page's own buttons and fields still do the work.
 */
(function () {
  if (window.__dsxCharts) return;
  window.__dsxCharts = 1;

  var css = document.createElement('style');
  css.textContent =
    '.dsx-on .dsch-modes, .dsx-on .dsch-aims, .dsx-on #dsch-in, .dsx-on .dsx-hide{display:none !important}' +
    '@media (max-width:760px){.dsch-grid{grid-template-columns:minmax(0,1fr) !important}.dsch-card{max-width:100% !important;min-width:0 !important;box-sizing:border-box !important}}' +
    '#dsx-wrap{margin:4px 0 18px}' +
    '#dsx-box{width:100%;box-sizing:border-box;min-height:130px;resize:vertical;border:1.5px solid #d9dce6;border-radius:12px;padding:12px 14px;font:inherit;font-size:14.5px;line-height:1.5;background:#fff;color:#141a30}' +
    '#dsx-box:focus{outline:none;border-color:#2f6fe7;box-shadow:0 0 0 3px rgba(47,111,231,.15)}' +
    '#dsx-tools{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:8px}' +
    '#dsx-up{display:inline-flex;align-items:center;gap:6px;border:1px solid #d9dce6;background:#fff;color:#141a30;border-radius:999px;padding:7px 14px;font:inherit;font-size:13px;font-weight:600;cursor:pointer}' +
    '#dsx-up svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}' +
    '#dsx-kind{font-size:12.5px;color:#6b7280}' +
    '#dsx-ai{display:flex;align-items:center;gap:12px;margin-top:14px;padding:12px 14px;border:1px solid #e4e6ef;border-radius:12px;cursor:pointer;background:#fff}' +
    '#dsx-ai .t{flex:1;min-width:0}' +
    '#dsx-ai .t b{display:block;font-size:14px;color:#141a30}' +
    '#dsx-ai .t small{display:block;font-size:12.5px;color:#6b7280;margin-top:2px}' +
    '#dsx-ai input{position:absolute;opacity:0;pointer-events:none}' +
    '#dsx-ai i{flex:0 0 auto;width:46px;height:26px;border-radius:999px;background:#cfd3df;position:relative;transition:background .2s}' +
    '#dsx-ai i:after{content:"";position:absolute;left:3px;top:3px;width:20px;height:20px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.25);transition:left .2s}' +
    '#dsx-ai input:checked + i{background:#2f6fe7}' +
    '#dsx-ai input:checked + i:after{left:23px}' +
    '#dsx-warn{display:none;margin-top:10px;padding:10px 12px;border-radius:10px;background:#fff4e5;color:#9a4b00;font-size:13px}';
  (document.head || document.documentElement).appendChild(css);

  function $(s, r) { return (r || document).querySelector(s); }
  function setVal(el, v) {
    if (!el) return;
    var proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    var set = Object.getOwnPropertyDescriptor(proto, 'value').set;
    set.call(el, v);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }
  function mode(m) {
    var b = $('.dsch-mode[data-mode="' + m + '"]');
    if (b && !b.classList.contains('on')) b.click();
  }
  // what did the user type? a pasted table, a few numbers, or a description
  function kind(t) {
    t = (t || '').trim();
    if (!t) return 'describe';
    var lines = t.split(/\r?\n/).filter(function (l) { return l.trim(); });
    var nums = (t.match(/-?\d+(?:[.,]\d+)?/g) || []).length;
    var tabular = lines.length >= 2 && lines.filter(function (l) { return /\t/.test(l) || (l.match(/[,;|]/g) || []).length >= 2; }).length >= 2;
    if (tabular && nums >= 2) return 'paste';
    if (nums >= 2) return 'numbers';
    return 'describe';
  }
  var LABEL = { paste: 'Reading this as a table', numbers: 'Reading this as your numbers', describe: 'Reading this as a description' };

  var last = '';
  function apply() {
    var box = $('#dsx-box'); if (!box) return;
    var t = box.value, k = kind(t);
    var kl = $('#dsx-kind'); if (kl) kl.textContent = t.trim() ? LABEL[k] : '';
    var sig = k + '|' + t; if (sig === last) return; last = sig;
    mode(k);
    setTimeout(function () {
      if (k === 'paste') { setVal($('#dsch-paste'), t); setVal($('#dsch-prompt'), ''); }
      else if (k === 'numbers') { setVal($('#dsch-nums'), t); setVal($('#dsch-prompt'), ''); }
      else setVal($('#dsch-prompt'), t);
    }, 30);
    warn(false);
  }
  function ai(on) {
    var b = $('.dsch-aim[data-aim="' + (on ? 'ai' : 'preserve') + '"]');
    if (b && !b.classList.contains('on')) b.click();
    var s = $('#dsx-ai small');
    if (s) s.textContent = on ? 'AI writes the title, units and insights for you' : 'Keeps your exact words and numbers — AI only picks the chart';
    warn(false);
  }
  function warn(show) { var w = $('#dsx-warn'); if (w) w.style.display = show ? 'block' : 'none'; }

  function build() {
    var card = $('.dsch-card'), modes = card && $('.dsch-modes', card), prompt = $('#dsch-prompt');
    if (!card || !modes || !prompt || $('#dsx-wrap')) return;
    card.classList.add('dsx-on');
    // the site's own labels for "AI use" and the description box are hidden too
    var aims = $('.dsch-aims', card);
    if (aims && aims.previousElementSibling && aims.previousElementSibling.classList.contains('dsch-l')) aims.previousElementSibling.classList.add('dsx-hide');
    if (prompt.previousElementSibling && prompt.previousElementSibling.classList.contains('dsch-l')) prompt.previousElementSibling.classList.add('dsx-hide');
    prompt.classList.add('dsx-hide');

    var w = document.createElement('div'); w.id = 'dsx-wrap';
    w.innerHTML =
      '<label class="dsch-l" for="dsx-box">Your numbers or chart idea</label>' +
      '<textarea id="dsx-box" rows="5" placeholder="Type numbers: Jan 120, Feb 135, Mar 150\nPaste a table from Excel or Google Sheets\nOr describe it: sales by month for a bakery"></textarea>' +
      '<div id="dsx-tools"><button type="button" id="dsx-up"><svg viewBox="0 0 24 24"><path d="M12 16V4M7 9l5-5 5 5M4 20h16"/></svg>Upload file (CSV, Excel)</button><span id="dsx-kind"></span></div>' +
      '<label id="dsx-ai"><span class="t"><b>Use AI</b><small></small></span><input type="checkbox" checked><i></i></label>' +
      '<div id="dsx-warn">Add your numbers, or turn on <b>Use AI</b> so it can make sample data from your description.</div>';
    modes.parentNode.insertBefore(w, modes);

    var box = $('#dsx-box'), t = null;
    // keep anything already typed in the site's fields
    var start = ($('#dsch-paste') || {}).value || ($('#dsch-nums') || {}).value || prompt.value || '';
    if (start) box.value = start;
    box.addEventListener('input', function () { clearTimeout(t); t = setTimeout(apply, 250); });
    box.addEventListener('blur', apply);

    var cb = $('#dsx-ai input');
    var aiOn = $('.dsch-aim.on'); cb.checked = !aiOn || aiOn.getAttribute('data-aim') !== 'preserve';
    cb.addEventListener('change', function () { ai(cb.checked); });
    ai(cb.checked);

    $('#dsx-up').addEventListener('click', function () {
      mode('paste');
      setTimeout(function () {
        var up = $('#dsch-upload') || $('#dsch-file');
        if (!up) return;
        up.click();
        // when the file has been read into the site's table box, show it in ours
        var before = ($('#dsch-paste') || {}).value || '', n = 0;
        var iv = setInterval(function () {
          var p = $('#dsch-paste'), v = p ? p.value : '';
          if ((v && v !== before) || ++n > 240) {
            clearInterval(iv);
            if (v && v !== before) { box.value = v; last = 'paste|' + v; var kl = $('#dsx-kind'); if (kl) kl.textContent = LABEL.paste; }
          }
        }, 500);
      }, 60);
    });

    // without AI there must be numbers to draw
    document.addEventListener('click', function (e) {
      var go = e.target.closest && e.target.closest('.dsch-go');
      if (!go) return;
      apply();
      if (!cb.checked && kind(box.value) === 'describe') {
        e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
        warn(true); box.focus();
      }
    }, true);
    if (start) apply();
  }
  build();
  var tries = 0, iv = setInterval(function () { build(); if ($('#dsx-wrap') || ++tries > 120) clearInterval(iv); }, 500);
})();
