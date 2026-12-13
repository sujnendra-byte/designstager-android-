// A designstager.com page inside the app, already logged in (tool pages, Marketplace Elements…).
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, BackHandler, Linking, Platform, View } from 'react-native';
import { WebView as RNWebView, WebViewMessageEvent } from 'react-native-webview';

// The library's type definitions don't match this React version yet; the component itself works.
const WebView = RNWebView as unknown as React.ComponentType<any>;
import { router } from 'expo-router';
import * as ScreenOrientation from 'expo-screen-orientation';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EDITOR_INJECT } from '../lib/editorInject';
import { AI_CHARTS_SIMPLE } from '../lib/aiChartsSimple';
import { DOC_STANDARD } from '../lib/docStandard';
import { T } from './ui';
import { SITE, webUrl } from '../lib/api';
import { downloadAndShare, saveBase64AndShare } from '../lib/download';
import { C } from '../lib/theme';

// Runs inside the page: hides the website header/footer and the site-owner assistant,
// and hands downloads (PPTX, DOCX, images) to the app.
const INJECT = `
(function(){
  if (window.__dsAppWeb) return; window.__dsAppWeb = true;
  // the page follows the app's Light / Dark setting
  var mode = '__MODE__';
  try { localStorage.setItem('ds-theme', mode); } catch (e) {}
  if (mode === 'light') document.documentElement.classList.remove('ds-dark', 'mode-dark');
  var css = 'html body #masthead, html body .site-header, html body .elementor-location-header,' +
    'html body .elementor-location-footer, html body footer.site-footer, html body #colophon,' +
    /* the website's own tool buttons and the credits / + Buy row: the app has its own */
    'html body .dst-bar, html body .dst-bar + div, html body .dstv-bar, html body .dstv-bar + div,' +
    /* AI Cloud Architecture page: its tool tabs and "Generate full deck / individual slides …" mode row */
    'html body .dsas,' +
    /* "AI Studio / Video Generator ★ 577 cr" line: the app shows the credits itself */
    'html body .dsAI-bc, html body .dsAIV-bc, html body .ds-mkt-type-toggle,' +
    /* site header on phones (Astra mobile header), stronger than the pages' own header styles */
    'html body #masthead#masthead, html body #ast-mobile-header, html body .ast-mobile-header-wrap, html body .main-header-bar-wrap,' +
    '[class*="kodee"], [id*="kodee"], [id*="hostinger" i], [class*="hostinger" i], [class*="hts-chatbot"], iframe[src*="hostinger"]{display:none !important}' +
    'html body{display:block !important}' +
    'html body .skip-link, html body a[href="#content"].screen-reader-text, html body .ast-skip-link{display:none !important}' +
    /* Android enlarges small text on its own ("font boosting"), which made slide previews overlap */
    'html, body, body *{-webkit-text-size-adjust:100% !important;text-size-adjust:100% !important}';
  /* Marketplace Elements on a phone: categories as one swipeable row of chips, two elements per row */
  css += 'html body .ds-mkt-sb{padding:8px 10px !important;border:0 !important}' +
    'html body .ds-mel-nav .ds-mkt-mains{display:flex !important;flex-direction:row !important;flex-wrap:nowrap !important;overflow-x:auto !important;gap:8px !important;align-items:center !important;padding-bottom:4px !important;scrollbar-width:none}' +
    'html body .ds-mel-nav .ds-mkt-main-btn{flex:0 0 auto !important;width:auto !important;margin:0 !important;padding:8px 14px !important;border-radius:999px !important;font-size:12px !important;white-space:nowrap !important}' +
    'html body .ds-mel-grid{grid-template-columns:1fr 1fr !important;gap:10px !important}';
  /* Elements: Style and Categories as dropdowns, so the elements are right below them */
  css += '.ds-mel-styles,.ds-mel-cats{display:none !important}.ds-mel-nav h3.ds-sel-h{display:none !important}' +
    '.ds-mel-sel{display:block;width:100%;margin:6px 0 8px;padding:10px 12px;border:1px solid #d9dce6;border-radius:12px;background:#fff;font:600 13px Poppins,system-ui,sans-serif;color:#141a30}';
  function melSync(box, label, getItems){
    if (!box || !box.parentNode) return;
    var items = getItems(box);
    var sig = items.map(function(x){ return x.t; }).join('|');
    var prev = box.previousElementSibling;
    var sel = prev && prev.classList && prev.classList.contains('ds-mel-sel') ? prev : null;
    var h = sel ? sel.previousElementSibling : prev;
    if (h && h.tagName === 'H3') h.classList.add('ds-sel-h');
    if (!sel) {
      sel = document.createElement('select'); sel.className = 'ds-mel-sel'; sel.setAttribute('aria-label', label);
      box.parentNode.insertBefore(sel, box);
      sel.addEventListener('change', function(){ var it = getItems(box)[sel.selectedIndex]; if (it) it.el.click(); });
    }
    if (sel.dataset.sig !== sig) {
      sel.dataset.sig = sig;
      sel.innerHTML = items.map(function(x){ return '<option>' + label + ': ' + x.t.replace(/</g, '&lt;') + '</option>'; }).join('');
    }
    var on = -1; for (var i = 0; i < items.length; i++) if (items[i].on) { on = i; break; }
    if (on >= 0 && sel.selectedIndex !== on) sel.selectedIndex = on;
  }
  setInterval(function(){
    if (!document.querySelector('.ds-mel-nav')) return;
    melSync(document.querySelector('.ds-mel-styles'), 'Style', function(b){
      return [].map.call(b.querySelectorAll('a'), function(a){ return { el:a, t:a.textContent.trim(), on:a.classList.contains('on') }; });
    });
    melSync(document.querySelector('.ds-mel-cats'), 'Category', function(b){
      return [].map.call(b.querySelectorAll('li > a'), function(a){
        var n = a.querySelector('span'), c = a.querySelector('i');
        return { el:a, t:(n ? n.textContent : a.textContent).trim() + (c ? ' (' + c.textContent.trim() + ')' : ''), on:a.classList.contains('active') };
      });
    });
  }, 700);
  /* One feature per screen: the app opens a page with ?ds_mode= (AI Presentation) or ?ds_tab= (Audio studio),
     picks that mode / tab, and hides the page's other feature buttons */
  css += 'html body #dsqs .md, html body .dsaaTabs{display:none !important}';
  /* The page is always exactly as wide as the phone and never zooms as a whole (a wide part inside a page
     made the phone lay the whole page out twice as wide, so everything looked blown up and cut off) */
  (function(){
    var V = 'width=device-width, initial-scale=1, minimum-scale=1, maximum-scale=1, user-scalable=no';
    function vp(){
      var ms = document.querySelectorAll('meta[name="viewport"]'), m = ms[0];
      for (var i = 1; i < ms.length; i++) ms[i].parentNode.removeChild(ms[i]);
      if (!m) { if (!document.head) return; m = document.createElement('meta'); m.name = 'viewport'; document.head.appendChild(m); }
      if (m.getAttribute('content') !== V) m.setAttribute('content', V);
    }
    vp(); document.addEventListener('DOMContentLoaded', vp); setInterval(vp, 1000);
  })();
  /* Individual Slides: one column. Under the Theme colours a short Template row (chosen one + 2 more + See all)
     sits above Generate; "See all" opens every template full screen; tapping one selects it and comes straight
     back to the "Selected design" preview. (Website parts: #dsig-screen, #dsig-side, #dsig-main, .dsig-card.on) */
  (function(){
    var css = document.createElement('style');
    css.textContent =
      'html.ds-sig #dsig-screen{flex-direction:column !important}' +
      'html.ds-sig #dsig-side{width:100% !important;max-width:none !important;flex:1 1 0 !important;min-height:0 !important;height:100% !important;border:0 !important}' +
      'html.ds-sig #dsig-side .dsig-sb{flex:1 1 0 !important;min-height:0 !important;overflow-y:auto !important}' +
      'html.ds-sig #dsig-main{position:fixed !important;left:0 !important;top:0 !important;right:0 !important;bottom:0 !important;width:auto !important;max-width:none !important;' +
      'z-index:2147483200 !important;transform:translateX(110%);transition:transform .25s ease;background:#fff !important}' +
      'html.ds-sig.ds-tpl-open #dsig-main, html.ds-sig.ds-tpl-busy #dsig-main{transform:none}' +
      'html.ds-sig #dsig-top{flex-wrap:wrap !important}' +
      'html.ds-sig #dsig-close{display:none !important}' +
      /* compact top of the full-screen list so the templates get most of the screen */
      'html.ds-sig #dsig-top > h2, html.ds-sig #dsig-count{display:none !important}' +
      'html.ds-sig #dsig-top{flex-wrap:nowrap !important;gap:8px !important;padding:8px 12px !important;min-height:0 !important;height:auto !important}' +
      'html.ds-sig #dsig-q{flex:1 1 auto !important;min-width:0 !important;width:auto !important;height:38px !important;margin:0 !important}' +
      'html.ds-sig #dsig-mkt{flex:0 0 auto !important;white-space:nowrap !important;height:38px !important;margin:0 !important;font-size:12px !important;padding:0 10px !important}' +
      'html.ds-sig #dsig-tabs{flex-wrap:nowrap !important;overflow-x:auto !important;padding:6px 12px !important;min-height:0 !important}' +
      'html.ds-sig #dsig-look{padding:4px 12px 8px !important;min-height:0 !important}' +
      'html.ds-sig #dsig-look > span{display:none !important}' +
      'html.ds-sig #dsig-lk{flex-wrap:nowrap !important;overflow-x:auto !important}' +
      'html.ds-sig #dsig-lk button{flex:0 0 auto !important}' +
      'html.ds-sig #ds-tpl-top{padding:6px 12px !important}' +
      /* scrolling down the list tucks the search and style rows away; scrolling up brings them back */
      'html.ds-sig.ds-tpl-down #dsig-top, html.ds-sig.ds-tpl-down #dsig-look, html.ds-sig.ds-tpl-down #dsig-tabs, html.ds-sig.ds-tpl-down #ds-tpl-top{display:none !important}' +
      'html.ds-sig #dsig-grid{grid-template-columns:1fr 1fr !important}' +
      '#ds-tpl-row{margin:14px 0 4px}' +
      '#ds-tpl-row .hd{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px}' +
      '#ds-tpl-row .hd b{font:700 13px Poppins,system-ui,sans-serif;color:#6b7280}' +
      '#ds-tpl-row .hd button{border:0;background:transparent !important;color:#e7552f !important;font:600 13px Poppins,system-ui,sans-serif;padding:4px 0}' +
      '#ds-tpl-row .cards{display:grid;grid-template-columns:1fr 1fr;gap:10px}' +
      '#ds-tpl-row .c{position:relative;border:2px solid #e4e6ef;border-radius:10px;overflow:hidden;background:#fff !important;padding:0;cursor:pointer;min-height:60px}' +
      '#ds-tpl-row .c.on{border-color:#e7552f}' +
      '#ds-tpl-row .c .dsig-card{pointer-events:none;margin:0 !important;border:0 !important;box-shadow:none !important}' +
      '#ds-tpl-row .c.more{display:flex;align-items:center;justify-content:center;flex-direction:column;gap:4px;min-height:96px;background:#fff4ef !important;border-style:dashed;border-color:#e7552f;' +
      'font:600 12.5px Poppins,system-ui,sans-serif;color:#e7552f}' +
      '#ds-tpl-row .c.more i{font-style:normal;font-size:20px}' +
      '#ds-tpl-top{display:flex;align-items:center;gap:10px;padding:10px 14px;background:#fff !important;border-bottom:1px solid #e4e6ef}' +
      '#ds-tpl-top b{flex:1;font:700 16px Poppins,system-ui,sans-serif;color:#141a30}' +
      '#ds-tpl-top button{border:0;background:#eef0f5 !important;color:#141a30 !important;border-radius:999px;font:600 13px Poppins,system-ui,sans-serif;padding:8px 16px}';
    (document.head || document.documentElement).appendChild(css);
    function cards(){ return [].slice.call(document.querySelectorAll('#dsig-grid .dsig-card')); }
    function closeAll(){ document.documentElement.classList.remove('ds-tpl-open'); document.documentElement.classList.remove('ds-tpl-down'); }
    var sig = '';
    function row(){
      var scr = document.getElementById('dsig-screen'), side = document.getElementById('dsig-side');
      var openNow = !!(scr && side && scr.offsetWidth && innerWidth < 760);
      document.documentElement.classList.toggle('ds-sig', openNow);
      if (!openNow) return;
      var busy = document.getElementById('dsig-busy');
      document.documentElement.classList.toggle('ds-tpl-busy', !!(busy && busy.offsetWidth && getComputedStyle(busy).display !== 'none' && getComputedStyle(busy).visibility !== 'hidden'));
      var main = document.getElementById('dsig-main');
      if (main && !document.getElementById('ds-tpl-top')) {
        var tp = document.createElement('div'); tp.id = 'ds-tpl-top';
        tp.innerHTML = '<b>Choose a template</b><button type="button">Done</button>';
        tp.querySelector('button').onclick = closeAll;
        main.insertBefore(tp, main.firstChild);
      }
      var box = document.getElementById('ds-tpl-row');
      if (!box) {
        box = document.createElement('div'); box.id = 'ds-tpl-row';
        box.innerHTML = '<div class="hd"><b>Template</b><button type="button" data-a="all">See all ›</button></div><div class="cards"></div>';
        box.onclick = function(e){
          var b = e.target.closest('[data-a], [data-i]'); if (!b) return;
          if (b.getAttribute('data-a') === 'all') { document.documentElement.classList.add('ds-tpl-open'); return; }
          var cs = cards(), c = cs[+b.getAttribute('data-i')]; if (c) c.click();
          sig = ''; setTimeout(row, 80);
        };
        var sb = side.querySelector('.dsig-sb');
        if (sb) sb.appendChild(box); else side.appendChild(box);
      }
      var cs = cards(), selI = -1;
      for (var i = 0; i < cs.length; i++) if (cs[i].classList.contains('on')) { selI = i; break; }
      var show = [];
      if (selI >= 0) show.push(selI);
      for (var k = 0; k < cs.length && show.length < 3; k++) if (k !== selI) show.push(k);
      var s2 = show.join(',') + '|' + selI + '|' + cs.length + '|' + (cs[0] ? cs[0].textContent.length : 0);
      if (s2 === sig) return; sig = s2;
      var wrap = box.querySelector('.cards'); wrap.innerHTML = '';
      var tw = (wrap.clientWidth - 10) / 2 - 4;
      show.forEach(function(ix){
        var b = document.createElement('div'); b.className = 'c' + (ix === selI ? ' on' : ''); b.setAttribute('data-i', ix);
        var cl = cs[ix].cloneNode(true); cl.classList.remove('on');
        [].forEach.call(cl.querySelectorAll('[id]'), function(x){ x.removeAttribute('id'); });
        var ow = cs[ix].offsetWidth || 230;
        cl.style.width = ow + 'px'; cl.style.zoom = String(tw > 0 ? tw / ow : 0.7);
        b.appendChild(cl); wrap.appendChild(b);
      });
      var more = document.createElement('div'); more.className = 'c more'; more.setAttribute('data-a', 'all');
      more.innerHTML = '<i>☰</i>See all templates'; wrap.appendChild(more);
    }
    // choosing a template in the full-screen list brings you straight back
    document.addEventListener('click', function(e){
      if (!document.documentElement.classList.contains('ds-tpl-open')) return;
      var c = e.target.closest && e.target.closest('#dsig-grid .dsig-card');
      if (c) setTimeout(function(){ closeAll(); sig = ''; row(); var sd = document.getElementById('dsig-big'); if (sd && sd.scrollIntoView) sd.scrollIntoView({ block: 'center' }); }, 250);
    }, false);
    // hide / show the search and style rows with the scroll direction of the list
    var lastY = 0;
    document.addEventListener('scroll', function(e){
      var w = e.target; if (!w || w.id !== 'dsig-wrap') return;
      var y = w.scrollTop, H = document.documentElement;
      if (y > lastY + 6 && y > 10) H.classList.add('ds-tpl-down');
      else if (y < lastY - 12 || y < 20) H.classList.remove('ds-tpl-down');
      lastY = y;
    }, true);
    setInterval(row, 700);
    window.__dsTplBack = function(){ if (document.documentElement.classList.contains('ds-tpl-open')) { closeAll(); return true; } return false; };
  })();
  /* ?ds_pick=design|theme&ds_type=report: show only the website's own design (or colour theme) gallery for that
     document type; tapping one sends it back to the app's document start screen instead of changing this page. */
  (function(){
    var m = location.search.match(/[?&]ds_pick=(design|theme)/); if (!m) return;
    var kind = m[1], tm = location.search.match(/[?&]ds_type=([a-z0-9_]+)/), type = tm ? tm[1] : '';
    var css = document.createElement('style');
    css.textContent =
      'html.ds-pick body > *:not(.dd-gal){visibility:hidden !important}' +
      'html.ds-pick .dd-gal{position:fixed !important;left:0 !important;top:0 !important;right:0 !important;bottom:0 !important;width:auto !important;height:auto !important;z-index:2147483600 !important;background:#fff !important;padding:0 !important;visibility:visible !important}' +
      'html.ds-pick .dd-gal *{visibility:visible}' +
      'html.ds-pick .dd-gbox{width:100% !important;max-width:none !important;height:100% !important;max-height:none !important;margin:0 !important;border-radius:0 !important;display:flex !important;flex-direction:column !important}' +
      'html.ds-pick .dd-gx{display:none !important}' +
      'html.ds-pick #dd-ggrid{flex:1 1 auto !important;overflow-y:auto !important;grid-template-columns:1fr 1fr !important;gap:10px !important;padding:10px !important}' +
      'html.ds-pick #ds-pick-wait{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;font:600 14px Poppins,system-ui,sans-serif;color:#6b7280;background:#fff;z-index:2147483500;visibility:visible !important}';
    (document.head || document.documentElement).appendChild(css);
    var started = false, tries = 0;
    var iv = setInterval(function(){
      if (!document.body) return;
      if (!document.documentElement.classList.contains('ds-pick')) {
        document.documentElement.classList.add('ds-pick');
        var w = document.createElement('div'); w.id = 'ds-pick-wait'; w.textContent = kind === 'theme' ? 'Loading colours…' : 'Loading designs…'; document.body.appendChild(w);
      }
      if (document.querySelector('.dd-gal #dd-ggrid')) { var ww = document.getElementById('ds-pick-wait'); if (ww) ww.remove(); clearInterval(iv); return; }
      if (++tries > 120) { clearInterval(iv); return; }
      if (started) return;
      var tile = type && document.querySelector('button.dd-tt-i[data-ttype="' + type + '"]');
      var links = document.querySelectorAll('button.lnk');
      if (!links.length) return;
      started = true;
      if (tile && !tile.classList.contains('on')) tile.click();
      setTimeout(function(){
        var re = kind === 'theme' ? /Theme/i : /View All/i, l = null;
        [].forEach.call(document.querySelectorAll('button.lnk'), function(b){ if (!l && re.test(b.textContent)) l = b; });
        if (l) l.click(); else started = false;
      }, 700);
    }, 300);
    document.addEventListener('click', function(e){
      var b = e.target.closest && e.target.closest(kind === 'theme' ? '.dd-gal [data-theme]' : '.dd-gal [data-tpl]');
      if (!b) return;
      e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
      var id = b.getAttribute(kind === 'theme' ? 'data-theme' : 'data-tpl') || '';
      var nm = (b.querySelector('b') || b).textContent.replace(/\s+/g, ' ').trim().replace(/PRO$/, '').trim().slice(0, 40);
      post({ t:'pick', kind: kind, id: id, name: nm || (kind === 'theme' ? 'Design colours' : id), pro: /\bPRO\b/.test(b.textContent) });
    }, true);
  })();
  /* An idea typed on the app's Home screen (?ds_prompt=…) goes into the tool's main text box */
  (function(){
    var m = location.search.match(/[?&]ds_prompt=([^&]*)/); if (!m) return;
    var idea = ''; try { idea = decodeURIComponent(m[1].replace(/\\+/g, ' ')); } catch (e) { return; }
    if (!idea) return;
    var tries = 0, t = setInterval(function(){
      var boxes = [].slice.call(document.querySelectorAll('.dsaaPane.on textarea, #dsp-prompt textarea, textarea'));
      var ta = boxes.filter(function(x){ return x.offsetParent && !x.disabled && !x.readOnly; })[0];
      if (ta) {
        clearInterval(t);
        var set = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
        set.call(ta, idea);
        ta.dispatchEvent(new Event('input', { bubbles: true })); ta.dispatchEvent(new Event('change', { bubbles: true }));
      } else if (++tries > 80) clearInterval(t);
    }, 300);
  })();
  (function(){
    var q = location.search, mode = (q.match(/[?&]ds_mode=([a-z]+)/) || [])[1], tab = (q.match(/[?&]ds_tab=([a-z]+)/) || [])[1];
    if (!mode && !tab) return;
    var tries = 0, t = setInterval(function(){
      var b = mode ? document.querySelector('#dsqs .md button[data-m="' + mode + '"]') : document.querySelector('.dsaaTabs button[data-tab="' + tab + '"]');
      if (b) { clearInterval(t); if (!b.classList.contains('on')) b.click(); }
      else if (++tries > 60) clearInterval(t);
    }, 250);
  })();
  /* AI Cloud Architecture on a phone: the Prompt panel hides behind a small icon. Label the icon "Prompt"
     and open the panel once when the page first shows, so people see where to describe their diagram. */
  css += 'html body #dsArch .ds-mobtog{width:auto !important;padding:0 10px !important;gap:4px;display:inline-flex !important;align-items:center}' +
    'html body #dsArch .ds-mobtog::after{content:"Prompt";font:600 12px Poppins,system-ui,sans-serif}';
  (function(){
    if (!/ai-cloud-architecture/.test(location.pathname)) return;
    var tries = 0, t = setInterval(function(){
      var b = document.querySelector('#dsArch .ds-mobtog'), ta = document.getElementById('dsArchPrompt');
      if (b && ta && b.offsetParent) {
        clearInterval(t);
        if (!ta.offsetParent || ta.getBoundingClientRect().width < 20) b.click();
      } else if (++tries > 120) clearInterval(t);
    }, 500);
  })();
  function addCss(){ if (document.getElementById('ds-app-web')) return; var s=document.createElement('style'); s.id='ds-app-web'; s.textContent=css; (document.head||document.documentElement).appendChild(s); }
  addCss(); document.addEventListener('DOMContentLoaded', addCss);
  // Hostinger's site assistant ("Agent" / Kodee) is for the site owner, never for app users.
  // Find it by what it says, not by its name, so a rename doesn't bring it back.
  var HOST = /hostinger agent|log in with hostinger|chat with hostinger|kodee/i;
  function topLayer(el){
    var top = null, p = el;
    while (p && p !== document.body && p !== document.documentElement) {
      var cs = getComputedStyle(p);
      if (cs.position === 'fixed' || cs.position === 'sticky' || +cs.zIndex > 1000) top = p;
      p = p.parentElement || (p.getRootNode && p.getRootNode().host) || null;
    }
    return top || el;
  }
  function hide(el){ if (el && el.style) { el.style.setProperty('display', 'none', 'important'); el.setAttribute('data-ds-hidden', '1'); } }
  function killHost(){
    if (!document.body) return;
    var fr = document.querySelectorAll('iframe');
    for (var i = 0; i < fr.length; i++) { if (/hostinger|kodee/i.test(fr[i].src || '') || /hostinger|kodee|agent/i.test((fr[i].id || '') + ' ' + (fr[i].className || ''))) hide(topLayer(fr[i])); }
    var all = document.body.querySelectorAll('*');
    for (var j = 0; j < all.length; j++) {
      var e = all[j];
      if (e.getAttribute('data-ds-hidden')) continue;
      var tag = e.tagName.toLowerCase();
      if (/hostinger|kodee/.test(tag) || /hostinger|kodee/i.test((e.id || '') + ' ' + (typeof e.className === 'string' ? e.className : ''))) { hide(e); continue; }
      if (e.shadowRoot && HOST.test(e.shadowRoot.textContent || '')) { hide(topLayer(e)); continue; }
      if (!e.children.length && HOST.test(e.textContent || '')) hide(topLayer(e));
    }
    // Panels whose words can't be read (inside a frame or a closed widget): look at what covers the
    // middle of the screen. If it is not part of designstager.com, hide it.
    var pts = [[0.5, 0.5], [0.5, 0.3], [0.5, 0.7]];
    for (var k = 0; k < pts.length; k++) {
      var c = document.elementFromPoint(innerWidth * pts[k][0], innerHeight * pts[k][1]);
      if (!c || c === document.body || c === document.documentElement) continue;
      var top = topLayer(c);
      if (top === c && getComputedStyle(c).position !== 'fixed') continue;   // nothing floating there
      if (ours(top) || ours(c)) continue;
      var t = top.tagName.toLowerCase();
      var foreign = (c.tagName === 'IFRAME' && !/designstager\\.com|youtube|vimeo|google/i.test(c.src || '')) ||
        (t.indexOf('-') > 0 && !/^ds/.test(t)) || (c.tagName.indexOf('-') > 0 && !/^ds/i.test(c.tagName)) ||
        (c.shadowRoot === null && c.tagName.indexOf('-') > 0);
      if (foreign) { hide(top); post({ t:'diag', msg:'hid ' + t + (top.id ? '#' + top.id : '') + ' / ' + c.tagName.toLowerCase() + ' ' + String(c.src || c.className || '').slice(0, 60) }); }
    }
  }
  function ours(el){
    for (var p = el; p && p !== document.body; p = p.parentElement) {
      var n = ((p.id || '') + ' ' + (typeof p.className === 'string' ? p.className : '')).toLowerCase();
      if (/(^|\\s|-)(ds|dsp|dsan|dssp|dsel|dsds|dsx|vp|ds-ed|ds-an|dst|elementor|suji)[-_a-z0-9]*/.test(n) || /^ds/.test(p.id || '')) return true;
    }
    return false;
  }
  setInterval(killHost, 700);
  document.addEventListener('DOMContentLoaded', killHost);
  setInterval(function(){
    document.documentElement.classList.remove('kodee-sidebar-active');
    if (document.body) document.body.classList.remove('kodee-sidebar-active');
  }, 800);
  function post(o){ try { window.ReactNativeWebView.postMessage(JSON.stringify(o)); } catch(e){} }
  function name(a, href){
    var n = (a && a.getAttribute && a.getAttribute('download')) || '';
    if (!n && href && !/^(blob|data):/.test(href)) n = decodeURIComponent(href.split('?')[0].split('/').pop() || '');
    return n || ('designstager-' + Date.now());
  }
  function sendBlob(b, n){
    post({ t:'toast', msg:'Preparing download…' });
    var r = new FileReader();
    r.onload = function(){ var s = String(r.result); post({ t:'file', name:n, mime:b.type||'application/octet-stream', data:s.slice(s.indexOf(',')+1) }); };
    r.readAsDataURL(b);
  }
  function handle(href, n){
    if (/^blob:/.test(href)) { fetch(href).then(function(x){return x.blob();}).then(function(b){ sendBlob(b, n); }); return true; }
    if (/^data:/.test(href)) { var m = href.match(/^data:([^;,]*)(;base64)?,(.*)$/); if(!m) return false;
      post({ t:'file', name:n, mime:m[1]||'application/octet-stream', data: m[2] ? m[3] : btoa(unescape(decodeURIComponent(m[3]))) }); return true; }
    // a protected link on the website itself (e.g. /wp-json/.../download-audio?file_id=…&_wpnonce=…) only works
    // with the website login, which only this page has: fetch it here and hand the file to the app
    if (/^https?:/.test(href) && href.indexOf(location.origin + '/wp-json/') === 0) {
      post({ t:'toast', msg:'Preparing download…' });
      fetch(href, { credentials: 'include' }).then(function(r){
        if (!r.ok) throw new Error('HTTP ' + r.status);
        var cd = r.headers.get('content-disposition') || '', m = cd.match(/filename\\*?=(?:UTF-8'')?"?([^";]+)"?/i);
        var fn = m ? decodeURIComponent(m[1]) : '';
        return r.blob().then(function(b){
          if (!fn || /^designstager-\d+$/.test(fn)) {
            var ext = (b.type.split('/')[1] || 'bin').replace('mpeg', 'mp3').replace('x-wav', 'wav').split(';')[0];
            fn = (n && !/^designstager-\d+$/.test(n) ? n : 'designstager-' + Date.now()) + (/\.[a-z0-9]{2,5}$/i.test(n) ? '' : '.' + ext);
          }
          sendBlob(b, fn);
        });
      }).catch(function(e){ post({ t:'toast', msg:'Download failed (' + (e && e.message || 'error') + '). Please try again.' }); });
      return true;
    }
    if (/^https?:/.test(href)) { post({ t:'url', url:href, name:n }); return true; }
    return false;
  }
  function wants(a){ return a && a.href && (/^(blob|data):/.test(a.href) || a.hasAttribute('download') || /\\/wp-json\\/[^?]*download/i.test(a.href)); }
  var oc = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function(){ if (wants(this) && handle(this.href, name(this, this.href))) return; return oc.apply(this, arguments); };
  document.addEventListener('click', function(e){
    var a = e.target && e.target.closest ? e.target.closest('a') : null;
    if (wants(a) && handle(a.href, name(a, a.href))) { e.preventDefault(); e.stopPropagation(); }
  }, true);
  var oo = window.open;
  window.open = function(u){ if (typeof u === 'string' && /^blob:/.test(u)) { handle(u, name(null, u)); return null; } return oo.apply(window, arguments); };
})(); true;`;

type Props = {
  path: string;
  /** the slide editor opened / closed (it has its own top bar) */
  onEditor?: (on: boolean) => void;
  /** the page asked to leave (editor back arrow) */
  onLeave?: () => void;
  /** a design or colour theme was chosen on the website's gallery (?ds_pick=…) */
  onPick?: (p: { id: string; name: string; pro: boolean }) => void;
  onLandscape?: (on: boolean) => void;
  /** only the visible page reacts to the phone's Back button */
  active?: boolean;
};

export default function SiteWeb({ path, onEditor, onLeave, onLandscape, onPick, active = true }: Props) {
  const ref = useRef<any>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [canBack, setCanBack] = useState(false);
  const [editor, setEditor] = useState(false);
  const [docEdit, setDocEdit] = useState(false);
  const [land, setLand] = useState(false);

  // Slide preview can be turned sideways; always come back upright when this page closes
  async function orient(on: boolean) {
    setLand(on);
    onLandscape?.(on);
    try {
      await ScreenOrientation.lockAsync(on ? ScreenOrientation.OrientationLock.LANDSCAPE : ScreenOrientation.OrientationLock.PORTRAIT_UP);
    } catch {}
  }
  useEffect(() => () => { ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(() => null); }, []);
  const [note, setNote] = useState('');
  const [docPv, setDocPv] = useState(false);
  // Runs at the very start of every page. At that moment the page may not exist yet (no <html>), so wait
  // for it before running anything; otherwise the code fails after marking itself done and nothing is hidden.
  const inject =
    '(function(){ function go(){\n' +
    INJECT.replace('__MODE__', C.mode) + '\n' + EDITOR_INJECT.replace('__MODE__', C.mode) + '\n' +
    (/ai-charts/.test(path) ? AI_CHARTS_SIMPLE : '') +
    DOC_STANDARD + '\n' +
    '\n} if (document.documentElement) go(); else { var t = setInterval(function(){ if (document.documentElement) { clearInterval(t); go(); } }, 5); } })(); true;';
  const insets = useSafeAreaInsets();

  useEffect(() => {
    webUrl(path || '/').then(setSrc);
  }, [path]);

  // Android back button goes back inside the page first.
  useEffect(() => {
    if (Platform.OS !== 'android' || !active) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (land) {
        ref.current?.injectJavaScript('window.__dsPortrait && window.__dsPortrait(); window.__dsDocPvBack && window.__dsDocPvBack(); true;');
        orient(false);
        return true;
      }
      if (editor) {
        ref.current?.injectJavaScript('window.__dsEdBack && window.__dsEdBack(); true;');
        return true;
      }
      if (docPv) {
        ref.current?.injectJavaScript('window.__dsDocPvBack && window.__dsDocPvBack(); true;');
        return true;
      }
      if (docEdit) {
        ref.current?.injectJavaScript('window.__dsDocBack && window.__dsDocBack(); true;');
        return true;
      }
      if (canBack) {
        ref.current?.injectJavaScript('if (!(window.__dsTplBack && window.__dsTplBack())) history.back(); true;');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [canBack, editor, docEdit, active, land, docPv]);

  const [prog, setProg] = useState(0);

  function flash(m: string) {
    setNote(m);
    setTimeout(() => setNote(''), 2600);
  }

  async function onMessage(e: WebViewMessageEvent) {
    let m: any;
    try {
      m = JSON.parse(e.nativeEvent.data);
    } catch {
      return;
    }
    try {
      if (m.t === 'editor') {
        // the slide editor has its own top bar: hide the app's header while it is open
        setEditor(!!m.on);
        onEditor?.(!!m.on);
      } else if (m.t === 'docedit') setDocEdit(!!m.on);
      else if (m.t === 'orient') await orient(!!m.land);
      else if (m.t === 'leave') (onLeave ? onLeave() : router.back());
      else if (m.t === 'toast') flash(m.msg);
      else if (m.t === 'diag') console.log('[ds-web]', m.msg);
      else if (m.t === 'docpreview') setDocPv(!!m.on);
      else if (m.t === 'pick') onPick?.({ id: String(m.id || ''), name: String(m.name || ''), pro: !!m.pro });
      else if (m.t === 'file') await saveBase64AndShare(m.data, m.name, m.mime);
      else if (m.t === 'url') {
        flash(`Downloading ${m.name}…`);
        await downloadAndShare(m.url, m.name);
      }
    } catch {
      flash('Download failed. Please try again.');
    }
  }

  if (!src) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.bg }}>
        <ActivityIndicator color={C.orange} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: editor && onEditor && !land ? insets.top : 0 }}>
      <WebView
        textZoom={100}
        minimumFontSize={1}
        scalesPageToFit={false}
        setBuiltInZoomControls={false}
        setDisplayZoomControls={false}
        ref={ref}
        source={{ uri: src }}
        applicationNameForUserAgent="DesignStagerApp/2.0"
        injectedJavaScriptBeforeContentLoaded={inject}
        injectedJavaScript={inject}
        onMessage={onMessage}
        sharedCookiesEnabled
        thirdPartyCookiesEnabled
        javaScriptEnabled
        domStorageEnabled
        allowsBackForwardNavigationGestures
        setSupportMultipleWindows={false}
        startInLoadingState
        onLoadProgress={(e: any) => setProg(e?.nativeEvent?.progress || 0)}
        renderLoading={() => <PageLoading progress={prog} />}
        onNavigationStateChange={(s: any) => setCanBack(s.canGoBack)}
        onShouldStartLoadWithRequest={(r: any) => {
          // No buying inside the app: pricing and checkout pages don't open here.
          if (/\/(pricing|checkout|cart)(\/|\?|$)|razorpay\.com/i.test(r.url) && r.isTopFrame !== false) {
            flash('Plans and purchases are not available in the app.');
            return false;
          }
          // Pages on designstager.com stay in the app; anything else opens in the phone's browser.
          if (r.url.startsWith(SITE) || r.url.startsWith('about:') || r.url.startsWith('blob:') || r.url.startsWith('data:')) return true;
          if (/^https?:\/\/([a-z0-9-]+\.)*designstager\.com/i.test(r.url)) return true;
          if (r.isTopFrame === false) return true;
          Linking.openURL(r.url).catch(() => null);
          return false;
        }}
      />
      {note ? (
        <View style={{ position: 'absolute', left: 20, right: 20, bottom: 30, backgroundColor: C.navy, borderRadius: 12, padding: 12 }}>
          <T w="medium" size={13} color="#fff" style={{ textAlign: 'center' }}>
            {note}
          </T>
        </View>
      ) : null}
    </View>
  );
}

/** Loading screen for a website page: a progress bar and, if it takes a while, a line that says why,
 *  so the app never looks stuck on an empty screen. */
function PageLoading({ progress }: { progress: number }) {
  const [secs, setSecs] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setSecs((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, []);
  const pct = Math.max(0.06, Math.min(1, progress || 0));
  return (
    <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: C.card, padding: 32 }}>
      <ActivityIndicator color={C.orange} size="large" />
      <T w="medium" size={15} style={{ marginTop: 16, textAlign: 'center' }}>
        {secs < 4 ? 'Opening…' : 'Loading the designer…'}
      </T>
      <View style={{ width: '70%', height: 6, borderRadius: 3, backgroundColor: C.line, marginTop: 14, overflow: 'hidden' }}>
        <View style={{ width: `${Math.round(pct * 100)}%`, height: 6, borderRadius: 3, backgroundColor: C.orange }} />
      </View>
      {secs >= 6 ? (
        <T size={12.5} color={C.sub} style={{ marginTop: 12, textAlign: 'center' }}>
          The first time takes a little longer while templates and designs are prepared.
        </T>
      ) : null}
    </View>
  );
}
