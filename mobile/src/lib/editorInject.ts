// Runs inside the AI Presentation page (in the app) and reshapes the website's slide editor for a phone.
//
// VIEW page (opens first, after a presentation is generated or opened):
//   generated slides on top · the selected slide in the centre · layouts at the bottom
//   · Download / Animate / Preview / Edit design buttons. Nothing else.
// EDIT page (the Edit design button):
//   the selected slide, all the editing buttons and the slide selection. Done goes back to the view page.
export const EDITOR_INJECT = `
(function(){
  if (window.__dsEd) return; window.__dsEd = true;
  var doc = document.documentElement;
  var DARK = '__MODE__' === 'dark';
  var BG = DARK ? '#0b0f1e' : '#f4f5f9', BAR = DARK ? '#161b31' : '#ffffff', LINE = DARK ? '#262c48' : '#e4e6ef',
      TXT = DARK ? '#eef0f7' : '#141a30', BTN = DARK ? '#1f2541' : '#eef0f5';
  function post(o){ try { window.ReactNativeWebView.postMessage(JSON.stringify(o)); } catch(e){} }

  var hideCommon = 'html.ds-ed-view #dsp-ppt-toolbar, html.ds-ed-full #dsp-ppt-toolbar,' +
    'html.ds-ed-view #dsel-keys, html.ds-ed-full #dsel-keys, html.ds-ed-view .dsx-tact, html.ds-ed-view #ds-suji-btn, html.ds-ed-full #ds-suji-btn,' +
    'html.ds-ed-view #dsp-ppt-panel-left-header, html.ds-ed-full #dsp-ppt-panel-left-header,' +
    'html.ds-ed-view #dsds-tile, html.ds-ed-full #dsds-tile, html.ds-ed-view #dsp-ppt-panel-left-footer, html.ds-ed-full #dsp-ppt-panel-left-footer';
  var css = hideCommon + '{display:none !important}' +
    /* VIEW: slides on top, selected slide, layouts; no editing */
    'html.ds-ed-view #dsel-dock, html.ds-ed-view #dsel-panel, html.ds-ed-view #dsp-ppt-bottom-bar, html.ds-ed-view .vp-thumb-del,' +
    'html.ds-ed-view #ds-eap-btn, html.ds-ed-view #dsel-ov, html.ds-ed-view #vp-collapse-toggle, html.ds-ed-view #dsp-ppt-panel-right > :not(#dsp-ppt-canvas-area){display:none !important}' +
    'html.ds-ed-view #dsp-editor-fullscreen{padding-top:56px !important;padding-bottom:var(--ds-act-h,86px) !important;box-sizing:border-box !important;background:' + BG + ' !important}' +
    'html.ds-ed-view #dsp-ppt-workspace{height:100% !important}' +
    'html.ds-ed-view #dsp-ppt-panel-right{flex:1 1 auto !important;min-height:0 !important;display:flex !important;flex-direction:column !important}' +
    'html.ds-ed-view #dsp-ppt-canvas-area{flex:1 1 auto !important;min-height:0 !important;height:auto !important}' +
    'html.ds-ed-view #dsp-vp-panel{bottom:var(--ds-act-h,86px) !important}' +
    /* view page is look-only: the slide can't be tapped, nothing gets selected, no shape toolbar */
    'html.ds-ed-view #dsp-ppt-slide-outer, html.ds-ed-view #dsp-ppt-slide-outer *{pointer-events:none !important}' +
    'html.ds-ed-view #dsel-bar, html.ds-ed-view #dsel-ov, html.ds-ed-view .dsel-imgbtn{display:none !important}' +
    /* EDIT: selected slide + editing buttons + slide selection; no layouts / themes / designs */
    'html.ds-ed-full #dsp-vp-panel, html.ds-ed-full #dsp-ed-theme-trigger, html.ds-ed-full #ds-tpl-pick-btn{display:none !important}' +
    'html.ds-ed-full #dsp-editor-fullscreen{padding-top:56px !important;box-sizing:border-box !important;bottom:0 !important;height:100% !important}' +
    'html.ds-ed-full #dsel-dock .dsel-right{overflow-x:auto !important;flex-wrap:nowrap !important;scrollbar-width:none}' +
    'html.ds-ed-full #dsel-dock .dsel-right > *{flex:0 0 auto !important}' +
    /* no "Edit screen" switch in the app (the app has its own view / edit pages) */
    '.dsel-edscr{display:none !important}' +
    /* AI Document editor: the app's header has the back arrow; no keyboard-shortcut strip on a phone */
    'html.ds-doc-ed .dd-ed .dd-top .bk, html.ds-doc-ed #dsel-keys{display:none !important}' +
    /* keep the editor's bottom rows above the phone's navigation bar */
    'html.ds-ed-full #dsp-editor-fullscreen{padding-bottom:env(safe-area-inset-bottom,0px) !important}' +
    /* slide strip: copy / delete / hide icons in their own row above each picture, not on it */
    'html.ds-ed-full #dsp-ppt-panel-left{height:auto !important;min-height:0 !important;max-height:none !important;flex:0 0 auto !important}' +
    'html.ds-ed-full #dsp-ppt-thumbs{height:auto !important;max-height:none !important;align-items:flex-end !important}' +
    'html.ds-ed-full #dsp-ppt-thumbs .dsp-thumb-item{padding-top:26px !important;position:relative !important;height:auto !important}' +
    'html.ds-ed-full #dsp-ppt-thumbs .dsx-tact{top:0 !important;left:0 !important;right:0 !important;bottom:auto !important;justify-content:center !important;gap:4px !important;background:none !important;box-shadow:none !important;opacity:1 !important}' +
    /* the website page must never show under the editor */
    'html.ds-ed-view, html.ds-ed-view body, html.ds-ed-full, html.ds-ed-full body{overflow:hidden !important}' +
    /* app bars */
    '#ds-ed-top,#ds-ed-act{font-family:Poppins,system-ui,sans-serif;box-sizing:border-box}' +
    '#ds-ed-top{position:fixed;left:0;right:0;top:0;height:56px;z-index:100002;display:none;align-items:center;gap:6px;background:' + BAR + ' !important;border-bottom:1px solid ' + LINE + ';padding:0 10px 0 4px}' +
    '#ds-ed-top .b{width:44px;height:44px;display:grid;place-items:center;border:0;background:none !important;padding:0;color:' + TXT + ' !important}' +
    '#ds-ed-top .t{flex:1;font-size:16px;font-weight:600;color:' + TXT + ' !important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '#ds-ed-top .s{border:1px solid ' + LINE + ' !important;background:' + BAR + ' !important;color:' + TXT + ' !important;border-radius:999px;padding:7px 16px;font:600 13px Poppins,sans-serif;letter-spacing:.8px}' +
    '#ds-ed-top .d{background:#e7552f !important;border-color:#e7552f !important;color:#fff !important}' +
    '#ds-ed-act{position:fixed;left:0;right:0;bottom:0;z-index:100002;display:none;gap:8px;background:' + BAR + ' !important;border-top:1px solid ' + LINE + ';padding:10px 10px calc(env(safe-area-inset-bottom,0px) + 10px)}' +
    '#ds-ed-act button{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;border:0;border-radius:14px;padding:10px 2px;min-height:64px;' +
    'background:' + BTN + ' !important;color:' + TXT + ' !important;font:600 11px Poppins,system-ui,sans-serif;letter-spacing:.8px;text-transform:uppercase}' +
    '#ds-ed-act button.p{background:#e7552f !important;color:#fff !important}' +
    '#ds-ed-act svg,#ds-ed-top svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}' +
    'html.ds-ed-view #ds-ed-top, html.ds-ed-view #ds-ed-act, html.ds-ed-full #ds-ed-top{display:flex}' +
    'html.ds-ed-full #ds-ed-top .s.v, html.ds-ed-view #ds-ed-top .s.d{display:none}' +
    /* Slide animations panel: its own bottom bar (Download PPTX / Download video) */
    '#ds-an-act{position:fixed;left:0;right:0;bottom:0;z-index:2147483000;display:none;gap:8px;background:' + BAR + ' !important;border-top:1px solid ' + LINE + ';' +
    'padding:10px 10px calc(env(safe-area-inset-bottom,0px) + 10px);font-family:Poppins,system-ui,sans-serif;box-sizing:border-box}' +
    '#ds-an-act button{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;border:0;border-radius:14px;padding:10px 2px;min-height:64px;' +
    'background:' + BTN + ' !important;color:' + TXT + ' !important;font:600 11px Poppins,system-ui,sans-serif;letter-spacing:.8px;text-transform:uppercase}' +
    '#ds-an-act button.p{background:#e7552f !important;color:#fff !important}' +
    '#ds-an-act svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}' +
    'html.ds-an-open #ds-an-act{display:flex}' +
    'html.ds-an-open #ds-ed-act{display:none !important}' +
    'html.ds-an-open .dsan-ov.dsan-open .dsan-box{padding-bottom:calc(env(safe-area-inset-bottom,0px) + 92px) !important;box-sizing:border-box !important}';
  var st = document.createElement('style'); st.textContent = css; (document.head || doc).appendChild(st);

  var IC = {
    back: '<path d="M15 5l-7 7 7 7"/>',
    dl: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
    anim: '<path d="M6 4l13 8-13 8z"/><path d="M3 7v10"/>',
    prev: '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M10 9l5 2-5 2zM8 21h8"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/>'
  };
  var full = false, on = false;
  function click(sel){ var b = document.querySelector(sel); if (b) b.click(); return !!b; }
  function refit(){ setTimeout(function(){ window.dispatchEvent(new Event('resize')); }, 120); setTimeout(function(){ window.dispatchEvent(new Event('resize')); }, 600); }
  function actH(){ var a = document.getElementById('ds-ed-act'); if (a && a.offsetHeight) doc.style.setProperty('--ds-act-h', a.offsetHeight + 'px'); }
  function bars(){
    if (document.getElementById('ds-ed-top')) return;
    var top = document.createElement('div'); top.id = 'ds-ed-top';
    top.innerHTML = '<button class="b" aria-label="Back"><svg viewBox="0 0 24 24">' + IC.back + '</svg></button><div class="t"></div>' +
      '<button class="s v">SAVE</button><button class="s d">DONE</button>';
    top.querySelector('.b').onclick = function(){ if (full) view(); else post({ t:'leave' }); };
    top.querySelector('.s.v').onclick = function(){ click('#dsp-savebtn'); post({ t:'toast', msg:'Saved' }); };
    top.querySelector('.s.d').onclick = function(){ click('#dsp-savebtn'); view(); };
    var act = document.createElement('div'); act.id = 'ds-ed-act';
    act.innerHTML =
      '<button data-a="dl"><svg viewBox="0 0 24 24">' + IC.dl + '</svg>Download</button>' +
      '<button data-a="anim"><svg viewBox="0 0 24 24">' + IC.anim + '</svg>Animate</button>' +
      '<button data-a="prev"><svg viewBox="0 0 24 24">' + IC.prev + '</svg>Preview</button>' +
      '<button data-a="edit" class="p"><svg viewBox="0 0 24 24">' + IC.edit + '</svg>Edit design</button>';
    act.onclick = function(e){
      var b = e.target.closest('button'); if (!b) return;
      var a = b.getAttribute('data-a');
      if (a === 'dl') click('#dsp-buildbtn');
      else if (a === 'anim') click('#dsan-tb');
      else if (a === 'prev') click('#dssp-tb');
      else if (a === 'edit') edit();
    };
    document.body.appendChild(top); document.body.appendChild(act);
  }
  function title(){ var t = document.getElementById('dsp-etitle'); var el = document.querySelector('#ds-ed-top .t'); if (el) el.textContent = t ? t.textContent.trim() : 'Presentation'; }
  function deselect(){ try { document.dispatchEvent(new KeyboardEvent('keydown', { key:'Escape', code:'Escape', keyCode:27, bubbles:true })); } catch (e) {} }
  // the site limits the editor's height on phones, which let the page show underneath: fill the screen
  function fitEd(){
    var ed = document.getElementById('dsp-editor-fullscreen'); if (!ed || !on) return;
    ed.style.setProperty('top', '0px', 'important');
    ed.style.setProperty('height', window.innerHeight + 'px', 'important');
    ed.style.setProperty('bottom', 'auto', 'important');
  }
  window.addEventListener('resize', function(){ setTimeout(fitEd, 50); });
  // View page: the editor picks objects by screen position, so a clear cover sits over the slide and takes the taps
  function shield(){
    var sh = document.getElementById('ds-view-shield');
    var sl = document.getElementById('dsp-ppt-main-slide');
    if (!on || full || !sl || !doc.classList.contains('ds-ed-view')) { if (sh) sh.style.display = 'none'; return; }
    if (!sh) { sh = document.createElement('div'); sh.id = 'ds-view-shield'; document.body.appendChild(sh); }
    var r = sl.getBoundingClientRect();
    // another panel (Animate, Preview, Download…) open on top of the slide: step aside
    sh.style.display = 'none';
    var top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    var ed = document.getElementById('dsp-editor-fullscreen');
    if (!top || !ed || !ed.contains(top) || document.querySelector('.dsan-ov.dsan-open')) return;
    sh.style.cssText = 'position:fixed;z-index:100001;background:transparent;display:block;left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px';
  }
  setInterval(shield, 300);
  function view(){ deselect(); full = false; doc.classList.remove('ds-ed-full'); doc.classList.add('ds-ed-view'); fitEd(); setTimeout(actH, 50); refit(); }
  function edit(){ deselect(); full = true; doc.classList.remove('ds-ed-view'); doc.classList.add('ds-ed-full'); fitEd(); shield(); refit(); }
  function check(){
    var ed = document.querySelector('#dsp-editor-fullscreen.dsp-open');
    if (ed && !on) { on = true; bars(); title(); view(); post({ t:'editor', on:true }); }
    else if (!ed && on) { on = false; full = false; doc.classList.remove('ds-ed-view', 'ds-ed-full');
      var e2 = document.getElementById('dsp-editor-fullscreen'); if (e2) { e2.style.removeProperty('height'); e2.style.removeProperty('top'); e2.style.removeProperty('bottom'); } post({ t:'editor', on:false }); }
    else if (ed) { title(); fitEd(); }
  }
  setInterval(check, 600);
  // the phone's Back button while the editor is open: edit page -> view page -> leave
  window.__dsEdBack = function(){ if (full) view(); else post({ t:'leave' }); };

  /* ---------- Slide preview: turn the phone sideways (horizontal) or back (vertical) */
  (function(){
    var land = false, was = false;
    var st = document.createElement('style');
    st.textContent =
      '.ds-rot{display:inline-flex !important;align-items:center;gap:6px;color:#fff !important}' +
      '.ds-rot svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}' +
      'html.ds-land .dssp-strip{display:none !important}' +
      'html.ds-land .dssp-top{flex-basis:44px !important}';
    (document.head || document.documentElement).appendChild(st);
    var ICON = '<svg viewBox="0 0 24 24"><rect x="7" y="2" width="10" height="20" rx="2"/><path d="M3 8a9 9 0 0 1 4-4M21 16a9 9 0 0 1-4 4"/></svg>';
    function label(b){ b.innerHTML = ICON + (land ? 'Vertical' : 'Horizontal'); }
    function setLand(v){
      land = v; document.documentElement.classList.toggle('ds-land', v);
      post({ t:'orient', land: v });
      var b = document.querySelector('.ds-rot'); if (b) label(b);
      [200, 600, 1200].forEach(function(ms){ setTimeout(function(){ try { window.dispatchEvent(new Event('resize')); } catch (e) {} }, ms); });
    }
    setInterval(function(){
      var top = document.querySelector('.dssp-open .dssp-top');
      if (top) {
        was = true;
        [].forEach.call(top.querySelectorAll('.dssp-b'), function(x){
          if (/Thumbnails|\u26f6/.test(x.textContent)) x.style.display = land ? 'none' : '';
        });
        if (!top.querySelector('.ds-rot')) {
          var b = document.createElement('button'); b.type = 'button'; b.className = 'dssp-b ds-rot'; label(b);
          b.onclick = function(e){ e.preventDefault(); e.stopPropagation(); setLand(!land); };
          var x = top.querySelector('.dssp-x'); top.insertBefore(b, x || null);
        }
      } else if (was) { was = false; if (land) setLand(false); }
    }, 400);
    // the phone's Back button while sideways: turn upright first
    window.__dsPortrait = function(){ if (land) { setLand(false); return true; } return false; };
  })();

  /* ---------- AI Document: VIEW page (whole pages, nothing selectable, Download / Preview / Edit design)
                and EDIT page (all the editor's tools; Done goes back to the view page) ---------- */
  var docOpen = false, docFull = false, docFitT = 0, docKick = 0;
  (function(){
    // VIEW: keep the editor's own grid; fold its top and bottom rows away, stop it above our buttons,
    // hide every tool and selection guide. (Moving the pages area itself broke the editor's guides.)
    var c = 'html.ds-doc-view .dd-ed{grid-template-rows:0 1fr 0 !important;bottom:var(--ds-doc-act,84px) !important;height:auto !important}' +
      'html.ds-doc-view .dd-ed .dd-top, html.ds-doc-view .dd-ed .dd-bot{visibility:hidden !important;overflow:hidden !important;min-height:0 !important;height:0 !important;padding:0 !important;border:0 !important}' +
      'html.ds-doc-view #dsel-bar, html.ds-doc-view #dsel-dock, html.ds-doc-view #dsel-keys, html.ds-doc-view .dd-ed .dd-right, html.ds-doc-view #dde-pgb,' +
      'html.ds-doc-view #dsel-panel, html.ds-doc-view #dde-pga, html.ds-doc-view .dd-pgadd, html.ds-doc-view .dsd-cover-pic, html.ds-doc-view #dsel-ghost, html.ds-doc-view #dsel-ov{display:none !important}' +
      'html.ds-doc-view #dde-canvas{overflow-x:hidden !important}' +
      'html.ds-doc-ed #dsel-keys{display:none !important}' +
      'html.ds-doc-full .dd-ed .dd-top .bk{display:none !important}' +
      '#ds-doc-shield{position:absolute;left:0;top:0;right:0;bottom:0;z-index:60;background:transparent;display:none}' +
      'html.ds-doc-view #ds-doc-shield{display:block}' +
      /* the editor sits on a very high layer: our buttons go above it */
      '#ds-doc-act{position:fixed;left:0;right:0;bottom:0;z-index:2147483000;display:none;gap:8px;background:' + BAR + ';border-top:1px solid ' + LINE + ';' +
      'padding:10px 10px 10px;font-family:Poppins,system-ui,sans-serif;box-sizing:border-box}' +
      'html.ds-doc-view #ds-doc-act{display:flex}' +
      '#ds-doc-act button{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;border:0;border-radius:14px;padding:10px 2px;min-height:62px;' +
      'background:' + BTN + ' !important;color:' + TXT + ' !important;font:600 11px Poppins,system-ui,sans-serif;letter-spacing:.8px;text-transform:uppercase}' +
      '#ds-doc-act button.p{background:#e7552f !important;color:#fff !important}' +
      '#ds-doc-act svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}' +
      '#ds-doc-done{border:0;border-radius:999px;background:#e7552f;color:#fff;font:700 12px Poppins,system-ui,sans-serif;letter-spacing:.6px;padding:8px 16px;margin-right:6px}';
    var st = document.createElement('style'); st.textContent = c;
    (document.head || document.documentElement).appendChild(st);
  })();
  function docFit(){
    var b = document.querySelector('.dd-ed .dd-pill button[title="Fit width"]');
    if (b) b.click();
    var cv = document.getElementById('dde-canvas'); if (cv) cv.scrollLeft = 0;
    setTimeout(docCenter, 120);
  }
  // the editor leaves the fitted pages against the left: centre them on the view page
  function docCenter(){
    var z = document.getElementById('dde-zoom'), cv = document.getElementById('dde-canvas'), pg = document.querySelector('#dde-doc .dsd-doc');
    if (!z || !cv || !pg) return;
    if (docFull) { z.style.removeProperty('transform'); return; }
    var cur = parseFloat((z.style.transform || '').replace(/[^-0-9.]/g, '')) || 0;
    var c = cv.getBoundingClientRect(), r = pg.getBoundingClientRect();
    var mid = c.left + cv.clientWidth / 2, d = mid - (r.left + r.width / 2);
    if (Math.abs(d) > 1) z.style.setProperty('transform', 'translateX(' + Math.round(cur + d) + 'px)');
  }
  function docFitSoon(){ clearTimeout(docFitT); docFitT = setTimeout(docFit, 250); }
  // a page wider than the screen means the fit was lost (saved zoom, late layout): fit again
  function docTooWide(){
    var cv = document.getElementById('dde-canvas'), pg = document.querySelector('#dde-doc .dsd-doc');
    if (!cv || !pg) return false;
    var r = pg.getBoundingClientRect(), c = cv.getBoundingClientRect();
    return r.left < c.left - 2 || r.right > c.right + 2;
  }
  function docTopBtn(re){
    var bs = document.querySelectorAll('.dd-ed .dd-top button');
    for (var i = 0; i < bs.length; i++) if (re.test(bs[i].textContent)) return bs[i];
    return null;
  }
  function docBars(){
    if (!document.getElementById('ds-doc-act')) {
      var a = document.createElement('div'); a.id = 'ds-doc-act';
      a.innerHTML =
        '<button data-a="dl"><svg viewBox="0 0 24 24">' + IC.dl + '</svg>Download</button>' +
        '<button data-a="pv"><svg viewBox="0 0 24 24">' + IC.prev + '</svg>Preview</button>' +
        '<button data-a="ed" class="p"><svg viewBox="0 0 24 24">' + IC.edit + '</svg>Edit design</button>';
      a.onclick = function(e){
        var b = e.target.closest('button'); if (!b) return;
        var k = b.getAttribute('data-a');
        if (k === 'dl') { var d = docTopBtn(/download/i); if (d) d.click(); }
        else if (k === 'pv') { var p = docTopBtn(/preview/i); if (p) p.click(); }
        else docEdit();
      };
      document.body.appendChild(a);
    }
    var z = document.getElementById('dde-zoom');
    if (z && !document.getElementById('ds-doc-shield')) {
      var sh = document.createElement('div'); sh.id = 'ds-doc-shield'; z.appendChild(sh);
    }
    var top = document.querySelector('.dd-ed .dd-top');
    if (top && !document.getElementById('ds-doc-done')) {
      var dn = document.createElement('button'); dn.id = 'ds-doc-done'; dn.type = 'button'; dn.textContent = 'DONE';
      dn.onclick = function(){ docView(); };
      top.insertBefore(dn, top.firstChild);
    }
    var act = document.getElementById('ds-doc-act');
    if (act && act.offsetHeight) doc.style.setProperty('--ds-doc-act', act.offsetHeight + 'px');
  }
  function docView(){
    deselect(); docFull = false;
    doc.classList.remove('ds-doc-full'); doc.classList.add('ds-doc-view');
    post({ t:'docedit', on:false });
    docBars(); setTimeout(docFit, 150); setTimeout(docFit, 700);
  }
  function docEdit(){
    deselect(); docFull = true;
    doc.classList.remove('ds-doc-view'); doc.classList.add('ds-doc-full');
    var zz = document.getElementById('dde-zoom'); if (zz) zz.style.removeProperty('transform');
    post({ t:'docedit', on:true });
    setTimeout(docFit, 150); setTimeout(docFit, 700);
  }
  window.__dsDocBack = function(){ if (docFull) docView(); else post({ t:'leave' }); };
  // TEMPORARY test line: shows on the phone what the document page script sees (removed after testing)
  var docDiagN = 0;
  setInterval(function(){
    if (!/ai-document/.test(location.pathname) || ++docDiagN > 40) return;
    var ed = document.querySelector('.dd-ed'), pg = document.querySelector('#dde-doc .dsd-doc'), act = document.getElementById('ds-doc-act');
    var cv = document.getElementById('dde-canvas'), r = pg && pg.getBoundingClientRect();
    var fb = document.querySelector('.dd-ed .dd-pill button[title="Fit width"]');
    post({ t:'dbg', msg: 'w' + innerWidth + 'x' + innerHeight + ' ed' + (ed ? 1 : 0) + ' pg' + (pg ? Math.round(r.left) + '-' + Math.round(r.right) : 0) +
      ' cv' + (cv ? cv.clientWidth : '-') + ' fit' + (fb ? 1 : 0) + ' act' + (act ? getComputedStyle(act).display + '/' + act.offsetHeight + (act.getAttribute('data-ds-hidden') ? 'HID' : '') : 0) +
      ' cls:' + doc.className.replace(/ds-light|mode-light|theme-base/g, '').trim() + ' open' + (docOpen ? 1 : 0) + ' z' + ((document.getElementById('dde-z') || {}).textContent || '') });
  }, 1500);
  setInterval(function(){
    var ed = document.querySelector('.dd-ed');
    var pages = ed && ed.querySelector('#dde-doc .dsd-doc');
    if (pages && !docOpen) {
      docOpen = true; doc.classList.add('ds-doc-ed');
      docBars(); docView();
      // the pages are drawn in steps: fit a few times while they settle
      [300, 1200, 2500, 4500].forEach(function(ms){ setTimeout(docFit, ms); });
      docKick = 0;
    } else if (!pages && docOpen) {
      docOpen = false; docFull = false; doc.classList.remove('ds-doc-ed', 'ds-doc-view', 'ds-doc-full');
      post({ t:'docedit', on:false });
    } else if (docOpen) {
      docBars();
      if (!docFull && ++docKick % 2 === 0 && docTooWide()) docFit();
    }
  }, 500);
  window.addEventListener('resize', function(){ if (docOpen) docFitSoon(); });
  window.addEventListener('orientationchange', function(){ if (docOpen) setTimeout(docFit, 400); });

  /* ---------- Slide animations panel ---------- */
  function vis(el){ return !!(el && (el.offsetWidth || el.offsetHeight || el.getClientRects().length)); }
  function byText(root, re, sel){
    var els = (root || document).querySelectorAll(sel || 'button, a, [role="button"], [role="tab"]');
    for (var i = 0; i < els.length; i++) { var t = (els[i].textContent || '').replace(/\\s+/g, ' ').trim(); if (vis(els[i]) && re.test(t)) return els[i]; }
    return null;
  }
  function anPanel(){ return document.querySelector('.dsan-ov.dsan-open'); }
  var anOpen = false, anEl = null;
  function anBar(){
    if (document.getElementById('ds-an-act')) return;
    var a = document.createElement('div'); a.id = 'ds-an-act';
    a.innerHTML =
      '<button data-a="pptx"><svg viewBox="0 0 24 24">' + IC.dl + '</svg>Download PPTX</button>' +
      '<button data-a="video" class="p"><svg viewBox="0 0 24 24"><rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3"/></svg>Download video</button>';
    // the real download buttons live in the panel's "All 50 styles" tab: #dsan-dl (.pptx) and #dsan-dlv (.mp4)
    function viaAll(id, label){
      var p = anPanel() || document;
      var ready = function(){ var b = document.getElementById(id); return b && vis(b) && !b.disabled ? b : null; };
      var b0 = ready();
      if (b0) { go(b0); return; }
      var tab = byText(p, /all \d+ styles/i); if (tab) tab.click();
      post({ t:'toast', msg:'Loading your slides for the ' + label + '…' });
      // on a phone the deck can take a while to load into this tab: wait up to 90 s
      var n = 0, t = setInterval(function(){
        var b = ready();
        if (b) { clearInterval(t); go(b); return; }
        if (++n === 25) post({ t:'toast', msg:'Still loading your slides…' });
        if (n > 180) { clearInterval(t); post({ t:'toast', msg:'The ' + label + ' could not be prepared. Please try again.' }); }
      }, 500);
      function go(b){
        post({ t:'toast', msg: id === 'dsan-dlv' ? 'Making your video… keep the app open.' : 'Preparing your animated PowerPoint…' });
        b.scrollIntoView({ block:'center' });
        b.click();
      }
    }
    a.onclick = function(e){
      var b = e.target.closest('button'); if (!b) return;
      if (b.getAttribute('data-a') === 'pptx') viaAll('dsan-dl', 'PowerPoint');
      else viaAll('dsan-dlv', 'video');
    };
    document.body.appendChild(a);
  }
  setInterval(function(){
    var p = anPanel();
    if (p && !anOpen) { anOpen = true; anEl = p; anBar(); doc.classList.add('ds-an-open'); }
    else if (!p && anOpen) { anOpen = false; doc.classList.remove('ds-an-open'); anEl = null; }
  }, 500);
})(); true;`;
