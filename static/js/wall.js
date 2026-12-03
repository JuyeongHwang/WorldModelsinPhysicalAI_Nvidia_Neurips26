/* Scene wall in the overview: all clips sit on a tilted plane whose rows sway slowly; every few seconds the query
   changes, a sweep runs over the wall and the clips that match the query (CASCADE ground truth) light up. */
(function () {
  "use strict";
  var D = window.WALL_DATA, wall = document.getElementById("wall");
  if (!D || !wall) return;
  var plane = document.getElementById("wall-plane"), textEl = document.getElementById("wall-text");
  var statusEl = document.getElementById("wall-status"), dotsEl = document.getElementById("wall-dots");
  var overWall = false; // the query does not change while the pointer is on the wall
  var COLS = 12, ROWS = 8, N = D.clips.length;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---- build: every clip is on screen at once, COLS per row; rows sway slowly in alternating directions.
  // Clips that match some query go to the outer slots, so they light up around the title and not behind it.
  var anyMatch = {};
  D.queries.forEach(function (q) { q.match.forEach(function (m) { anyMatch[m] = true; }); });
  var hot = [], cold = [];
  for (var i = 0; i < N; i++) (anyMatch[i] ? hot : cold).push(i);
  var slotClip = new Array(N), outer = [], centre = [];
  for (var sl = 0; sl < N; sl++) {
    var rr = Math.floor(sl / COLS), cc = sl % COLS;
    (rr >= 1 && rr <= ROWS - 2 && cc >= 3 && cc <= COLS - 4 ? centre : outer).push(sl);
  }
  centre.forEach(function (sl) { slotClip[sl] = cold.length ? cold.pop() : hot.pop(); });
  var nHot = hot.length, nOut = outer.length, used = 0;
  outer.forEach(function (sl, j) { // spread the matching clips evenly over the outer slots
    var want = Math.floor((j + 1) * nHot / nOut) > Math.floor(j * nHot / nOut);
    slotClip[sl] = (want && hot.length) || !cold.length ? hot.shift() : cold.shift();
  });
  var cards = new Array(N); // cards[i] = the card(s) of clip i
  for (var r = 0; r * COLS < N; r++) {
    var row = document.createElement("div");
    row.className = "wall-row";
    row.style.setProperty("--dur", (11 + (r * 5) % 7) + "s");
    row.style.setProperty("--dir", r % 2 ? "alternate-reverse" : "alternate");
    for (var k = 0; k < COLS && r * COLS + k < N; k++) {
      var idx = slotClip[r * COLS + k];
      var c = document.createElement("i");
      c.className = "wall-card";
      c.dataset.i = idx;
      c.style.backgroundPosition = ((idx % COLS) / (COLS - 1) * 100) + "% " + (Math.floor(idx / COLS) / (ROWS - 1) * 100) + "%";
      c.style.setProperty("--col", k);
      c.dataset.video = D.clips[idx]; c.dataset.bgpos = c.style.backgroundPosition;
      c.dataset.bare = "1";
      c.tabIndex = -1; c.setAttribute("role", "button"); c.setAttribute("aria-label", "Play clip " + (idx + 1));
      c.addEventListener("mouseenter", stamp); c.addEventListener("mousedown", stamp);
      if (window.clipPopup) window.clipPopup.bind(c);
      row.appendChild(c);
      cards[idx] = [c];
    }
    plane.appendChild(row);
  }

  // what the popup should say about a clip: the current query and whether the clip matches it
  function stamp() {
    var found = wall.classList.contains("found");
    this.dataset.q = cur >= 0 ? D.queries[cur].q : "";
    this.dataset.ok = found ? (matchSet[this.dataset.i] ? "1" : "0") : "na";
  }

  // ---- query cycle
  var cur = -1, timer = null, typeT = null, phaseT = [], held = false, matchSet = {};
  function clearPhases() { phaseT.forEach(clearTimeout); phaseT = []; clearInterval(typeT); }
  function type(str, done) {
    clearInterval(typeT);
    if (reduce) { textEl.textContent = str; done(); return; }
    var n = 0;
    textEl.textContent = "";
    typeT = setInterval(function () {
      n += 2;
      textEl.textContent = str.slice(0, n);
      if (n >= str.length) { clearInterval(typeT); done(); }
    }, 22);
  }
  function show(qi) {
    clearPhases();
    cur = qi;
    var q = D.queries[qi];
    matchSet = {};
    q.match.forEach(function (m) { matchSet[m] = true; });
    [].forEach.call(dotsEl.children, function (b, j) { b.setAttribute("aria-pressed", j === qi); b.style.setProperty("--p", "0%"); });
    wall.classList.remove("found");
    wall.classList.add("searching");
    cards.forEach(function (pair) { pair.forEach(function (c) { c.classList.remove("on"); }); });
    statusEl.innerHTML = "checking 600+ clips…";
    type(q.q, function () {
      phaseT.push(setTimeout(function () {
        wall.classList.remove("searching");
        wall.classList.add("found");
        q.match.forEach(function (m, j) {
          phaseT.push(setTimeout(function () { cards[m].forEach(function (c) { c.classList.add("on"); }); }, reduce ? 0 : j * 90));
        });
        statusEl.innerHTML = "<b>" + q.match.length + "</b> of 600+ clips match";
      }, reduce ? 0 : 1300));
    });
  }
  var PERIOD = 7000, TICK = 100, elapsed = 0; // ms each query stays; the active button fills over this time
  function fill() { if (dotsEl.children[cur]) dotsEl.children[cur].style.setProperty("--p", Math.min(100, elapsed / PERIOD * 100) + "%"); }
  function schedule() {
    clearInterval(timer);
    elapsed = 0; fill();
    if (reduce) return;
    timer = setInterval(function () {
      if (held || overWall || !visible) return; // paused: the fill stops where it is
      elapsed += TICK;
      if (elapsed >= PERIOD) { show((cur + 1) % D.queries.length); elapsed = 0; }
      fill();
    }, TICK);
  }
  D.queries.forEach(function (q, j) {
    var b = document.createElement("button");
    b.type = "button"; b.innerHTML = "<span>" + (j + 1) + "</span>"; b.title = q.q; b.setAttribute("aria-label", "Query " + (j + 1) + ": " + q.q);
    b.addEventListener("click", function () { show(j); schedule(); });
    dotsEl.appendChild(b);
  });
  dotsEl.addEventListener("mouseenter", function () { held = true; });
  dotsEl.addEventListener("mouseleave", function () { held = false; });

  // ---- pointer: tilt the plane toward the pointer; hovering pauses the sway, and a clip opens enlarged with its video
  var raf = 0, tx = 0, ty = 0;
  wall.addEventListener("mousemove", function (e) {
    var b = wall.getBoundingClientRect();
    tx = (e.clientX - b.left) / b.width - 0.5; ty = (e.clientY - b.top) / b.height - 0.5;
    if (!raf && !reduce) raf = requestAnimationFrame(function () {
      raf = 0;
      plane.style.setProperty("--rx", (-ty * 9).toFixed(2) + "deg");
      plane.style.setProperty("--ry", (tx * 12).toFixed(2) + "deg");
    });
  });
  wall.addEventListener("mouseleave", function () {
    plane.style.setProperty("--rx", "0deg"); plane.style.setProperty("--ry", "0deg");
    overWall = false;
  });
  wall.addEventListener("mouseenter", function () { overWall = true; });

  // ---- run only while on screen
  var visible = true;
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) {
      visible = es[0].isIntersecting;
      wall.classList.toggle("offscreen", !visible);
    }).observe(wall);
  }
  show(0);
  schedule();

  // ---- task figures under the title count up once
  var facts = document.querySelectorAll("#hero-facts b[data-to]");
  if (!reduce) [].forEach.call(facts, function (el) {
    var to = +el.dataset.to, pre = el.dataset.pre || "", post = el.dataset.post || "", t0 = null;
    function step(ts) {
      if (t0 === null) t0 = ts;
      var k = Math.min(1, (ts - t0) / 1400), v = Math.round(to * (1 - Math.pow(1 - k, 3)));
      el.textContent = pre + v.toLocaleString("en-US") + post;
      if (k < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  });

  // ---- funnel in the overview: the bar shrinks to one sixth when it scrolls into view
  var funnel = document.getElementById("funnel");
  if (funnel) {
    if (reduce || !("IntersectionObserver" in window)) funnel.classList.add("in");
    else new IntersectionObserver(function (es, ob) {
      if (es[0].isIntersecting) { funnel.classList.add("in"); ob.disconnect(); }
    }, { threshold: 0.6 }).observe(funnel);
  }
})();
