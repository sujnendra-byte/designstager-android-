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
    var r = slZ.s > 1 && slZ.base ? slZ.base : sl.getBoundingClientRect();
    // another panel (Animate, Preview, Download…) open on top of the slide: step aside
    sh.style.display = 'none';
    var top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    var ed = document.getElementById('dsp-editor-fullscreen');
    if (!top || !ed || !ed.contains(top) || document.querySelector('.dsan-ov.dsan-open')) return;
    sh.style.cssText = 'position:fixed;z-index:100001;background:transparent;display:block;left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px';
  }
  setInterval(shield, 300);
  function view(){ deselect(); full = false; doc.classList.remove('ds-ed-full'); doc.classList.add('ds-ed-view'); fitEd(); setTimeout(actH, 50); refit(); }
  function edit(){ slReset(); deselect(); full = true; doc.classList.remove('ds-ed-view'); doc.classList.add('ds-ed-full'); fitEd(); shield(); refit(); }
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

  /* TEMPORARY test: on document pages, report pictures that fail to load (address only, no query values) */
  (function(){
    if (!/ai-document/.test(location.pathname)) return;
    var seen = {}, bad = [], n = 0;
    function short(u){ try { var x = new URL(u, location.href); return (x.host === location.host ? '' : x.host) + x.pathname.slice(-48) + (x.search ? '?' + Array.from(x.searchParams.keys()).join(',') : ''); } catch (e) { return String(u).slice(0, 40); } }
    function test(u){
      if (!u || seen[u] || /^data:/.test(u)) return; seen[u] = 1; n++;
      var im = new Image();
      im.onerror = function(){ bad.push(short(u)); report(); };
      im.src = u;
    }
    function report(){ post({ t:'dbg', msg: 'pictures checked ' + n + ', failed ' + bad.length + (bad.length ? ': ' + bad.slice(0, 4).join(' | ') : '') }); }
    var k = 0, iv = setInterval(function(){
      [].forEach.call(document.querySelectorAll('#dde-doc img, #dde-doc image'), function(e){ test(e.getAttribute('src') || e.getAttribute('href') || e.getAttribute('xlink:href')); });
      [].forEach.call(document.querySelectorAll('#dde-doc *'), function(e){
        var m = (e.getAttribute('style') || '').match(/url\\((?:&quot;|["'])?([^"')&]+)/); if (m) test(m[1]);
      });
      if (++k === 4 || k === 10) report();
      if (k > 12) clearInterval(iv);
    }, 2000);
  })();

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
    var c = 'html.ds-doc-view .dd-ed{grid-template-rows:0 1fr 0 !important;top:var(--ds-doc-top,104px) !important;bottom:var(--ds-doc-act,84px) !important;height:auto !important}' +
      /* page thumbnails along the top */
      '#ds-doc-pages{position:fixed;left:0;right:0;top:0;height:var(--ds-doc-top,104px);z-index:2147483000;display:none;gap:10px;align-items:center;overflow-x:auto;overflow-y:hidden;' +
      'padding:0 12px;box-sizing:border-box;background:' + BAR + ';border-bottom:1px solid ' + LINE + ';-webkit-overflow-scrolling:touch}' +
      'html.ds-doc-view #ds-doc-pages{display:flex}' +
      '#ds-doc-pages .th{flex:0 0 60px;height:85px;position:relative;overflow:hidden;border-radius:4px;background:#fff;border:2px solid transparent;box-shadow:0 1px 4px rgba(0,0,0,.25);padding:0;box-sizing:border-box}' +
      '#ds-doc-pages .th.on{border-color:#e7552f}' +
      '#ds-doc-pages .th .in{position:absolute;left:0;top:0;width:794px;transform-origin:0 0;pointer-events:none}' +
      '#ds-doc-pages .th i{position:absolute;left:3px;bottom:3px;font:700 10px Poppins,system-ui,sans-serif;font-style:normal;color:#fff;background:rgba(0,0,0,.6);border-radius:4px;padding:1px 5px}' +
      /* VIEW: the editor itself stays out of sight (its pages are copied into the app's own view) */
      'html.ds-doc-view .dd-ed{visibility:hidden !important}' +
      /* Layouts pop-up: the editor's "Designs for this document" list, choose one, then Select */
      '#ds-lay-bg{position:fixed;left:0;top:0;right:0;bottom:0;z-index:2147483100;background:rgba(0,0,0,.5);display:none}' +
      'html.ds-doc-lay #ds-lay-bg{display:block}' +
      'html.ds-doc-lay .dd-ed{z-index:2147483150 !important}' +
      'html.ds-doc-lay .dd-ed .dd-right, html.ds-doc-lay .dd-ed .dd-right *{visibility:visible !important}' +
      'html.ds-doc-lay .dd-ed .dd-right .rtabs, html.ds-doc-lay .dd-ed .dd-right .rtabs *, html.ds-doc-lay .dd-right .dd-pw-x{display:none !important}' +
      'html.ds-doc-lay .dd-ed .dd-right{display:block !important;position:fixed !important;left:0 !important;right:0 !important;top:calc(18vh + 52px) !important;bottom:72px !important;width:auto !important;height:auto !important;' +
      'z-index:2147483200 !important;background:' + BAR + ' !important;overflow-y:auto !important;overflow-x:hidden !important;padding:8px 0 !important;margin:0 !important;transform:none !important;box-shadow:none !important;border:0 !important}' +
      'html.ds-doc-lay #dde-pane > :not(#dde-ds){display:none !important}' +
      'html.ds-doc-lay #dde-pane{padding:0 !important;margin:0 !important;height:auto !important;overflow:visible !important}' +
      'html.ds-doc-lay #dde-ds{display:grid !important;grid-template-columns:repeat(3,1fr) !important;gap:10px !important;padding:0 12px 12px !important;overflow:visible !important}' +
      'html.ds-doc-lay #dde-ds > button{width:auto !important;max-width:none !important;margin:0 !important;border-radius:10px !important;outline:3px solid transparent;outline-offset:1px}' +
      'html.ds-doc-lay #dde-ds > button.ds-pick{outline-color:#e7552f !important}' +
      '#ds-lay-head,#ds-lay-foot{position:fixed;left:0;right:0;z-index:2147483300;display:none;align-items:center;gap:10px;padding:0 14px;box-sizing:border-box;background:' + BAR + ' !important;font-family:Poppins,system-ui,sans-serif}' +
      'html.ds-doc-lay #ds-lay-head, html.ds-doc-lay #ds-lay-foot{display:flex}' +
      '#ds-lay-head{top:18vh;height:52px;border-radius:18px 18px 0 0;border-bottom:1px solid ' + LINE + '}' +
      '#ds-lay-head b{flex:1;font:700 16px Poppins,system-ui,sans-serif;color:' + TXT + ' !important}' +
      '#ds-lay-head button{border:0;background:transparent !important;font-size:22px;color:' + TXT + ' !important;padding:4px 8px}' +
      '#ds-lay-foot{bottom:0;height:72px;border-top:1px solid ' + LINE + '}' +
      '#ds-lay-foot button{flex:1;height:48px;border-radius:14px;border:0;font:700 13px Poppins,system-ui,sans-serif;letter-spacing:.6px;text-transform:uppercase;background:' + BTN + ' !important;color:' + TXT + ' !important}' +
      '#ds-lay-foot button.p{background:#e7552f !important;color:#fff !important}' +
      '#ds-lay-foot button:disabled{opacity:.45}' +
      '#ds-doc-one{position:fixed;left:0;right:0;top:var(--ds-doc-top,104px);bottom:var(--ds-doc-act,84px);z-index:2147483000;display:none;' +
      'align-items:center;justify-content:center;overflow:hidden;background:' + BG + ' !important;touch-action:none}' +
      'html.ds-doc-view #ds-doc-one{display:flex}' +
      '.ds-pg{position:relative;overflow:hidden;background:#fff !important;box-shadow:0 4px 18px rgba(0,0,0,.25);flex:0 0 auto}' +
      '.ds-pg .in{position:absolute;left:0;top:0;width:794px;transform-origin:0 0;pointer-events:none}' +
      '#ds-doc-one .ds-pg{transform-origin:0 0;will-change:transform}' +
      '#ds-doc-one .nav{position:absolute;bottom:8px;left:50%;transform:translateX(-50%);font:600 11px Poppins,system-ui,sans-serif;color:#fff;background:rgba(0,0,0,.55);border-radius:999px;padding:3px 10px;pointer-events:none}' +
      /* the app's own full-screen preview */
      '#ds-doc-pv{position:fixed;left:0;top:0;right:0;bottom:0;z-index:2147483600;background:#0b0f1e !important;display:none;flex-direction:column;font-family:Poppins,system-ui,sans-serif;touch-action:none}' +
      '#ds-doc-pv.open{display:flex}' +
      '#ds-doc-pv .bar{flex:0 0 52px;display:flex;align-items:center;gap:8px;padding:0 10px;color:#fff;background:#0f1117 !important}' +
      '#ds-doc-pv .bar .c{flex:1;font:600 13px Poppins,system-ui,sans-serif;color:#cfd3e3 !important}' +
      '#ds-doc-pv .bar button{height:36px;min-width:36px;padding:0 12px;border:1px solid #2b3140 !important;border-radius:9px;background:#161a23 !important;color:#fff !important;font:600 12px Poppins,system-ui,sans-serif;display:inline-flex;align-items:center;gap:6px}' +
      '#ds-doc-pv .bar button.x{background:#dc2626 !important;border-color:#dc2626 !important}' +
      '#ds-doc-pv .bar svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}' +
      '#ds-doc-pv .st{flex:1;display:flex;align-items:center;justify-content:center;overflow:hidden;background:#0b0f1e !important}' +
      'html.ds-doc-view #dde-ds > button{flex:0 0 150px !important;width:150px !important;max-width:none !important;zoom:.6;margin:0 !important}' +
      'html.ds-doc-view .dd-ed .dd-top, html.ds-doc-view .dd-ed .dd-bot{visibility:hidden !important;overflow:hidden !important;min-height:0 !important;height:0 !important;padding:0 !important;border:0 !important}' +
      'html.ds-doc-view #dsel-bar, html.ds-doc-view #dsel-dock, html.ds-doc-view #dsel-keys, html.ds-doc-view #dde-pgb,' +
      'html.ds-doc-view #dsel-panel, html.ds-doc-view #dde-pga, html.ds-doc-view .dd-pgadd, html.ds-doc-view .dsd-cover-pic, html.ds-doc-view #dsel-ghost, html.ds-doc-view #dsel-ov{display:none !important}' +
      'html.ds-doc-view:not(.ds-doc-zoomed) #dde-canvas{overflow-x:hidden !important}' +
      'html.ds-doc-ed #dsel-keys{display:none !important}' +
      'html.ds-doc-full .dd-ed .dd-top .bk{display:none !important}' +
      '#ds-doc-shield{position:absolute;left:0;top:0;right:0;bottom:0;z-index:60;background:transparent;display:none}' +
      'html.ds-doc-view #ds-doc-shield{display:block}' +
      /* the editor sits on a very high layer: our buttons go above it */
      '#ds-doc-act{position:fixed;left:0;right:0;bottom:0;z-index:2147483000;display:none;gap:8px;background:' + BAR + ';border-top:1px solid ' + LINE + ';' +
      'padding:10px 10px 10px;font-family:Poppins,system-ui,sans-serif;box-sizing:border-box}' +
      'html.ds-doc-view #ds-doc-act{display:flex}' +
      '#ds-doc-act button{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;border:0;border-radius:14px;padding:10px 2px;min-height:62px;' +
      'background:' + BTN + ' !important;color:' + TXT + ' !important;font:600 11px Poppins,system-ui,sans-serif;letter-spacing:.3px;text-transform:uppercase}' +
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
    if (docFull || doc.classList.contains('ds-doc-zoomed')) { z.style.removeProperty('transform'); return; }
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
        '<button data-a="ly"><svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/></svg>Layouts</button>' +
        '<button data-a="ed" class="p"><svg viewBox="0 0 24 24">' + IC.edit + '</svg>Edit design</button>';
      a.onclick = function(e){
        var b = e.target.closest('button'); if (!b) return;
        var k = b.getAttribute('data-a');
        if (k === 'dl') { var d = docTopBtn(/download/i); if (d) d.click(); }
        else if (k === 'pv') docPreview();
        else if (k === 'ly') layOpen();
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
    var cv2 = document.getElementById('dde-canvas');
    if (cv2 && !cv2.__dsW) { cv2.__dsW = 1; cv2.addEventListener('scroll', function(){ if (!docFull) docWhere(); }, { passive: true }); }
  }
  /* page thumbnails: a small copy of the document, moved up to each page */
  var thSig = '', thBusy = 0;
  function docPages(){
    var doc0 = document.querySelector('#dde-doc .dsd-doc'); if (!doc0) return null;
    var H = doc0.offsetHeight, n = 0;
    var m = ((document.querySelector('.dd-ed .dd-bot') || {}).textContent || '').match(/(\\d+)\\s*\\/\\s*(\\d+)/);
    if (m) n = +m[2];
    if (!n) n = Math.max(1, Math.round(H / 1180));
    var stride = n > 1 ? (H - 1123) / (n - 1) : H;
    return { doc: doc0, n: n, stride: stride };
  }
  function docThumbs(force){
    var bar = document.getElementById('ds-doc-pages');
    if (!bar) { bar = document.createElement('div'); bar.id = 'ds-doc-pages'; document.body.appendChild(bar);
      bar.onclick = function(e){ var b = e.target.closest('.th'); if (b) docPick(+b.getAttribute('data-i')); }; }
    var P = docPages(); if (!P) return;
    var sig = P.n + ':' + P.doc.innerHTML.length;
    if (!force && sig === thSig) return;
    thSig = sig; setTimeout(function(){ docOne(true); }, 50);
    var sc = 56 / 794, html = '';
    bar.innerHTML = '';
    var src = docCopy(P.doc);
    for (var i = 0; i < P.n; i++) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'th' + (i === curPg ? ' on' : ''); b.setAttribute('data-i', i);
      var inn = document.createElement('div'); inn.className = 'in';
      inn.style.transform = 'scale(' + sc + ') translateY(' + (-Math.round(i * P.stride)) + 'px)';
      inn.appendChild(i === P.n - 1 ? src : src.cloneNode(true));
      b.appendChild(inn);
      var num = document.createElement('i'); num.textContent = i + 1; b.appendChild(num);
      bar.appendChild(b);
    }
  }
  function docGo(i){
    var P = docPages(), cv = document.getElementById('dde-canvas'); if (!P || !cv) return;
    var sc = P.doc.getBoundingClientRect().width / 794;
    var top = cv.scrollTop + (P.doc.getBoundingClientRect().top - cv.getBoundingClientRect().top) + i * P.stride * sc - 8;
    cv.scrollTop = top;   // straight there (a smooth scroll gets cut short by the editor)
    lastPg = i; docMark(i);
  }
  function docMark(i){
    var bs = document.querySelectorAll('#ds-doc-pages .th');
    for (var k = 0; k < bs.length; k++) bs[k].classList.toggle('on', k === i);
    var b = bs[i], bar = document.getElementById('ds-doc-pages');
    if (b && bar) { var l = b.offsetLeft - bar.clientWidth / 2 + b.offsetWidth / 2; try { bar.scrollTo({ left: l, behavior: 'smooth' }); } catch (e) { bar.scrollLeft = l; } }
  }
  var lastPg = 0;
  function docWhere(){
    var P = docPages(), cv = document.getElementById('dde-canvas'); if (!P || !cv) return;
    var sc = P.doc.getBoundingClientRect().width / 794;
    var y = cv.getBoundingClientRect().top + cv.clientHeight / 3 - P.doc.getBoundingClientRect().top;
    var i = Math.max(0, Math.min(P.n - 1, Math.floor(y / (P.stride * sc))));
    if (i !== lastPg) { lastPg = i; docMark(i); }
  }
  // A copy of the document for pictures. Every id gets a new name (so it can't clash with the real page)
  // and links to those ids (picture frames, gradients, clip shapes) are renamed too: removing the ids
  // broke the frames, so cover photos showed only their coloured shape.
  var copyN = 0;
  function docCopy(docEl){
    var k = '_c' + (++copyN), h = docEl.innerHTML;
    h = h.replace(/\\bid="([^"]+)"/g, 'id="$1' + k + '"')
         .replace(/url\\((&quot;|["']?)#([^)"'&]+)\\1\\)/g, 'url($1#$2' + k + '$1)')
         .replace(/(href=")#([^"]+)"/g, '$1#$2' + k + '"');
    var src = docEl.cloneNode(false);
    src.removeAttribute('id'); src.style.transform = 'none'; src.style.margin = '0';
    src.innerHTML = h;
    return src;
  }
  // a copy of page i of the document at size w x h (nothing in it can be touched)
  function pageCopy(i, w){
    var P = docPages(); if (!P) return null;
    var sc = w / 794;
    var box = document.createElement('div'); box.className = 'ds-pg';
    box.style.width = Math.round(w) + 'px'; box.style.height = Math.round(1123 * sc) + 'px';
    var inn = document.createElement('div'); inn.className = 'in';
    inn.style.transform = 'scale(' + sc + ') translateY(' + (-Math.round(i * P.stride)) + 'px)';
    var src = docCopy(P.doc);
    inn.appendChild(src); box.appendChild(inn);
    return box;
  }
  var curPg = 0, oneSig = '', oneZ = { s: 1, x: 0, y: 0 };
  function docOne(force){
    var host = document.getElementById('ds-doc-one');
    if (!host) { host = document.createElement('div'); host.id = 'ds-doc-one'; document.body.appendChild(host); oneTouch(host); }
    var P = docPages(); if (!P) return;
    if (curPg > P.n - 1) curPg = P.n - 1;
    var hw = host.clientWidth, hh = host.clientHeight; if (!hw || !hh) return;
    var sig = curPg + ':' + hw + 'x' + hh + ':' + thSig;
    if (!force && sig === oneSig) return;
    oneSig = sig;
    var w = Math.min(hw - 24, (hh - 20) * 794 / 1123);
    var pg = pageCopy(curPg, w); if (!pg) return;
    host.innerHTML = ''; host.appendChild(pg);
    var nv = document.createElement('div'); nv.className = 'nav'; nv.textContent = (curPg + 1) + ' / ' + P.n; host.appendChild(nv);
    oneZ = { s: 1, x: 0, y: 0 };
  }
  function docPick(i){
    var P = docPages(); if (!P) return;
    curPg = Math.max(0, Math.min(P.n - 1, i)); docMark(curPg); docOne(true);
  }
  // centre page: swipe for the next / previous page, two fingers zoom this page only, one finger moves a zoomed page
  function oneTouch(host){
    var g = null;
    function pg(){ return host.querySelector('.ds-pg'); }
    function apply(){ var p = pg(); if (p) p.style.transform = oneZ.s > 1 ? 'translate(' + oneZ.x + 'px,' + oneZ.y + 'px) scale(' + oneZ.s + ')' : ''; }
    function clamp(){ var p = pg(); if (!p) return; var w = p.offsetWidth, h = p.offsetHeight;
      oneZ.x = Math.min(0, Math.max(w - w * oneZ.s, oneZ.x)); oneZ.y = Math.min(0, Math.max(h - h * oneZ.s, oneZ.y)); }
    host.addEventListener('touchstart', function(e){
      e.preventDefault(); e.stopPropagation();
      var t = e.touches, p = pg(); if (!p) return;
      var r = p.getBoundingClientRect(), base = { left: r.left - oneZ.x, top: r.top - oneZ.y };
      if (t.length >= 2) g = { k: 'z', d0: tdist(t), m: tmid(t), s0: oneZ.s, x0: oneZ.x, y0: oneZ.y, b: base };
      else g = { k: oneZ.s > 1 ? 'pan' : 'swipe', x: t[0].clientX, y: t[0].clientY, ox: oneZ.x, oy: oneZ.y };
    }, { passive: false });
    host.addEventListener('touchmove', function(e){
      e.preventDefault(); e.stopPropagation(); if (!g) return;
      var t = e.touches;
      if (g.k === 'z' && t.length >= 2) {
        var ns = Math.max(1, Math.min(4, g.s0 * tdist(t) / g.d0));
        var px = g.m.x - g.b.left, py = g.m.y - g.b.top;
        oneZ.x = px - (px - g.x0) * ns / g.s0; oneZ.y = py - (py - g.y0) * ns / g.s0; oneZ.s = ns; clamp(); apply();
      } else if (g.k === 'pan' && t.length === 1) {
        oneZ.x = g.ox + t[0].clientX - g.x; oneZ.y = g.oy + t[0].clientY - g.y; clamp(); apply();
      }
    }, { passive: false });
    host.addEventListener('touchend', function(e){
      e.preventDefault(); e.stopPropagation(); if (!g || e.touches.length) return;
      if (g.k === 'z' && oneZ.s < 1.05) { oneZ = { s: 1, x: 0, y: 0 }; apply(); }
      if (g.k === 'swipe') {
        var ct = e.changedTouches[0], dx = ct.clientX - g.x, dy = ct.clientY - g.y;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3) docPick(curPg + (dx < 0 ? 1 : -1));
      }
      g = null;
    }, { passive: false });
  }
  // Preview: the pages full screen, arrows, and turning the phone sideways
  var pvLand = false;
  function docPreview(){
    var pv = document.getElementById('ds-doc-pv');
    var ROT = '<svg viewBox="0 0 24 24"><rect x="7" y="2" width="10" height="20" rx="2"/><path d="M3 8a9 9 0 0 1 4-4M21 16a9 9 0 0 1-4 4"/></svg>';
    if (!pv) {
      pv = document.createElement('div'); pv.id = 'ds-doc-pv';
      pv.innerHTML = '<div class="bar"><span class="c"></span><button data-a="p">\u2039</button><button data-a="n">\u203a</button>' +
        '<button data-a="r" class="r"></button><button data-a="x" class="x">\u2715 Exit</button></div><div class="st"></div>';
      document.body.appendChild(pv);
      pv.querySelector('.bar').onclick = function(e){
        var b = e.target.closest('button'); if (!b) return; var a = b.getAttribute('data-a');
        if (a === 'p') pvShow(curPg - 1); else if (a === 'n') pvShow(curPg + 1);
        else if (a === 'r') { pvLand = !pvLand; post({ t:'orient', land: pvLand }); pvLabel(); setTimeout(function(){ pvShow(curPg); }, 500); setTimeout(function(){ pvShow(curPg); }, 1200); }
        else pvClose();
      };
      var sx = 0, sy = 0;
      pv.querySelector('.st').addEventListener('touchstart', function(e){ e.preventDefault(); sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: false });
      pv.querySelector('.st').addEventListener('touchend', function(e){ e.preventDefault(); var t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3) pvShow(curPg + (dx < 0 ? 1 : -1)); }, { passive: false });
      window.addEventListener('resize', function(){ if (pv.classList.contains('open')) setTimeout(function(){ pvShow(curPg); }, 150); });
      function pvLabel(){ pv.querySelector('.r').innerHTML = ROT + (pvLand ? 'Vertical' : 'Horizontal'); }
      pv.__label = pvLabel;
    }
    pv.__label(); pv.classList.add('open'); post({ t:'docpreview', on:true }); pvShow(curPg);
  }
  function pvShow(i){
    var pv = document.getElementById('ds-doc-pv'), P = docPages(); if (!pv || !P) return;
    curPg = Math.max(0, Math.min(P.n - 1, i));
    var st = pv.querySelector('.st'), w = Math.min(st.clientWidth - 16, (st.clientHeight - 16) * 794 / 1123);
    var pg = pageCopy(curPg, w); st.innerHTML = ''; if (pg) st.appendChild(pg);
    pv.querySelector('.c').textContent = 'Page ' + (curPg + 1) + ' of ' + P.n;
    docMark(curPg); oneSig = '';
  }
  function pvClose(){
    var pv = document.getElementById('ds-doc-pv'); if (!pv) return;
    pv.classList.remove('open');
    if (pvLand) { pvLand = false; post({ t:'orient', land: false }); }
    post({ t:'docpreview', on:false });
    setTimeout(function(){ docOne(true); }, 400);
  }
  window.__dsDocPvBack = function(){ if (doc.classList.contains('ds-doc-lay')) { layClose(); return true; } var pv = document.getElementById('ds-doc-pv'); if (pv && pv.classList.contains('open')) { pvClose(); return true; } return false; };
  var layPick = null, layPass = false;
  function layOpen(){
    docLayouts();
    if (!document.getElementById('ds-lay-head')) {
      var bg = document.createElement('div'); bg.id = 'ds-lay-bg'; bg.onclick = layClose;
      var hd = document.createElement('div'); hd.id = 'ds-lay-head'; hd.innerHTML = '<b>Layouts</b><button type="button">\u2715</button>';
      hd.querySelector('button').onclick = layClose;
      var ft = document.createElement('div'); ft.id = 'ds-lay-foot';
      ft.innerHTML = '<button type="button" data-a="c">Cancel</button><button type="button" data-a="s" class="p" disabled>Select</button>';
      ft.onclick = function(e){ var b = e.target.closest('button'); if (!b) return; if (b.getAttribute('data-a') === 'c') layClose(); else laySelect(); };
      document.body.appendChild(bg); document.body.appendChild(hd); document.body.appendChild(ft);
      // while the pop-up is open a tap only chooses a layout; Select applies it
      document.addEventListener('click', function(e){
        if (layPass || !doc.classList.contains('ds-doc-lay')) return;
        var b = e.target.closest && e.target.closest('#dde-ds > button'); if (!b) return;
        e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
        if (layPick) layPick.classList.remove('ds-pick');
        layPick = b; b.classList.add('ds-pick');
        document.querySelector('#ds-lay-foot .p').disabled = false;
      }, true);
    }
    if (layPick) layPick.classList.remove('ds-pick'); layPick = null;
    document.querySelector('#ds-lay-foot .p').disabled = true;
    doc.classList.add('ds-doc-lay'); post({ t:'docpreview', on:true });
    var r = document.querySelector('.dd-ed .dd-right'); if (r) r.scrollTop = 0;
  }
  function layClose(){ doc.classList.remove('ds-doc-lay'); if (layPick) layPick.classList.remove('ds-pick'); layPick = null; post({ t:'docpreview', on:false }); }
  function laySelect(){
    var b = layPick; layClose(); if (!b) return;
    layPass = true; try { b.click(); } finally { layPass = false; }
    post({ t:'toast', msg:'Applying layout…' });
    [700, 1600, 3000].forEach(function(ms){ setTimeout(function(){ docThumbs(true); docOne(true); }, ms); });
  }
  function docLayouts(){
    // the editor's side panel opens on its DESIGN tab: that list is the Layouts row
    var t = document.querySelector('.dd-ed .dd-right .rtabs button');
    if (t && !t.classList.contains('on')) t.click();
  }
  function docView(){
    deselect(); docFull = false;
    doc.classList.remove('ds-doc-full'); doc.classList.add('ds-doc-view');
    post({ t:'docedit', on:false });
    docBars(); docLayouts(); docThumbs(true); docOne(true); setTimeout(docFit, 150); setTimeout(docFit, 700);
    [400, 1500, 3000].forEach(function(ms){ setTimeout(function(){ docThumbs(false); docOne(false); }, ms); });
  }
  function docEdit(){
    deselect(); docFull = true; doc.classList.remove('ds-doc-zoomed');
    doc.classList.remove('ds-doc-view'); doc.classList.add('ds-doc-full');
    var zz = document.getElementById('dde-zoom'); if (zz) zz.style.removeProperty('transform');
    post({ t:'docedit', on:true });
    setTimeout(docFit, 150); setTimeout(docFit, 700);
  }
  window.__dsDocBack = function(){ if (docFull) docView(); else post({ t:'leave' }); };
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
      if (!docFull && ++docKick % 2 === 0 && !doc.classList.contains('ds-doc-zoomed') && !pinch && docTooWide()) docFit();
      if (!docFull && docKick % 4 === 0) { docLayouts(); docThumbs(false); }
      if (!docFull) docOne(false);
    }
  }, 500);
  window.addEventListener('resize', function(){ if (docOpen) docFitSoon(); });
  window.addEventListener('orientationchange', function(){ if (docOpen) setTimeout(docFit, 400); });

  /* ---------- Two-finger zoom: only the page / slide in the middle grows; nothing else on screen changes,
                and two fingers never select or move anything ---------- */
  var pinch = null, slZ = { s: 1, x: 0, y: 0, base: null }, pan = null;
  function tdist(t){ var dx = t[0].clientX - t[1].clientX, dy = t[0].clientY - t[1].clientY; return Math.sqrt(dx * dx + dy * dy) || 1; }
  function tmid(t){ return { x: (t[0].clientX + t[1].clientX) / 2, y: (t[0].clientY + t[1].clientY) / 2 }; }
  function inside(el, x, y){ if (!el) return false; var r = el.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; }
  function zPct(){ return parseFloat(((document.getElementById('dde-z') || {}).textContent || '').replace(/[^0-9.]/g, '')) || 0; }
  function zBtn(t){ return document.querySelector('.dd-ed .dd-pill button[title="' + t + '"]'); }
  function slApply(sl){
    sl.style.transformOrigin = '0 0';
    sl.style.transform = slZ.s > 1 ? 'translate(' + slZ.x + 'px,' + slZ.y + 'px) scale(' + slZ.s + ')' : '';
    if (sl.parentElement) sl.parentElement.style.overflow = slZ.s > 1 ? 'hidden' : '';
  }
  function slClamp(){
    var b = slZ.base; if (!b) return;
    var minX = b.width - b.width * slZ.s, minY = b.height - b.height * slZ.s;
    slZ.x = Math.min(0, Math.max(minX, slZ.x)); slZ.y = Math.min(0, Math.max(minY, slZ.y));
  }
  function slReset(){ var sl = document.getElementById('dsp-ppt-main-slide'); slZ = { s: 1, x: 0, y: 0, base: null }; if (sl) slApply(sl); }
  document.addEventListener('touchstart', function(e){
    var t = e.touches;
    if (t.length === 1 && slZ.s > 1 && on && !full) {
      var sh = document.getElementById('ds-view-shield');
      if (sh && inside(sh, t[0].clientX, t[0].clientY)) { pan = { x: t[0].clientX, y: t[0].clientY, ox: slZ.x, oy: slZ.y }; }
      return;
    }
    if (t.length !== 2) return;
    var m = tmid(t);
    var cv = document.getElementById('dde-canvas'), sl = document.getElementById('dsp-ppt-main-slide');
    if (docOpen && docFull && cv && inside(cv, m.x, m.y)) {
      var pg = document.querySelector('#dde-doc .dsd-doc'), r = pg.getBoundingClientRect();
      pinch = { k: 'doc', d0: tdist(t), m: m, p0: zPct(), r: 1, fx: (m.x - r.left) / r.width, fy: (m.y - r.top) / r.height };
    } else if (on && !full && sl && inside(sl.parentElement || sl, m.x, m.y)) {
      if (!slZ.base) { var tr = sl.style.transform; sl.style.transform = ''; slZ.base = sl.getBoundingClientRect(); sl.style.transform = tr; }
      pinch = { k: 'slide', d0: tdist(t), m: m, s0: slZ.s, x0: slZ.x, y0: slZ.y };
    } else if (on && full && sl && inside(sl.parentElement || sl, m.x, m.y)) {
      pinch = { k: 'none' };   // edit page: two fingers on the slide do nothing (no selecting, no moving)
    } else return;
    pan = null;
    e.stopPropagation(); e.preventDefault();
    deselect();
  }, { capture: true, passive: false });
  document.addEventListener('touchmove', function(e){
    if (pan && e.touches.length === 1) {
      var sl0 = document.getElementById('dsp-ppt-main-slide'); if (!sl0) return;
      slZ.x = pan.ox + (e.touches[0].clientX - pan.x); slZ.y = pan.oy + (e.touches[0].clientY - pan.y);
      slClamp(); slApply(sl0); e.stopPropagation(); e.preventDefault(); return;
    }
    if (!pinch) return;
    e.stopPropagation(); e.preventDefault();
    if (e.touches.length < 2 || pinch.k === 'none') return;
    var r = tdist(e.touches) / pinch.d0;
    if (pinch.k === 'doc') {
      // live preview while the fingers move; the real zoom is set when they lift
      pinch.r = Math.max(0.5, Math.min(4, r));
      var z = document.getElementById('dde-zoom');
      if (z) { var zr = z.getBoundingClientRect(); z.style.transformOrigin = (pinch.m.x - zr.left) + 'px ' + (pinch.m.y - zr.top) + 'px'; z.style.transform = 'scale(' + pinch.r + ')'; }
    } else {
      var sl = document.getElementById('dsp-ppt-main-slide'), b = slZ.base; if (!sl || !b) return;
      var ns = Math.max(1, Math.min(4, pinch.s0 * r));
      // keep the point between the fingers still
      var px = pinch.m.x - b.left, py = pinch.m.y - b.top;
      slZ.x = px - (px - pinch.x0) * ns / pinch.s0; slZ.y = py - (py - pinch.y0) * ns / pinch.s0; slZ.s = ns;
      slClamp(); slApply(sl);
    }
  }, { capture: true, passive: false });
  function pinchEnd(e){
    if (pan && e.touches.length === 0) { pan = null; return; }
    if (!pinch) return;
    e.stopPropagation(); if (e.cancelable) e.preventDefault();
    if (e.touches.length > 0) return;      // wait for the last finger
    var P = pinch; pinch = null;
    if (P.k === 'slide') { if (slZ.s < 1.05) slReset(); setTimeout(deselect, 30); return; }
    if (P.k !== 'doc') { setTimeout(deselect, 30); return; }
    var z = document.getElementById('dde-zoom'); if (z) { z.style.removeProperty('transform-origin'); z.style.removeProperty('transform'); }
    var steps = Math.round(Math.log(P.r) / Math.log(1.2));
    if (P.r < 1 && doc.classList.contains('ds-doc-zoomed') && steps <= -1 && P.p0 / Math.pow(1.2, -steps) <= 45) steps = -99;
    if (steps <= -99 || (P.r < 1 && !doc.classList.contains('ds-doc-zoomed'))) {
      doc.classList.remove('ds-doc-zoomed'); docFit(); setTimeout(deselect, 30); return;   // back to the whole page
    }
    if (!steps) { if (!docFull) docCenter(); setTimeout(deselect, 30); return; }
    var b = zBtn(steps > 0 ? 'Zoom in' : 'Zoom out');
    for (var i = 0; i < Math.min(8, Math.abs(steps)); i++) if (b) b.click();
    doc.classList.add('ds-doc-zoomed');
    if (z) z.style.removeProperty('transform');
    // keep the spot between the fingers where it was
    setTimeout(function(){
      var cv = document.getElementById('dde-canvas'), pg = document.querySelector('#dde-doc .dsd-doc'); if (!cv || !pg) return;
      var r2 = pg.getBoundingClientRect();
      cv.scrollLeft += (r2.left + P.fx * r2.width) - P.m.x;
      cv.scrollTop += (r2.top + P.fy * r2.height) - P.m.y;
      deselect();
    }, 120);
  }
  document.addEventListener('touchend', pinchEnd, { capture: true, passive: false });
  document.addEventListener('touchcancel', pinchEnd, { capture: true, passive: false });
  // the editor uses pointer/mouse events too: while two fingers are down they go nowhere
  ['pointerdown', 'pointermove', 'pointerup', 'mousedown', 'mousemove', 'mouseup', 'click'].forEach(function(n){
    document.addEventListener(n, function(e){ if (pinch || (pan && n !== 'click')) { e.stopPropagation(); if (e.cancelable) e.preventDefault(); } }, true);
  });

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
