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
  // Scene k = clip letter; scores are illustrative (same as the paper figure).
  // CASCADE clip behind each still, used to play it in the popup.
  // Ground truth for the overview query (CASCADE val query 00023): scenes A, B and C are relevant clips.
  // I to M are not relevant, but both atoms hold in them according to the CASCADE annotations (the ego vehicle
  // stops and an adult pedestrian jaywalks, without the causal link), so they are the clips Stage 1 can confuse.
  var SCENE_OK = { A: true, B: true, C: true };
  var SCENE_CLIP = { A: "0308748d", B: "862c5fdd", C: "e0651972", D: "17ca6169", E: "b6e8ee83", F: "1103f6f4", G: "07d13b32", H: "7eb9e0e3",
    I: "6065c42c", J: "112e4dcf", K: "6cfd4147", L: "f0b784f8", M: "2e412d6e" };
  var stage1 = [["A", 1, 1.5], ["I", 4, 1.25], ["B", 2, 1.15], ["C", 3, 1.0], ["J", 5, 0.75], ["K", 6, 0.55], ["L", 7, 0.35], ["M", 8, 0.2]];
  var stage2 = [["A", 1, 0.92, true], ["B", 2, 0.85, true], ["C", 3, 0.78, true], ["I", 4, 0.15, false], ["J", 5, 0.08, false]];

  var s1 = document.getElementById("stage1-ranks");
  stage1.forEach(function (r, i) {
    var cut = i >= 5;
    s1.insertAdjacentHTML("beforeend",
      '<div class="rk ' + (SCENE_OK[r[0]] ? "hit" : "miss") + (cut ? " cut" : "") + '"><img src="' + IMG + r[0] + '.jpg" alt="Scene ' + r[1] + '">' +
      '<span class="no">' + (i + 1) + '</span>' +
      '<div class="lbl"><span>Scene ' + r[1] + '</span></div>' +
      '<div class="bar" style="width:' + (r[2] / 1.5 * 100) + '%"></div></div>');
  });
  var s2 = document.getElementById("stage2-ranks");
  stage2.forEach(function (r, i) {
    s2.insertAdjacentHTML("beforeend",
      '<div class="rk ' + (SCENE_OK[r[0]] ? "hit" : "miss") + '"><img src="' + IMG + r[0] + '.jpg" alt="Scene ' + r[1] + '">' +
      '<span class="no">' + (i + 1) + '</span>' +
      '<div class="lbl"><span>Scene ' + r[1] + '</span>' +
      (r[3] ? '<span class="ok">✓ match</span>' : '<span class="wrong">✗ no match</span>') + '</div>' +
      '<div class="bar" style="width:' + (r[2] * 100) + '%"></div></div>');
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
        } else if (S1.length) {
          html += '<div class="cp-chart"><div class="cp-title"><span>Stage 1</span></div>' +
            '<div class="cp-none">The rule parser does not cover this query, so there is no formula or atom probability to show for it.</div></div>';
        }
        html += '<div class="cp-note"><span class="cp-fnote">Frames every 2 s. </span>' +
          ((p || c1) ? "Probabilities are model output for this query and clip; point at a cell to jump there." : "") + '</div>';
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
    pop.addEventListener("click", function (e) { e.stopPropagation(); });
    document.addEventListener("click", function () { if (!pop.hidden) close(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !pop.hidden) { var a = anchor; close(); if (a) a.focus(); } });
    window.addEventListener("scroll", function () { if (!pop.hidden && !pinned) close(); }, { passive: true });
    window.addEventListener("resize", function () { if (!pop.hidden) place(); });

    setEnabled(enabled);
    window.clipPopup = { bind: bind }; // for other scripts (the scene wall)
    [].forEach.call(document.querySelectorAll(".qclip"), bind);
    [].forEach.call(document.querySelectorAll(".rk"), function (el) {
      var img = el.querySelector("img");
      el.dataset.img = img.getAttribute("src"); el.dataset.label = img.alt;
      var letter = (el.dataset.img.match(/([A-M])\.jpg$/) || [])[1];
      if (SCENE_CLIP[letter]) el.dataset.video = SCENE_CLIP[letter];
      el.tabIndex = 0; el.setAttribute("role", "button"); el.setAttribute("aria-label", "Enlarge " + img.alt);
      bind(el);
    });
  })();

  /* ---------------- input features: pick a card to see what it holds ---------------- */
  (function () {
    var tabs = [].slice.call(document.querySelectorAll("#feat-tabs .feat"));
    var views = [].slice.call(document.querySelectorAll("#feat-panel .feat-view"));
    if (!tabs.length) return;
    tabs.forEach(function (t) {
      t.addEventListener("click", function () {
        tabs.forEach(function (o) { o.setAttribute("aria-selected", o === t); });
        views.forEach(function (v) { v.hidden = v.dataset.feat !== t.dataset.feat; });
      });
    });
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
    // illustrative per-cell probabilities for "The ego vehicle stops because an adult pedestrian jaywalks."
    var p = [0.03,0.04,0.05,0.06,0.08,0.12,0.35,0.71,0.88,0.93,0.9,0.77,0.42,0.18,0.09,0.06,0.05,0.04,0.04,0.03];
    var best = p.indexOf(Math.max.apply(null, p));
    var cells = p.map(function (v, i) {
      return '<i class="' + (i === best ? "best" : "") + '" style="background:rgba(var(--data-rgb),' + (0.08 + 0.92 * v).toFixed(3) + ')" data-tip="' + i + "–" + (i + 1) + " s · p = " + v.toFixed(2) + '"></i>';
    }).join("");
    el.innerHTML = '<video muted loop autoplay playsinline preload="metadata" poster="static/images/clips/A.jpg" src="static/videos/' + SCENE_CLIP.A + '.mp4" aria-label="Example clip"></video>' +
      '<div><div class="dec-q">“The ego vehicle stops because an adult pedestrian jaywalks.”</div>' +
      '<div class="dec-cells">' + cells + '</div>' +
      '<div class="dec-axis"><span>0 s</span><span>5 s</span><span>10 s</span><span>15 s</span><span>20 s</span></div>' +
      '<div class="dec-score">s<sub>2</sub> = max<sub>i</sub> p<sub>i</sub> = <b>' + p[best].toFixed(2) + '</b> (cell ' + best + '–' + (best + 1) + ' s)</div></div>';
    [].forEach.call(el.querySelectorAll(".dec-cells i"), function (c) { bindTip(c, c.dataset.tip); });
    var dvid = el.querySelector("video");
    dvid.dataset.img = "static/images/clips/A.jpg"; dvid.dataset.video = SCENE_CLIP.A; dvid.dataset.label = "Example clip"; dvid.dataset.ok = "na";
    dvid.tabIndex = 0; if (window.clipPopup) window.clipPopup.bind(dvid);
  })();

  /* ---------------- formula demo ---------------- */
  var T = 40, DT = 0.5; // 20 s clip, 0.5 s steps
  function bump(a, b, peak, base) {
    // smooth plateau between a and b seconds (1 s ramps)
    var out = [];
    for (var i = 0; i < T; i++) {
      var t = i * DT;
      var up = 1 / (1 + Math.exp(-(t - a) * 3.5));
      var down = 1 / (1 + Math.exp((t - b) * 3.5));
      out.push(base + (peak - base) * up * down);
    }
    return out;
  }
  var clips = {
    c1: {
      img: "B", label: "Clip 1: pedestrian crosses, ego waits",
      desc: "A pedestrian walks across the road (jaywalking) from about 2 s to 8 s. The ego vehicle stops from about 6 s.",
      atoms: { stop: bump(6, 14, 0.92, 0.05), walk: bump(2, 8.5, 0.9, 0.06), jay: bump(2.5, 8, 0.85, 0.04) }
    },
    c2: {
      img: "I", label: "Clip 2: ego stops first, pedestrian later",
      desc: "The ego vehicle is stopped until about 7 s and drives off. A pedestrian jaywalks from about 12 s.",
      atoms: { stop: bump(-2, 6.7, 0.9, 0.05), walk: bump(11.6, 18.5, 0.88, 0.06), jay: bump(11.6, 18.5, 0.85, 0.04) }
    }
  };
  var atomName = { stop: "ego stops", walk: "pedestrian walks", jay: "pedestrian jaywalks" };

  // Operators, as in the paper (Eq. 2 and text).
  function maxArr(x) { return Math.max.apply(null, x); }
  var ops = {
    "while": function (A, B) { return A.map(function (v, t) { return Math.min(v, B[t]); }); },
    "because_of": function (B, A) { // (B because_of A)(t) = min(max_{s<=t} A(s), B(t))
      var run = 0; return B.map(function (v, t) { run = Math.max(run, A[t]); return Math.min(run, v); });
    },
    "not": function (X) { var m = 1 - maxArr(X); return X.map(function () { return m; }); }
  };

  var queries = {
    q1: {
      text: "The ego vehicle stops while an adult pedestrian walks.",
      formula: '(ego stops) <b>while</b> (pedestrian walks)',
      atoms: ["stop", "walk"],
      evalq: function (a) { var X = ops["while"](a.stop, a.walk); return { series: X, score: maxArr(X), how: "s<sub>1</sub> = max<sub>t</sub> X(t)" }; }
    },
    q2: {
      text: "The ego vehicle stops because an adult pedestrian jaywalks.",
      formula: '(ego stops) <b>because_of</b> (pedestrian jaywalks)',
      atoms: ["stop", "jay"],
      evalq: function (a) { var X = ops["because_of"](a.stop, a.jay); return { series: X, score: maxArr(X), how: "s<sub>1</sub> = max<sub>t</sub> X(t)" }; }
    },
    q3: {
      text: "The ego vehicle stops, and no pedestrian jaywalks.",
      formula: '(ego stops) <b>and</b> <b>not</b> (pedestrian jaywalks)',
      atoms: ["stop", "jay"],
      evalq: function (a) {
        var notJ = ops["not"](a.jay);
        var X = a.stop.map(function (v, t) { return Math.min(v, notJ[t]); });
        // top-level conjunction: conjuncts need not hold at the same moment
        return { series: X, score: Math.min(maxArr(a.stop), maxArr(notJ)), how: "s<sub>1</sub> = min<sub>i</sub> max<sub>t</sub> X<sub>i</sub>(t)" };
      }
    }
  };

  var state = { q: "q1", c: "c1" };
  var qSeg = document.getElementById("query-seg");
  var cSeg = document.getElementById("clip-seg");
  Object.keys(queries).forEach(function (k) {
    var b = document.createElement("button");
    b.type = "button"; b.textContent = "“" + queries[k].text + "”"; b.dataset.k = k;
    b.addEventListener("click", function () { state.q = k; render(); });
    qSeg.appendChild(b);
  });
  Object.keys(clips).forEach(function (k) {
    var b = document.createElement("button");
    b.type = "button"; b.textContent = clips[k].label; b.dataset.k = k;
    b.addEventListener("click", function () { state.c = k; render(); });
    cSeg.appendChild(b);
  });

  function cellRow(name, series, isRes) {
    var cells = series.map(function (v, i) {
      return '<i style="background:rgba(var(--data-rgb),' + (0.06 + 0.94 * v).toFixed(3) + ')" data-t="' + (i * DT).toFixed(1) + '" data-v="' + v.toFixed(2) + '"></i>';
    }).join("");
    return '<div class="name' + (isRes ? " res" : "") + '">' + name + '</div>' +
      '<div class="cells' + (isRes ? " res" : "") + '" data-name="' + name + '">' + cells + '</div>' +
      '<div class="val">' + maxArr(series).toFixed(2) + '</div>';
  }

  function render() {
    [].forEach.call(qSeg.children, function (b) { b.setAttribute("aria-pressed", b.dataset.k === state.q); });
    [].forEach.call(cSeg.children, function (b) { b.setAttribute("aria-pressed", b.dataset.k === state.c); });
    var q = queries[state.q], c = clips[state.c];
    var dv = document.getElementById("demo-img"), vsrc = "static/videos/" + SCENE_CLIP[c.img] + ".mp4";
    if (dv.getAttribute("src") !== vsrc) { dv.poster = IMG + c.img + ".jpg"; dv.src = vsrc; }
    dv.setAttribute("aria-label", c.label);
    dv.dataset.img = IMG + c.img + ".jpg"; dv.dataset.video = SCENE_CLIP[c.img]; dv.dataset.label = c.label; dv.dataset.ok = "na";
    if (!dv.dataset.bound && window.clipPopup) { dv.dataset.bound = "1"; dv.tabIndex = 0; window.clipPopup.bind(dv); }
    document.getElementById("demo-clip-desc").textContent = c.desc;
    document.getElementById("demo-formula").innerHTML = q.formula;

    var r = q.evalq(c.atoms);
    var html = '<div></div><div class="tl-axis"><span>atom probability P<sub>a,t</sub></span><span>max</span></div><div></div>';
    q.atoms.forEach(function (a) { html += cellRow(atomName[a], c.atoms[a], false); });
    html += cellRow("formula X(t)", r.series, true);
    html += '<div></div><div class="tl-axis"><span>0 s</span><span>5 s</span><span>10 s</span><span>15 s</span><span>20 s</span></div><div></div>';
    var tl = document.getElementById("demo-tl");
    tl.innerHTML = html;
    [].forEach.call(tl.querySelectorAll(".cells i"), function (cell) {
      cell.addEventListener("mousemove", function (e) {
        showTip(e, cell.parentNode.dataset.name + " · t = " + cell.dataset.t + " s · " + cell.dataset.v);
      });
      cell.addEventListener("mouseleave", hideTip);
    });

    // scores of this query on both clips
    var row = document.getElementById("score-row");
    row.innerHTML = Object.keys(clips).map(function (k) {
      var s = q.evalq(clips[k].atoms).score;
      return '<div class="score-box' + (k === state.c ? " active" : "") + '"><small>' + clips[k].label + '</small>' +
        '<b>s<sub>1</sub> = ' + s.toFixed(2) + '</b><small>' + q.evalq(clips[k].atoms).how + '</small></div>';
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
    bindTip(dc.lastElementChild, d[0] + ": R-Precision " + d[1]);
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
    var cls = r[0] === 1 ? "ours" : (r[1] === "Cascade Baseline" ? "base" : "");
    if (r[0] > 5 && r[1] !== "Cascade Baseline") cls += " extra";
    var tds = '<td>' + r[0] + '</td><td>' + r[1] + '</td>';
    for (var c = 2; c < 8; c++) tds += '<td' + (r[c] === best[c] ? ' class="best"' : '') + '>' + r[c].toFixed(3) + '</td>';
    tbody.insertAdjacentHTML("beforeend", '<tr class="' + cls.trim() + '">' + tds + '</tr>');
  });
  var tbl = document.getElementById("leaderboard");
  var tg = document.getElementById("lb-toggle");
  tg.addEventListener("click", function () {
    var all = tbl.classList.toggle("all");
    tg.textContent = all ? "Show top 5 and baseline" : "Show all 14 teams";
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
