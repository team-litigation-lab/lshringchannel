/* 🛡 lsh-no-copy.js — keeps a trainee from reproducing the course material.
   The same file is in every LSH course repo; change it in all of them.

   Off until the page says who is signed in: call  lshNoCopy.setUser({ role, name })  once the session is known
   (role "trainee" turns it on; "trainer" / "admin" / anything else, or  lshNoCopy.setUser(null)  on sign-out, turns it off).
   For a trainee:
     • a faint watermark with their name and today's date over the whole page, so a screenshot or a phone photo shows
       whose it was (put back if it is removed);
     • copy, cut, right-click, dragging and text selection are off outside form fields (typing, pasting and selecting in
       an input, a textarea or an editable box still work, and so does the course's own drag-and-drop: draggable="true");
     • printing, Save Page and View Source are off (Ctrl/⌘+P, S, U; a printed page is blank);
     • Print Screen and the screenshot shortcuts the page can see (Win+Shift+S, ⌘+Shift+3/4/5, Alt+Print Screen) blank
       the page for a moment, empty the clipboard and say screenshots aren't allowed.
   A web page can't stop the system's own screenshot tools or a camera; the watermark is what makes those traceable. */
(function () {
  if (window.lshNoCopy) return;
  var on = false, who = "", markEl = null, styleEl = null, shadeEl = null, observer = null, shadeTimer = 0;
  var MSG = "Screenshots, copying and printing aren't allowed for trainees: the course material stays in the course.";

  function editable(t) {
    for (var el = t; el && el.nodeType === 1; el = el.parentElement) {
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
  function placeMark() {
    if (!on || !document.body) return;
    if (!markEl) {
      markEl = document.createElement("div");
      markEl.id = "lsh-no-copy-mark";
      markEl.setAttribute("aria-hidden", "true");
    }
    markEl.style.cssText = "position:fixed;inset:0;z-index:2147483646;pointer-events:none;background-repeat:repeat;" +
      "background-image:" + markImage() + ";display:block;opacity:1;visibility:visible";
    if (markEl.parentNode !== document.body) document.body.appendChild(markEl);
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
        "@media print{html.lsh-no-copy body>*{display:none!important}" +
        "html.lsh-no-copy body::before{content:'Printing is not available for trainees.';display:block;font:700 18px Arial,sans-serif;color:#1E2340;padding:40px}}";
    }
    if (!styleEl.parentNode) (document.head || document.documentElement).appendChild(styleEl);
  }
  function watch() {
    if (observer || !window.MutationObserver || !document.body) return;
    observer = new MutationObserver(function () {
      if (!on) return;
      if (!markEl || markEl.parentNode !== document.body || markEl.style.display === "none" || markEl.style.opacity === "0") placeMark();
      if (!styleEl || !styleEl.parentNode) placeStyle();
      if (!document.documentElement.classList.contains("lsh-no-copy")) document.documentElement.classList.add("lsh-no-copy");
    });
    observer.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["style", "class"] });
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
  function onPrint() { if (on) notice(); }

  document.addEventListener("keydown", onKey, true);
  document.addEventListener("keyup", function (e) { if (on && ((e.key || "").toLowerCase() === "printscreen" || e.keyCode === 44)) shade(); }, true);
  document.addEventListener("copy", onCopy, true);
  document.addEventListener("cut", onCopy, true);
  document.addEventListener("contextmenu", onBlock, true);
  document.addEventListener("dragstart", onBlock, true);
  document.addEventListener("selectstart", onBlock, true);
  window.addEventListener("beforeprint", onPrint);

  function apply() {
    if (on) {
      document.documentElement.classList.add("lsh-no-copy");
      placeStyle();
      if (document.body) { placeMark(); watch(); }
      else document.addEventListener("DOMContentLoaded", function () { placeMark(); watch(); }, { once: true });
    } else {
      document.documentElement.classList.remove("lsh-no-copy");
      if (markEl && markEl.parentNode) markEl.parentNode.removeChild(markEl);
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
    get active() { return on; }
  };
})();
