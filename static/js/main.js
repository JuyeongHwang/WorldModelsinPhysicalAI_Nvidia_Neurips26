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
  var SCENE_OK = {"ov_23af2e66": true, "ov_60e8fa06": true, "ov_3d5a25ee": true, "ov_63c8a152": true, "ov_5ac88db5": true, "ov_2d9d6692": true};
  var SCENE_CLIP = {"ov_23af2e66": "23af2e66", "ov_82408a23": "82408a23", "ov_408921fb": "408921fb", "ov_b57e537a": "b57e537a", "ov_b28e9dde": "b28e9dde", "ov_d75db268": "d75db268", "ov_cf234aa2": "cf234aa2", "ov_fefbf20b": "fefbf20b", "ov_60e8fa06": "60e8fa06", "ov_b47f1dce": "b47f1dce", "ov_3d5a25ee": "3d5a25ee", "ov_63c8a152": "63c8a152", "ov_353db385": "353db385", "ov_c7546678": "c7546678", "ov_5ac88db5": "5ac88db5", "ov_2d9d6692": "2d9d6692", "ov_689889c5": "689889c5", "ov_5e6ed201": "5e6ed201"};
  var stage1 = [["ov_23af2e66", 1, 0.968], ["ov_82408a23", 2, 0.933], ["ov_408921fb", 3, 0.921], ["ov_b57e537a", 4, 0.901], ["ov_b28e9dde", 5, 0.899], ["ov_d75db268", 6, 0.87], ["ov_60e8fa06", 16, 0.798], ["ov_b47f1dce", 28, 0.715], ["ov_63c8a152", 44, 0.551], ["ov_3d5a25ee", 49, 0.443]];
  var stage2 = [["ov_60e8fa06", 16, true, 1.0], ["ov_23af2e66", 1, true, 0.993], ["ov_b47f1dce", 28, false, 0.781], ["ov_3d5a25ee", 49, true, 0.519], ["ov_63c8a152", 44, true, 0.227], ["ov_cf234aa2", 7, false, 0.219], ["ov_5ac88db5", 19, true, 0.038, 10], ["ov_2d9d6692", 60, true, 0.027, 12]];

  stage1 = stage1.slice(0, 6); stage2 = stage2.slice(0, 6);
  var s1box = document.getElementById("stage1-ranks");
  s1box.innerHTML = '<div class="rk-line"></div><div class="rk-line-label"></div><div class="rk-line"></div>';
  var s1 = s1box.children[0];
  stage1.forEach(function (r, i) {
    if (i === 6) s1 = s1box.children[2];
    if (r[3] && !stage1[i - 1][3]) s1.insertAdjacentHTML("beforeend", '<div class="rk-cut"><span><b>Top 100</b><br>to Stage 2</span></div>');
    else if (i && r[1] > stage1[i - 1][1] + 1) s1.insertAdjacentHTML("beforeend", '<div class="rk-gap">⋯</div>');
    s1.insertAdjacentHTML("beforeend",
      '<div class="rk ' + (SCENE_OK[r[0]] ? "hit" : "miss") + (r[3] ? " cut" : "") + '" data-stage="1" data-row="12" data-clip="' + SCENE_CLIP[r[0]] + '" data-rank="' + r[1] + '"><img src="' + IMG + r[0] + '.jpg" alt="Scene ' + r[1] + '">' +
      '<span class="no">' + r[1] + '</span>' +
      '<div class="lbl"><span>s<sub>1</sub> = ' + r[2].toFixed(2) + '</span></div></div>');
  });
  var s2box = document.getElementById("stage2-ranks");
  s2box.innerHTML = '<div class="rk-line"></div><div class="rk-line"></div>';
  var s2 = s2box.children[0];
  stage2.forEach(function (r, i) {
    if (i === 6) s2 = s2box.children[1];
    var pos = r[4] || i + 1;
    if (i >= 6) s2.insertAdjacentHTML("beforeend", '<div class="rk-gap">⋯</div>');
    s2.insertAdjacentHTML("beforeend",
      '<div class="rk ' + (SCENE_OK[r[0]] ? "hit" : "miss") + '" data-row="12" data-clip="' + SCENE_CLIP[r[0]] + '" data-rank="' + r[1] + '" data-rank2="' + pos + '"><img src="' + IMG + r[0] + '.jpg" alt="Scene ' + r[1] + '">' +
      '<span class="no">' + pos + '</span>' +
      '<div class="lbl"><span>s<sub>2</sub> = ' + r[3].toFixed(2) + '</span><span class="from1">S1 #' + r[1] + '</span></div></div>');
  });

  // rank track: each relevant clip (green), the wrong clips in either top 6 (red), and Stage 1 ranks 99-102 around the cut (grey)
  (function () {
    var TR = [{"id": "23af2e66", "ok": true, "r1": 1, "r2": 2}, {"id": "60e8fa06", "ok": true, "r1": 16, "r2": 1}, {"id": "5ac88db5", "ok": true, "r1": 19, "r2": 10}, {"id": "63c8a152", "ok": true, "r1": 44, "r2": 5}, {"id": "3d5a25ee", "ok": true, "r1": 49, "r2": 4}, {"id": "2d9d6692", "ok": true, "r1": 60, "r2": 12}, {"id": "82408a23", "ok": false, "r1": 2, "r2": 36}, {"id": "408921fb", "ok": false, "r1": 3, "r2": 24}, {"id": "b57e537a", "ok": false, "r1": 4, "r2": 81}, {"id": "b28e9dde", "ok": false, "r1": 5, "r2": 87}, {"id": "d75db268", "ok": false, "r1": 6, "r2": 22}, {"id": "b47f1dce", "ok": false, "r1": 28, "r2": 3}, {"id": "cf234aa2", "ok": false, "r1": 7, "r2": 6}, {"id": "689889c5", "ok": false, "r1": 99, "r2": 85, "edge": true}, {"id": "c7546678", "ok": false, "r1": 100, "r2": 13, "edge": true}, {"id": "353db385", "ok": false, "r1": 101, "r2": null, "edge": true}, {"id": "5e6ed201", "ok": false, "r1": 102, "r2": null, "edge": true}], W = 1000, X0 = 120, XG = 790, YA = 34, YB = 126;
    var EDGE = { 99: 850, 100: 880, 101: 935, 102: 965 }, CUT = 907;
    function xA(r) { return EDGE[r] || X0 + Math.log(r) / Math.log(60) * (XG - X0); } // Stage 1: log up to 60, axis break, then 99-102
    function xB(r) { return X0 + Math.log(r) / Math.log(100) * (EDGE[100] - X0); } // Stage 2: log up to 100
    var g = [];
    function node(cx, cy, r) { // clip node drawn as a small play button
      var t = r * 0.42;
      return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '"></circle><path class="tr-play" d="M' + (cx - t * 0.7) + ' ' + (cy - t) + 'L' + (cx + t) + ' ' + cy + 'L' + (cx - t * 0.7) + ' ' + (cy + t) + 'Z"></path>';
    }
    function band(y, f) { g.push('<rect class="tr-top6" x="' + (f(1) - 6) + '" y="' + (y - 9) + '" width="' + (f(6.5) - f(1) + 6) + '" height="18" rx="4"></rect>'); }
    function ticks(y, f, list, key, up) {
      var lab = TR.filter(function (c) { return c.ok; }).map(function (c) { return f(c[key]); });
      list.forEach(function (t) {
        if (lab.some(function (v) { return Math.abs(v - f(t)) < 18; })) return;
        g.push('<text class="tr-tick" x="' + f(t) + '" y="' + (up ? y - 13 : y + 22) + '">' + t + '</text>'); });
    }
    g.push('<text class="tr-name" x="0" y="' + (YA + 4) + '">Stage 1 rank</text><text class="tr-name" x="0" y="' + (YB + 4) + '">Stage 2 rank</text>');
    band(YA, xA); band(YB, xB);
    g.push('<line class="tr-axis" x1="' + X0 + '" x2="' + (XG + 12) + '" y1="' + YA + '" y2="' + YA + '"></line><text class="tr-brk" x="' + (XG + 26) + '" y="' + (YA + 4) + '">⋯</text>');
    g.push('<line class="tr-axis" x1="' + (EDGE[99] - 12) + '" x2="' + (EDGE[102] + 12) + '" y1="' + YA + '" y2="' + YA + '"></line>');
    g.push('<line class="tr-axis" x1="' + X0 + '" x2="' + xB(100) + '" y1="' + YB + '" y2="' + YB + '"></line>');
    ticks(YA, xA, [1, 2, 5, 10, 20], "r1", true); ticks(YB, xB, [1, 2, 5, 10, 20, 50, 100], "r2", false);
    g.push('<text class="tr-band" x="' + ((xA(1) + xA(6.5)) / 2) + '" y="' + (YA + 24) + '">top 6</text>');
    g.push('<line class="tr-cut" x1="' + CUT + '" x2="' + CUT + '" y1="' + (YA - 24) + '" y2="' + (YA + 30) + '"></line>');
    g.push('<text class="tr-cutl" x="' + CUT + '" y="' + (YA - 28) + '">Top 100</text>');
    function bump(c, k, f) { // lift a label when the previous relevant clip on this axis sits too close
      var xs = TR.filter(function (d) { return d.ok; }).map(function (d) { return d[k]; }).sort(function (p, q) { return p - q; });
      var i = xs.indexOf(c[k]); return i > 0 && f(xs[i]) - f(xs[i - 1]) < 16 && !bump({ ok: true, r1: xs[i - 1], r2: xs[i - 1] }, k, f);
    }
    TR.slice().sort(function (a, b) { return (a.ok ? 2 : a.edge ? 1 : 0) - (b.ok ? 2 : b.edge ? 1 : 0); }).forEach(function (c) {
      var cls = c.ok ? "ok hit" : c.edge ? "edge miss" + (c.r2 ? "" : " out") : "no miss", R = c.ok ? 8 : 6.5;
      var h = '<g class="tr-c ' + cls + '" tabindex="0" role="button"' + (c.r2 ? '' : ' data-stage="1"') + ' data-row="12" data-clip="' + c.id + '" data-rank="' + c.r1 + '"' + (c.r2 ? ' data-rank2="' + c.r2 + '"' : '') + '>';
      if (c.r2) {
        var l = 'x1="' + xA(c.r1) + '" y1="' + YA + '" x2="' + xB(c.r2) + '" y2="' + YB + '"';
        h += '<line class="tr-hit" ' + l + '></line><line ' + l + '></line>' + node(xB(c.r2), YB, R);
      }
      h += node(xA(c.r1), YA, R);
      if (c.ok) h += '<text class="tr-r" x="' + xA(c.r1) + '" y="' + (YA - 13 - (bump(c, "r1", xA) ? 13 : 0)) + '">' + c.r1 + '</text><text class="tr-r" x="' + xB(c.r2) + '" y="' + (YB + 22 + (bump(c, "r2", xB) ? 13 : 0)) + '">' + c.r2 + '</text>';
      if (c.edge) h += '<text class="tr-e" x="' + xA(c.r1) + '" y="' + (YA - 12) + '">' + c.r1 + '</text>';
      g.push(h + '</g>');
    });
    var el = document.getElementById("rank-track");
        if (el) el.innerHTML = '<svg viewBox="0 0 ' + W + ' 160" role="img" aria-label="Rank of each relevant clip in Stage 1 and after Stage 2">' + g.join("") + '</svg>';
  })();

  /* ---------------- qualitative retrievals (real Stage 1 output, held-out clips) ---------------- */
  var QUAL = [{"q":"The ego vehicle stops because a solid red traffic light is active.","hidden":true,"R":43,"top":[],"s1":[],"x1":{},"gt":{},"missed":[]},{"q":"The ego vehicle stops because a car comes to a full stop.","type":"because","R":15,"top":[["1616b6b6",true],["2ec23844",true],["5efd1f84",true],["4c20282b",true],["b57e537a",true]],"hidden":true,"demo":[["1616b6b6",true,1,"high"],["b57e537a",true,2,"high"],["77859b4d",false,5,"fp"],["76b22a8d",false,41,"mid"],["ca7f4dba",false,223,"missing"]]},{"q":"A traffic light shows red while a person walks.","type":"while","R":9,"top":[["862c5fdd",true],["2ce94dfa",true],["a23d3cb5",true],["5d4dfa40",true],["e63fa44f",true]],"hidden":true,"demo":[["2ce94dfa",true,1,"high"],["e63fa44f",true,2,"high"],["cad03679",false,7,"fp"],["689889c5",false,20,"mid"],["45829345",false,249,"missing"]]},{"q":"A car turns while a traffic light shows green.","type":"while","R":8,"top":[["99f9c05b",true],["c41e51b4",true],["fc6c3f38",true],["0632c32e",false],["d8509bba",true]],"hidden":true,"demo":[["d8509bba",true,1,"high"],["fc6c3f38",true,3,"high"],["0632c32e",false,2,"fp"],["48f7546a",false,17,"mid"],["efcb0624",false,199,"missing"]]},{"q":"The ego vehicle stops while a traffic light shows red, and afterwards a traffic light shows green.","hidden":true,"R":11,"top":[],"s1":[],"x1":{},"gt":{},"missed":[]},{"q":"A car parks.","hidden":true,"R":25,"top":[],"s1":[],"x1":{},"gt":{},"missed":[]},{"q":"The ego vehicle yields after a road user parks.","hidden":true,"R":5,"top":[],"s1":[],"x1":{},"gt":{},"missed":[]},{"q":"The ego vehicle changes to the right lane.","type":"single","group":"fix","R":14,"s1":[["100ae358",false,0.99],["23af2e66",true,0.964],["c284e8a9",false,0.961],["408921fb",false,0.943],["3d5a25ee",false,0.934],["82408a23",false,0.921],["5ac88db5",true,0.917],["dc12c752",false,0.905]],"top":[["60e8fa06",true,21,0.999],["e63fa44f",true,66,0.994],["4c20282b",true,33,0.915],["2d9d6692",true,91,0.891],["98006e5e",true,22,0.429]],"missed":[2,7,20,34,35,41,69,95,161],"x1":{"100ae358":[0.971,0.975,0.985,0.985,0.99,0.985,0.987,0.988,0.99,0.988,0.987,0.984,0.98,0.974,0.978,0.978,0.978,0.979,0.976,0.975,0.976,0.974,0.974,0.975,0.976,0.978,0.98,0.98,0.98,0.979,0.979,0.98,0.977,0.976,0.977,0.978,0.98,0.98,0.978,0.979,0.979],"23af2e66":[0.868,0.852,0.862,0.88,0.885,0.932,0.934,0.962,0.962,0.964,0.963,0.964,0.958,0.939,0.959,0.961,0.963,0.958,0.96,0.955,0.964,0.962,0.944,0.951,0.952,0.929,0.926,0.917,0.928,0.928,0.941,0.935,0.93,0.938,0.934,0.931,0.942,0.935,0.94,0.947,0.941],"c284e8a9":[0.929,0.93,0.929,0.938,0.927,0.927,0.92,0.902,0.921,0.923,0.934,0.933,0.938,0.945,0.943,0.932,0.936,0.929,0.929,0.93,0.931,0.931,0.946,0.938,0.937,0.937,0.941,0.95,0.94,0.947,0.948,0.951,0.952,0.961,0.959,0.956,0.951,0.948,0.957,0.949,0.952],"408921fb":[0.929,0.927,0.937,0.938,0.943,0.939,0.926,0.939,0.941,0.93,0.939,0.936,0.938,0.938,0.927,0.896,0.914,0.909,0.9,0.907,0.919,0.924,0.908,0.908,0.889,0.87,0.87,0.866,0.875,0.849,0.884,0.902,0.887,0.883,0.873,0.865,0.901,0.904,0.89,0.905,0.905],"3d5a25ee":[0.862,0.857,0.865,0.877,0.851,0.896,0.846,0.866,0.85,0.888,0.872,0.883,0.9,0.915,0.916,0.91,0.934,0.917,0.905,0.916,0.908,0.926,0.928,0.906,0.892,0.877,0.902,0.843,0.848,0.862,0.907,0.892,0.904,0.827,0.863,0.86,0.864,0.854,0.851,0.842,0.851],"60e8fa06":[0.622,0.604,0.612,0.619,0.665,0.647,0.657,0.684,0.692,0.702,0.717,0.718,0.73,0.717,0.718,0.704,0.699,0.69,0.701,0.763,0.789,0.791,0.805,0.803,0.808,0.795,0.819,0.81,0.82,0.822,0.81,0.788,0.789,0.776,0.746,0.712,0.715,0.712,0.712,0.681,0.679],"e63fa44f":[0.29,0.298,0.261,0.306,0.325,0.354,0.429,0.495,0.489,0.505,0.502,0.454,0.434,0.425,0.502,0.428,0.43,0.402,0.303,0.255,0.193,0.203,0.178,0.167,0.17,0.176,0.187,0.192,0.188,0.196,0.207,0.233,0.242,0.224,0.219,0.254,0.262,0.241,0.271,0.295,0.29],"4c20282b":[0.601,0.618,0.596,0.639,0.638,0.701,0.717,0.738,0.717,0.715,0.71,0.692,0.683,0.597,0.631,0.648,0.631,0.582,0.611,0.631,0.6,0.709,0.687,0.724,0.664,0.654,0.552,0.469,0.446,0.389,0.319,0.333,0.315,0.289,0.311,0.285,0.316,0.332,0.297,0.433,0.403],"2d9d6692":[0.156,0.142,0.266,0.249,0.247,0.23,0.181,0.167,0.174,0.136,0.178,0.167,0.147,0.119,0.154,0.143,0.162,0.161,0.177,0.183,0.218,0.223,0.246,0.33,0.293,0.302,0.314,0.26,0.234,0.241,0.209,0.133,0.081,0.065,0.057,0.047,0.05,0.053,0.051,0.049,0.045],"98006e5e":[0.724,0.776,0.799,0.8,0.788,0.777,0.755,0.725,0.739,0.728,0.707,0.746,0.758,0.75,0.746,0.769,0.761,0.795,0.798,0.796,0.815,0.746,0.765,0.734,0.741,0.778,0.78,0.701,0.748,0.724,0.757,0.701,0.792,0.761,0.754,0.802,0.742,0.756,0.71,0.771,0.77]},"gt":{"100ae358":[],"23af2e66":[[15.4,18.4]],"c284e8a9":[],"408921fb":[],"3d5a25ee":[],"60e8fa06":[[11.2,13.7]],"e63fa44f":[[3.5,5.5]],"4c20282b":[[9.1,11.2]],"2d9d6692":[[10.2,12.7]],"98006e5e":[[1.2,5.5]]},"rp":[0.14,0.43]},{"q":"A road user turns right while a traffic light shows green.","type":"while","group":"fix","R":6,"s1":[["d8509bba",true,0.972],["b8eb5daf",false,0.943],["0632c32e",false,0.929],["fc6c3f38",true,0.928],["73baa5d3",false,0.912],["31af5f13",false,0.884],["99f9c05b",false,0.878],["42aca83b",false,0.812]],"top":[["d8509bba",true,1,1],["fc6c3f38",true,4,1],["ce4d4a45",true,22,0.999],["6ad6cb3b",false,12,0.664],["b28e9dde",true,79,0.422]],"missed":[11,19],"x1":{"d8509bba":[0.952,0.955,0.967,0.966,0.966,0.968,0.972,0.965,0.967,0.97,0.966,0.964,0.968,0.968,0.967,0.966,0.964,0.965,0.963,0.961,0.96,0.959,0.945,0.94,0.929,0.912,0.917,0.924,0.911,0.89,0.878,0.868,0.848,0.857,0.87,0.864,0.862,0.848,0.859,0.874,0.867],"b8eb5daf":[0.732,0.564,0.733,0.668,0.681,0.697,0.849,0.872,0.775,0.805,0.789,0.739,0.804,0.794,0.818,0.796,0.827,0.827,0.815,0.866,0.859,0.84,0.839,0.779,0.674,0.66,0.637,0.626,0.505,0.806,0.788,0.828,0.869,0.892,0.915,0.935,0.943,0.923,0.916,0.92,0.898],"0632c32e":[0.781,0.815,0.776,0.821,0.804,0.812,0.745,0.765,0.758,0.814,0.814,0.775,0.778,0.813,0.881,0.917,0.918,0.914,0.917,0.922,0.919,0.927,0.902,0.929,0.928,0.916,0.898,0.878,0.883,0.872,0.701,0.661,0.616,0.574,0.536,0.522,0.494,0.523,0.518,0.514,0.522],"fc6c3f38":[0.77,0.782,0.797,0.807,0.796,0.796,0.808,0.799,0.807,0.794,0.803,0.783,0.788,0.766,0.77,0.757,0.756,0.681,0.735,0.719,0.765,0.806,0.789,0.809,0.824,0.783,0.807,0.824,0.804,0.715,0.779,0.815,0.884,0.869,0.829,0.899,0.89,0.917,0.928,0.912,0.92],"73baa5d3":[0.567,0.549,0.536,0.53,0.532,0.49,0.505,0.475,0.466,0.384,0.579,0.672,0.7,0.744,0.826,0.829,0.839,0.836,0.846,0.811,0.813,0.851,0.877,0.877,0.903,0.885,0.896,0.88,0.912,0.852,0.826,0.898,0.891,0.877,0.59,0.28,0.185,0.18,0.172,0.174,0.188],"ce4d4a45":[0.135,0.155,0.128,0.179,0.194,0.502,0.256,0.276,0.205,0.207,0.221,0.192,0.254,0.179,0.158,0.124,0.074,0.067,0.058,0.051,0.056,0.059,0.057,0.08,0.085,0.049,0.036,0.031,0.032,0.022,0.025,0.021,0.02,0.02,0.016,0.013,0.012,0.012,0.012,0.014,0.014],"6ad6cb3b":[0.748,0.743,0.599,0.541,0.462,0.456,0.383,0.297,0.285,0.274,0.287,0.274,0.281,0.341,0.334,0.253,0.238,0.234,0.188,0.059,0.055,0.047,0.041,0.04,0.042,0.037,0.037,0.038,0.051,0.043,0.062,0.067,0.1,0.114,0.106,0.121,0.109,0.082,0.075,0.082,0.075],"b28e9dde":[0.01,0.014,0.023,0.019,0.027,0.018,0.02,0.033,0.029,0.027,0.024,0.03,0.035,0.037,0.036,0.065,0.029,0.023,0.015,0.013,0.011,0.012,0.013,0.018,0.018,0.022,0.021,0.025,0.023,0.023,0.018,0.02,0.013,0.006,0.007,0.008,0.01,0.007,0.01,0.011,0.013]},"gt":{"d8509bba":[],"b8eb5daf":[],"0632c32e":[],"fc6c3f38":[],"73baa5d3":[],"ce4d4a45":[],"6ad6cb3b":[],"b28e9dde":[]},"rp":[0.33,0.67]},{"q":"The ego vehicle stops while a traffic light shows yellow.","type":"while","group":"good","R":11,"s1":[["76b22a8d",true,0.98],["5d4dfa40",false,0.958],["2ce94dfa",true,0.942],["1bd01274",true,0.94],["f9934948",false,0.939],["d4cb038b",false,0.936],["927baeee",false,0.908],["82408a23",false,0.896]],"top":[["1bd01274",true,4,1],["1105093a",false,36,1],["76b22a8d",true,1,1],["2ce94dfa",true,3,1],["d9cb20e2",true,15,1]],"missed":[21,24,25,26,30,39,42],"x1":{"76b22a8d":[0.968,0.971,0.972,0.975,0.977,0.975,0.972,0.974,0.975,0.978,0.975,0.979,0.979,0.98,0.979,0.977,0.976,0.976,0.704,0.54,0.413,0.243,0.291,0.296,0.301,0.4,0.249,0.425,0.097,0.161,0.129,0.177,0.25,0.176,0.31,0.258,0.243,0.24,0.255,0.209,0.776],"5d4dfa40":[0.05,0.082,0.011,0.117,0.243,0.484,0.388,0.388,0.638,0.59,0.773,0.726,0.787,0.814,0.872,0.881,0.881,0.899,0.958,0.95,0.947,0.945,0.928,0.91,0.901,0.908,0.92,0.93,0.937,0.938,0.953,0.939,0.939,0.94,0.942,0.944,0.944,0.943,0.942,0.94,0.941],"2ce94dfa":[0.884,0.884,0.898,0.9,0.889,0.893,0.887,0.9,0.894,0.899,0.897,0.893,0.897,0.914,0.915,0.938,0.942,0.942,0.888,0.942,0.832,0.797,0.799,0.724,0.742,0.752,0.721,0.613,0.736,0.763,0.649,0.584,0.52,0.571,0.604,0.471,0.336,0.295,0.384,0.163,0.276],"1bd01274":[0.034,0.043,0.063,0.105,0.107,0.166,0.1,0.142,0.125,0.125,0.137,0.181,0.235,0.259,0.299,0.178,0.27,0.115,0.098,0.287,0.227,0.196,0.227,0.674,0.649,0.606,0.549,0.432,0.45,0.428,0.94,0.917,0.907,0.901,0.894,0.895,0.897,0.903,0.896,0.898,0.898],"f9934948":[0.841,0.842,0.845,0.85,0.846,0.844,0.849,0.87,0.879,0.88,0.906,0.893,0.904,0.907,0.89,0.912,0.912,0.917,0.901,0.915,0.915,0.91,0.939,0.938,0.934,0.938,0.939,0.906,0.92,0.894,0.844,0.74,0.723,0.602,0.483,0.127,0.103,0.109,0.067,0.059,0.074],"1105093a":[0.438,0.443,0.449,0.451,0.445,0.448,0.481,0.572,0.595,0.576,0.638,0.622,0.635,0.639,0.551,0.569,0.594,0.59,0.53,0.477,0.144,0.341,0.428,0.263,0.117,0.092,0.091,0.089,0.096,0.077,0.083,0.113,0.245,0.188,0.095,0.175,0.176,0.304,0.237,0.301,0.52],"d9cb20e2":[0.037,0.071,0.115,0.114,0.073,0.075,0.084,0.088,0.104,0.105,0.091,0.059,0.067,0.141,0.075,0.191,0.266,0.326,0.448,0.473,0.349,0.38,0.375,0.399,0.511,0.756,0.596,0.683,0.677,0.764,0.717,0.787,0.824,0.855,0.857,0.837,0.842,0.842,0.849,0.796,0.799]},"gt":{"76b22a8d":[],"5d4dfa40":[],"2ce94dfa":[],"1bd01274":[],"f9934948":[],"1105093a":[],"d9cb20e2":[]},"rp":[0.27,0.55]},{"q":"A warning sign is visible.","type":"single","group":"typical","R":8,"s1":[["ab601baf",false,0.579],["245460d0",false,0.43],["181ea060",true,0.39],["ec0c3bbf",true,0.368],["7dfcc3f6",false,0.362],["0aaa85bb",false,0.35],["5703553f",false,0.343],["a1e31eb9",false,0.341]],"top":[["d75db268",false,31,0.481],["181ea060",true,3,0.067],["a9167a89",true,94,0.037],["63c8a152",true,15,0.034],["5bb39330",false,74,0.033]],"missed":[4,36,41,144,206],"x1":{"ab601baf":[0.579,0.577,0.575,0.572,0.563,0.549,0.501,0.417,0.381,0.311,0.284,0.279,0.26,0.254,0.252,0.254,0.261,0.274,0.275,0.3,0.306,0.309,0.309,0.311,0.326,0.329,0.343,0.313,0.316,0.295,0.297,0.267,0.265,0.232,0.228,0.228,0.227,0.236,0.24,0.249,0.251],"245460d0":[0.282,0.282,0.262,0.265,0.259,0.274,0.274,0.294,0.314,0.309,0.314,0.301,0.298,0.279,0.285,0.269,0.258,0.248,0.261,0.262,0.26,0.246,0.241,0.251,0.276,0.267,0.278,0.284,0.303,0.311,0.343,0.363,0.4,0.41,0.42,0.43,0.428,0.418,0.429,0.399,0.394],"181ea060":[0.125,0.124,0.119,0.119,0.122,0.134,0.137,0.162,0.191,0.196,0.224,0.24,0.258,0.264,0.286,0.296,0.288,0.319,0.316,0.359,0.353,0.381,0.374,0.39,0.359,0.361,0.345,0.323,0.326,0.306,0.27,0.272,0.243,0.236,0.228,0.158,0.154,0.111,0.115,0.111,0.111],"ec0c3bbf":[0.368,0.361,0.36,0.338,0.332,0.331,0.319,0.329,0.304,0.301,0.279,0.258,0.275,0.263,0.251,0.217,0.209,0.203,0.205,0.22,0.217,0.22,0.217,0.184,0.184,0.162,0.129,0.132,0.112,0.113,0.113,0.115,0.114,0.116,0.12,0.116,0.122,0.123,0.128,0.134,0.13],"7dfcc3f6":[0.168,0.165,0.171,0.173,0.174,0.175,0.175,0.176,0.181,0.176,0.178,0.182,0.18,0.177,0.176,0.175,0.169,0.171,0.172,0.177,0.192,0.2,0.22,0.24,0.236,0.236,0.209,0.201,0.174,0.193,0.182,0.212,0.243,0.272,0.303,0.341,0.35,0.349,0.358,0.362,0.347],"d75db268":[0.207,0.19,0.19,0.2,0.173,0.173,0.172,0.182,0.182,0.184,0.197,0.192,0.197,0.205,0.194,0.197,0.2,0.192,0.168,0.16,0.156,0.157,0.155,0.168,0.161,0.163,0.143,0.146,0.141,0.137,0.124,0.13,0.123,0.124,0.12,0.108,0.11,0.102,0.091,0.089,0.1],"a9167a89":[0.043,0.049,0.051,0.064,0.063,0.066,0.071,0.072,0.081,0.086,0.085,0.107,0.098,0.09,0.069,0.065,0.067,0.061,0.068,0.067,0.068,0.07,0.068,0.069,0.07,0.065,0.066,0.066,0.063,0.061,0.064,0.071,0.076,0.087,0.094,0.104,0.11,0.107,0.106,0.1,0.105],"63c8a152":[0.258,0.26,0.272,0.276,0.268,0.276,0.254,0.242,0.243,0.236,0.248,0.257,0.253,0.245,0.241,0.219,0.222,0.21,0.205,0.195,0.19,0.164,0.17,0.177,0.174,0.174,0.193,0.203,0.201,0.206,0.191,0.172,0.149,0.151,0.161,0.156,0.174,0.175,0.176,0.183,0.19],"5bb39330":[0.101,0.112,0.121,0.097,0.088,0.084,0.083,0.084,0.08,0.078,0.081,0.072,0.073,0.067,0.065,0.062,0.062,0.063,0.058,0.062,0.062,0.058,0.058,0.064,0.055,0.055,0.053,0.051,0.049,0.048,0.046,0.045,0.046,0.047,0.041,0.041,0.047,0.048,0.05,0.056,0.054]},"gt":{"ab601baf":[],"245460d0":[],"181ea060":[],"ec0c3bbf":[],"7dfcc3f6":[],"d75db268":[],"a9167a89":[[0,20.1]],"63c8a152":[[0,1.8]],"5bb39330":[]},"rp":[0.25,0.38]},{"q":"The ego vehicle turns while a car turns.","type":"while","group":"typical","R":9,"s1":[["73baa5d3",false,0.994],["ca379fd1",false,0.954],["d8509bba",false,0.949],["fc6c3f38",true,0.943],["99f9c05b",false,0.916],["1caca45c",false,0.888],["31af5f13",false,0.883],["0632c32e",false,0.857]],"top":[["d8509bba",false,3,0.998],["980b96fa",false,50,0.993],["c41e51b4",true,15,0.922],["ce4d4a45",true,40,0.912],["fc6c3f38",true,4,0.136]],"missed":[23,42,47,54,119,198],"x1":{"73baa5d3":[0.6,0.499,0.473,0.316,0.287,0.3,0.255,0.193,0.163,0.186,0.246,0.289,0.289,0.268,0.398,0.899,0.913,0.898,0.904,0.903,0.896,0.891,0.926,0.965,0.973,0.968,0.986,0.988,0.99,0.981,0.973,0.974,0.933,0.126,0.055,0.036,0.037,0.038,0.036,0.042,0.135],"ca379fd1":[0.082,0.096,0.1,0.089,0.089,0.08,0.071,0.067,0.053,0.042,0.046,0.05,0.046,0.047,0.045,0.049,0.045,0.036,0.045,0.05,0.044,0.048,0.045,0.049,0.065,0.582,0.884,0.911,0.947,0.948,0.855,0.117,0.096,0.09,0.091,0.086,0.086,0.083,0.087,0.086,0.08],"d8509bba":[0.615,0.624,0.56,0.554,0.548,0.555,0.553,0.576,0.576,0.539,0.606,0.558,0.534,0.508,0.885,0.915,0.771,0.863,0.823,0.942,0.935,0.949,0.842,0.672,0.62,0.615,0.585,0.592,0.55,0.572,0.498,0.737,0.618,0.799,0.912,0.94,0.949,0.292,0.3,0.275,0.265],"fc6c3f38":[0.038,0.04,0.038,0.034,0.04,0.034,0.042,0.043,0.043,0.038,0.043,0.057,0.044,0.047,0.059,0.066,0.048,0.039,0.065,0.041,0.031,0.032,0.038,0.029,0.021,0.021,0.023,0.023,0.052,0.023,0.044,0.022,0.065,0.04,0.037,0.061,0.42,0.932,0.943,0.924,0.927],"99f9c05b":[0.09,0.109,0.104,0.127,0.118,0.127,0.145,0.129,0.122,0.134,0.121,0.121,0.114,0.118,0.115,0.095,0.083,0.076,0.072,0.082,0.076,0.097,0.089,0.088,0.096,0.081,0.086,0.088,0.108,0.501,0.866,0.902,0.916,0.848,0.886,0.813,0.15,0.039,0.03,0.021,0.016],"980b96fa":[0.029,0.022,0.018,0.02,0.015,0.019,0.017,0.017,0.021,0.032,0.027,0.072,0.074,0.024,0.015,0.016,0.019,0.033,0.011,0.006,0.058,0.029,0.039,0.023,0.058,0.018,0.026,0.059,0.037,0.026,0.029,0.079,0.064,0.061,0.035,0.014,0.023,0.037,0.014,0.022,0.029],"c41e51b4":[0.039,0.035,0.052,0.056,0.084,0.078,0.119,0.132,0.155,0.183,0.198,0.142,0.433,0.415,0.66,0.722,0.759,0.744,0.671,0.147,0.115,0.083,0.077,0.075,0.095,0.089,0.073,0.06,0.059,0.053,0.036,0.016,0.014,0.015,0.016,0.018,0.017,0.016,0.011,0.012,0.009],"ce4d4a45":[0.076,0.073,0.068,0.09,0.105,0.11,0.102,0.131,0.104,0.101,0.113,0.088,0.127,0.079,0.07,0.057,0.032,0.032,0.027,0.027,0.03,0.03,0.028,0.04,0.04,0.02,0.013,0.014,0.015,0.011,0.011,0.01,0.009,0.009,0.006,0.005,0.004,0.004,0.003,0.003,0.003]},"gt":{"73baa5d3":[],"ca379fd1":[],"d8509bba":[[0,18.6]],"fc6c3f38":[[0,20.2]],"99f9c05b":[[0,10.2]],"980b96fa":[],"c41e51b4":[[0,20.2]],"ce4d4a45":[[0,20.2]]},"rp":[0.11,0.33]},{"q":"A traffic cone or bollard is present, so the ego vehicle changes lanes.","hidden":true,"top":[],"s1":[],"x1":{},"gt":{},"missed":[]}];
var OV_ROW = 12;
  var NF = 10; // frames per sprite (0, 2, ..., 18 s)
  var qual = document.getElementById("qual");
  var GROUPS = {};
  // example rows: same rank graph as the overview, between the Stage 1 and Stage 2 lines
  var EXTR = {"7": [{"id": "23af2e66", "ok": true, "r1": 2, "r2": 15}, {"id": "5ac88db5", "ok": true, "r1": 7, "r2": 30}, {"id": "cf234aa2", "ok": true, "r1": 20, "r2": 40}, {"id": "60e8fa06", "ok": true, "r1": 21, "r2": 1}, {"id": "98006e5e", "ok": true, "r1": 22, "r2": 5}, {"id": "4c20282b", "ok": true, "r1": 33, "r2": 3}, {"id": "b7938889", "ok": true, "r1": 34, "r2": 27}, {"id": "5e6ed201", "ok": true, "r1": 35, "r2": 21}, {"id": "fd448f1a", "ok": true, "r1": 41, "r2": 52}, {"id": "e63fa44f", "ok": true, "r1": 66, "r2": 2}, {"id": "73c1435b", "ok": true, "r1": 69, "r2": 51}, {"id": "2d9d6692", "ok": true, "r1": 91, "r2": 4}, {"id": "63c8a152", "ok": true, "r1": 95, "r2": 6}, {"id": "5ef5bd19", "ok": true, "r1": 161, "r2": null}, {"id": "100ae358", "ok": false, "r1": 1, "r2": 53}, {"id": "c284e8a9", "ok": false, "r1": 3, "r2": 44}, {"id": "408921fb", "ok": false, "r1": 4, "r2": 9}, {"id": "3d5a25ee", "ok": false, "r1": 5, "r2": 8}], "8": [{"id": "d8509bba", "ok": true, "r1": 1, "r2": 1}, {"id": "fc6c3f38", "ok": true, "r1": 4, "r2": 2}, {"id": "5ef5bd19", "ok": true, "r1": 11, "r2": 12}, {"id": "fa855275", "ok": true, "r1": 19, "r2": 78}, {"id": "ce4d4a45", "ok": true, "r1": 22, "r2": 3}, {"id": "b28e9dde", "ok": true, "r1": 79, "r2": 5}, {"id": "b8eb5daf", "ok": false, "r1": 2, "r2": 77}, {"id": "0632c32e", "ok": false, "r1": 3, "r2": 40}, {"id": "73baa5d3", "ok": false, "r1": 5, "r2": 28}, {"id": "6ad6cb3b", "ok": false, "r1": 12, "r2": 4}], "9": [{"id": "76b22a8d", "ok": true, "r1": 1, "r2": 3}, {"id": "2ce94dfa", "ok": true, "r1": 3, "r2": 4}, {"id": "1bd01274", "ok": true, "r1": 4, "r2": 1}, {"id": "d9cb20e2", "ok": true, "r1": 15, "r2": 5}, {"id": "acac0ab7", "ok": true, "r1": 21, "r2": 33}, {"id": "a23d3cb5", "ok": true, "r1": 24, "r2": 19}, {"id": "5ef5bd19", "ok": true, "r1": 25, "r2": 14}, {"id": "96134e39", "ok": true, "r1": 26, "r2": 10}, {"id": "6369b6c0", "ok": true, "r1": 30, "r2": 12}, {"id": "45829345", "ok": true, "r1": 39, "r2": 16}, {"id": "2cf44fba", "ok": true, "r1": 42, "r2": 8}, {"id": "5d4dfa40", "ok": false, "r1": 2, "r2": 31}, {"id": "f9934948", "ok": false, "r1": 5, "r2": 49}, {"id": "1105093a", "ok": false, "r1": 36, "r2": 2}], "10": [{"id": "181ea060", "ok": true, "r1": 3, "r2": 2}, {"id": "ec0c3bbf", "ok": true, "r1": 4, "r2": 35}, {"id": "63c8a152", "ok": true, "r1": 15, "r2": 4}, {"id": "d3dca959", "ok": true, "r1": 36, "r2": 55}, {"id": "2a6f78b4", "ok": true, "r1": 41, "r2": 65}, {"id": "a9167a89", "ok": true, "r1": 94, "r2": 3}, {"id": "9eb98063", "ok": true, "r1": 144, "r2": null}, {"id": "92a0b4a4", "ok": true, "r1": 206, "r2": null}, {"id": "ab601baf", "ok": false, "r1": 1, "r2": 41}, {"id": "245460d0", "ok": false, "r1": 2, "r2": 92}, {"id": "7dfcc3f6", "ok": false, "r1": 5, "r2": 12}, {"id": "d75db268", "ok": false, "r1": 31, "r2": 1}, {"id": "5bb39330", "ok": false, "r1": 74, "r2": 5}], "11": [{"id": "fc6c3f38", "ok": true, "r1": 4, "r2": 5}, {"id": "c41e51b4", "ok": true, "r1": 15, "r2": 3}, {"id": "98f3ce57", "ok": true, "r1": 23, "r2": 27}, {"id": "ce4d4a45", "ok": true, "r1": 40, "r2": 4}, {"id": "a0737cc6", "ok": true, "r1": 42, "r2": 29}, {"id": "c86dbbf1", "ok": true, "r1": 47, "r2": 39}, {"id": "e1753705", "ok": true, "r1": 54, "r2": 30}, {"id": "c75bc919", "ok": true, "r1": 119, "r2": null}, {"id": "8bab0859", "ok": true, "r1": 198, "r2": null}, {"id": "73baa5d3", "ok": false, "r1": 1, "r2": 32}, {"id": "ca379fd1", "ok": false, "r1": 2, "r2": 23}, {"id": "d8509bba", "ok": false, "r1": 3, "r2": 1}, {"id": "99f9c05b", "ok": false, "r1": 5, "r2": 13}, {"id": "980b96fa", "ok": false, "r1": 50, "r2": 2}]};
  function exTrack(el, row) {
    var TR = EXTR[row], R = QUAL[row].R, W = 1000, X0 = 120, X1 = 860, CUT = 885, YA = 30, YB = 112, g = [];
    var outs = TR.filter(function (c) { return c.r1 > 100; }).map(function (c) { return c.r1; }).sort(function (a, b) { return a - b; });
    function xA(r) { return r > 100 ? CUT + 28 + outs.indexOf(r) * 34 : X0 + Math.log(r) / Math.log(100) * (X1 - X0); }
    function xB(r) { return X0 + Math.log(r) / Math.log(100) * (X1 - X0); }
    function node(cx, cy, r) { var t = r * 0.42;
      return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '"></circle><path class="tr-play" d="M' + (cx - t * 0.7) + ' ' + (cy - t) + 'L' + (cx + t) + ' ' + cy + 'L' + (cx - t * 0.7) + ' ' + (cy + t) + 'Z"></path>'; }
    function levels(k, f) { // stack labels that would overlap
      var lv = {}, last = [];
      TR.filter(function (d) { return d.ok && d[k]; }).map(function (d) { return d[k]; }).sort(function (p, q) { return p - q; }).forEach(function (r) {
        var L = 0; while (last[L] !== undefined && f(r) - last[L] < 17) L++; last[L] = f(r); lv[r] = L; });
      return lv;
    }
    var LA = levels("r1", xA), LB = levels("r2", xB);
    g.push('<text class="tr-name" x="0" y="' + (YA + 4) + '">Stage 1 rank</text><text class="tr-name" x="0" y="' + (YB + 4) + '">Stage 2 rank</text>');
    [[YA, xA], [YB, xB]].forEach(function (a) {
      g.push('<rect class="tr-top6" x="' + (a[1](1) - 6) + '" y="' + (a[0] - 9) + '" width="' + (a[1](R + 0.5) - a[1](1) + 6) + '" height="18" rx="4"></rect>');
      g.push('<line class="tr-axis" x1="' + X0 + '" x2="' + (a[0] === YA && outs.length ? xA(outs[outs.length - 1]) + 12 : X1) + '" y1="' + a[0] + '" y2="' + a[0] + '"></line>');
    });
    g.push('<text class="tr-band" x="' + ((xA(1) + xA(R + 0.5)) / 2) + '" y="' + (YA + 24) + '">top ' + R + '</text>');
    g.push('<line class="tr-cut" x1="' + CUT + '" x2="' + CUT + '" y1="' + (YA - 22) + '" y2="' + (YA + 28) + '"></line><text class="tr-cutl" x="' + CUT + '" y="' + (YA + 40) + '">Top 100</text>');
    var lab = function (f, k) { return TR.filter(function (c) { return c.ok && c[k]; }).map(function (c) { return f(c[k]); }); };
    [1, 2, 5, 10, 20, 50, 100].forEach(function (t) {
      if (!lab(xA, "r1").some(function (v) { return Math.abs(v - xA(t)) < 18; })) g.push('<text class="tr-tick" x="' + xA(t) + '" y="' + (YA - 13) + '">' + t + '</text>');
      if (!lab(xB, "r2").some(function (v) { return Math.abs(v - xB(t)) < 18; })) g.push('<text class="tr-tick" x="' + xB(t) + '" y="' + (YB + 22) + '">' + t + '</text>');
    });
    TR.slice().sort(function (a, b) { return a.ok - b.ok; }).forEach(function (c) {
      var R0 = c.ok ? 6.5 : 5, h = '<g class="tr-c ' + (c.ok ? "ok hit" : "no miss") + (c.r2 ? "" : " out") + '" tabindex="0" role="button"' + (c.r2 ? '' : ' data-stage="1"') +
        ' data-row="' + row + '" data-clip="' + c.id + '" data-rank="' + c.r1 + '"' + (c.r2 ? ' data-rank2="' + c.r2 + '"' : '') + '>';
      if (c.r2) { var l = 'x1="' + xA(c.r1) + '" y1="' + YA + '" x2="' + xB(c.r2) + '" y2="' + YB + '"'; h += '<line class="tr-hit" ' + l + '></line><line ' + l + '></line>' + node(xB(c.r2), YB, R0); }
      h += node(xA(c.r1), YA, R0);
      if (c.ok) h += '<text class="tr-r" x="' + xA(c.r1) + '" y="' + (YA - 13 - LA[c.r1] * 12) + '">' + c.r1 + '</text>' +
        (c.r2 ? '<text class="tr-r" x="' + xB(c.r2) + '" y="' + (YB + 22 + LB[c.r2] * 12) + '">' + c.r2 + '</text>' : '');
      g.push(h + '</g>');
    });
    el.innerHTML = '<svg viewBox="0 -30 ' + W + ' 196" role="img" aria-label="Rank of each clip in Stage 1 and after Stage 2">' + g.join("") + '</svg>';
  }
  var lastGroup = null, S2B = (window.S2_DATA || {}).bounds || [];
  function strip(vals, bounds, gt) {   // probability over the 20 s clip, GT interval underneath
    var cells = vals.map(function (v, i) {
      var a = bounds ? bounds[i][0] : i * 0.5, b = bounds ? bounds[i][1] : Math.min(20, i * 0.5 + 0.5);
      return '<i style="left:' + (a * 5) + '%;width:' + ((b - a) * 5) + '%;opacity:' + (0.08 + 0.92 * v).toFixed(3) + '"></i>';
    }).join("");
    var g = (gt || []).map(function (iv) { return '<b style="left:' + (iv[0] * 5) + '%;width:' + ((Math.min(20, iv[1]) - iv[0]) * 5) + '%"></b>'; }).join("");
    return '<div class="pstrip">' + cells + '</div><div class="gtbar">' + g + '</div>';
  }
  function clipCell(row, c, i, stage) {
    var id = c[0], sc = stage === 1 ? c[2] : c[3];
    var vals = stage === 1 ? row.x1[id] : (((window.S2_DATA || {}).p || {})[QUAL.indexOf(row)] || {})[id];
    return '<div class="qcard"><div class="qclip ' + (c[1] ? "hit" : "miss") + '" data-stage="' + stage + '" tabindex="0" role="button" aria-label="Enlarge clip ' + (i + 1) + '"' +
      ' data-row="' + QUAL.indexOf(row) + '" data-clip="' + id + '" data-rank="' + (stage === 2 ? c[2] : i + 1) + '"' + (stage === 2 ? ' data-rank2="' + (i + 1) + '"' : '') + '>' +
      '<div class="flip" style="background-image:url(static/images/results/' + id + '.jpg)"></div>' +
      '<span class="no">' + (i + 1) + '</span>' + (stage === 2 ? '<span class="from">S1 #' + c[2] + '</span>' : '') +
      '<span class="mark">' + (c[1] ? "✓" : "✗") + '</span></div>' +
      strip(vals, stage === 2 ? S2B : null, row.gt[id]) +
      '<div class="psc">s<sub>' + stage + '</sub> = ' + sc.toFixed(2) + '</div></div>';
  }
  QUAL.forEach(function (row) {
    if (row.hidden) return;
    if (row.group !== lastGroup) { lastGroup = row.group; var G = GROUPS[row.group];
      if (G) qual.insertAdjacentHTML("beforeend", '<h3 class="qgroup">' + G[0] + '<small>' + G[1] + '</small></h3>'); }
    var s1 = row.s1.slice(0, 5), h1 = s1.filter(function (c) { return c[1]; }).length, h2 = row.top.filter(function (c) { return c[1]; }).length;
    qual.insertAdjacentHTML("beforeend",
      '<div class="qrow ' + row.group + '"><div class="qtext"><span class="qtype">' + row.type + '</span>“' + row.q + '”' +
      '<span class="qscore">Stage 1: ' + (row.R - row.missed.filter(function (r) { return r > 100; }).length) + ' of ' + row.R + ' in top 100 → <b>Stage 2: ' + Math.round(row.rp[1] * row.R) + ' of ' + row.R + ' in top ' + row.R + ' · R-Precision ' + row.rp[1].toFixed(2) + '</b></span></div>' +
      '<div class="qline"><div class="qlab"><i class="st s1">Stage 1</i></div><div class="qclips">' + s1.map(function (c, i) { return clipCell(row, c, i, 1); }).join("") + '</div></div>' +
      '<div class="rank-track ex" data-row="' + QUAL.indexOf(row) + '"></div>' +
      '<div class="qline"><div class="qlab"><i class="st s2">Stage 2</i></div><div class="qclips">' + row.top.map(function (c, i) { return clipCell(row, c, i, 2); }).join("") + '</div></div>' +
      '</div>');
  });
  [].forEach.call(document.querySelectorAll(".rank-track.ex"), function (el) { exTrack(el, +el.dataset.row); });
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
        var p = el.dataset.stage === "1" ? null : (S2.p[el.dataset.row] || {})[id]; // Stage 1 cards: atom probabilities only
        var s1 = S1[+el.dataset.row], c1 = s1 && s1.clips[id];
        var media = '<div class="cp-frames" style="background-image:url(static/images/results/' + id + '.jpg)"></div>' +
          '<video class="cp-video" muted loop playsinline preload="auto" hidden></video>';
        html = '<div class="cp-head"><span class="cp-rank">Stage 1 #' + el.dataset.rank + (el.dataset.rank2 ? ' → Stage 2 #' + el.dataset.rank2 : '') + '</span>' +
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
            (c1.X ? heat("formula X(t)", c1.X, true) : "") + '</div>' +
            (c1.O && s1.others ? '<div class="cp-s1 cp-other">' + s1.others.map(function (n, k) { return heat(n, c1.O[k], false); }).join("") + '</div>' : '') +
            '<div class="cp-read1"></div></div>';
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
    [].forEach.call(document.querySelectorAll(".tr-c"), bind); // rank-track clips in the overview
    [].forEach.call(document.querySelectorAll(".rk"), function (el) {
      var img = el.querySelector("img");
      if (el.dataset.clip) { el.tabIndex = 0; el.setAttribute("role", "button"); el.setAttribute("aria-label", "Enlarge " + img.alt); bind(el); return; }
      el.dataset.img = img.getAttribute("src"); el.dataset.label = img.alt;
      var letter = (el.dataset.img.match(/clips\/([^/]+)\.jpg$/) || [])[1];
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
    q.clips = !d ? [] : (row.demo || row.top).map(function (c, n) { return { id: c[0], ok: c[1], rank: c[2] || n + 1, kind: c[3] || (c[1] ? "high" : "fp"), label: "Rank " + (c[2] || n + 1), P: d.clips[c[0]].P }; });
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
    [].forEach.call(cSeg.children, function (b, n) { b.textContent = q.clips[n].label; b.classList.toggle("gt-ok", q.clips[n].ok); b.classList.toggle("gt-no", !q.clips[n].ok); b.classList.toggle("out", q.clips[n].rank > 100); b.classList.toggle("first-out", q.clips[n].rank > 100 && (!n || q.clips[n - 1].rank <= 100)); b.setAttribute("aria-pressed", n === state.c); });
    var dv = document.getElementById("demo-img"), vsrc = "static/videos/" + c.id + ".mp4";
    if (dv.getAttribute("src") !== vsrc) { dv.removeAttribute("poster"); dv.src = vsrc; }
    dv.setAttribute("aria-label", c.label);
    dv.dataset.img = ""; dv.dataset.stage = "1"; dv.dataset.video = c.id; dv.dataset.clip = c.id; dv.dataset.row = q.row; dv.dataset.rank = c.rank; dv.classList.toggle("hit", c.ok); dv.classList.toggle("miss", !c.ok); dv.dataset.label = c.label; dv.dataset.ok = c.ok ? "1" : "0";
    if (!dv.dataset.bound && window.clipPopup) { dv.dataset.bound = "1"; dv.tabIndex = 0; window.clipPopup.bind(dv); }
    document.getElementById("demo-clip-desc").innerHTML = "";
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
      var cut = k.rank > 100 && (!n || q.clips[n - 1].rank <= 100) ? '<div class="rk-cut"><span><b>Top 100</b><br>to Stage 2</span></div>' : '';
      return cut + '<div class="score-box ' + (k.ok ? "gt-ok" : "gt-no") + (k.rank > 100 ? " out" : "") + (n === state.c ? " active" : "") + '"><small>' + k.label + '</small>' +
        '<b>s<sub>1</sub> = ' + q.evalq(k.P).score.toFixed(3) + '</b></div>';
    }).join("");
  }
  render();

  /* ---------------- design path chart ---------------- */
  var design = [
    ["Zero-shot VLM annotations", 0.100],
    ["Stage 1 (trained atom scorer)", 0.193],
    ["+ Stage 2 decision model", 0.322],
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
