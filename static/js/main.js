(function () {
  "use strict";
  var IMG = "static/images/clips/";
  var tip = document.getElementById("tooltip");

  function showTip(e, html) {
    tip.innerHTML = html;
    tip.style.opacity = 1;
    var x = Math.min(e.clientX + 14, window.innerWidth - tip.offsetWidth - 8);
    tip.style.left = x + "px";
    tip.style.top = (e.clientY + 14) + "px";
  }
  function hideTip() { tip.style.opacity = 0; }
  function bindTip(el, html) {
    el.addEventListener("mousemove", function (e) { showTip(e, html); });
    el.addEventListener("mouseleave", hideTip);
  }


  /* ---------------- theme toggle ---------------- */
  var root = document.documentElement;
  var themeBtns = [].slice.call(document.querySelectorAll("[data-theme-set]"));
  function currentTheme() {
    var t = root.getAttribute("data-theme");
    if (t) return t;
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  function paintToggle() {
    var t = currentTheme();
    themeBtns.forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.themeSet === t); });
  }
  themeBtns.forEach(function (b) {
    b.addEventListener("click", function () {
      root.setAttribute("data-theme", b.dataset.themeSet);
      try { localStorage.setItem("theme", b.dataset.themeSet); } catch (e) {}
      paintToggle();
    });
  });
  if (window.matchMedia) {
    var mq = window.matchMedia("(prefers-color-scheme: dark)");
    if (mq.addEventListener) mq.addEventListener("change", paintToggle);
  }
  paintToggle();

  /* ---------------- overview figure ---------------- */
  // Scene k = clip letter. The order is an example (same as the paper figure), not model output, so no score bars are drawn;
  // to be replaced by a real case.
  // CASCADE clip behind each still, used to play it in the popup.
  // Ground truth for the overview query (CASCADE val query 00023): scenes A, B and C are relevant clips.
  // I to M are not relevant, but both atoms hold in them according to the CASCADE annotations (the ego vehicle
  // stops and an adult pedestrian jaywalks, without the causal link), so they are the clips Stage 1 can confuse.
  var SCENE_OK = { A: true, B: true, C: true };
  var SCENE_CLIP = { A: "0308748d", B: "862c5fdd", C: "e0651972", D: "17ca6169", E: "b6e8ee83", F: "1103f6f4", G: "07d13b32", H: "7eb9e0e3",
    I: "6065c42c", J: "112e4dcf", K: "6cfd4147", L: "f0b784f8", M: "2e412d6e" };
  var stage1 = [["A", 1], ["I", 4], ["B", 2], ["C", 3], ["J", 5], ["K", 6], ["L", 7], ["M", 8]];
  var stage2 = [["A", 1, true], ["B", 2, true], ["C", 3, true], ["I", 4, false], ["J", 5, false]];

  var s1 = document.getElementById("stage1-ranks");
  stage1.forEach(function (r, i) {
    var cut = i >= 5;
    s1.insertAdjacentHTML("beforeend",
      '<div class="rk ' + (SCENE_OK[r[0]] ? "hit" : "miss") + (cut ? " cut" : "") + '"><img src="' + IMG + r[0] + '.jpg" alt="Scene ' + r[1] + '">' +
      '<span class="no">' + (i + 1) + '</span>' +
      '<div class="lbl"><span>Scene ' + r[1] + '</span></div></div>');
  });
  var s2 = document.getElementById("stage2-ranks");
  stage2.forEach(function (r, i) {
    s2.insertAdjacentHTML("beforeend",
      '<div class="rk ' + (SCENE_OK[r[0]] ? "hit" : "miss") + '"><img src="' + IMG + r[0] + '.jpg" alt="Scene ' + r[1] + '">' +
      '<span class="no">' + (i + 1) + '</span>' +
      '<div class="lbl"><span>Scene ' + r[1] + '</span>' +
      (r[2] ? '<span class="ok">✓ match</span>' : '<span class="wrong">✗ no match</span>') + '</div></div>');
  });

  /* ---------------- qualitative retrievals (real Stage 1 output, held-out clips) ---------------- */
  var QUAL = [{"q":"The ego vehicle stops because a solid red traffic light is active.","type":"because","R":43,"top":[["2ce94dfa",true],["acac0ab7",true],["5ef5bd19",true],["d4cb038b",true],["1bd01274",true]]},{"q":"The ego vehicle stops because a car comes to a full stop.","type":"because","R":15,"top":[["1616b6b6",true],["2ec23844",true],["5efd1f84",true],["4c20282b",true],["b57e537a",true]]},{"q":"A traffic light shows red while a person walks.","type":"while","R":9,"top":[["862c5fdd",true],["2ce94dfa",true],["a23d3cb5",true],["5d4dfa40",true],["e63fa44f",true]]},{"q":"A car turns while a traffic light shows green.","type":"while","R":8,"top":[["99f9c05b",true],["c41e51b4",true],["fc6c3f38",true],["0632c32e",false],["d8509bba",true]]},{"q":"The ego vehicle stops while a traffic light shows red, and afterwards a traffic light shows green.","type":"while + after","R":11,"top":[["2ce94dfa",false],["5ef5bd19",true],["d4cb038b",true],["0c153979",false],["76b22a8d",true]]},{"q":"A car parks.","type":"single","R":25,"top":[["bb2a9361",true],["5a38c294",true],["9b070939",false],["7e2a9ab7",true],["1a378e22",true]]},{"q":"The ego vehicle yields after a road user parks.","type":"after","R":5,"top":[["5c465e99",false],["1a378e22",false],["d8509bba",false],["48f7546a",false],["064e7a15",false]]}];
  var NF = 10; // frames per sprite (0, 2, ..., 18 s)
  var qual = document.getElementById("qual");
  QUAL.forEach(function (row) {
    var hits = row.top.filter(function (c) { return c[1]; }).length;
    var cells = row.top.map(function (c, i) {
      return '<div class="qclip ' + (c[1] ? "hit" : "miss") + '" tabindex="0" role="button" aria-label="Enlarge clip ' + (i + 1) + '"' +
        ' data-row="' + QUAL.indexOf(row) + '" data-clip="' + c[0] + '" data-rank="' + (i + 1) + '">' +
        '<div class="flip" style="background-image:url(static/images/results/' + c[0] + '.jpg)"></div>' +
        '<span class="no">' + (i + 1) + '</span>' +
        '<span class="mark">' + (c[1] ? "✓" : "✗") + '</span></div>';
    }).join("");
    qual.insertAdjacentHTML("beforeend",
      '<div class="qrow' + (hits === 0 ? " fail" : "") + '"><div class="qtext"><span class="qtype">' + row.type + '</span>“' + row.q + '”' +
      '<span class="qscore">' + hits + ' / 5 correct</span></div><div class="qclips">' + cells + '</div></div>');
  });
  var flips = [].slice.call(document.querySelectorAll(".flip"));
  var frame = 0, visible = new Set();
  function setFrame(el, f) { el.style.backgroundPosition = (f / (NF - 1) * 100) + "% 0"; }
  flips.forEach(function (el) { setFrame(el, 4); });
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) visible.add(e.target); else visible.delete(e.target); });
    });
    flips.forEach(function (el) { io.observe(el); });
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduce) setInterval(function () {
      frame = (frame + 1) % NF;
      visible.forEach(function (el) { setFrame(el, frame); });
    }, 450);
  }


  /* ---------------- clip popup: enlarged clip + Stage 2 probabilities ---------------- */
  (function () {
    var S2 = window.S2_DATA || { p: {}, bounds: [] };
    var S1 = window.S1_DATA || [];
    var VDIR = "static/videos/"; // <clip id>.mp4; a clip without a file is shown from its frame strip
    var DT1 = 0.5; // Stage 1 step in seconds
    var B = S2.bounds;
    var STEP = 2; // seconds between frames of a strip
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var pop = document.createElement("div");
    pop.className = "clip-pop"; pop.hidden = true; pop.setAttribute("role", "dialog"); pop.setAttribute("aria-label", "Clip detail");
    document.body.appendChild(pop);

    var anchor = null, pinned = false, showT = null, hideT = null, playT = null;
    var st = null; // state of the open popup

    function esc(s) { return String(s).replace(/[&<>"]/g, function (ch) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]; }); }
    function cellOf(t) {
      for (var i = 0; i < B.length; i++) if (t < B[i][1]) return i;
      return B.length - 1;
    }
    function cellLabel(i) {
      return (i === B.length - 1) ? B[i][0] + " s–end" : B[i][0] + "–" + B[i][1] + " s";
    }

    function setTime(t) { // show clip time t (seconds) in the media and mark the matching cell
      if (!st) return;
      st.t = t;
      if (st.video) { if (Math.abs(st.video.currentTime - t) > 0.3) st.video.currentTime = t; }
      else if (st.frames) {
        var f = Math.max(0, Math.min(NF - 1, Math.round(t / STEP)));
        st.frames.style.backgroundPosition = (f / (NF - 1) * 100) + "% 0";
      }
      mark(t);
    }
    function mark(t, cell) { // cell: mark this cell instead of the one containing t
      if (!st) return;
      if (st.clock && (st.video || st.frames)) st.clock.textContent = "t = " + (Math.round(t * 10) / 10) + " s";
      if (!st.bars) { mark1(t); return; }
      var i = cell === undefined ? cellOf(t) : cell;
      st.bars.forEach(function (b, k) { b.classList.toggle("now", k === i); });
      st.read.innerHTML = "cell " + cellLabel(i) + " · p = <b>" + st.p[i].toFixed(2) + "</b>";
      mark1(t);
    }
    function mark1(t, col) { // Stage 1 rows: mark the 0.5 s step at time t
      if (!st || !st.rows1) return;
      var j = col === undefined ? Math.round(t / DT1) : col;
      st.rows1.forEach(function (cells) {
        var k = Math.min(cells.length - 1, j);
        if (cells.now !== undefined && cells[cells.now]) cells[cells.now].classList.remove("now");
        cells[k].classList.add("now"); cells.now = k;
      });
    }
    function play() {
      stop();
      if (!st || reduce) return;
      if (st.video) { var pr = st.video.play(); if (pr && pr.catch) pr.catch(function () {}); return; }
      if (st.frames) playT = setInterval(function () {
        var f = (Math.round(st.t / STEP) + 1) % NF;
        setTime(f * STEP);
      }, 700);
    }
    function stop() {
      if (playT) { clearInterval(playT); playT = null; }
      if (st && st.video) st.video.pause();
    }

    function place() {
      var r = anchor.getBoundingClientRect(), vw = window.innerWidth, vh = window.innerHeight;
      var w = pop.offsetWidth, h = pop.offsetHeight;
      var left = Math.max(12, Math.min(r.left + r.width / 2 - w / 2, vw - w - 12));
      var top;
      if (r.bottom + 8 + h <= vh - 8) top = r.bottom + 8;
      else if (r.top - 8 - h >= 8) top = r.top - 8 - h;
      else {
        // no room above or below: sit beside the clip so it stays visible
        top = Math.max(8, Math.min(r.top + r.height / 2 - h / 2, vh - h - 8));
        if (r.right + 8 + w <= vw - 12) left = r.right + 8;
        else if (r.left - 8 - w >= 12) left = r.left - 8 - w;
      }
      pop.style.left = left + "px"; pop.style.top = top + "px";
    }

    // setting: the visitor can turn the hover popup off (kept across visits); a click still opens and closes it
    var enabled = true, tog = document.getElementById("pop-toggle");
    try { enabled = localStorage.getItem("clipPopup") !== "off"; } catch (e) {}
    function setEnabled(v) {
      enabled = v;
      document.documentElement.classList.toggle("no-pop", !v);
      if (tog) { tog.setAttribute("aria-pressed", v); tog.querySelector("b").textContent = v ? "on" : "off"; }
      if (!v && !pop.hidden) close();
    }
    if (tog) tog.addEventListener("click", function (e) {
      e.stopPropagation();
      setEnabled(!enabled);
      try { localStorage.setItem("clipPopup", enabled ? "on" : "off"); } catch (er) {}
    });

    function open(el, pin) {
      clearTimeout(hideT); clearTimeout(showT);
      if (!enabled && !pin) return; // off: no popup on hover; a click still opens it, and a click closes it
      if (anchor === el && !pop.hidden) { if (pin) setPinned(true); return; }
      close(true);
      anchor = el; st = { t: 0 };
      var html;
      if (el.dataset.clip) {
        var row = QUAL[+el.dataset.row], id = el.dataset.clip, hit = el.classList.contains("hit");
        var p = (S2.p[el.dataset.row] || {})[id];
        var s1 = S1[+el.dataset.row], c1 = s1 && s1.clips[id];
        var media = '<div class="cp-frames" style="background-image:url(static/images/results/' + id + '.jpg)"></div>' +
          '<video class="cp-video" muted loop playsinline preload="auto" hidden></video>';
        html = '<div class="cp-head"><span class="cp-rank">Clip ' + el.dataset.rank + '</span>' +
          '<span class="cp-gt ' + (hit ? "hit" : "miss") + '">' + (hit ? "✓ matches the ground truth" : "✗ not a ground-truth match") + '</span>' +
          '</div>' +
          '<div class="cp-q">“' + esc(row.q) + '”</div>' +
          '<div class="cp-media">' + media + '<span class="cp-clock"></span></div>';
        if (p) {
          var best = p.indexOf(Math.max.apply(null, p));
          html += '<div class="cp-chart"><div class="cp-title"><span>Stage 2 · p(query holds) per cell</span>' +
            '<span>s<sub>2</sub> = max = <b>' + p[best].toFixed(2) + '</b></span></div>' +
            '<div class="cp-bars">' + p.map(function (v, i) {
              return '<i class="' + (i === best ? "best" : "") + '" data-i="' + i + '"><u style="height:' + Math.max(2, v * 100).toFixed(1) + '%"></u></i>';
            }).join("") + '</div>' +
            '<div class="cp-axis"><span>0 s</span><span>5 s</span><span>10 s</span><span>15 s</span><span>20 s</span></div>' +
            '<div class="cp-read"></div></div>';
        }
        if (c1) {
          var heat = function (name, series, res) {
            return '<div class="cp-an' + (res ? " res" : "") + '" title="' + esc(name) + '">' + esc(name) + '</div>' +
              '<div class="cp-row' + (res ? " res" : "") + '" data-name="' + esc(name) + '">' + series.map(function (v, j) {
                return '<i data-j="' + j + '" data-v="' + v.toFixed(2) + '" style="background:rgba(var(--data-rgb),' + (0.06 + 0.94 * v).toFixed(3) + ')"></i>';
              }).join("") + '</div><div class="cp-mx">' + Math.max.apply(null, series).toFixed(2) + '</div>';
          };
          html += '<div class="cp-chart"><div class="cp-title"><span>Stage 1 · atom probability every 0.5 s</span>' +
            '<span>s<sub>1</sub> = <b>' + c1.s1.toFixed(2) + '</b></span></div>' +
            '<div class="cp-dsl">' + esc(s1.dsl) + '</div><div class="cp-s1">' +
            s1.atoms.map(function (a, k) { return heat(a, c1.P[k], false); }).join("") +
            (c1.X ? heat("formula X(t)", c1.X, true) : "") + '</div><div class="cp-read1"></div></div>';
        }
        html += '<div class="cp-note"><span class="cp-fnote">Frames every 2 s.</span></div>';
        st.p = p; st.vsrc = VDIR + id + ".mp4";
      } else if (el.dataset.bare) {
        // scene wall: the clip alone, no text; the frame colour says whether it matches the current query
        html = '<div class="cp-media"><div class="cp-still cp-wallstill" style="background-position:' + esc(el.dataset.bgpos) + '"></div>' +
          '<video class="cp-video" muted loop playsinline preload="auto" hidden></video></div>';
        st.vsrc = VDIR + el.dataset.video + ".mp4";
      } else {
        // data-ok ("1", "0" or "na") overrides the hit / miss class; the scene wall sets it for the current query
        var okv = el.dataset.ok, ok = okv ? okv === "1" : el.classList.contains("hit");
        html = '<div class="cp-head"><span class="cp-rank">' + esc(el.dataset.label) + '</span>' +
          (okv === "na" ? "" : '<span class="cp-gt ' + (ok ? "hit" : "miss") + '">' +
            (okv ? (ok ? "✓ matches this query" : "✗ does not match this query") : (ok ? "✓ matches the ground truth" : "✗ not a ground-truth match")) + '</span>') +
          '</div>' +
          (el.dataset.q ? '<div class="cp-q">“' + esc(el.dataset.q) + '”</div>' : "") +
          '<div class="cp-media">' + (el.dataset.bgpos
            ? '<div class="cp-still cp-wallstill" style="background-position:' + esc(el.dataset.bgpos) + '"></div>'
            : '<img class="cp-still" src="' + esc(el.dataset.img) + '" alt="' + esc(el.dataset.label) + '">') +
          '<video class="cp-video" muted loop playsinline preload="auto" hidden></video><span class="cp-clock"></span></div>' +
          '<div class="cp-note">' + esc(el.dataset.note || "") + '</div>';
        if (el.dataset.video) st.vsrc = VDIR + el.dataset.video + ".mp4";
      }
      pop.innerHTML = html;
      pop.className = "clip-pop" + (el.dataset.bare ? " bare" + (el.dataset.ok === "1" ? " ok" : "") : "");
      pop.hidden = false;
      st.video = null; // set once the mp4 has loaded; until then (or if there is none) the frame strip is shown
      st.frames = pop.querySelector(".cp-frames");
      st.clock = pop.querySelector(".cp-clock");
      st.read = pop.querySelector(".cp-read");
      st.bars = st.p ? [].slice.call(pop.querySelectorAll(".cp-bars i")) : null;
      var vid = pop.querySelector(".cp-video"), mine = st;
      if (vid && st.vsrc) {
        vid.addEventListener("loadeddata", function () {
          if (st !== mine) return;
          var playing = !!playT || !st.frames;
          stop();
          var old = st.frames || pop.querySelector(".cp-still");
          st.video = vid; vid.hidden = false; if (old) old.style.display = "none";
          var fn = pop.querySelector(".cp-fnote"); if (fn) fn.remove();
          vid.currentTime = st.t;
          if (playing) play();
        });
        vid.addEventListener("timeupdate", function () { if (st === mine && st.video === vid && !vid.paused) { st.t = vid.currentTime; mark(st.t); } });
        vid.src = st.vsrc;
      }
      var rows1 = [].slice.call(pop.querySelectorAll(".cp-row"));
      if (rows1.length) {
        var read1 = pop.querySelector(".cp-read1");
        st.rows1 = rows1.map(function (r) { return [].slice.call(r.children); });
        rows1.forEach(function (r) {
          r.addEventListener("mouseover", function (e) {
            var c = e.target; if (c.tagName !== "I") return;
            var j = +c.dataset.j;
            stop();
            setTime(st.video ? j * DT1 : Math.min((NF - 1) * STEP, Math.round(j * DT1 / STEP) * STEP));
            mark1(st.t, j);
            read1.innerHTML = esc(r.dataset.name) + " · t = " + (j * DT1).toFixed(1) + " s · <b>" + c.dataset.v + "</b>";
          });
        });
        pop.querySelector(".cp-s1").addEventListener("mouseleave", function () { read1.innerHTML = ""; play(); });
      }
      if (st.bars) {
        var barsEl = pop.querySelector(".cp-bars");
        st.bars.forEach(function (b) {
          var i = +b.dataset.i;
          var go = function () { // a frame strip has one frame per 2 s, so show the frame nearest to the cell
            stop();
            setTime(st.video ? B[i][0] : Math.min((NF - 1) * STEP, Math.round((B[i][0] + B[i][1]) / 2 / STEP) * STEP));
            mark(st.t, i);
          };
          b.addEventListener("mouseenter", go);
          b.addEventListener("click", go);
        });
        barsEl.addEventListener("mouseleave", play);
      }
      setPinned(!!pin);
      setTime(st.p ? B[st.p.indexOf(Math.max.apply(null, st.p))][0] : 0);
      place();
      play();
    }
    function setPinned(v) { pinned = v; pop.classList.toggle("pinned", v); }
    function close(keepAnchor) {
      clearTimeout(showT); clearTimeout(hideT);
      stop();
      pop.hidden = true; pop.innerHTML = ""; st = null; pinned = false; pop.classList.remove("pinned");
      if (!keepAnchor) anchor = null;
    }
    function later() { clearTimeout(hideT); if (!pinned) hideT = setTimeout(function () { close(); }, anchor && anchor.dataset.bare ? 60 : 120); }

    function bind(el) {
      el.addEventListener("mouseenter", function () {
        clearTimeout(hideT); clearTimeout(showT);
        if (pinned) return;
        open(el, false); // no delay: the popup answers at once
      });
      el.addEventListener("mouseleave", function () { clearTimeout(showT); later(); });
      el.addEventListener("click", function (e) {
        e.stopPropagation();
        if (anchor === el && pinned) close(); else { if (anchor !== el) close(); open(el, true); }
      });
      el.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); el.click(); }
      });
    }
    pop.addEventListener("mouseenter", function () { clearTimeout(hideT); });
    pop.addEventListener("mouseleave", later);
    // a click on the popup closes it too, except on its own controls
    pop.addEventListener("click", function (e) { e.stopPropagation(); if (!e.target.closest("button, a")) close(); });
    document.addEventListener("click", function () { if (!pop.hidden) close(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !pop.hidden) { var a = anchor; close(); if (a) a.focus(); } });
    window.addEventListener("scroll", function () { if (!pop.hidden && !pinned) close(); }, { passive: true });
    window.addEventListener("resize", function () { if (!pop.hidden) place(); });

    setEnabled(enabled);
    window.clipPopup = { bind: bind }; // for other scripts (the scene wall)
    [].forEach.call(document.querySelectorAll(".qclip"), bind);
    [].forEach.call(document.querySelectorAll(".rk"), function (el) {
      var img = el.querySelector("img");
      if (el.dataset.clip) { el.tabIndex = 0; el.setAttribute("role", "button"); el.setAttribute("aria-label", "Enlarge " + img.alt); bind(el); return; }
      el.dataset.img = img.getAttribute("src"); el.dataset.label = img.alt;
      var letter = (el.dataset.img.match(/([A-M])\.jpg$/) || [])[1];
      if (SCENE_CLIP[letter]) el.dataset.video = SCENE_CLIP[letter];
      el.tabIndex = 0; el.setAttribute("role", "button"); el.setAttribute("aria-label", "Enlarge " + img.alt);
      bind(el);
    });
  })();

  /* ---------------- input features: pick a card to see what it holds ---------------- */
  (function () {
    var tabs = [].slice.call(document.querySelectorAll(".s1fig .f-pick"));
    var pop = document.getElementById("feat-panel");
    var views = [].slice.call(document.querySelectorAll("#feat-panel .feat-view"));
    if (!tabs.length || !pop) return;
    document.body.appendChild(pop); // a popup under the clicked box, not part of the text flow
    var cur = null;
    var close = function () { pop.hidden = true; cur = null; tabs.forEach(function (o) { o.setAttribute("aria-pressed", "false"); }); };
    var place = function () {
      if (!cur) return;
      var r = cur.getBoundingClientRect(), w = pop.offsetWidth, vw = document.documentElement.clientWidth;
      var left = Math.max(8, Math.min(r.left, vw - w - 8));
      pop.style.left = (left + window.scrollX) + "px";
      pop.style.top = (r.bottom + 10 + window.scrollY) + "px";
    };
    var pick = function (t) {
      if (cur === t) { close(); return; }
      cur = t;
      tabs.forEach(function (o) { o.setAttribute("aria-pressed", o === t); });
      views.forEach(function (v) { v.hidden = v.dataset.feat !== t.dataset.feat; });
      pop.hidden = false; place();
    };
    tabs.forEach(function (t) {
      t.addEventListener("click", function (e) { e.stopPropagation(); pick(t); });
      t.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(t); } });
    });
    pop.addEventListener("click", function (e) { e.stopPropagation(); });
    document.addEventListener("click", function () { if (cur) close(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && cur) close(); });
    window.addEventListener("resize", place);
    // Cosmos-Embed1: 4 s windows centred every 1 s over the 20 s clip, drawn on 5 staggered rows
    var cos = document.getElementById("cos"), read = document.getElementById("cos-read");
    if (!cos) return;
    var html = "";
    for (var c = 2; c <= 18; c++) {
      html += '<i data-c="' + c + '" style="left:' + ((c - 2) / 20 * 100) + '%;width:' + (4 / 20 * 100) + '%;top:' + (7 + ((c - 2) % 5) * 18) + '%"></i>';
    }
    cos.innerHTML = html;
    cos.insertAdjacentHTML("afterend", '<div class="cos-axis"><span>0 s</span><span>5 s</span><span>10 s</span><span>15 s</span><span>20 s</span></div>');
    cos.addEventListener("mouseover", function (e) {
      if (e.target.tagName !== "I") return;
      var c = +e.target.dataset.c;
      read.innerHTML = "window " + (c - 2) + "–" + (c + 2) + " s · 8 frames → one 768-d embedding";
    });
    cos.addEventListener("mouseleave", function () { read.textContent = "Point at a window."; });
  })();

  /* ---------------- Stage 2 decision-head illustration ---------------- */
  (function () {
    var el = document.getElementById("dec-demo");
    if (!el) return;
    // real model output: row 2 of the retrieval examples, clip 5d4dfa40 (held-out validation clip, a correct retrieval)
    var DQ = "A traffic light shows red while a person walks.", DC = "5d4dfa40";
    var S2D = window.S2_DATA || { p: {}, bounds: [] };
    var p = (S2D.p["2"] || {})[DC], DB = S2D.bounds;
    if (!p) return;
    var best = p.indexOf(Math.max.apply(null, p));
    var cells = p.map(function (v, i) {
      return '<i class="' + (i === best ? "best" : "") + '" style="flex:' + (DB[i][1] - DB[i][0]) + ' 0 0;background-color:rgba(var(--data-rgb),' + (0.08 + 0.92 * v).toFixed(3) + ')" data-tip="' + i.toFixed(1) + "–" + (i + 0.5).toFixed(1) + " s · p = " + v.toFixed(3) + '" data-i="' + i + '" tabindex="0"></i>';
    }).join("");
    // 2 fps frames; the model scores them in pairs, so cell i holds the frames at i and i + 0.5 s
    var DUR = DB[DB.length - 1][1], frames = "";
    for (var k = 0; k < p.length * 2; k++) frames += '<b class="' + (k % 10 === 0 ? "major" : "") + '" data-i="' + (k >> 1) + '" style="left:' + (k * 0.5 / DUR * 100).toFixed(3) + '%"></b>';
    var fmt = function (x) { return x.toFixed(1); };
    el.innerHTML = '<video muted playsinline preload="auto" src="static/videos/' + DC + '.mp4" aria-label="Example clip, click to play"></video>' +
      '<div><div class="dec-q">“' + DQ + '”</div>' +
      '<div class="dec-cells">' + cells + '</div>' +
      '<div class="dec-frames" aria-hidden="true">' + frames + '</div>' +
      '<div class="dec-axis dec-ticks">' + [0, 5, 10, 15, 20].map(function (t) {
        return '<span class="' + (t === 0 ? "first" : t === 20 ? "last" : "") + '" style="left:' + (t / DUR * 100) + '%">' + t + ' s</span>'; }).join("") + '</div>' +
      '<div class="dec-score">s<sub>2</sub> = max<sub>i</sub> p<sub>i</sub> = <b>' + p[best].toFixed(3) + '</b> </div>' +
      '<div class="dec-read"></div>' + '</div>';
    [].forEach.call(el.querySelectorAll(".dec-cells i"), function (c) { bindTip(c, c.dataset.tip); });
    var dvid = el.querySelector("video");
    dvid.dataset.img = ""; dvid.dataset.video = DC; dvid.dataset.label = "Example clip"; dvid.dataset.ok = "na";
    dvid.tabIndex = 0; if (window.clipPopup) window.clipPopup.bind(dvid);
    // the clip never plays here: it shows the frame of the pointed cell (the best cell by default)
    var dcells = [].slice.call(el.querySelectorAll(".dec-cells i")), want = best;
    var dots = [].slice.call(el.querySelectorAll(".dec-frames b")), read = el.querySelector(".dec-read");
    var show = function (i) {
      want = i;
      dcells.forEach(function (c, k) { c.classList.toggle("now", k === i); });
      dots.forEach(function (d) { d.classList.toggle("on", +d.dataset.i === i); });
      read.innerHTML = "At <b>" + fmt(i) + "–" + fmt(i + 0.5) + " s</b>, the query holds with p = <b>" + p[i].toFixed(3) + "</b>";
      if (dvid.readyState >= 1) { dvid.pause(); dvid.currentTime = Math.min(i + 0.25, (dvid.duration || 20) - 0.05); }
    };
    dvid.addEventListener("loadedmetadata", function () { show(want); });
    dcells.forEach(function (c, i) {
      c.addEventListener("mouseenter", function () { show(i); });
      c.addEventListener("focus", function () { show(i); });
      c.addEventListener("click", function () { show(i); });
    });
    el.querySelector(".dec-cells").addEventListener("mouseleave", function () { show(best); });
    show(best);
  })();

  /* ---------------- formula demo: real Stage 1 atom probabilities (unseen clips), operators computed here ---------------- */
  var DT = 0.5; // one step every 0.5 s
  var S1D = window.S1_DATA || [];
  function maxArr(x) { return Math.max.apply(null, x); }
  function minArr2(A, B) { return A.map(function (v, t) { return Math.min(v, B[t]); }); }
  function soFar(A, strict) { // running max; strict = steps before t only
    var run = 0; return A.map(function (v) { var o; if (strict) { o = run; run = Math.max(run, v); } else { run = Math.max(run, v); o = run; } return o; });
  }
  // each query is one row of the retrieval examples; evalq mirrors evaluate_node / clip_score of the submitted code
  var queries = {
    q1: {
      row: 1, formula: '(ego stops) <b>because_of</b> (car <b>and</b> stops)', names: ["ego stops", "agent is a car", "agent stops"],
      evalq: function (P) {
        var cause = minArr2(P[1], P[2]), seen = soFar(cause, false), X = minArr2(P[0], seen);
        return { series: X, score: maxArr(X), how: "s<sub>1</sub> = max<sub>t</sub> X(t)", mid: [["cause so far", seen]],
          rule: ["cause(t) = <b>min</b>( car(t), stops(t) )", "so_far(t) = <b>max</b><sub>s ≤ t</sub> cause(s)", "X(t) = <b>min</b>( ego_stops(t), so_far(t) )"] };
      }
    },
    q2: {
      row: 2, formula: '(pedestrian walks) <b>and</b> ( (light is red) <b>while</b> (walks) )', names: ["pedestrian walks", "light is red", "someone walks"],
      evalq: function (P) {
        var X = minArr2(P[1], P[2]);
        return { series: X, score: Math.min(maxArr(P[0]), maxArr(X)), how: "s<sub>1</sub> = min( max<sub>t</sub> ped_walks(t), max<sub>t</sub> X(t) )", mid: [],
          rule: ["X(t) = <b>min</b>( red(t), walks(t) )"] };
      }
    },
    q3: {
      row: 3, formula: '(car turns) <b>and</b> ( (turns) <b>while</b> (light is green) )', names: ["car turns", "someone turns", "light is green"],
      evalq: function (P) {
        var X = minArr2(P[1], P[2]);
        return { series: X, score: Math.min(maxArr(P[0]), maxArr(X)), how: "s<sub>1</sub> = min( max<sub>t</sub> car_turns(t), max<sub>t</sub> X(t) )", mid: [],
          rule: ["X(t) = <b>min</b>( turns(t), green(t) )"] };
      }
    }
  };
  Object.keys(queries).forEach(function (k) {
    var q = queries[k], row = QUAL[q.row], d = S1D[q.row];
    q.text = row.q;
    q.clips = !d ? [] : row.top.map(function (c, n) { return { id: c[0], ok: c[1], label: "Clip " + (n + 1) + (c[1] ? " ✓" : " ✗"), P: d.clips[c[0]].P }; });
    // open on the clip whose formula changes most over time
    q.first = 0; var bestRange = -1;
    q.clips.forEach(function (c, n) { var X = q.evalq(c.P).series, rg = maxArr(X) - Math.min.apply(null, X); if (rg > bestRange) { bestRange = rg; q.first = n; } });
  });

  var state = { q: "q2", c: queries.q2.first };
  var qSeg = document.getElementById("query-seg");
  var cSeg = document.getElementById("clip-seg");
  Object.keys(queries).forEach(function (k) {
    var b = document.createElement("button");
    b.type = "button"; b.textContent = "“" + queries[k].text + "”"; b.dataset.k = k;
    b.addEventListener("click", function () { state.q = k; state.c = queries[k].first; render(); });
    qSeg.appendChild(b);
  });
  [0, 1, 2, 3, 4].forEach(function (k) {
    var b = document.createElement("button");
    b.type = "button"; b.dataset.k = k;
    b.addEventListener("click", function () { state.c = k; render(); });
    cSeg.appendChild(b);
  });

  function cellRow(name, series, isRes) {
    var cells = series.map(function (v, i) {
      return '<i style="background:rgba(var(--data-rgb),' + (0.06 + 0.94 * v).toFixed(3) + ')" data-t="' + (i * DT).toFixed(1) + '" data-v="' + v.toFixed(2) + '"></i>';
    }).join("");
    return '<div class="name' + (isRes ? " res" : "") + '">' + name + '</div>' +
      '<div class="cells' + (isRes ? " res" : "") + '" style="grid-template-columns:repeat(' + series.length + ',1fr)" data-name="' + name + '">' + cells + '</div>' +
      '<div class="val">' + maxArr(series).toFixed(2) + '</div>';
  }

  function render() {
    var q = queries[state.q]; if (!q.clips.length) return;
    var c = q.clips[state.c];
    [].forEach.call(qSeg.children, function (b) { b.setAttribute("aria-pressed", b.dataset.k === state.q); });
    [].forEach.call(cSeg.children, function (b, n) { b.textContent = q.clips[n].label; b.setAttribute("aria-pressed", n === state.c); });
    var dv = document.getElementById("demo-img"), vsrc = "static/videos/" + c.id + ".mp4";
    if (dv.getAttribute("src") !== vsrc) { dv.removeAttribute("poster"); dv.src = vsrc; }
    dv.setAttribute("aria-label", c.label);
    dv.dataset.img = ""; dv.dataset.video = c.id; dv.dataset.label = c.label; dv.dataset.ok = c.ok ? "1" : "0";
    if (!dv.dataset.bound && window.clipPopup) { dv.dataset.bound = "1"; dv.tabIndex = 0; window.clipPopup.bind(dv); }
    var s2p = (((window.S2_DATA || {}).p || {})[q.row] || {})[c.id], s2v = s2p ? Math.max.apply(null, s2p).toFixed(3) : null;
    document.getElementById("demo-clip-desc").innerHTML = "Rank " + (state.c + 1) + " of 300 unseen clips · " +
      (c.ok ? "matches the ground truth." : "<b>does not match the ground truth</b>: a Stage 1 false positive." + (s2v !== null ? " Stage 2 scores it " + s2v + "." : ""));
    document.getElementById("demo-formula").innerHTML = q.formula;

    var r = q.evalq(c.P);
    var html = '<div></div><div class="tl-axis"><span>atom probability P<sub>a,t</sub></span><span>max</span></div><div></div>';
    q.names.forEach(function (a, n) { html += cellRow(a, c.P[n], false); });
    r.mid.forEach(function (x) { html += cellRow(x[0], x[1], false).replace('class="name"', 'class="name mid"'); });
    html += cellRow("formula X(t)", r.series, true);
    document.getElementById("demo-rule").innerHTML = r.rule.map(function (l) { return '<code>' + l + '</code>'; }).join("") + '<code>' + r.how + '</code>';
    html += '<div></div><div class="tl-axis"><span>0 s</span><span>5 s</span><span>10 s</span><span>15 s</span><span>20 s</span></div><div></div>';
    var tl = document.getElementById("demo-tl");
    tl.innerHTML = html;
    [].forEach.call(tl.querySelectorAll(".cells i"), function (cell) {
      cell.addEventListener("mousemove", function (e) {
        showTip(e, cell.parentNode.dataset.name + " · t = " + cell.dataset.t + " s · " + cell.dataset.v);
      });
      cell.addEventListener("mouseleave", hideTip);
    });

    // s1 of this query on its five retrieved clips
    document.getElementById("score-row").innerHTML = q.clips.map(function (k, n) {
      return '<div class="score-box' + (n === state.c ? " active" : "") + '"><small>' + k.label + '</small>' +
        '<b>s<sub>1</sub> = ' + q.evalq(k.P).score.toFixed(3) + '</b>' + (k.ok ? '' : '<small>Stage 1 false positive</small>') + '</div>';
    }).join("");
  }
  render();

  /* ---------------- design path chart ---------------- */
  var design = [
    ["Zero-shot VLM annotations", 0.100],
    ["Stage 1 (trained atom scorer)", 0.192],
    ["+ Stage 2 decision model (top 50)", 0.323],
    ["Oracle (GT annotations)", 0.82, true]
  ];
  var dc = document.getElementById("design-chart");
  design.forEach(function (d) {
    var w = d[1] / 0.9 * 100;
    dc.insertAdjacentHTML("beforeend",
      '<div class="lab">' + d[0] + '</div>' +
      '<div class="track"><div class="fill' + (d[2] ? " oracle" : "") + '" style="width:' + w + '%"></div>' +
      '<span class="v" style="left:' + w + '%">' + d[1].toFixed(d[1] === 0.82 ? 2 : 3) + '</span></div>');
  });

  /* ---------------- leaderboard ---------------- */
  var lb = [
    [1, "Alpha Omega (Ours)", 0.445, 0.567, 0.440, 0.335, 0.441, 0.395],
    [2, "Crash Test Dummies", 0.434, 0.562, 0.439, 0.309, 0.447, 0.394],
    [3, "Jonas Zielke", 0.426, 0.557, 0.436, 0.293, 0.453, 0.391],
    [4, "ERA_world", 0.385, 0.520, 0.402, 0.242, 0.411, 0.358],
    [5, "cambridgeXminimal", 0.384, 0.503, 0.385, 0.272, 0.392, 0.363],
    [6, "SIMFORGE (Michael)", 0.322, 0.447, 0.328, 0.200, 0.323, 0.274],
    [7, "TraVELers", 0.306, 0.448, 0.283, 0.197, 0.286, 0.277],
    [8, "Nan-zero tensors", 0.273, 0.405, 0.268, 0.152, 0.277, 0.248],
    [9, "Yameteshka", 0.272, 0.360, 0.295, 0.167, 0.260, 0.246],
    [10, "Cascade Baseline", 0.264, 0.405, 0.271, 0.125, 0.266, 0.228],
    [11, "Causalnova", 0.209, 0.291, 0.198, 0.142, 0.197, 0.179],
    [12, "ChansDriver", 0.193, 0.306, 0.192, 0.088, 0.183, 0.164],
    [13, "Step by Steppe", 0.148, 0.228, 0.118, 0.104, 0.126, 0.122],
    [14, "Auto Drivers", 0.059, 0.070, 0.050, 0.057, 0.055, 0.051]
  ];
  var best = [];
  for (var c = 2; c < 8; c++) best[c] = Math.max.apply(null, lb.map(function (r) { return r[c]; }));
  var tbody = document.querySelector("#leaderboard tbody");
  lb.forEach(function (r) {
    var cls = r[0] === 1 ? "ours" : "";
    if (r[0] > 5) cls += " extra";
    var tds = '<td>' + r[0] + '</td><td>' + r[1] + '</td>';
    for (var c = 2; c < 8; c++) tds += '<td' + (r[c] === best[c] ? ' class="best"' : '') + '>' + r[c].toFixed(3) + '</td>';
    tbody.insertAdjacentHTML("beforeend", '<tr class="' + cls.trim() + '">' + tds + '</tr>');
  });
  var tbl = document.getElementById("leaderboard");
  var tg = document.getElementById("lb-toggle");
  tg.addEventListener("click", function () {
    var all = tbl.classList.toggle("all");
    tg.textContent = all ? "Show top 5" : "Show all 14 teams";
  });

  /* ---------------- difficulty chart ---------------- */
  var teams = lb.slice(0, 3);
  var groups = [["Easy", 3], ["Medium", 4], ["Hard", 5]];
  var dchart = document.getElementById("diff-chart");
  var shortName = ["Ours", "2nd", "3rd"];
  groups.forEach(function (g) {
    var bars = teams.map(function (t, i) {
      return '<div class="col' + (i === 0 ? " ours" : "") + '" data-tip="' + t[1] + ' · ' + g[0] + ': ' + t[g[1]].toFixed(3) + '">' +
        '<span class="num">' + t[g[1]].toFixed(3) + '</span>' +
        '<div class="b" style="height:' + (t[g[1]] / 0.6 * 100) + '%"></div></div>';
    }).join("");
    var names = shortName.map(function (n) { return '<span>' + n + '</span>'; }).join("");
    dchart.insertAdjacentHTML("beforeend",
      '<div class="diff-group"><h4>' + g[0] + '</h4><div class="diff-bars">' + bars + '</div><div class="diff-names">' + names + '</div></div>');
  });
  [].forEach.call(dchart.querySelectorAll(".col"), function (el) { bindTip(el, el.dataset.tip); });

  /* ---------------- bibtex copy ---------------- */
  document.getElementById("copy-bib").addEventListener("click", function () {
    var btn = this, txt = document.getElementById("bibtex").textContent;
    var done = function () { btn.textContent = "Copied"; setTimeout(function () { btn.textContent = "Copy"; }, 1500); };
    if (navigator.clipboard) navigator.clipboard.writeText(txt).then(done, function () {});
  });

  /* ---------------- math ---------------- */
  window.addEventListener("load", function () {
    if (window.renderMathInElement) {
      renderMathInElement(document.body, {
        delimiters: [{ left: "\\[", right: "\\]", display: true }, { left: "\\(", right: "\\)", display: false }],
        throwOnError: false
      });
    }
  });
})();
