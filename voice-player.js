/* Mentor voice player for the answer-volume pages.
   Adds a "Listen" button to every answer sheet and MCQ set, and one fixed player bar with read-along.
   Audio + transcript files: <base>audio/ans/<id>.mp3 and <id>.json (base from data-base on this script tag). */
(function () {
  var me = document.currentScript, BASE = (me && me.getAttribute("data-base")) || "./";
  var css = document.createElement("style");
  css.textContent =
    ".vp-btn{display:inline-flex;align-items:center;gap:8px;margin:6px 0 8px;padding:10px 18px;border:0;border-radius:12px;background:#047857;color:#fff;font:700 22px 'Segoe UI',Arial,sans-serif;cursor:pointer;box-shadow:0 2px 6px rgba(0,0,0,.25)}" +
    ".vp-btn:hover{background:#065f46}.vp-btn.on{background:#b45309}" +
    "#vp{position:fixed;left:0;right:0;bottom:0;z-index:60;background:#0f172a;color:#e2e8f0;font:14px 'Segoe UI',Arial,sans-serif;box-shadow:0 -2px 10px rgba(0,0,0,.35);display:none}" +
    "#vp .bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:8px 12px}" +
    "#vp button,#vp select{background:#1e293b;color:#e2e8f0;border:1px solid #334155;border-radius:8px;padding:6px 10px;font:600 14px 'Segoe UI',Arial,sans-serif;cursor:pointer}" +
    "#vp .pp{background:#10b981;color:#052e16;border:0;width:40px;height:40px;border-radius:50%;font-size:16px}" +
    "#vp .tt{flex:1 1 220px;min-width:0;font-weight:700;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
    "#vp input[type=range]{flex:1 1 160px}" +
    "#vp .ra{max-height:34vh;overflow:auto;padding:4px 14px 12px;line-height:1.8;font-size:15px;background:#111827;display:none}" +
    "#vp .ra span{cursor:pointer;border-radius:4px;padding:0 2px}#vp .ra span:hover{background:#1f2937}" +
    "#vp .ra span.act{background:#fde68a;color:#111}" +
    "body{padding-bottom:90px}";
  document.head.appendChild(css);

  var bar = document.createElement("div"); bar.id = "vp";
  bar.innerHTML = '<div class="bar"><button class="pp" title="Play / pause">&#9654;</button>' +
    '<span class="tt">Mentor voice</span><span class="tm">0:00 / 0:00</span>' +
    '<input type="range" min="0" max="1000" value="0" class="sk">' +
    '<select class="sp"><option value="0.85">0.85x</option><option value="1" selected>1.0x</option><option value="1.15">1.15x</option><option value="1.25">1.25x</option><option value="1.5">1.5x</option></select>' +
    '<button class="rt" title="Read along">Read along</button><button class="cl" title="Close">&#10005;</button></div><div class="ra"></div>';
  document.body.appendChild(bar);
  var A = new Audio(); A.preload = "metadata";
  var pp = bar.querySelector(".pp"), tt = bar.querySelector(".tt"), tm = bar.querySelector(".tm"), sk = bar.querySelector(".sk"),
      sp = bar.querySelector(".sp"), ra = bar.querySelector(".ra"), cur = null, sents = [], btnOn = null;
  function fmt(s) { if (!isFinite(s)) return "0:00"; var m = Math.floor(s / 60), x = Math.floor(s % 60); return m + ":" + (x < 10 ? "0" : "") + x; }
  function setBtn() {
    pp.innerHTML = A.paused ? "&#9654;" : "&#10074;&#10074;";
    document.querySelectorAll(".vp-btn").forEach(function (b) {
      var on = b.dataset.vp === cur && !A.paused; b.classList.toggle("on", on);
      b.innerHTML = (on ? "&#10074;&#10074; Pause" : "&#127911; Listen: mentor explanation") + (b.dataset.len ? " (" + b.dataset.len + ")" : "");
    });
  }
  function load(id, title) {
    cur = id; A.src = BASE + "audio/ans/" + id + ".mp3"; A.playbackRate = parseFloat(sp.value);
    tt.textContent = title || id; bar.style.display = "block"; ra.innerHTML = "Loading transcript...";
    fetch(BASE + "audio/ans/" + id + ".json").then(function (r) { return r.json(); }).then(function (j) {
      sents = j.sents || []; if (j.title) tt.textContent = j.title;
      ra.innerHTML = sents.map(function (x, i) { return '<span data-i="' + i + '">' + x.s.replace(/&/g, "&amp;").replace(/</g, "&lt;") + "</span>"; }).join(" ");
    }).catch(function () { ra.textContent = "Transcript not available."; });
    A.play().catch(function () {}); setBtn();
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest(".vp-btn");
    if (b) { e.preventDefault(); e.stopPropagation(); if (cur === b.dataset.vp && A.src) { A.paused ? A.play() : A.pause(); } else load(b.dataset.vp, b.dataset.title); return; }
    var s = e.target.closest("#vp .ra span");
    if (s) { var x = sents[+s.dataset.i]; if (x) { A.currentTime = x.t; A.play(); } }
  }, true);
  pp.onclick = function () { if (!A.src) return; A.paused ? A.play() : A.pause(); };
  sp.onchange = function () { A.playbackRate = parseFloat(sp.value); };
  sk.oninput = function () { if (A.duration) A.currentTime = sk.value / 1000 * A.duration; };
  bar.querySelector(".rt").onclick = function () { ra.style.display = ra.style.display === "block" ? "none" : "block"; };
  bar.querySelector(".cl").onclick = function () { A.pause(); bar.style.display = "none"; };
  A.addEventListener("play", setBtn); A.addEventListener("pause", setBtn); A.addEventListener("ended", setBtn);
  A.addEventListener("timeupdate", function () {
    tm.textContent = fmt(A.currentTime) + " / " + fmt(A.duration);
    if (A.duration) sk.value = Math.round(A.currentTime / A.duration * 1000);
    var k = -1; for (var i = 0; i < sents.length; i++) { if (A.currentTime >= sents[i].t - 0.05) k = i; else break; }
    var old = ra.querySelector(".act"); if (old && old.dataset.i != k) old.classList.remove("act");
    if (k >= 0) { var el = ra.querySelector('[data-i="' + k + '"]'); if (el && !el.classList.contains("act")) { el.classList.add("act"); if (ra.style.display === "block") el.scrollIntoView({ block: "nearest" }); } }
  });

  /* ---- place the buttons ---- */
  function addBtn(where, id, title, len, before) {
    var b = document.createElement("button"); b.className = "vp-btn"; b.dataset.vp = id; b.dataset.title = title; if (len) b.dataset.len = len;
    b.innerHTML = "&#127911; Listen: mentor explanation" + (len ? " (" + len + ")" : "");
    if (before) where.parentNode.insertBefore(b, where); else where.insertBefore(b, where.firstChild);
  }
  var M = window.VP_MAP || {};
  // Units 3-5 answer sheets: one button per question row
  document.querySelectorAll(".row .qbar .q").forEach(function (q) {
    var m = q.textContent.match(/^\s*Q(\d+)\./); if (!m) return;
    var id = "u35-q" + m[1]; if (!M[id]) return;
    addBtn(q.parentNode, id, q.textContent.trim(), M[id]);
  });
  // State PSC sheets: one button per sheet (right side), in order
  document.querySelectorAll(".sheet .right").forEach(function (r, i) {
    var id = "sp-" + (i + 1); if (!M[id]) return; addBtn(r, id, "State PSC sheet " + (i + 1), M[id]);
  });
  // MCQ sets
  (window.VP_MCQ || []).forEach(function (x) {
    var el = null;
    if (x.sel) el = document.querySelector(x.sel);
    if (!el && x.text) { var all = document.querySelectorAll("h1,h2,div,b"); for (var i = 0; i < all.length; i++) { if (all[i].children.length < 3 && all[i].textContent.indexOf(x.text) === 0) { el = all[i]; break; } } }
    if (el && M[x.id]) addBtn(el, x.id, x.title, M[x.id], true);
  });
})();
