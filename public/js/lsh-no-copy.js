/* 🛡 lsh-no-copy.js — keeps a trainee from reproducing the course material.
   The same file is in every LSH course repo; change it in all of them.

   Off until the page says who is signed in: call  lshNoCopy.setUser({ role, name })  once the session is known
   (role "trainee" turns it on; "trainer" / "admin" / anything else, or  lshNoCopy.setUser(null)  on sign-out, turns it off).
   For a trainee:
     • a faint watermark with their name and today's date over the whole page, so a screenshot or a phone photo shows
       whose it was (put back if it is removed);
     • copy, cut, right-click, dragging and text selection are off outside form fields (typing, pasting and selecting in
       an input, a textarea or an editable box still work, and so does the course's own drag-and-drop: draggable="true");
     • printing, Save Page and View Source are off (Ctrl/⌘+P, S, U; a printed page is blank), except a trainee's own
       record (their scorecard, their performance page): its Print button calls  lshNoCopy.printOwn()  instead of
       window.print(), which lets that one print through, watermark and all;
     • Print Screen and the screenshot shortcuts the page can see (Win+Shift+S, ⌘+Shift+3/4/5, Alt+Print Screen) blank
       the page for a moment, empty the clipboard and say screenshots aren't allowed.
   A web page can't stop the system's own screenshot tools or a camera; the watermark is what makes those traceable.
   The watermark is also inside whatever sits above the page: an open <dialog> (the browser's top layer) and the element
   shown full screen (a lesson player); and the copy guard reaches the page's own documents in iframes (same origin: a
   document shown in an iframe's srcdoc). */
(function () {
  if (window.lshNoCopy) return;
  var on = false, printingOwn = 0, who = "", markEl = null, styleEl = null, shadeEl = null, observer = null, shadeTimer = 0;
  var MSG = "Screenshots, copying and printing aren't allowed for trainees: the course material stays in the course.";

  function editable(t) {
    // a selection starts on the text itself, not on the box around it
    for (var el = t && t.nodeType === 3 ? t.parentElement : t; el && el.nodeType === 1; el = el.parentElement) {
      var tag = el.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable) return true;
    }
    return false;
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function today() { try { return new Date().toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" }); } catch (e) { return new Date().toDateString(); } }

  function markImage() {
    var text = esc((who || "Trainee") + " · " + today());
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="360" height="200"><text x="20" y="110" transform="rotate(-24 180 100)"' +
      ' font-family="Arial, sans-serif" font-size="16" font-weight="700" fill="#1E2340" fill-opacity="0.09">' + text + '</text></svg>';
    return 'url("data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg) + '")';
  }
  // where the page-wide watermark goes: the element shown full screen (above everything else), or else the body
  function markHost() {
    var f = document.fullscreenElement || document.webkitFullscreenElement;
    return f && f.nodeType === 1 && !/^(IFRAME|VIDEO|IMG|CANVAS|SVG|OBJECT|EMBED)$/i.test(f.tagName) ? f : document.body;
  }
  // an open <dialog> is in the top layer, above the page's watermark: each carries its own
  function markDialogs() {
    var ds = document.querySelectorAll("dialog");
    for (var i = 0; i < ds.length; i++) {
      var d = ds[i], m = null;
      for (var j = 0; j < d.children.length; j++) if (d.children[j].className === "lsh-no-copy-dmark") m = d.children[j];
      if (!on || !d.open) { if (m) d.removeChild(m); continue; }
      // (its style is set once: setting it on every change would wake the observer again)
      if (!m || m.style.display === "none" || m.style.opacity === "0") { m = m || document.createElement("div"); m.className = "lsh-no-copy-dmark"; m.setAttribute("aria-hidden", "true");
        m.style.cssText = "position:fixed;inset:0;z-index:2147483646;pointer-events:none;background-repeat:repeat;background-image:" + markImage() + ";display:block;opacity:1;visibility:visible"; }
      if (m.parentNode !== d || d.lastElementChild !== m) d.appendChild(m);
    }
  }
  // 🖼 the page's own documents in iframes (same origin): the same guard inside them, while it is on
  function guardFrames() {
    var fs = document.querySelectorAll("iframe");
    for (var i = 0; i < fs.length; i++) guardFrame(fs[i]);
  }
  function guardFrame(f) {
    var d = null; try { d = f.contentDocument; } catch (e) { d = null; }
    if (!d || !d.documentElement) return;
    if (!d.__lshNoCopy) {
      d.__lshNoCopy = true;
      d.addEventListener("keydown", onKey, true);
      d.addEventListener("copy", onCopy, true);
      d.addEventListener("cut", onCopy, true);
      d.addEventListener("contextmenu", onBlock, true);
      d.addEventListener("dragstart", onBlock, true);
      d.addEventListener("selectstart", onBlock, true);
    }
    var st = d.getElementById("lsh-no-copy-style");
    if (!st && d.head) { st = d.createElement("style"); st.id = "lsh-no-copy-style"; st.textContent = "html.lsh-no-copy body{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}html.lsh-no-copy input,html.lsh-no-copy textarea{-webkit-user-select:text;user-select:text}@media print{html.lsh-no-copy body>*{display:none!important}}"; d.head.appendChild(st); }
    d.documentElement.classList.toggle("lsh-no-copy", on);
  }
  function placeMark() {
    if (!on || !document.body) return;
    markDialogs();
    if (!markEl) {
      markEl = document.createElement("div");
      markEl.id = "lsh-no-copy-mark";
      markEl.setAttribute("aria-hidden", "true");
    }
    markEl.style.cssText = "position:fixed;inset:0;z-index:2147483646;pointer-events:none;background-repeat:repeat;" +
      "background-image:" + markImage() + ";display:block;opacity:1;visibility:visible";
    var host = markHost();
    if (markEl.parentNode !== host || host.lastElementChild !== markEl) host.appendChild(markEl);
  }
  function placeStyle() {
    if (!styleEl) {
      styleEl = document.createElement("style");
      styleEl.id = "lsh-no-copy-style";
      styleEl.textContent =
        "html.lsh-no-copy body{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}" +
        "html.lsh-no-copy input,html.lsh-no-copy textarea,html.lsh-no-copy select,html.lsh-no-copy [contenteditable]," +
        "html.lsh-no-copy [contenteditable] *{-webkit-user-select:text;user-select:text}" +
        "html.lsh-no-copy img,html.lsh-no-copy video{-webkit-user-drag:none}" +
        "@media print{html.lsh-no-copy:not(.lsh-print-own) body>*{display:none!important}" +
        "html.lsh-no-copy:not(.lsh-print-own) body::before{content:'Printing is not available for trainees.';display:block;font:700 18px Arial,sans-serif;color:#1E2340;padding:40px}" +
        // 🖨 a trainee's own record (printOwn): it prints, with the watermark on every page and no notice or shade
        "html.lsh-print-own #lsh-no-copy-mark{-webkit-print-color-adjust:exact;print-color-adjust:exact}" +
        "html.lsh-print-own #lsh-no-copy-toast,html.lsh-print-own #lsh-no-copy-shade{display:none!important}}";
    }
    if (!styleEl.parentNode) (document.head || document.documentElement).appendChild(styleEl);
  }
  function watch() {
    if (observer || !window.MutationObserver || !document.body) return;
    observer = new MutationObserver(function () {
      if (!on) return;
      if (!markEl || markEl.parentNode !== markHost() || markEl.style.display === "none" || markEl.style.opacity === "0") placeMark();
      else markDialogs();
      guardFrames();
      if (!styleEl || !styleEl.parentNode) placeStyle();
      if (!document.documentElement.classList.contains("lsh-no-copy")) document.documentElement.classList.add("lsh-no-copy");
    });
    observer.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["style", "class", "open"] });
  }

  function notice() {
    var t = document.getElementById("lsh-no-copy-toast");
    if (!t) {
      t = document.createElement("div");
      t.id = "lsh-no-copy-toast";
      t.setAttribute("role", "status");
      t.style.cssText = "position:fixed;left:50%;bottom:28px;transform:translateX(-50%);z-index:2147483647;max-width:90vw;" +
        "background:#1E2340;color:#fff;border-left:6px solid #DB8437;padding:12px 18px;border-radius:8px;font:700 16px Arial,sans-serif;" +
        "box-shadow:0 6px 24px rgba(0,0,0,.3)";
      document.body.appendChild(t);
    }
    t.textContent = MSG;
    t.style.display = "block";
    clearTimeout(t._h);
    t._h = setTimeout(function () { t.style.display = "none"; }, 3500);
  }
  function shade() {
    if (!shadeEl) {
      shadeEl = document.createElement("div");
      shadeEl.id = "lsh-no-copy-shade";
      shadeEl.style.cssText = "position:fixed;inset:0;z-index:2147483647;background:#1E2340;display:none";
    }
    if (shadeEl.parentNode !== document.body) document.body.appendChild(shadeEl);
    shadeEl.style.display = "block";
    clearTimeout(shadeTimer);
    shadeTimer = setTimeout(function () { shadeEl.style.display = "none"; }, 1500);
    try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText("").catch(function () {}); } catch (e) {}
    notice();
  }

  function onKey(e) {
    if (!on) return;
    var k = (e.key || "").toLowerCase(), mod = e.ctrlKey || e.metaKey;
    if (k === "printscreen" || e.keyCode === 44) { e.preventDefault(); shade(); return; }
    if (e.metaKey && e.shiftKey && (k === "3" || k === "4" || k === "5" || k === "s" || k === "#" || k === "$" || k === "%")) { e.preventDefault(); shade(); return; }
    if (e.shiftKey && (k === "meta" || k === "os") ) { shade(); return; }               // Win+Shift(+S): the Snipping Tool
    if (mod && (k === "p" || k === "s" || k === "u")) { e.preventDefault(); notice(); return; }
    if (mod && (k === "c" || k === "x" || k === "a") && !editable(e.target)) { e.preventDefault(); if (k !== "a") notice(); }
  }
  function onCopy(e) {
    if (!on || editable(e.target)) return;
    e.preventDefault();
    try { e.clipboardData && e.clipboardData.setData("text/plain", ""); } catch (x) {}
    notice();
  }
  // a course's own drag-and-drop (an element marked draggable="true": calendar events, matching cards) still drags
  function courseDrag(t) { for (var el = t; el && el.nodeType === 1; el = el.parentElement) { if (el.getAttribute("draggable") === "true") return true; } return false; }
  function onBlock(e) {
    if (!on || editable(e.target)) return;
    if (e.type === "dragstart" && courseDrag(e.target)) return;
    e.preventDefault(); if (e.type === "contextmenu") notice();
  }
  function onPrint() { if (on && !printingOwn) notice(); }

  document.addEventListener("keydown", onKey, true);
  document.addEventListener("keyup", function (e) { if (on && ((e.key || "").toLowerCase() === "printscreen" || e.keyCode === 44)) shade(); }, true);
  document.addEventListener("copy", onCopy, true);
  document.addEventListener("cut", onCopy, true);
  document.addEventListener("contextmenu", onBlock, true);
  document.addEventListener("dragstart", onBlock, true);
  document.addEventListener("selectstart", onBlock, true);
  window.addEventListener("beforeprint", onPrint);
  // the watermark follows the element shown full screen; an iframe's document is guarded once it has loaded
  document.addEventListener("fullscreenchange", function () { if (on) placeMark(); });
  document.addEventListener("webkitfullscreenchange", function () { if (on) placeMark(); });
  document.addEventListener("load", function (e) { if (e.target && e.target.tagName === "IFRAME") guardFrame(e.target); }, true);

  function apply() {
    if (on) {
      document.documentElement.classList.add("lsh-no-copy");
      placeStyle();
      if (document.body) { placeMark(); watch(); guardFrames(); }
      else document.addEventListener("DOMContentLoaded", function () { placeMark(); watch(); guardFrames(); }, { once: true });
    } else {
      document.documentElement.classList.remove("lsh-no-copy");
      if (markEl && markEl.parentNode) markEl.parentNode.removeChild(markEl);
      if (document.body) { markDialogs(); guardFrames(); }
      if (observer) { observer.disconnect(); observer = null; }
    }
  }

  window.lshNoCopy = {
    // user: { role: "trainee" | "trainer" | "admin" | …, name } ; null when nobody is signed in
    setUser: function (user) {
      var role = user && String(user.role || "").toLowerCase();
      on = role === "trainee" || role === "t";
      who = on ? String(user.name || "").trim().slice(0, 60) : "";
      apply();
    },
    // 🖨 print the trainee's OWN record (their scorecard, their performance page): call it from that page's Print button
    // in place of window.print(). For a trainee it lifts the print blanking for this one print (the watermark still
    // prints) and puts it back after; for anyone else it is just window.print(). Ctrl/⌘+P stays off.
    printOwn: function () {
      if (!on) { window.print(); return; }
      var root = document.documentElement, done = false, timer = 0;
      function end() {
        if (done) return;
        done = true; printingOwn = 0;
        clearTimeout(timer);
        window.removeEventListener("afterprint", end);
        root.classList.remove("lsh-print-own");
      }
      printingOwn = 1;
      root.classList.add("lsh-print-own");
      placeMark();
      window.addEventListener("afterprint", end);
      timer = setTimeout(end, 60000);          // in case the browser never says the print is over
      try { window.print(); } catch (e) { end(); }
    },
    get active() { return on; }
  };
})();
