/* ============================================
   GAMBA中学理科 光 ― 動かせる図 (hikari.js)
   <div class="hk-fig" data-w="reflect" data-title="..."></div>
   と書くと、その場所に SVG の図とコントローラが作られます。
   app.js / app.css とは独立して動きます。
   ============================================ */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var COL = { ray: '#E67838', inc: '#1976D2', ref: '#2E7D32', virt: '#8A8F98', mirror: '#455A64', ink: '#2C3E50', red: '#C62828', gold: '#FFD54F', orange: '#FF8C42', purple: '#7E57C2' };

  /* ---------- 基本部品 ---------- */
  function S(tag, attrs, parent, text) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) { if (attrs[k] !== undefined && attrs[k] !== null) e.setAttribute(k, attrs[k]); }
    if (text !== undefined && text !== null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  function H(tag, attrs, parent, html) {
    var e = document.createElement(tag);
    for (var k in attrs) { if (attrs[k] !== undefined) e.setAttribute(k, attrs[k]); }
    if (html !== undefined && html !== null) e.innerHTML = html;
    if (parent) parent.appendChild(e);
    return e;
  }
  function rad(d) { return d * Math.PI / 180; }
  function deg(r) { return r * 180 / Math.PI; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function r0(v) { return Math.round(v); }
  function r1(v) { return (Math.round(v * 10) / 10).toFixed(1); }
  function clear(g) { while (g.firstChild) g.removeChild(g.firstChild); }

  function T(g, x, y, str, o) {
    o = o || {};
    return S('text', { x: x, y: y, 'font-size': o.size || 14, 'font-weight': o.bold === false ? 'normal' : 'bold', fill: o.fill || COL.ink, 'text-anchor': o.anchor || 'middle', class: 'hk-t' }, g, str);
  }
  function line(g, x1, y1, x2, y2, o) {
    o = o || {};
    return S('line', { x1: x1, y1: y1, x2: x2, y2: y2, stroke: o.c || COL.ink, 'stroke-width': o.w || 2, 'stroke-dasharray': o.dash || 'none', 'stroke-linecap': 'round', opacity: o.op == null ? 1 : o.op }, g);
  }
  function chevron(g, x, y, ang, c, w, op) {
    var s = 5 + w * 1.6, ux = Math.cos(ang), uy = Math.sin(ang), nx = -uy, ny = ux;
    var pts = [(x + ux * s) + ',' + (y + uy * s), (x - ux * s + nx * s * 0.7) + ',' + (y - uy * s + ny * s * 0.7), (x - ux * s - nx * s * 0.7) + ',' + (y - uy * s - ny * s * 0.7)];
    S('polygon', { points: pts.join(' '), fill: c, opacity: op == null ? 1 : op }, g);
  }
  /* 光線：折れ線＋途中に矢じるし */
  function ray(g, pts, o) {
    o = o || {};
    var c = o.c || COL.ray, w = o.w || 3, op = o.op == null ? 1 : o.op;
    for (var i = 0; i < pts.length - 1; i++) {
      var a = pts[i], b = pts[i + 1];
      S('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: c, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-dasharray': o.dash || 'none', opacity: op }, g);
      var len = Math.hypot(b.x - a.x, b.y - a.y);
      if (len > 45 && !o.noArrow) {
        var t = o.t || 0.55;
        chevron(g, a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, Math.atan2(b.y - a.y, b.x - a.x), c, w, op);
      }
    }
  }
  /* 先端に矢じるしのある矢印（物体・像用） */
  function arrowEnd(g, x1, y1, x2, y2, c, w, dash, op) {
    S('line', { x1: x1, y1: y1, x2: x2, y2: y2, stroke: c, 'stroke-width': w, 'stroke-dasharray': dash || 'none', 'stroke-linecap': 'round', opacity: op == null ? 1 : op }, g);
    var ang = Math.atan2(y2 - y1, x2 - x1), s = 5 + w * 1.6;
    chevron(g, x2 - Math.cos(ang) * s, y2 - Math.sin(ang) * s, ang, c, w, op);
  }
  /* 角度の弧。angle は鉛直(法線)からの角度。dir: 'up'|'down' */
  function polarA(cx, cy, r, a, dir) { return { x: cx + r * Math.sin(rad(a)), y: cy + (dir === 'down' ? 1 : -1) * r * Math.cos(rad(a)) }; }
  function arc(g, cx, cy, r, a1, a2, dir, c, w) {
    if (Math.abs(a2 - a1) < 0.5) return;
    var p1 = polarA(cx, cy, r, a1, dir), p2 = polarA(cx, cy, r, a2, dir);
    var sweep = (dir === 'down') ? (a2 > a1 ? 0 : 1) : (a2 > a1 ? 1 : 0);
    S('path', { d: 'M' + p1.x + ' ' + p1.y + ' A' + r + ' ' + r + ' 0 0 ' + sweep + ' ' + p2.x + ' ' + p2.y, fill: 'none', stroke: c, 'stroke-width': w || 2.5 }, g);
  }
  /* 鏡（水平）：x1〜x2, y が反射面。下側にしゃ線 */
  function mirrorH(g, x1, x2, y) {
    S('rect', { x: x1, y: y, width: x2 - x1, height: 12, fill: '#CFD8DC' }, g);
    for (var x = x1 + 6; x < x2; x += 14) line(g, x, y + 12, x - 10, y + 24, { c: '#90A4AE', w: 2 });
    line(g, x1, y, x2, y, { c: COL.mirror, w: 5 });
  }
  function frame(root, w, h) {
    root.innerHTML = '';
    root.classList.add('hk-wrap');
    var title = root.getAttribute('data-title');
    if (title) {
      var t = H('div', { class: 'hk-title' }, root, title);
      if (root.getAttribute('data-hint') !== 'off') H('span', { class: 'hk-hint' }, root, '← 黄色い●などをドラッグ／スライダーを動かして試してみよう');
    }
    var svg = S('svg', { viewBox: '0 0 ' + w + ' ' + h, class: 'hk-svg', role: 'img', 'aria-label': title || '図' }, root);
    var ctrl = H('div', { class: 'hk-ctrl' }, root);
    var read = H('div', { class: 'hk-read' }, root);
    return { svg: svg, ctrl: ctrl, read: read };
  }
  function slider(ctrl, label, min, max, step, val, fmt, cb) {
    var w = H('label', { class: 'hk-sl' }, ctrl, '<span>' + label + '</span>');
    var i = H('input', { type: 'range', min: min, max: max, step: step, value: val }, w);
    var o = H('b', { class: 'hk-val' }, w, fmt(val));
    i.addEventListener('input', function () { o.textContent = fmt(+i.value); cb(+i.value); });
    return { input: i, set: function (v) { i.value = v; o.textContent = fmt(+i.value); } };
  }
  function btn(ctrl, label, cb) {
    var b = H('button', { type: 'button', class: 'hk-btn' }, ctrl, label);
    b.addEventListener('click', cb);
    return b;
  }
  function chk(ctrl, label, val, cb) {
    var w = H('label', { class: 'hk-ck' }, ctrl);
    var i = H('input', { type: 'checkbox' }, w);
    i.checked = !!val;
    w.appendChild(document.createTextNode(' ' + label));
    i.addEventListener('change', function () { cb(i.checked); });
    return i;
  }
  function seg(ctrl, label, options, val, cb) {
    var grp = H('span', { class: 'hk-grp' }, ctrl);
    if (label) H('span', { class: 'lab' }, grp, label);
    var bs = {};
    options.forEach(function (o) {
      var b = H('button', { type: 'button', class: 'hk-btn' + (o.v === val ? ' on' : '') }, grp, o.t);
      b.addEventListener('click', function () {
        for (var k in bs) bs[k].classList.remove('on');
        b.classList.add('on');
        cb(o.v);
      });
      bs[o.v] = b;
    });
    return { set: function (v) { for (var k in bs) bs[k].classList.remove('on'); if (bs[v]) bs[v].classList.add('on'); }, grp: grp, btns: bs };
  }
  function svgPoint(svg, e) {
    var p = svg.createSVGPoint();
    p.x = e.clientX; p.y = e.clientY;
    var q = p.matrixTransform(svg.getScreenCTM().inverse());
    return { x: q.x, y: q.y };
  }
  function drag(svg, el, fn) {
    el.style.cursor = 'grab';
    el.style.touchAction = 'none';
    el.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      try { el.setPointerCapture(e.pointerId); } catch (err) { }
      el.style.cursor = 'grabbing';
      function mv(ev) { fn(svgPoint(svg, ev)); }
      function up() {
        el.style.cursor = 'grab';
        el.removeEventListener('pointermove', mv);
        el.removeEventListener('pointerup', up);
        el.removeEventListener('pointercancel', up);
      }
      el.addEventListener('pointermove', mv);
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
      mv(e);
    });
  }
  function mkHandle(g, label, fill, r) {
    r = r || 15;
    var grp = S('g', {}, g);
    S('circle', { r: r + 10, fill: 'transparent' }, grp);
    S('circle', { r: r, fill: fill, stroke: '#E67838', 'stroke-width': 3 }, grp);
    if (label) S('text', { 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-size': r >= 14 ? 13 : 11, 'font-weight': 'bold', fill: '#2C3E50', class: 'hk-t', y: 1 }, grp, label);
    return { g: grp, move: function (x, y) { grp.setAttribute('transform', 'translate(' + x + ',' + y + ')'); }, show: function (b) { grp.style.display = b ? '' : 'none'; } };
  }

  /* 作図ヒント：押すたびに段階的に手がかりが増える */
  function hintCtl(f, max, cb) {
    var st = { lvl: 0 };
    var b1 = btn(f.ctrl, '💡 ヒント', function () { st.lvl = Math.min(max, st.lvl + 1); cb(); });
    var b2 = btn(f.ctrl, 'ヒントを消す', function () { st.lvl = 0; cb(); });
    st.els = [b1, b2];
    st.show = function (v) { st.els.forEach(function (e) { e.style.display = v ? '' : 'none'; }); };
    st.html = function (arr) { return st.lvl ? '<br><span class="ng">💡ヒント' + st.lvl + '/' + max + '：</span>' + arr[st.lvl - 1] : ''; };
    return st;
  }

  var W = {};

  /* =========================================================
     1. 反射の法則
     ========================================================= */
  W.reflect = function (root) {
    var f = frame(root, 640, 300), svg = f.svg;
    var gS = S('g', {}, svg), gD = S('g', {}, svg), gH = S('g', {}, svg);
    var O = { x: 320, y: 232 }, R = 185;
    mirrorH(gS, 60, 580, O.y);
    T(gS, 90, O.y + 40, '鏡', { size: 15, fill: '#546E7A' });
    var th = +(root.getAttribute('data-th') || 40), showN = true;
    var h = mkHandle(gH, '光源', COL.gold, 16);
    var sl;
    function render() {
      clear(gD);
      var s = Math.sin(rad(th)), c = Math.cos(rad(th));
      var Sx = O.x - R * s, Sy = O.y - R * c, Rx = O.x + R * s, Ry = O.y - R * c;
      if (showN) {
        line(gD, O.x, O.y, O.x, O.y - R - 20, { c: '#78909C', w: 2, dash: '6 5' });
        T(gD, O.x + 8, O.y - R - 8, '法線（鏡に垂直な線）', { anchor: 'start', size: 13, fill: '#546E7A' });
      }
      ray(gD, [{ x: Sx, y: Sy }, O], { c: COL.inc, w: 3.5 });
      ray(gD, [O, { x: Rx, y: Ry }], { c: COL.ref, w: 3.5 });
      arc(gD, O.x, O.y, 62, 0, -th, 'up', COL.inc, 3);
      arc(gD, O.x, O.y, 62, 0, th, 'up', COL.ref, 3);
      var la = Math.max(th / 2, 24);
      var pl = polarA(O.x, O.y, 98, -la, 'up'), pr = polarA(O.x, O.y, 98, la, 'up');
      T(gD, pl.x, pl.y, '入射角 ' + r0(th) + '°', { fill: COL.inc, size: 15 });
      T(gD, pr.x, pr.y, '反射角 ' + r0(th) + '°', { fill: COL.ref, size: 15 });
      T(gD, Sx, Sy - 24, '入ってくる光', { size: 12, fill: COL.inc });
      T(gD, Rx, Ry - 14, 'はね返る光', { size: 12, fill: COL.ref });
      S('circle', { cx: O.x, cy: O.y, r: 5, fill: COL.red }, gD);
      h.move(Sx, Sy);
      f.read.innerHTML = '入射角 <span class="num">' + r0(th) + '°</span>　反射角 <span class="num">' + r0(th) + '°</span>　→ <span class="ok">入射角＝反射角</span>（反射の法則）。どんな角度でも、いつも等しくなります。';
    }
    sl = slider(f.ctrl, '入射角', 0, 85, 1, r0(th), function (v) { return v + '°'; }, function (v) { th = v; render(); });
    chk(f.ctrl, '法線を表示', true, function (b) { showN = b; render(); });
    drag(svg, h.g, function (p) {
      var dx = p.x - O.x, dy = O.y - p.y;
      th = clamp(deg(Math.atan2(-dx, Math.max(dy, 1))), 0, 85);
      sl.set(r0(th)); render();
    });
    render();
  };

  /* =========================================================
     2. 像の作図（入射点を求める）
     ========================================================= */
  W.imagepoint = function (root) {
    var f = frame(root, 640, 470), svg = f.svg;
    var my = 230;
    var gS = S('g', {}, svg), gD = S('g', {}, svg), gH = S('g', {}, svg);
    S('rect', { x: 0, y: my + 24, width: 640, height: 470 - my - 24, fill: '#F3F6F8' }, gS);
    mirrorH(gS, 50, 590, my);
    T(gS, 320, 458, '↑ 鏡の向こう側（像ができる場所）', { size: 13, fill: '#78909C' });
    T(gS, 75, my + 42, '鏡', { size: 15, fill: '#546E7A' });
    var P = { x: 170, y: 105 }, A = { x: 470, y: 130 }, Q = { x: 250 };
    var mode = 'steps', step = 1, showAns = false;
    var hP = mkHandle(gH, 'P', COL.gold, 15), hA = mkHandle(gH, 'A', '#90CAF9', 15), hQ = mkHandle(gH, '入', '#EF9A9A', 13);
    var stepSeg, ansChk, ansWrap, hn;
    function ang(px, qx, py) { return deg(Math.atan2(Math.abs(qx - px), my - py)); }
    function render() {
      clear(gD);
      var dP = my - P.y, dA = my - A.y;
      var Ox = P.x + (A.x - P.x) * dP / (dP + dA);
      var Pi = { x: P.x, y: 2 * my - P.y };
      var html = '';
      if (mode === 'steps') {
        if (step >= 1) {
          line(gD, P.x, P.y, Pi.x, Pi.y, { c: '#9E9E9E', w: 2, dash: '3 5' });
          S('circle', { cx: Pi.x, cy: Pi.y, r: 14, fill: '#fff', stroke: '#8A8F98', 'stroke-width': 2.5, 'stroke-dasharray': '4 3' }, gD);
          T(gD, Pi.x, Pi.y + 1, 'P′', { size: 13, fill: '#607D8B' });
          var m1 = (P.y + my) / 2, m2 = (Pi.y + my) / 2;
          [m1, m2].forEach(function (yy) { line(gD, P.x - 7, yy, P.x + 7, yy, { c: '#E53935', w: 3 }); });
          S('path', { d: 'M' + (P.x + 9) + ' ' + my + ' v-9 h-9', fill: 'none', stroke: '#E53935', 'stroke-width': 2 }, gD);
          T(gD, P.x + 22, (m1 + my) / 2 + 20, '鏡からの距離が等しい', { size: 12, fill: '#E53935', anchor: 'start' });
          html = '① 鏡に対して、光源Pと<b>対称</b>な位置に像P′をかきます（鏡からの距離が等しく、鏡と垂直）。';
        }
        if (step >= 2) {
          line(gD, Pi.x, Pi.y, A.x, A.y, { c: COL.purple, w: 2.5, dash: '8 5' });
          html = '② 像P′と観測点Aを直線で結びます（鏡の向こうから光が来るように見えます）。';
        }
        if (step >= 3) {
          ray(gD, [P, { x: Ox, y: my }], { c: COL.inc, w: 3.5 });
          ray(gD, [{ x: Ox, y: my }, A], { c: COL.ref, w: 3.5 });
          S('circle', { cx: Ox, cy: my, r: 6, fill: COL.red }, gD);
          T(gD, Ox, my + 40, '入射点', { size: 14, fill: COL.red });
          line(gD, Ox, my, Ox, my - 90, { c: '#78909C', w: 1.5, dash: '5 4' });
          var ai = ang(P.x, Ox, P.y), ar = ang(A.x, Ox, A.y);
          html = '③ 結んだ直線と鏡の交点が<b>入射点</b>。P→入射点→A が光の道すじです。　入射角 <span class="num">' + r0(ai) + '°</span>＝反射角 <span class="num">' + r0(ar) + '°</span>';
        }
      } else {
        var Qp = { x: Q.x, y: my };
        var ai2 = ang(P.x, Q.x, P.y), ar2 = ang(A.x, Q.x, A.y);
        ray(gD, [P, Qp], { c: COL.inc, w: 3.5 });
        ray(gD, [Qp, A], { c: COL.ref, w: 3.5 });
        line(gD, Q.x, my, Q.x, my - 95, { c: '#78909C', w: 1.5, dash: '5 4' });
        var aL = Q.x - P.x > 0 ? -ai2 : ai2, aR = A.x - Q.x > 0 ? ar2 : -ar2;
        arc(gD, Q.x, my, 40, 0, aL, 'up', COL.inc, 3);
        arc(gD, Q.x, my, 52, 0, aR, 'up', COL.ref, 3);
        var okk = Math.abs(ai2 - ar2) < 2;
        edge(root, 'ip', okk);
        var HC = '#8E24AA', Pj = { x: P.x, y: 2 * my - P.y };
        if (hn.lvl >= 1) {
          line(gD, P.x, P.y, Pj.x, Pj.y, { c: HC, w: 2, dash: '7 5' });
          S('circle', { cx: Pj.x, cy: Pj.y, r: 14, fill: '#fff', stroke: HC, 'stroke-width': 2.5, 'stroke-dasharray': '4 3' }, gD);
          T(gD, Pj.x, Pj.y + 1, 'P′', { size: 13, fill: HC });
        }
        if (hn.lvl >= 2) line(gD, Pj.x, Pj.y, A.x, A.y, { c: HC, w: 2.5, dash: '8 5' });
        if (hn.lvl >= 3) { S('circle', { cx: Ox, cy: my, r: 11, fill: 'none', stroke: HC, 'stroke-width': 3 }, gD); T(gD, Ox, my + 40, 'ここ！', { size: 14, fill: HC }); }
        if (showAns) {
          S('circle', { cx: Ox, cy: my, r: 11, fill: 'none', stroke: COL.red, 'stroke-width': 2.5, 'stroke-dasharray': '4 3' }, gD);
          T(gD, Ox, my + 40, '答え', { size: 13, fill: COL.red });
        }
        html = '入射角 <span class="num">' + r0(ai2) + '°</span>　反射角 <span class="num">' + r0(ar2) + '°</span>　→ ' +
          (okk ? '<span class="ok">ぴったり！入射角＝反射角。ここが入射点です 🎉</span>' : '<span class="ng">角がちがいます。赤い「入」を左右に動かして、2つの角を等しくしよう</span>') + hn.html(['まず、光源Pと<b>対称</b>な位置（鏡の向こう側）に像P′をかきます。鏡からの距離が等しく、鏡と垂直です。', '次に、像P′と観測点Aを直線（点線）で結びます。', '結んだ直線と鏡が交わる点（紫の○）が入射点です。赤い「入」をそこに合わせよう。']);
      }
      hP.move(P.x, P.y); hA.move(A.x, A.y); hQ.move(Q.x, my); hQ.show(mode === 'find');
      f.read.innerHTML = html;
      if (stepSeg) stepSeg.grp.style.display = mode === 'steps' ? '' : 'none';
      if (hn) hn.show(mode === 'find');
      if (ansWrap) ansWrap.style.display = mode === 'find' ? '' : 'none';
    }
    seg(f.ctrl, '', [{ v: 'steps', t: '手順で見る' }, { v: 'find', t: '自分で入射点を探す' }], mode, function (v) { mode = v; render(); });
    stepSeg = seg(f.ctrl, '', [{ v: 1, t: '① 像をかく' }, { v: 2, t: '② 結ぶ' }, { v: 3, t: '③ 入射点' }], step, function (v) { step = v; render(); });
    ansChk = chk(f.ctrl, '答えを見る', false, function (b) { showAns = b; render(); });
    ansWrap = ansChk.parentNode;
    hn = hintCtl(f, 3, render);
    hn.show(false);
    drag(svg, hP.g, function (p) { P.x = clamp(p.x, 70, 570); P.y = clamp(p.y, 40, my - 40); render(); });
    drag(svg, hA.g, function (p) { A.x = clamp(p.x, 70, 570); A.y = clamp(p.y, 40, my - 40); render(); });
    drag(svg, hQ.g, function (p) { Q.x = clamp(p.x, 60, 580); render(); });
    render();
  };

  /* =========================================================
     3. 全身をうつす鏡
     ========================================================= */
  W.fullbody = function (root) {
    var f = frame(root, 640, 380), svg = f.svg;
    var g0 = 340, k = 1.5, mx = 430;
    var gS = S('g', {}, svg), gD = S('g', {}, svg), gH = S('g', {}, svg);
    line(gS, 20, g0, 620, g0, { c: '#8D6E63', w: 3 });
    T(gS, 40, g0 + 22, '地面', { size: 12, fill: '#8D6E63' });
    var ph = 150, dist = 70, mTop = 145, mBot = 85;
    var hT = mkHandle(gH, '', '#B39DDB', 11), hB = mkHandle(gH, '', '#B39DDB', 11);
    var slH, slD, hn;
    function person(g, x, h, c, dash, op) {
      var top = g0 - k * h;
      S('circle', { cx: x, cy: top + 11, r: 11, fill: 'none', stroke: c, 'stroke-width': 3, 'stroke-dasharray': dash || 'none', opacity: op }, g);
      var pts = [[x, top + 22, x, g0 - k * h * 0.48], [x, g0 - k * h * 0.48, x - 11, g0], [x, g0 - k * h * 0.48, x + 11, g0], [x, top + 32, x - 17, top + 32 + k * h * 0.2], [x, top + 32, x + 17, top + 32 + k * h * 0.2]];
      pts.forEach(function (q) { line(g, q[0], q[1], q[2], q[3], { c: c, w: 3, dash: dash, op: op }); });
    }
    function render() {
      clear(gD);
      var px = mx - k * dist;
      var eyeH = ph - 10, headY = g0 - k * ph, eyeY = g0 - k * eyeH;
      var yTop = g0 - k * mTop, yBot = g0 - k * mBot;
      var M1 = g0 - k * (ph + eyeH) / 2, M2 = g0 - k * eyeH / 2;
      var ex = px + 8;
      // 像（ゴースト）
      person(gD, mx + k * dist, ph, '#90A4AE', '5 4', 0.7);
      // 鏡
      line(gD, mx, yTop, mx, yBot, { c: COL.mirror, w: 7 });
      for (var yy = yTop + 6; yy < yBot; yy += 12) line(gD, mx, yy, mx + 12, yy + 10, { c: '#90A4AE', w: 2 });
      // 人
      person(gD, px, ph, COL.ink, 'none', 1);
      S('circle', { cx: ex, cy: eyeY, r: 3.5, fill: COL.red }, gD);
      T(gD, ex - 4, eyeY - 14, '目', { size: 12, fill: COL.red });
      var vis1 = M1 >= yTop - 0.01 && M1 <= yBot + 0.01, vis2 = M2 >= yTop - 0.01 && M2 <= yBot + 0.01;
      function oneRay(src, M, vis, c, imgY, label) {
        if (vis) {
          ray(gD, [src, { x: mx, y: M }, { x: ex, y: eyeY }], { c: c, w: 3 });
          line(gD, mx, M, mx + k * dist, imgY, { c: COL.virt, w: 2, dash: '6 5' });
        } else {
          line(gD, src.x, src.y, mx, M, { c: '#BDBDBD', w: 2.5, dash: '4 5' });
          line(gD, mx - 7, M - 7, mx + 7, M + 7, { c: COL.red, w: 3 });
          line(gD, mx - 7, M + 7, mx + 7, M - 7, { c: COL.red, w: 3 });
          T(gD, mx + 14, M + 4, label, { size: 12, fill: COL.red, anchor: 'start' });
        }
      }
      oneRay({ x: px, y: headY }, M1, vis1, COL.ray, headY, 'ここに鏡がない');
      oneRay({ x: px, y: g0 - 2 }, M2, vis2, COL.inc, g0 - 2, 'ここに鏡がない');
      // 寸法
      var len = mTop - mBot, need = ph / 2;
      T(gD, mx + 24, (yTop + yBot) / 2, '鏡 ' + r0(len) + 'cm', { size: 13, fill: '#5E35B1', anchor: 'start' });
      var HC = '#8E24AA', ghx = mx + k * dist;
      if (hn.lvl >= 1) {
        [[headY, '像の頭'], [g0 - 2, '像の足']].forEach(function (q) {
          S('circle', { cx: ghx, cy: q[0], r: 9, fill: 'none', stroke: HC, 'stroke-width': 3 }, gD);
          T(gD, ghx + 16, q[0] + 5, q[1], { size: 12, fill: HC, anchor: 'start' });
        });
      }
      if (hn.lvl >= 2) {
        line(gD, ex, eyeY, ghx, headY, { c: HC, w: 2, dash: '7 5' });
        line(gD, ex, eyeY, ghx, g0 - 2, { c: HC, w: 2, dash: '7 5' });
        [[M1, 'P'], [M2, 'Q']].forEach(function (q) {
          S('circle', { cx: mx, cy: q[0], r: 5, fill: HC }, gD);
          T(gD, mx - 14, q[0] + 5, q[1], { size: 14, fill: HC });
        });
      }
      if (hn.lvl >= 3) { line(gD, mx - 22, M1, mx - 22, M2, { c: HC, w: 5 }); T(gD, mx - 34, (M1 + M2) / 2 + 5, 'PQ', { size: 14, fill: HC, anchor: 'end' }); }
      hT.move(mx, yTop); hB.move(mx, yBot);
      var ok = vis1 && vis2;
      edge(root, 'fb', ok && Math.abs(len - need) <= 3);
      f.read.innerHTML = '身長 <span class="num">' + ph + 'cm</span> → 必要な鏡の長さは <span class="num">' + r0(need) + 'cm</span>（身長の<b>2分の1</b>）。いまの鏡は <span class="num">' + r0(len) + 'cm</span>。　頭：' + (vis1 ? '<span class="ok">見える</span>' : '<span class="ng">見えない</span>') + '　足：' + (vis2 ? '<span class="ok">見える</span>' : '<span class="ng">見えない</span>') + (ok ? '　<span class="ok">→ 全身がうつる！</span>' : '') + '<br><small>鏡の上下の紫の●をドラッグして長さを変えてみよう。鏡までの距離を変えても、必要な長さは変わりません。</small>' + hn.html(['鏡にうつる自分の像は、鏡の向こうの<b>同じ距離</b>のところにできます。まず、頭のてっぺんと足のつま先の<b>像</b>（紫の○）を見つけよう。', '目から、頭の像と足の像に向かって直線をひきます。その線が鏡と交わる点P・Qが、光が反射する点です。', 'PQの長さが、必要な鏡の長さです。(目から頭まで10cm ＋ 目から足まで' + (ph - 10) + 'cm)÷2 ＝ <span class="num">' + r0(ph / 2) + 'cm</span>。身長の2分の1になります。']);
    }
    slH = slider(f.ctrl, '身長', 100, 190, 5, ph, function (v) { return v + 'cm'; }, function (v) { ph = v; render(); });
    slD = slider(f.ctrl, '鏡までの距離', 30, 160, 5, dist, function (v) { return v + 'cm'; }, function (v) { dist = v; render(); });
    hn = hintCtl(f, 3, render);
    btn(f.ctrl, '必要な長さにする（答え）', function () { var eyeH = ph - 10; mTop = (ph + eyeH) / 2; mBot = eyeH / 2; render(); });
    drag(svg, hT.g, function (p) { mTop = clamp((g0 - p.y) / k, mBot + 5, 200); render(); });
    drag(svg, hB.g, function (p) { mBot = clamp((g0 - p.y) / k, 0, mTop - 5); render(); });
    render();
  };

  /* =========================================================
     4. 90°に開いた2枚の鏡
     ========================================================= */
  W.twomirrors = function (root) {
    var f = frame(root, 640, 440), svg = f.svg;
    var Cx = 260, Cy = 170, XE = 620, YE = 420;
    var gS = S('g', {}, svg), gD = S('g', {}, svg), gH = S('g', {}, svg);
    S('rect', { x: Cx, y: Cy, width: XE - Cx, height: YE - Cy, fill: '#FFFDF2' }, gS);
    line(gS, Cx, Cy, XE, Cy, { c: COL.mirror, w: 6 });
    line(gS, Cx, Cy, Cx, YE, { c: COL.mirror, w: 6 });
    for (var x = Cx + 10; x < XE; x += 16) line(gS, x, Cy, x + 10, Cy - 11, { c: '#90A4AE', w: 2 });
    for (var y = Cy + 10; y < YE; y += 16) line(gS, Cx, y, Cx - 11, y + 10, { c: '#90A4AE', w: 2 });
    T(gS, XE - 20, Cy - 16, '鏡A', { size: 14, fill: '#546E7A' });
    T(gS, Cx - 26, YE - 6, '鏡B', { size: 14, fill: '#546E7A' });
    T(gS, 560, 436, '（真上から見た図）', { size: 12, fill: '#90A4AE' });
    var P = { x: 380, y: 235 }, E = { x: 520, y: 365 };
    var hP = mkHandle(gH, 'F', COL.gold, 16), hE = mkHandle(gH, '目', '#90CAF9', 14), hn;
    function reflectPt(p, m) { return m === 'A' ? { x: p.x, y: 2 * Cy - p.y } : { x: 2 * Cx - p.x, y: p.y }; }
    function crossM(a, b, m) {
      var t;
      if (m === 'A') {
        if ((a.y - Cy) * (b.y - Cy) > 0 || b.y === a.y) return null;
        t = (Cy - a.y) / (b.y - a.y);
        var x = a.x + t * (b.x - a.x);
        if (x < Cx || x > XE) return null;
        return { x: x, y: Cy };
      }
      if ((a.x - Cx) * (b.x - Cx) > 0 || b.x === a.x) return null;
      t = (Cx - a.x) / (b.x - a.x);
      var y = a.y + t * (b.y - a.y);
      if (y < Cy || y > YE) return null;
      return { x: Cx, y: y };
    }
    function single(m) {
      var I = reflectPt(P, m), H1 = crossM(E, I, m);
      return H1 ? [E, H1, P] : null;
    }
    function dbl() {
      var I = { x: 2 * Cx - P.x, y: 2 * Cy - P.y };
      var order = ['A', 'B'];
      for (var i = 0; i < 2; i++) {
        var first = order[i], second = order[1 - i];
        var h1 = crossM(E, I, first); if (!h1) continue;
        var I2 = reflectPt(I, first);
        var h2 = crossM(h1, I2, second); if (!h2) continue;
        return [E, h1, h2, P];
      }
      return null;
    }
    function render() {
      clear(gD);
      var imgs = [
        { n: '①', I: reflectPt(P, 'A'), tf: 'matrix(1,0,0,-1,0,' + (2 * Cy) + ')', path: single('A') },
        { n: '②', I: reflectPt(P, 'B'), tf: 'matrix(-1,0,0,1,' + (2 * Cx) + ',0)', path: single('B') },
        { n: '③', I: { x: 2 * Cx - P.x, y: 2 * Cy - P.y }, tf: 'matrix(-1,0,0,-1,' + (2 * Cx) + ',' + (2 * Cy) + ')', path: dbl() }
      ];
      var cnt = 0;
      imgs.forEach(function (im) {
        var vis = !!im.path; if (vis) cnt++;
        if (vis) line(gD, E.x, E.y, im.I.x, im.I.y, { c: COL.virt, w: 2, dash: '6 5' });
      });
      imgs.forEach(function (im) {
        var vis = !!im.path;
        if (vis) { var rp = im.path.slice().reverse(); ray(gD, rp, { c: COL.ray, w: 3.2 }); }
        var gg = S('g', { transform: im.tf, opacity: vis ? 1 : 0.25 }, gD);
        S('text', { x: P.x, y: P.y, 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-size': 30, 'font-weight': 'bold', fill: '#455A64', 'font-family': 'Arial, sans-serif' }, gg, 'F');
        T(gD, im.I.x, im.I.y - 24, im.n + (vis ? '' : '(見えない)'), { size: 14, fill: vis ? COL.purple : '#9E9E9E' });
      });
      var HC = '#8E24AA';
      if (hn.lvl >= 1) {
        line(gD, P.x, P.y, imgs[0].I.x, imgs[0].I.y, { c: HC, w: 2, dash: '7 5' });
        line(gD, P.x, P.y, imgs[1].I.x, imgs[1].I.y, { c: HC, w: 2, dash: '7 5' });
      }
      if (hn.lvl >= 2) {
        line(gD, 60, Cy, Cx, Cy, { c: '#9E9E9E', w: 2, dash: '3 5' });
        line(gD, Cx, 30, Cx, Cy, { c: '#9E9E9E', w: 2, dash: '3 5' });
        line(gD, imgs[0].I.x, imgs[0].I.y, imgs[2].I.x, imgs[2].I.y, { c: HC, w: 2, dash: '7 5' });
        line(gD, imgs[1].I.x, imgs[1].I.y, imgs[2].I.x, imgs[2].I.y, { c: HC, w: 2, dash: '7 5' });
        T(gD, 110, Cy - 12, '鏡Aの延長', { size: 12, fill: '#757575' });
        T(gD, Cx + 8, 46, '鏡Bの延長', { size: 12, fill: '#757575', anchor: 'start' });
      }
      if (hn.lvl >= 3) {
        imgs.forEach(function (im) { if (im.path) for (var i = 1; i < im.path.length - 1; i++) S('circle', { cx: im.path[i].x, cy: im.path[i].y, r: 7, fill: COL.red, stroke: '#fff', 'stroke-width': 2 }, gD); });
      }
      hP.move(P.x, P.y); hE.move(E.x, E.y);
      f.read.innerHTML = '見えている像の数：<span class="num">' + cnt + 'つ</span>　①②は鏡で<b>1回</b>反射した像（Fが左右ぎゃく）、③は<b>2回</b>反射した像で、物体と同じ向きのFです。' + hn.html(['まず、鏡A・鏡Bのそれぞれについて、Fと<b>対称</b>な位置に像①②をかきます（鏡からの距離が等しく、鏡と垂直）。紫の点線が「Fから像までの線」です。', '③は2回反射した像です。鏡Bの延長線について①を、または鏡Aの延長線について②を、対称にうつした位置にできます（灰色の点線が鏡の延長線）。', '目と各像を直線で結ぶと、その線が鏡と交わる点（赤い●）が反射する点です。F→反射点→目の順に光が進みます。']);
    }
    hn = hintCtl(f, 3, render);
    drag(svg, hP.g, function (p) { P.x = clamp(p.x, 290, 480); P.y = clamp(p.y, 200, 300); render(); });
    drag(svg, hE.g, function (p) { E.x = clamp(p.x, 290, 610); E.y = clamp(p.y, 200, 410); render(); });
    render();
  };

  /* =========================================================
     5. 屈折（空気⇔水・ガラス）・全反射
     ========================================================= */
  W.refract = function (root) {
    var f = frame(root, 640, 360), svg = f.svg;
    var gS = S('g', {}, svg), gD = S('g', {}, svg), gH = S('g', {}, svg);
    var medium = root.getAttribute('data-medium') || 'water';
    var dir = root.getAttribute('data-dir') || 'in';
    var th = +(root.getAttribute('data-th') || 35);
    var O = { x: 320, y: 180 }, L = 165;
    var h = mkHandle(gH, '光源', COL.gold, 16);
    var sl, segM, segD;
    function nOf() { return medium === 'water' ? 1.33 : 1.5; }
    function mName() { return medium === 'water' ? '水' : 'ガラス'; }
    function render() {
      clear(gD);
      var n = nOf(), n1 = dir === 'in' ? 1 : n, n2 = dir === 'in' ? n : 1;
      var s = n1 * Math.sin(rad(th)) / n2, tir = s > 1.0000001, th2 = tir ? null : deg(Math.asin(s));
      // 領域
      S('rect', { x: 0, y: O.y, width: 640, height: 360 - O.y, fill: medium === 'water' ? '#D4EBFB' : '#DCEFE4' }, gD);
      line(gD, 0, O.y, 640, O.y, { c: COL.mirror, w: 3 });
      T(gD, 45, 30, '空気', { size: 16, fill: '#78909C' });
      T(gD, 55, 345, mName(), { size: 16, fill: medium === 'water' ? '#1976D2' : '#2E7D32' });
      line(gD, O.x, O.y - L - 18, O.x, O.y + L + 18, { c: '#78909C', w: 2, dash: '6 5' });
      T(gD, O.x + 8, 24, '法線', { size: 13, fill: '#546E7A', anchor: 'start' });
      var s1 = Math.sin(rad(th)), c1 = Math.cos(rad(th));
      var Sx = O.x - L * s1, Sy = dir === 'in' ? O.y - L * c1 : O.y + L * c1;
      var Rx = O.x + L * s1, Ry = dir === 'in' ? O.y - L * c1 : O.y + L * c1;
      ray(gD, [{ x: Sx, y: Sy }, O], { c: COL.inc, w: 3.5 });
      ray(gD, [O, { x: Rx, y: Ry }], { c: COL.ref, w: 3.5, op: tir ? 1 : 0.28 });
      var aInc = th, aRef = th;
      var airIsInc = dir === 'in';
      var cAir = '#C62828', cMed = '#1565C0';
      var d1 = dir === 'in' ? 'up' : 'down', d2 = dir === 'in' ? 'down' : 'up';
      arc(gD, O.x, O.y, 68, 0, -th, d1, airIsInc ? cAir : cMed, 3.5);
      if (!tir) {
        var Tx = O.x + L * Math.sin(rad(th2)), Ty = dir === 'in' ? O.y + L * Math.cos(rad(th2)) : O.y - L * Math.cos(rad(th2));
        ray(gD, [O, { x: Tx, y: Ty }], { c: COL.ray, w: 3.5 });
        arc(gD, O.x, O.y, 68, 0, th2, d2, airIsInc ? cMed : cAir, 3.5);
        var la1 = polarA(O.x, O.y, 100, -Math.max(th / 2, 20), d1);
        var la2 = polarA(O.x, O.y, 100, Math.max(th2 / 2, 20), d2);
        T(gD, la1.x, la1.y, (airIsInc ? '入射角 ' : '入射角 ') + r0(th) + '°', { size: 14, fill: airIsInc ? cAir : cMed });
        T(gD, la2.x, la2.y, '屈折角 ' + r0(th2) + '°', { size: 14, fill: airIsInc ? cMed : cAir });
        T(gD, Tx, Ty + (dir === 'in' ? 18 : -10), '屈折した光', { size: 12, fill: COL.ray });
      } else {
        arc(gD, O.x, O.y, 68, 0, th, d1, COL.red, 3.5);
        T(gD, 470, 60, '全反射！', { size: 26, fill: COL.red });
        T(gD, 470, 86, '光はすべて反射します', { size: 13, fill: COL.red });
        var lb = polarA(O.x, O.y, 100, -Math.max(th / 2, 20), d1);
        T(gD, lb.x, lb.y, '入射角 ' + r0(th) + '°', { size: 14, fill: cMed });
      }
      if (dir === 'out') {
        var thc = deg(Math.asin(1 / n)), pc = polarA(O.x, O.y, 118, -thc, 'down');
        S('circle', { cx: pc.x, cy: pc.y, r: 5, fill: COL.gold, stroke: COL.orange, 'stroke-width': 2 }, gD);
        T(gD, pc.x - 10, pc.y + 18, '限界 約' + r0(thc) + '°', { size: 12, fill: COL.orange, anchor: 'end' });
      }
      h.move(Sx, Sy);
      var msg;
      if (tir) msg = '<span class="ng">全反射！</span> 入射角 <span class="num">' + r0(th) + '°</span> が限界の角（約' + r0(deg(Math.asin(1 / n))) + '°）をこえたので、' + mName() + 'から空気へ出ていく光がなくなり、すべて反射します。';
      else {
        var air = airIsInc ? th : th2, med = airIsInc ? th2 : th;
        msg = (airIsInc ? '空気→' + mName() : mName() + '→空気') + '：入射角 <span class="num">' + r0(th) + '°</span>、屈折角 <span class="num">' + r0(th2) + '°</span>　→ ' +
          '空気側の角 <span class="num">' + r0(air) + '°</span> ＞ ' + mName() + '側の角 <span class="num">' + r0(med) + '°</span>　<span class="ok">「空気は大きい」</span>' +
          (airIsInc ? '（屈折角＜入射角）' : '（屈折角＞入射角）');
      }
      f.read.innerHTML = msg;
    }
    segM = seg(f.ctrl, '', [{ v: 'water', t: '水' }, { v: 'glass', t: 'ガラス' }], medium, function (v) { medium = v; setDirLabels(); render(); });
    function setDirLabels() { if (segD) { segD.btns['in'].textContent = '空気→' + mName(); segD.btns['out'].textContent = mName() + '→空気'; } }
    segD = seg(f.ctrl, '', [{ v: 'in', t: '空気→' + mName() }, { v: 'out', t: mName() + '→空気' }], dir, function (v) { dir = v; render(); });
    setDirLabels();
    sl = slider(f.ctrl, '入射角', 0, 89, 1, th, function (v) { return v + '°'; }, function (v) { th = v; render(); });
    drag(svg, h.g, function (p) {
      var dx = p.x - O.x, dy = Math.abs(p.y - O.y);
      th = clamp(deg(Math.atan2(-dx, Math.max(dy, 1))), 0, 89);
      sl.set(r0(th)); render();
    });
    render();
  };

  /* =========================================================
     6. 平行なガラス板
     ========================================================= */
  W.slab = function (root) {
    var f = frame(root, 640, 380), svg = f.svg;
    var gS = S('g', {}, svg), gD = S('g', {}, svg), gH = S('g', {}, svg);
    var y1 = 130, y2 = 250, n = 1.5, L = 125, O1 = { x: 290, y: y1 };
    var th = +(root.getAttribute('data-th') || 40);
    var h = mkHandle(gH, '光源', COL.gold, 16), sl;
    function render() {
      clear(gD);
      S('rect', { x: 90, y: y1, width: 460, height: y2 - y1, fill: '#DCEFE4', stroke: '#81A98F', 'stroke-width': 2.5 }, gD);
      T(gD, 130, y1 + 28, 'ガラス板', { size: 15, fill: '#2E7D32' });
      T(gD, 60, 30, '空気', { size: 15, fill: '#78909C' });
      T(gD, 60, 360, '空気', { size: 15, fill: '#78909C' });
      var s = Math.sin(rad(th)), c = Math.cos(rad(th));
      var thg = deg(Math.asin(s / n));
      var O2 = { x: O1.x + (y2 - y1) * Math.tan(rad(thg)), y: y2 };
      var S0 = { x: O1.x - L * s, y: O1.y - L * c };
      var E = { x: O2.x + L * s, y: O2.y + L * c };
      line(gD, O1.x, y1 - 112, O1.x, y1 + 70, { c: '#78909C', w: 1.8, dash: '6 5' });
      line(gD, O2.x, y2 - 70, O2.x, y2 + 112, { c: '#78909C', w: 1.8, dash: '6 5' });
      // まっすぐ進んだ場合（点線）
      var tEnd = (E.y - y1) / c;
      line(gD, O1.x, O1.y, O1.x + tEnd * s, O1.y + tEnd * c, { c: COL.virt, w: 2, dash: '7 5' });
      ray(gD, [S0, O1, O2, E], { c: COL.ray, w: 3.5 });
      var r = 42;
      if (th > 0.5) {
        arc(gD, O1.x, O1.y, r, 0, -th, 'up', COL.inc, 3);
        arc(gD, O1.x, O1.y, r, 0, thg, 'down', COL.ref, 3);
        arc(gD, O2.x, O2.y, r, 0, -thg, 'up', COL.ref, 3);
        arc(gD, O2.x, O2.y, r, 0, th, 'down', COL.inc, 3);
        var pa = polarA(O1.x, O1.y, r + 18, -Math.max(th / 2, 18), 'up'), pb = polarA(O1.x, O1.y, r + 18, Math.max(thg / 2, 14), 'down');
        var pc = polarA(O2.x, O2.y, r + 18, -Math.max(thg / 2, 14), 'up'), pd = polarA(O2.x, O2.y, r + 18, Math.max(th / 2, 18), 'down');
        T(gD, pa.x, pa.y + 4, 'a', { size: 17, fill: COL.inc });
        T(gD, pb.x, pb.y + 4, 'b', { size: 17, fill: COL.ref });
        T(gD, pc.x, pc.y + 4, 'c', { size: 17, fill: COL.ref });
        T(gD, pd.x, pd.y + 4, 'd', { size: 17, fill: COL.inc });
      }
      T(gD, 545, 238, '点線：ガラスがなければこう進む', { size: 11, fill: COL.virt, anchor: 'end' });
      h.move(S0.x, S0.y);
      f.read.innerHTML = 'a（入射角）＝<span class="num">' + r0(th) + '°</span>　b（屈折角）＝<span class="num">' + r1(thg) + '°</span> （a＞b）　c＝b、d＝a　→ <span class="ok">ガラス板に入る光と出ていく光は平行</span>（点線よりも少し横にずれます）。';
    }
    sl = slider(f.ctrl, '入射角 a', 0, 75, 1, th, function (v) { return v + '°'; }, function (v) { th = v; render(); });
    drag(svg, h.g, function (p) {
      var dx = p.x - O1.x, dy = O1.y - p.y;
      th = clamp(deg(Math.atan2(-dx, Math.max(dy, 1))), 0, 75);
      sl.set(r0(th)); render();
    });
    render();
  };

  /* =========================================================
     7. おわんの底のコイン（浮き上がって見える）
     ========================================================= */
  W.bowl = function (root) {
    var f = frame(root, 640, 400), svg = f.svg;
    var gS = S('g', {}, svg), gD = S('g', {}, svg), gH = S('g', {}, svg);
    var WL = 160, WR = 480, RIM = 140, BOT = 330, C = { x: 340, y: BOT - 6 };
    var E = { x: 60, y: 60 }, wl = +(root.getAttribute('data-wl') || 0), showApp = true, n = 1.33;
    var hE = mkHandle(gH, '目', '#90CAF9', 15), sl, hn;
    function solve(cx, d, xe, hy) {
      var lo = Math.min(cx, xe), hi = Math.max(cx, xe);
      function fn(x) { return n * (x - cx) / Math.hypot(x - cx, d) - (xe - x) / Math.hypot(xe - x, hy); }
      var flo = fn(lo);
      for (var i = 0; i < 60; i++) { var m = (lo + hi) / 2, fm = fn(m); if ((fm < 0) === (flo < 0)) { lo = m; flo = fm; } else { hi = m; } }
      return (lo + hi) / 2;
    }
    function render() {
      clear(gD);
      var ys = BOT - wl * 1.9;
      if (wl > 0) {
        S('rect', { x: WL, y: ys, width: WR - WL, height: BOT - ys, fill: 'rgba(100,181,246,0.42)' }, gD);
        line(gD, WL, ys, WR, ys, { c: '#1E88E5', w: 2.5 });
        T(gD, WR - 10, ys - 6, '水面', { size: 13, fill: '#1565C0', anchor: 'end' });
      }
      S('path', { d: 'M138 ' + RIM + ' H160 V' + BOT + ' H480 V' + RIM + ' H502 V352 Q502 358 496 358 H144 Q138 358 138 352 Z', fill: '#B0BEC5', stroke: '#78909C', 'stroke-width': 2 }, gD);
      T(gD, 150, RIM - 8, '縁', { size: 12, fill: '#546E7A' });
      // コイン
      S('ellipse', { cx: C.x, cy: C.y, rx: 24, ry: 6, fill: '#FFCA28', stroke: '#F57F17', 'stroke-width': 2 }, gD);
      T(gD, C.x, C.y + 26, '10円玉（本当の位置）', { size: 12, fill: '#8D6E63' });
      var vis = false, msg = '';
      if (wl === 0) {
        var slope = (E.y - C.y) / (E.x - C.x);
        var y160 = C.y + (WL - C.x) * slope;
        vis = y160 <= RIM;
        if (vis) {
          ray(gD, [C, E], { c: COL.ray, w: 3 });
          msg = '水がなくても、目の位置を高くすれば縁の上から見えます。';
        } else {
          line(gD, C.x, C.y, WL, y160, { c: '#BDBDBD', w: 2.5, dash: '5 5' });
          line(gD, WL - 8, y160 - 8, WL + 8, y160 + 8, { c: COL.red, w: 3.5 });
          line(gD, WL - 8, y160 + 8, WL + 8, y160 - 8, { c: COL.red, w: 3.5 });
          T(gD, 250, 258, 'まっすぐ進む光は、おわんのかべに', { size: 13, fill: COL.red });
          T(gD, 250, 276, 'さえぎられて目に届かない', { size: 13, fill: COL.red });
          msg = '<span class="ng">水がないと、10円玉は見えません。</span> スライダーで水を入れてみよう。';
        }
      } else {
        var xs = solve(C.x, Math.max(C.y - ys, 1), E.x, ys - E.y);
        var S0 = { x: xs, y: ys };
        var yAirAt160 = ys + (WL - xs) * (E.y - ys) / (E.x - xs);
        vis = xs >= WL + 2 && yAirAt160 <= RIM;
        var m = (ys - E.y) / (xs - E.x);
        var app = { x: C.x, y: ys + m * (C.x - xs) };
        if (vis) {
          ray(gD, [C, S0, E], { c: COL.ray, w: 3.2 });
          if (showApp) {
            line(gD, S0.x, S0.y, app.x, app.y, { c: COL.virt, w: 2, dash: '6 5' });
            S('ellipse', { cx: app.x, cy: app.y, rx: 24, ry: 6, fill: 'rgba(255,202,40,0.35)', stroke: '#F57F17', 'stroke-width': 2, 'stroke-dasharray': '4 3' }, gD);
            T(gD, app.x, app.y - 14, '見える位置（浮き上がる）', { size: 12, fill: '#E65100' });
            arrowEnd(gD, C.x + 40, C.y - 8, C.x + 40, app.y + 8, '#E65100', 2.5, '4 3');
          }
          msg = '<span class="ok">水を入れると10円玉が見えました！</span> 水面で光が屈折し、目は光が直進してきたと感じるので、10円玉は<b>実際より浅い</b>ところ（浮き上がった位置）に見えます。';
        } else {
          ray(gD, [C, S0], { c: COL.ray, w: 3 });
          var ex = WL, ey = ys + (ex - xs) * (E.y - ys) / (E.x - xs);
          if (xs >= WL) { line(gD, S0.x, S0.y, ex, ey, { c: '#BDBDBD', w: 2.5, dash: '5 5' }); line(gD, ex - 8, ey - 8, ex + 8, ey + 8, { c: COL.red, w: 3.5 }); line(gD, ex - 8, ey + 8, ex + 8, ey - 8, { c: COL.red, w: 3.5 }); }
          msg = '<span class="ng">水がまだ少なくて、10円玉は見えません。</span> もう少し水を入れてみよう。';
        }
      }
      var HC = '#8E24AA';
      if (wl > 0 && hn.lvl >= 1) {
        var xs2 = solve(C.x, Math.max(C.y - ys, 1), E.x, ys - E.y);
        line(gD, xs2, ys - 70, xs2, ys + 70, { c: HC, w: 2, dash: '6 5' });
        T(gD, xs2 + 8, ys - 56, '法線', { size: 12, fill: HC, anchor: 'start' });
        if (hn.lvl >= 3) {
          var m3 = (ys - E.y) / (xs2 - E.x), ap = { x: C.x, y: ys + m3 * (C.x - xs2) };
          line(gD, xs2, ys, ap.x, ap.y, { c: HC, w: 2.5, dash: '8 5' });
          S('circle', { cx: ap.x, cy: ap.y, r: 8, fill: 'none', stroke: HC, 'stroke-width': 3 }, gD);
        }
      }
      hE.move(E.x, E.y);
      var ang1 = '';
      if (wl > 0) { var xs3 = solve(C.x, Math.max(C.y - ys, 1), E.x, ys - E.y); ang1 = ' いまの角度は、水中 <span class="num">' + r0(deg(Math.atan2(Math.abs(xs3 - C.x), Math.max(C.y - ys, 1)))) + '°</span>、空気中 <span class="num">' + r0(deg(Math.atan2(Math.abs(xs3 - E.x), Math.max(ys - E.y, 1)))) + '°</span>。'; }
      f.read.innerHTML = msg + hn.html(['まず、スライダーで水を入れよう。光は「コイン → 水面 → 目」の順に進みます。水面の1点で、光が折れ曲がります（紫の点線は、水面に垂直な法線です）。', '水中から空気中に出る光は、法線から<b>遠ざかる</b>向きに曲がります（空気中の角のほうが大きい）。' + ang1, '目に届いた光を、まっすぐ水中へ延ばした線（紫の点線）が、コインの<b>見える位置</b>（紫の○）です。実際の位置より浅くなります。']);
    }
    sl = slider(f.ctrl, '水の量', 0, 100, 5, wl, function (v) { return v + '%'; }, function (v) { wl = v; render(); });
    chk(f.ctrl, '見える位置を表示', true, function (b) { showApp = b; render(); });
    hn = hintCtl(f, 3, render);
    drag(svg, hE.g, function (p) { E.x = clamp(p.x, 20, 130); E.y = clamp(p.y, 20, 120); render(); });
    render();
  };

  /* =========================================================
     8. 凸レンズ
     ========================================================= */
  W.lens = function (root) {
    var f = frame(root, 900, 380), svg = f.svg;
    var gS = S('g', {}, svg), gD = S('g', {}, svg), gH = S('g', {}, svg);
    var k = 7, LX = 300, AY = 195, HP = 42;
    var fl = +(root.getAttribute('data-f') || 10), a = +(root.getAttribute('data-a') || 25);
    var show = [true, true, true];
    var onlyRays = root.getAttribute('data-mode') === 'rays';
    line(gS, 15, AY, 885, AY, { c: '#78909C', w: 2 });
    S('path', { d: 'M' + LX + ' 70 Q' + (LX + 26) + ' ' + AY + ' ' + LX + ' 320 Q' + (LX - 26) + ' ' + AY + ' ' + LX + ' 70 Z', fill: 'rgba(129,212,250,0.45)', stroke: '#0288D1', 'stroke-width': 2.5 }, gS);
    T(gS, LX, 62, '凸レンズ', { size: 14, fill: '#0277BD' });
    var h = mkHandle(gH, '', COL.gold, 10), slA, slF;
    var CR = ['#E53935', '#1E88E5', '#2E7D32']; // ①平行=赤 ②焦点を通る=青 ③中心=緑
    function render() {
      clear(gD);
      var tolr = 0.26;
      // 目盛り
      [[-2, '2F'], [-1, 'F'], [1, 'F'], [2, '2F']].forEach(function (q) {
        var x = LX + q[0] * fl * k;
        line(gD, x, AY - 7, x, AY + 7, { c: '#37474F', w: 2.5 });
        T(gD, x, AY + 26, q[1], { size: 15, fill: '#37474F' });
      });
      var x0 = LX - k * a, T0 = { x: x0, y: AY - HP };
      var Fp = { x: LX + k * fl, y: AY };
      var type, b = null, I = null, msg = '';
      if (Math.abs(a - fl) < tolr) type = 'none';
      else { b = a * fl / (a - fl); type = b > 0 ? 'real' : 'virt'; I = { x: LX + k * b, y: AY + (b / a) * HP }; }
      var xEnd = 885;
      if (type === 'real') xEnd = Math.min(885, I.x + 80);
      // 物体
      arrowEnd(gD, x0, AY, T0.x, T0.y, '#6D4C41', 6);
      S('circle', { cx: T0.x, cy: T0.y - 8, r: 6, fill: '#FFB300' }, gD);
      T(gD, x0, AY + 26, '物体', { size: 13, fill: '#6D4C41' });
      // 光線
      if (show[0]) { // ① 軸に平行な光 → 焦点を通る
        var yEnd1 = T0.y + (AY - T0.y) * (xEnd - LX) / (k * fl);
        ray(gD, [T0, { x: LX, y: T0.y }, { x: xEnd, y: yEnd1 }], { c: CR[0], w: 2.6 });
        if (type === 'virt') line(gD, LX, T0.y, I.x, I.y, { c: CR[0], w: 2, dash: '6 5', op: 0.8 });
      }
      if (show[1]) { // ② 焦点を通る光 → 軸に平行
        if (type !== 'none') {
          var yl = AY + (T0.y - AY) * fl / (fl - a);
          ray(gD, [T0, { x: LX, y: yl }, { x: xEnd, y: yl }], { c: CR[1], w: 2.6 });
          if (type === 'virt') line(gD, LX, yl, I.x, I.y, { c: CR[1], w: 2, dash: '6 5', op: 0.8 });
        } else {
          ray(gD, [T0, { x: LX, y: T0.y }], { c: CR[1], w: 2.6, noArrow: true });
        }
      }
      if (show[2]) { // ③ レンズの中心を通る光 → 直進
        var sl2 = (AY - T0.y) / (LX - T0.x);
        ray(gD, [T0, { x: LX, y: AY }, { x: xEnd, y: AY + sl2 * (xEnd - LX) }], { c: CR[2], w: 2.6 });
        if (type === 'virt') line(gD, LX, AY, I.x, I.y, { c: CR[2], w: 2, dash: '6 5', op: 0.8 });
      }
      // 像
      if (type === 'real' && I.x <= 880) {
        line(gD, I.x, AY - 100, I.x, AY + 100, { c: '#9E9E9E', w: 4, op: 0.55 });
        T(gD, I.x, AY - 108, 'スクリーン', { size: 12, fill: '#757575' });
        arrowEnd(gD, I.x, AY, I.x, I.y, COL.orange, 6);
        T(gD, I.x + 20, I.y + (I.y > AY ? 14 : -4), '実像', { size: 14, fill: COL.orange, anchor: 'start' });
      } else if (type === 'real') {
        T(gD, 800, 60, '像は画面の外のずっと遠くにできます', { size: 13, fill: COL.orange });
      } else if (type === 'virt') {
        arrowEnd(gD, I.x, AY, I.x, I.y, '#FFB74D', 5, '5 4', 0.9);
        T(gD, I.x - 16, I.y - 8, '虚像', { size: 14, fill: '#EF6C00', anchor: 'end' });
      } else {
        T(gD, 640, 90, 'ちょうど焦点：像はできない', { size: 15, fill: COL.red });
        T(gD, 640, 112, '（屈折した光が平行になる）', { size: 13, fill: COL.red });
      }
      h.move(x0, T0.y);
      // 読み取り
      var ratio = b ? Math.abs(b / a) : 0;
      var rel = a > 2 * fl + tolr ? 'out2' : (Math.abs(a - 2 * fl) < tolr ? 'eq2' : (a > fl + tolr ? 'mid' : (Math.abs(a - fl) < tolr ? 'eqf' : 'in')));
      if (rel === 'out2') msg = '物体は<b>2Fより外側</b> → <span class="ok">物体より小さい倒立実像</span>（Fと2Fの間にできる）';
      if (rel === 'eq2') msg = '物体は<b>ちょうど2F</b> → <span class="ok">物体と同じ大きさの倒立実像</span>（反対側のちょうど2F）';
      if (rel === 'mid') msg = '物体は<b>Fと2Fの間</b> → <span class="ok">物体より大きい倒立実像</span>（2Fより外側にできる）';
      if (rel === 'eqf') msg = '物体は<b>ちょうどF</b> → <span class="ng">像はできない</span>';
      if (rel === 'in') msg = '物体は<b>Fの内側</b> → <span class="ok">物体より大きい正立虚像</span>（レンズをのぞくと見える。スクリーンにはうつらない）';
      var num = '焦点距離 <span class="num">' + fl + 'cm</span>、物体までの距離 <span class="num">' + r1(a) + 'cm</span>' + (type === 'real' ? '、像までの距離 <span class="num">' + r1(b) + 'cm</span>、像の大きさは物体の <span class="num">' + r1(ratio) + '倍</span>' : (type === 'virt' ? '、像の大きさは物体の <span class="num">' + r1(ratio) + '倍</span>' : ''));
      f.read.innerHTML = msg + '<br><small>' + num + '</small>';
    }
    slA = slider(f.ctrl, '物体の位置', 3, 40, 0.5, a, function (v) { return r1(v) + 'cm'; }, function (v) { a = v; render(); });
    if (!onlyRays) slF = slider(f.ctrl, '焦点距離', 6, 14, 1, fl, function (v) { return v + 'cm'; }, function (v) { fl = v; render(); });
    var qb = H('div', { class: 'hk-ctrl' }, f.ctrl.parentNode);
    f.ctrl.parentNode.insertBefore(qb, f.read);
    [['2Fの外側', 2.5], ['ちょうど2F', 2], ['F〜2Fの間', 1.5], ['ちょうどF', 1], ['Fの内側', 0.6]].forEach(function (q) {
      btn(qb, q[0], function () { a = Math.round(q[1] * fl * 2) / 2; slA.set(a); render(); });
    });
    var rc = H('span', { class: 'hk-grp' }, qb, '<span class="lab">光線：</span>');
    ['①軸に平行', '②焦点を通る', '③中心を通る'].forEach(function (nm, i) {
      var lab = H('label', { class: 'hk-ck' }, rc);
      var ip = H('input', { type: 'checkbox' }, lab); ip.checked = true;
      var sp = H('span', {}, lab, nm); sp.style.color = CR[i];
      ip.addEventListener('change', function () { show[i] = ip.checked; render(); });
    });
    drag(svg, h.g, function (p) {
      var v = Math.round((LX - p.x) / k * 2) / 2;
      a = clamp(v, 3, 40); slA.set(a); render();
    });
    render();
  };

  /* =========================================================
     9. 光ファイバー（全反射）
     ========================================================= */
  W.fiber = function (root) {
    var f = frame(root, 640, 260), svg = f.svg;
    var gS = S('g', {}, svg), gD = S('g', {}, svg), gH = S('g', {}, svg);
    var Y1 = 90, Y2 = 170, X0 = 50, X1 = 600, th = +(root.getAttribute('data-th') || 60), n = 1.5;
    S('rect', { x: X0 - 10, y: Y1, width: X1 - X0 + 20, height: Y2 - Y1, fill: '#E3F2FD', stroke: '#64B5F6', 'stroke-width': 4 }, gS);
    T(gS, 320, 70, 'ガラス繊維（光ファイバー）', { size: 14, fill: '#1565C0' });
    T(gS, 320, 215, '外は空気', { size: 12, fill: '#90A4AE' });
    var sl;
    function render() {
      clear(gD);
      var thc = deg(Math.asin(1 / n)), tir = th >= thc;
      var tn = Math.tan(rad(th)), dx = (Y2 - Y1) * tn, pts = [{ x: X0, y: (Y1 + Y2) / 2 }];
      var x = X0 + (Y2 - Y1) / 2 * tn, up = true;
      if (tir) {
        var guard = 0;
        while (x < X1 && guard < 40) { pts.push({ x: x, y: up ? Y1 : Y2 }); x += dx; up = !up; guard++; }
        var last = pts[pts.length - 1], prev = pts[pts.length - 2];
        var rem = X1 - last.x, ty = last.y + (up ? 1 : -1) * 0; // 末端
        var endY = (last.y === Y1) ? Y1 + rem / tn : Y2 - rem / tn;
        pts.push({ x: X1, y: endY });
        ray(gD, pts, { c: COL.ray, w: 3.2, t: 0.5 });
        for (var i = 1; i < pts.length - 1; i++) S('circle', { cx: pts[i].x, cy: pts[i].y, r: 4, fill: COL.red }, gD);
      } else {
        var hit = { x: x, y: Y1 };
        var s2 = n * Math.sin(rad(th)), a2 = deg(Math.asin(s2));
        ray(gD, [pts[0], hit], { c: COL.ray, w: 3.2 });
        ray(gD, [hit, { x: hit.x + 110 * Math.sin(rad(a2)), y: hit.y - 110 * Math.cos(rad(a2)) }], { c: COL.ray, w: 3.2 });
        ray(gD, [hit, { x: hit.x + dx, y: Y2 }], { c: COL.ray, w: 2, op: 0.3 });
        S('circle', { cx: hit.x, cy: hit.y, r: 5, fill: COL.red }, gD);
        T(gD, hit.x + 14, hit.y - 52, '光がもれる', { size: 14, fill: COL.red, anchor: 'start' });
      }
      f.read.innerHTML = 'かべに当たる入射角 <span class="num">' + th + '°</span>（限界の角 約' + r0(thc) + '°）　→ ' + (tir ? '<span class="ok">全反射をくりかえして、光はファイバーの中を進んでいきます。</span>' : '<span class="ng">入射角が限界の角より小さいので、光が外へもれてしまいます。</span>');
    }
    sl = slider(f.ctrl, 'かべへの入射角', 20, 80, 1, th, function (v) { return v + '°'; }, function (v) { th = v; render(); });
    render();
  };

  /* =========================================================
     10. 屈折コース予想（例題：光はどちらに進むか）
     data-set="basic"：ア・イ・ウのコースから選ぶ／"tir"：全反射するかを選ぶ
     ========================================================= */
  W.predict = function (root) {
    var f = frame(root, 640, 360), svg = f.svg;
    var gD = S('g', {}, svg);
    var set = root.getAttribute('data-set') || 'basic';
    var SC = set === 'tir' ?
      [{ m: 'water', d: 'out', th: 30 }, { m: 'water', d: 'out', th: 65 }, { m: 'glass', d: 'out', th: 35 }, { m: 'glass', d: 'out', th: 55 }, { m: 'water', d: 'out', th: 40 }, { m: 'water', d: 'out', th: 80 }] :
      [{ m: 'water', d: 'in', th: 40 }, { m: 'glass', d: 'in', th: 50 }, { m: 'water', d: 'out', th: 25 }, { m: 'glass', d: 'out', th: 20 }, { m: 'water', d: 'in', th: 60 }, { m: 'glass', d: 'out', th: 30 }];
    var idx = 0, solved = false, wrongSet = {}, score = 0, asked = 0, counted = false;
    var O = { x: 320, y: 180 }, L = 160, LET = ['ア', 'イ', 'ウ'];
    var bar = H('div', { class: 'hk-ctrl' }, root);
    root.insertBefore(bar, f.read);
    var bar2 = H('div', { class: 'hk-ctrl' }, root);
    root.insertBefore(bar2, f.read);
    var scoreEl = H('b', { class: 'hk-val' }, bar2, '');
    scoreEl.style.minWidth = '8em';
    var nextB = btn(bar2, '次の問題 ▶', function () { idx = (idx + 1) % SC.length; solved = false; wrongSet = {}; counted = false; build(); });
    btn(bar2, '💡 ヒント', function () { build(solved ? 'ok' : 'hint'); });
    function nOf(s) { return s.m === 'water' ? 1.33 : 1.5; }
    function nm(s) { return s.m === 'water' ? '水' : 'ガラス'; }
    function calc(s) { var n = nOf(s), n1 = s.d === 'in' ? 1 : n, n2 = s.d === 'in' ? n : 1, v = n1 * Math.sin(rad(s.th)) / n2; return v > 1.0000001 ? { tir: true } : { tir: false, th2: deg(Math.asin(v)) }; }
    function cands(s) {
      var c = calc(s), th = s.th, t2 = c.th2;
      if (s.d === 'in') return [{ a: t2, ok: true }, { a: th }, { a: Math.min(80, th + (th - t2) + 8) }];
      return [{ a: Math.max(4, th - (t2 - th) - 8) }, { a: th }, { a: t2, ok: true }];
    }
    function endPt(s, a) { return { x: O.x + L * Math.sin(rad(a)), y: s.d === 'in' ? O.y + L * Math.cos(rad(a)) : O.y - L * Math.cos(rad(a)) }; }
    function choose(i) {
      if (solved) return;
      var s = SC[idx], c = calc(s), ok;
      if (set === 'tir') ok = (i === (c.tir ? 1 : 0)); else ok = !!cands(s)[i].ok;
      if (!counted) { asked++; counted = true; if (ok) score++; }
      if (ok) { solved = true; celebrate(); } else wrongSet[i] = true;
      build(ok ? 'ok' : 'ng', i);
    }
    function build(res, pick) {
      clear(gD); clear(bar);
      var s = SC[idx], c = calc(s), n = nOf(s), medCol = s.m === 'water' ? '#D4EBFB' : '#DCEFE4';
      S('rect', { x: 0, y: O.y, width: 640, height: 360 - O.y, fill: medCol }, gD);
      line(gD, 0, O.y, 640, O.y, { c: COL.mirror, w: 3 });
      line(gD, O.x, O.y - L - 15, O.x, O.y + L + 15, { c: '#78909C', w: 2, dash: '6 5' });
      T(gD, 45, 30, '空気', { size: 16, fill: '#78909C' });
      T(gD, 55, 345, nm(s), { size: 16, fill: s.m === 'water' ? '#1976D2' : '#2E7D32' });
      T(gD, O.x + 8, 24, '法線', { size: 13, fill: '#546E7A', anchor: 'start' });
      var Sx = O.x - L * Math.sin(rad(s.th)), Sy = s.d === 'in' ? O.y - L * Math.cos(rad(s.th)) : O.y + L * Math.cos(rad(s.th));
      ray(gD, [{ x: Sx, y: Sy }, O], { c: COL.inc, w: 3.5 });
      T(gD, Sx - 10, Sy + (s.d === 'in' ? -12 : 22), '入射角 ' + s.th + '°', { size: 14, fill: COL.inc, anchor: 'end' });
      var q = '【問題 ' + (idx + 1) + '】' + (s.d === 'in' ? '空気中から' + nm(s) + 'の中へ' : nm(s) + 'の中から空気中へ') + '、入射角 ' + s.th + '° で光が進みます。' + (set === 'tir' ? 'このあと光はどうなるでしょう。' : '光はア・イ・ウのどのコースに進むでしょう。');
      if (set === 'basic') {
        var cs = cands(s);
        cs.forEach(function (cd, i) {
          var e = endPt(s, cd.a), col = '#90A4AE';
          if (wrongSet[i]) col = COL.red; if (solved && cd.ok) col = COL.ref;
          line(gD, O.x, O.y, e.x, e.y, { c: col, w: (solved && cd.ok) ? 4 : 2.2, dash: (solved && cd.ok) ? 'none' : '7 5' });
          var lp = { x: O.x + (L + 24) * Math.sin(rad(cd.a)), y: s.d === 'in' ? O.y + (L + 24) * Math.cos(rad(cd.a)) : O.y - (L + 24) * Math.cos(rad(cd.a)) };
          var g = S('g', { transform: 'translate(' + lp.x + ',' + lp.y + ')', style: 'cursor:pointer' }, gD);
          S('circle', { r: 17, fill: wrongSet[i] ? '#FFCDD2' : (solved && cd.ok ? '#C8E6C9' : '#FFF8E1'), stroke: col === '#90A4AE' ? COL.orange : col, 'stroke-width': 3 }, g);
          S('text', { 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-size': 16, 'font-weight': 'bold', fill: COL.ink, y: 1 }, g, LET[i]);
          g.addEventListener('click', function () { choose(i); });
        });
        LET.forEach(function (l, i) { btn(bar, l + ' のコース', function () { choose(i); }); });
      } else {
        var opts = ['屈折して空気中へ出ていく（一部は反射もする）', 'すべて反射する（全反射）', '空気中には出ず、境目にそって進む'];
        opts.forEach(function (t, i) { var b = btn(bar, LET[i] + '：' + t, function () { choose(i); }); b.style.textAlign = 'left'; if (wrongSet[i]) b.classList.add('dis'); });
        if (solved) {
          if (c.tir) { var Rx = O.x + L * Math.sin(rad(s.th)), Ry = O.y + L * Math.cos(rad(s.th)); ray(gD, [O, { x: Rx, y: Ry }], { c: COL.ref, w: 4 }); T(gD, 470, 60, '全反射！', { size: 26, fill: COL.red }); }
          else { var e2 = endPt(s, c.th2); ray(gD, [O, e2], { c: COL.ray, w: 4 }); var rr = { x: O.x + L * Math.sin(rad(s.th)), y: O.y + L * Math.cos(rad(s.th)) }; ray(gD, [O, rr], { c: COL.ref, w: 2.5, op: 0.4 }); }
        }
      }
      var msg = q + '<br>';
      if (res === 'ok') {
        if (c.tir) msg += '<span class="ok">◎ 正解！</span> 入射角 ' + s.th + '° は限界の角（約' + r0(deg(Math.asin(1 / n))) + '°）をこえているので、<b>全反射</b>します。';
        else if (set === 'tir') msg += '<span class="ok">◎ 正解！</span> 入射角 ' + s.th + '° は限界の角（約' + r0(deg(Math.asin(1 / n))) + '°）より小さいので、全反射せず、屈折角 ' + r0(c.th2) + '° で空気中に出ていきます。';
        else msg += '<span class="ok">◎ 正解！</span> ' + (s.d === 'in' ? '空気→' + nm(s) + 'は<b>法線に近づく</b>' : nm(s) + '→空気は<b>法線から遠ざかる</b>') + '。屈折角 <span class="num">' + r0(c.th2) + '°</span>（入射角 <span class="num">' + s.th + '°</span>）。空気側の角のほうが大きくなります。';
      } else if (res === 'ng') {
        msg += '<span class="ng">× おしい！もう一度考えよう。</span> ' + (set === 'tir' ? 'ヒント：水中から空気へ進むとき、入射角が限界の角（水は約49°、ガラスは約42°）より大きいかどうかで決まります。' : 'ヒント：' + (s.d === 'in' ? '空気から' + nm(s) + 'に入る光は、法線に近づく向きに曲がります。' : nm(s) + 'から空気に出る光は、法線から遠ざかる向きに曲がります。'));
      } else if (res === 'hint') {
        msg += '<span class="ng">💡ヒント：</span>' + (set === 'tir' ? '水中から空気へ進むとき、入射角が限界の角（水は約49°、ガラスは約42°）より大きいと全反射します。いまの入射角 ' + s.th + '° と比べてみよう。' : (s.d === 'in' ? '空気から' + nm(s) + 'に入る光は、法線に<b>近づく</b>向きに曲がります（屈折角＜入射角）。「空気は大きい」。ホースの水が水面で曲がって入るイメージでもOKです。（空気側の角＝入射角のほうが大きい）' : nm(s) + 'から空気に出る光は、法線から<b>遠ざかる</b>向きに曲がります（屈折角＞入射角）。「空気は大きい」。ホースは空気側にあると考えて、空気側の角（屈折角）のほうが大きくなります。'));
      } else msg += '<small>ア・イ・ウ（または下のボタン）をタップして答えよう。</small>';
      f.read.innerHTML = msg;
      scoreEl.textContent = '正解 ' + score + ' / ' + asked + '（最初の答え）';
      nextB.style.display = solved ? '' : 'none';
    }
    build();
  };

  /* =========================================================
     11. 焦点を作図で求める（例題：物体と像から焦点を探す）
     ========================================================= */
  W.lensfind = function (root) {
    var f = frame(root, 900, 380), svg = f.svg;
    var gS = S('g', {}, svg), gD = S('g', {}, svg), gH = S('g', {}, svg);
    var k = 7, LX = 300, AY = 195, HP = 42;
    var SC = [{ a: 30, fl: 10 }, { a: 15, fl: 10 }, { a: 40, fl: 20 }, { a: 6, fl: 10 }, { a: 30, fl: 20 }];
    var idx = 0, Fcm = 4, solved = false, hint = 0;
    line(gS, 15, AY, 885, AY, { c: '#78909C', w: 2 });
    S('path', { d: 'M' + LX + ' 70 Q' + (LX + 26) + ' ' + AY + ' ' + LX + ' 320 Q' + (LX - 26) + ' ' + AY + ' ' + LX + ' 70 Z', fill: 'rgba(129,212,250,0.45)', stroke: '#0288D1', 'stroke-width': 2.5 }, gS);
    T(gS, LX, 62, '凸レンズ', { size: 14, fill: '#0277BD' });
    var hF = mkHandle(gH, 'F', COL.gold, 13);
    var bar = H('div', { class: 'hk-ctrl' }, root); root.insertBefore(bar, f.read);
    btn(bar, '次の問題 ▶', function () { idx = (idx + 1) % SC.length; solved = false; Fcm = 4; hint = 0; render(); });
    btn(bar, '💡 ヒント', function () { hint = Math.min(3, hint + 1); render(); });
    btn(bar, '答えを見る', function () { Fcm = SC[idx].fl; solved = true; render(); });
    function render() {
      clear(gD);
      var s = SC[idx], a = s.a, fl = s.fl, x0 = LX - k * a, T0 = { x: x0, y: AY - HP };
      var b = a * fl / (a - fl), I = { x: LX + k * b, y: AY + (b / a) * HP }, real = b > 0;
      var Pl = { x: LX, y: T0.y }, Fx = LX + k * Fcm, Ft = LX + k * fl;
      var ok = Math.abs(Fcm - fl) < 0.6; if (ok) solved = true; edge(root, 'lf' + idx, ok);
      // 物体と像
      arrowEnd(gD, x0, AY, T0.x, T0.y, '#6D4C41', 6);
      S('circle', { cx: T0.x, cy: T0.y - 8, r: 6, fill: '#FFB300' }, gD);
      T(gD, x0, AY + 26, 'ろうそく', { size: 13, fill: '#6D4C41' });
      if (real) { arrowEnd(gD, I.x, AY, I.x, I.y, COL.orange, 6); T(gD, I.x + 18, I.y + 14, '実像', { size: 14, fill: COL.orange, anchor: 'start' }); }
      else { arrowEnd(gD, I.x, AY, I.x, I.y, '#FFB74D', 5, '5 4', 0.9); T(gD, I.x - 14, I.y - 8, '虚像', { size: 14, fill: '#EF6C00', anchor: 'end' }); }
      // ③ 中心を通る光（像の先端を決める）
      var sl = (AY - T0.y) / (LX - T0.x), xe = 885;
      ray(gD, [T0, { x: LX, y: AY }, { x: Math.min(xe, real ? I.x : 600), y: AY + sl * (Math.min(xe, real ? I.x : 600) - LX) }], { c: '#2E7D32', w: 2, op: 0.55 });
      // ① 軸に平行な光 → あなたのF
      var lineCol = ok ? COL.ref : '#E53935';
      ray(gD, [T0, Pl], { c: '#E53935', w: 2.8 });
      var dx = Fx - Pl.x, dy = AY - Pl.y, tEnd = (xe - Pl.x) / dx;
      ray(gD, [Pl, { x: xe, y: Pl.y + dy * tEnd }], { c: lineCol, w: 2.8, t: 0.3 });
      if (ok && !real) line(gD, Pl.x, Pl.y, I.x, I.y, { c: lineCol, w: 2, dash: '6 5' });
      // ヒントの補助線
      if (hint >= 2 && !solved) {
        var gx = Pl.x - (I.x - Pl.x) * 0, ddx = I.x - Pl.x, ddy = I.y - Pl.y, tt = (AY - Pl.y) / ddy, cx = Pl.x + ddx * tt;
        line(gD, Pl.x, Pl.y, (hint >= 3 || real) ? (real ? I.x : cx) : I.x, (hint >= 3 || real) ? (real ? I.y : AY) : I.y, { c: '#8E24AA', w: 2, dash: '6 5' });
        if (hint >= 3) { S('circle', { cx: cx, cy: AY, r: 9, fill: 'none', stroke: '#8E24AA', 'stroke-width': 3 }, gD); T(gD, cx, AY - 18, 'ここ！', { size: 14, fill: '#8E24AA' }); }
        S('circle', { cx: I.x, cy: I.y, r: 6, fill: '#8E24AA' }, gD);
      }
      // 目盛り
      if (solved) { [-1, 1].forEach(function (sg) { var xx = LX + sg * k * fl; line(gD, xx, AY - 8, xx, AY + 8, { c: '#37474F', w: 2.5 }); T(gD, xx, AY + 26, 'F', { size: 15, fill: '#37474F' }); }); }
      line(gD, Pl.x, Pl.y - 14, Pl.x, Pl.y + 14, { c: '#E53935', w: 1.5, op: 0 });
      hF.move(Fx, AY);
      var d = Math.abs(Fcm - fl), msg = '【問題 ' + (idx + 1) + '】ろうそくと、その' + (real ? '実像' : '虚像') + 'が書かれています。<b>赤い光（軸に平行な光①）</b>が像の先端を通るように、●をドラッグして<b>焦点F</b>の位置を求めよう。<br>';
      msg += '<small>' + (real ? '' : '虚像のときは、レンズを出た光を「うしろにのばした線」が像の先端を通ります。') + '　いまの焦点の位置：レンズから <span class="num">' + r1(Fcm) + 'cm</span></small><br>';
      if (ok) msg += '<span class="ok">◎ 正解！</span> 光①は焦点を通るので、焦点距離は <span class="num">' + fl + 'cm</span> です。（ろうそくまで ' + a + 'cm、像まで ' + r1(Math.abs(b)) + 'cm）';
      else if (d < 2.5) msg += '<span class="ng">おしい！</span> もう少しです。';
      var H3 = ['', '<span class="ng">💡ヒント1：</span>軸に平行な光（赤）は、レンズで曲がって<b>焦点を通ります</b>。つまり、レンズで曲がった赤い光が軸と交わる点が焦点です。', '<span class="ng">💡ヒント2：</span>レンズで曲がった赤い光は<b>像の先端（紫の●）を通ります</b>。レンズの赤い点から像の先端に紫の点線をひきました。この線が軸と交わる所を探そう。', '<span class="ng">💡ヒント3：</span>紫の点線が<b>軸と交わる所（紫の○）</b>が焦点です。そこに●を合わせよう。'];
      if (hint > 0 && !ok) msg += '<br>' + H3[hint];
      f.read.innerHTML = msg;
    }
    drag(svg, hF.g, function (p) { Fcm = clamp(Math.round((p.x - LX) / k * 2) / 2, 2, 30); solved = false; render(); });
    render();
  };

  /* =========================================================
     12. 作図に挑戦（生徒が自分でかく・ヒントつき・成功で花吹雪）
     ========================================================= */
  function edge(root, key, cond) { var k = '__e_' + key; if (cond && !root[k]) { root[k] = 1; celebrate(); } else if (!cond) root[k] = 0; }
  function celebrate() { try { if (window.showConfetti) window.showConfetti(); } catch (e) { } }
  function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
  function ring(g, p, c, r) { return S('circle', { cx: p.x, cy: p.y, r: r || 12, fill: 'none', stroke: c || '#8E24AA', 'stroke-width': 3 }, g); }
  function quest(f, root, rerender, onNext) {
    var st = { step: 0, hint: 0, done: false, steps: [], note: '' };
    var bar = H('div', { class: 'hk-ctrl' }, root); root.insertBefore(bar, f.read);
    st.bar = bar;
    btn(bar, '💡 ヒント', function () { if (st.done) return; var m = st.steps[st.step].hints.length; st.hint = Math.min(m, st.hint + 1); rerender(); });
    btn(bar, '次の問題 ▶', function () { st.step = 0; st.hint = 0; st.done = false; st.note = ''; onNext(); rerender(); });
    st.advance = function () { st.step++; st.hint = 0; st.note = ''; if (st.step >= st.steps.length) { st.done = true; celebrate(); } rerender(); };
    st.html = function (extra) {
      var h = '';
      st.steps.forEach(function (s, i) { if (i < st.step || st.done) h += '<span class="ok">✅ ' + s.done + '</span><br>'; });
      if (!st.done) {
        var s = st.steps[st.step];
        h += '<b>【ステップ ' + (st.step + 1) + '／' + st.steps.length + '】</b>' + s.ins;
        for (var i = 0; i < st.hint; i++) h += '<br><span class="ng">💡ヒント' + (i + 1) + '：</span>' + s.hints[i];
        if (st.hint === 0) h += '<br><small>わからないときは「💡ヒント」を押そう。</small>';
        if (st.note) h += '<br>' + st.note;
      } else h += '<span class="ok">🎉 作図できました！すばらしい！</span>' + (extra || '');
      return h;
    };
    return st;
  }

  /* ---- 像の作図：入射点を求める ---- */
  W.drawimg = function (root) {
    var f = frame(root, 640, 470), svg = f.svg, my = 230;
    var gS = S('g', {}, svg), gD = S('g', {}, svg), gH = S('g', {}, svg);
    S('rect', { x: 0, y: my + 24, width: 640, height: 470 - my - 24, fill: '#F3F6F8' }, gS);
    mirrorH(gS, 50, 590, my);
    T(gS, 320, 458, '↑ 鏡の向こう側（像ができる場所）', { size: 13, fill: '#78909C' });
    T(gS, 75, my + 42, '鏡', { size: 15, fill: '#546E7A' });
    var SC = [{ P: { x: 170, y: 105 }, A: { x: 470, y: 130 } }, { P: { x: 430, y: 85 }, A: { x: 160, y: 150 } }, { P: { x: 250, y: 150 }, A: { x: 520, y: 95 } }, { P: { x: 120, y: 120 }, A: { x: 400, y: 175 } }];
    var idx = 0, sc = SC[0], pos, pen, qx;
    var hI = mkHandle(gH, 'P′', '#fff', 15), hPen = mkHandle(gH, '', '#CE93D8', 12), hQ = mkHandle(gH, '入', '#EF9A9A', 13);
    var st;
    function init() { sc = SC[idx]; pos = { x: sc.P.x + 90, y: my + 55 }; pen = null; qx = 320; }
    function steps() {
      return [
        { ins: '光源Pが鏡にうつった<b>像P′</b>をかこう。●(P′)をドラッグして、像の位置に運びます。', done: '像P′をかいた', hints: ['像は、鏡の向こう側にできます。Pから鏡に垂直な線(点線)をのばしました。', '像は、鏡をはさんでPと<b>対称</b>な位置です。鏡からPまでの距離(赤い印)と、鏡から像までの距離を等しくします。', '紫の○のところに、●(P′)を運ぼう。'] },
        { ins: '次に、像P′と観測点Aを<b>直線で結ぼう</b>。P′から出ている紫の●を、Aまでドラッグしてね。', done: 'P′とAを結んだ', hints: ['線のもう一方の端が、観測点Aです。Aを紫の○で囲みました。', 'P′からAまでまっすぐな線になるように、紫の●をAに合わせよう。'] },
        { ins: '最後に、結んだ線と鏡が交わる点が<b>入射点</b>です。鏡の上の赤い「入」を、その点まで動かそう。', done: '入射点を見つけた', hints: ['P′とAを結んだ線が、鏡の面を横切るところが入射点です。', '紫の○が入射点です。「入」をそこに合わせよう。'] }
      ];
    }
    function render() {
      clear(gD);
      var P = sc.P, A = sc.A, Pi = { x: P.x, y: 2 * my - P.y };
      var dP = my - P.y, dA = my - A.y, Ox = P.x + (A.x - P.x) * dP / (dP + dA);
      var s = st.done ? 3 : st.step, h = st.hint;
      // P, A
      [[P, 'P', COL.gold], [A, 'A', '#90CAF9']].forEach(function (q) { S('circle', { cx: q[0].x, cy: q[0].y, r: 15, fill: q[2], stroke: '#E67838', 'stroke-width': 3 }, gD); T(gD, q[0].x, q[0].y + 1, q[1], { size: 14 }); });
      if (s === 0) {
        if (h >= 1) line(gD, P.x, P.y, Pi.x, Pi.y, { c: '#8E24AA', w: 2, dash: '7 5' });
        if (h >= 2) { var m1 = (P.y + my) / 2, m2 = (Pi.y + my) / 2;[m1, m2].forEach(function (yy) { line(gD, P.x - 7, yy, P.x + 7, yy, { c: '#E53935', w: 3 }); }); }
        if (h >= 3) ring(gD, Pi);
      } else {
        line(gD, P.x, P.y, Pi.x, Pi.y, { c: '#9E9E9E', w: 2, dash: '3 5' });
        S('circle', { cx: Pi.x, cy: Pi.y, r: 15, fill: '#fff', stroke: '#8A8F98', 'stroke-width': 2.5, 'stroke-dasharray': '4 3' }, gD);
        T(gD, Pi.x, Pi.y + 1, 'P′', { size: 13, fill: '#607D8B' });
      }
      if (s === 1) {
        if (h >= 1) ring(gD, A, '#8E24AA', 22);
        if (h >= 2) line(gD, Pi.x, Pi.y, A.x, A.y, { c: '#CE93D8', w: 2, dash: '3 6' });
        var pp = pen || { x: Pi.x + 70, y: Pi.y - 40 };
        line(gD, Pi.x, Pi.y, pp.x, pp.y, { c: COL.purple, w: 2.5, dash: '8 5' });
      }
      if (s >= 2) line(gD, Pi.x, Pi.y, A.x, A.y, { c: COL.purple, w: 2.5, dash: '8 5' });
      if (s === 2) { if (h >= 2) ring(gD, { x: Ox, y: my }); }
      if (s === 3) {
        ray(gD, [P, { x: Ox, y: my }], { c: COL.inc, w: 3.5 }); ray(gD, [{ x: Ox, y: my }, A], { c: COL.ref, w: 3.5 });
        S('circle', { cx: Ox, cy: my, r: 6, fill: COL.red }, gD); T(gD, Ox, my + 40, '入射点', { size: 14, fill: COL.red });
        line(gD, Ox, my, Ox, my - 90, { c: '#78909C', w: 1.5, dash: '5 4' });
      }
      hI.show(s === 0); if (s === 0) hI.move(pos.x, pos.y);
      hPen.show(s === 1); if (s === 1) { var q2 = pen || { x: Pi.x + 70, y: Pi.y - 40 }; hPen.move(q2.x, q2.y); }
      hQ.show(s === 2); if (s === 2) hQ.move(qx, my);
      var cur = s === 0 ? { f: pos, t: Pi } : s === 1 ? { f: pen || { x: Pi.x + 70, y: Pi.y - 40 }, t: A } : s === 2 ? { f: { x: qx, y: my }, t: { x: Ox, y: my } } : null;
      root.__drag = cur;
      var ai = deg(Math.atan2(Math.abs(Ox - P.x), my - P.y)), ar = deg(Math.atan2(Math.abs(Ox - A.x), my - A.y));
      f.read.innerHTML = st.html('　入射角 <span class="num">' + r0(ai) + '°</span> ＝ 反射角 <span class="num">' + r0(ar) + '°</span>');
    }
    init(); st = quest(f, root, render, function () { idx = (idx + 1) % SC.length; init(); }); st.steps = steps();
    drag(svg, hI.g, function (p) { if (st.done || st.step !== 0) return; pos = { x: clamp(p.x, 20, 620), y: clamp(p.y, my + 10, 450) }; if (dist(pos, { x: sc.P.x, y: 2 * my - sc.P.y }) < 14) st.advance(); else render(); });
    drag(svg, hPen.g, function (p) { if (st.done || st.step !== 1) return; pen = { x: clamp(p.x, 10, 630), y: clamp(p.y, 10, 460) }; if (dist(pen, sc.A) < 16) st.advance(); else render(); });
    drag(svg, hQ.g, function (p) { if (st.done || st.step !== 2) return; qx = clamp(p.x, 60, 580); var dP = my - sc.P.y, dA = my - sc.A.y, Ox = sc.P.x + (sc.A.x - sc.P.x) * dP / (dP + dA); if (Math.abs(qx - Ox) < 9) st.advance(); else render(); });
    render();
  };

  /* ---- 2枚の鏡：3つの像と2回反射の作図 ---- */
  W.drawmirrors = function (root) {
    var f = frame(root, 640, 440), svg = f.svg;
    var Cx = 260, Cy = 170, XE = 620, YE = 420;
    var gS = S('g', {}, svg), gD = S('g', {}, svg), gH = S('g', {}, svg);
    S('rect', { x: Cx, y: Cy, width: XE - Cx, height: YE - Cy, fill: '#FFFDF2' }, gS);
    line(gS, Cx, Cy, XE, Cy, { c: COL.mirror, w: 6 }); line(gS, Cx, Cy, Cx, YE, { c: COL.mirror, w: 6 });
    for (var x = Cx + 10; x < XE; x += 16) line(gS, x, Cy, x + 10, Cy - 11, { c: '#90A4AE', w: 2 });
    for (var y = Cy + 10; y < YE; y += 16) line(gS, Cx, y, Cx - 11, y + 10, { c: '#90A4AE', w: 2 });
    T(gS, XE - 20, Cy - 16, '鏡A', { size: 14, fill: '#546E7A' }); T(gS, Cx - 26, YE - 6, '鏡B', { size: 14, fill: '#546E7A' });
    T(gS, 560, 436, '（真上から見た図）', { size: 12, fill: '#90A4AE' });
    var SC = [{ P: { x: 380, y: 235 } }, { P: { x: 360, y: 260 } }, { P: { x: 420, y: 250 } }, { P: { x: 340, y: 225 } }];
    var E = { x: 520, y: 365 }, idx = 0, P = SC[0].P, pos, st, placed;
    var hM = mkHandle(gH, '', '#E1BEE7', 15);
    var NM = ['①', '②', '③'];
    function rp(p, m) { return m === 'A' ? { x: p.x, y: 2 * Cy - p.y } : { x: 2 * Cx - p.x, y: p.y }; }
    function target(i) { var I1 = rp(P, 'A'), I2 = rp(P, 'B'); return i === 0 ? I1 : i === 1 ? I2 : rp(I1, 'B'); }
    function crossM(a, b, m) {
      var t;
      if (m === 'A') { if ((a.y - Cy) * (b.y - Cy) > 0 || b.y === a.y) return null; t = (Cy - a.y) / (b.y - a.y); var x = a.x + t * (b.x - a.x); if (x < Cx || x > XE) return null; return { x: x, y: Cy }; }
      if ((a.x - Cx) * (b.x - Cx) > 0 || b.x === a.x) return null; t = (Cx - a.x) / (b.x - a.x); var y = a.y + t * (b.y - a.y); if (y < Cy || y > YE) return null; return { x: Cx, y: y };
    }
    function dblPath() {
      var I = target(2), order = ['A', 'B'];
      for (var i = 0; i < 2; i++) { var first = order[i], second = order[1 - i]; var h1 = crossM(E, I, first); if (!h1) continue; var I2 = rp(I, first); var h2 = crossM(h1, I2, second); if (!h2) continue; return [E, h1, h2, P]; }
      return null;
    }
    function init() { P = SC[idx].P; pos = { x: P.x + 60, y: P.y + 70 }; placed = []; }
    function steps() {
      return [
        { ins: 'まず、<b>鏡A</b>(上の横の鏡)にうつる像<b>①</b>をかこう。紫の●を、像①の位置まで運びます。', done: '像①(鏡Aの像)をかいた', hints: ['像は、鏡をはさんでFと対称な位置です。Fから鏡Aに垂直な線(点線)をひきました。', '鏡AからFまでの距離(赤い印)と、鏡Aから像までの距離を等しくします。', '紫の○に●を運ぼう。'] },
        { ins: '次に、<b>鏡B</b>(左の縦の鏡)にうつる像<b>②</b>をかこう。', done: '像②(鏡Bの像)をかいた', hints: ['鏡Bは縦の鏡です。Fから鏡Bに垂直(横向き)な線をひきました。', '鏡BからFまでの距離と、鏡Bから像までの距離を等しくします。', '紫の○に●を運ぼう。'] },
        { ins: '最後に、2回反射してできる<b>真ん中の像③</b>をかこう。', done: '像③(2回反射の像)をかいた', hints: ['像③は、像①をさらに<b>鏡Bの延長線</b>について対称にうつした位置です(灰色の点線は鏡の延長線)。', '①から鏡Bの延長線に垂直な線(横向き)をひき、延長線の向こう側に、同じ距離だけ進んだところです。', '紫の○に●を運ぼう。'] }
      ];
    }
    function glyph(I, tf) { var gg = S('g', { transform: tf }, gD); S('text', { x: P.x, y: P.y, 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-size': 30, 'font-weight': 'bold', fill: '#455A64', 'font-family': 'Arial, sans-serif' }, gg, 'F'); }
    var TF = ['matrix(1,0,0,-1,0,' + (2 * Cy) + ')', 'matrix(-1,0,0,1,' + (2 * Cx) + ',0)', 'matrix(-1,0,0,-1,' + (2 * Cx) + ',' + (2 * Cy) + ')'];
    function render() {
      clear(gD);
      var s = st.done ? 3 : st.step, h = st.hint;
      S('circle', { cx: P.x, cy: P.y, r: 17, fill: COL.gold, stroke: '#E67838', 'stroke-width': 3 }, gD); T(gD, P.x, P.y + 1, 'F', { size: 14 });
      S('circle', { cx: E.x, cy: E.y, r: 14, fill: '#90CAF9', stroke: '#E67838', 'stroke-width': 3 }, gD); T(gD, E.x, E.y + 1, '目', { size: 13 });
      for (var i = 0; i < Math.min(s, 3); i++) { var I = target(i); glyph(I, TF[i]); T(gD, I.x, I.y - 24, NM[i], { size: 14, fill: COL.purple }); }
      if (s < 3) {
        var T0 = target(s), src = s === 2 ? target(0) : P;
        if (s === 2 && h >= 1) { line(gD, 60, Cy, Cx, Cy, { c: '#9E9E9E', w: 2, dash: '3 5' }); line(gD, Cx, 30, Cx, Cy, { c: '#9E9E9E', w: 2, dash: '3 5' }); T(gD, Cx + 8, 46, '鏡Bの延長', { size: 12, fill: '#757575', anchor: 'start' }); }
        if (h >= 1) { if (s === 0) line(gD, P.x, P.y, T0.x, T0.y, { c: '#8E24AA', w: 2, dash: '7 5' }); if (s === 1) line(gD, P.x, P.y, T0.x, T0.y, { c: '#8E24AA', w: 2, dash: '7 5' }); if (s === 2) line(gD, src.x, src.y, T0.x, T0.y, { c: '#8E24AA', w: 2, dash: '7 5' }); }
        if (h >= 2) {
          var mid1 = { x: (src.x + (s === 1 || s === 2 ? Cx : src.x)) / 2, y: (src.y + (s === 0 ? Cy : src.y)) / 2 }, mid2 = { x: (T0.x + (s === 1 || s === 2 ? Cx : T0.x)) / 2, y: (T0.y + (s === 0 ? Cy : T0.y)) / 2 };
          [mid1, mid2].forEach(function (m) { if (s === 0) line(gD, m.x - 7, m.y, m.x + 7, m.y, { c: '#E53935', w: 3 }); else line(gD, m.x, m.y - 7, m.x, m.y + 7, { c: '#E53935', w: 3 }); });
        }
        if (h >= 3) ring(gD, T0, '#8E24AA', 17);
        hM.show(true); hM.move(pos.x, pos.y);
        root.__drag = { f: pos, t: T0 };
      } else {
        hM.show(false); root.__drag = null;
        var pa = dblPath();
        if (pa) ray(gD, pa.slice().reverse(), { c: COL.ray, w: 3.2 });
        for (var j = 0; j < 3; j++) { var I2 = target(j); line(gD, E.x, E.y, I2.x, I2.y, { c: COL.virt, w: 1.5, dash: '6 5', op: 0.7 }); }
      }
      f.read.innerHTML = st.html('　3つの像①②③ができました。①②は1回反射、③は2回反射の像です。');
    }
    init(); st = quest(f, root, render, function () { idx = (idx + 1) % SC.length; init(); }); st.steps = steps();
    drag(svg, hM.g, function (p) { if (st.done) return; pos = { x: clamp(p.x, 20, 630), y: clamp(p.y, 20, 430) }; if (dist(pos, target(st.step)) < 15) { pos = { x: P.x + 60, y: P.y + 70 }; st.advance(); } else render(); });
    render();
  };

  /* ---- 屈折：向きを選び、屈折光をかく／ガラス板の光をかく ---- */
  W.drawrefr = function (root) {
    var f = frame(root, 640, 380), svg = f.svg;
    var gS = S('g', {}, svg), gD = S('g', {}, svg), gH = S('g', {}, svg);
    var SC = [{ k: 's', m: 'water', d: 'in', th: 40 }, { k: 's', m: 'glass', d: 'out', th: 25 }, { k: 'g', th: 40 }, { k: 's', m: 'glass', d: 'in', th: 55 }, { k: 's', m: 'water', d: 'out', th: 30 }, { k: 'g', th: 55 }];
    var idx = 0, sc = SC[0], st, ang = null, ang2 = null, ch = null;
    var hR = mkHandle(gH, '', '#FFE082', 13);
    var O = { x: 320, y: 180 }, L = 160, y1 = 130, y2 = 250, O1 = { x: 290, y: 130 }, LG = 120;
    var cbar = H('div', { class: 'hk-ctrl' }, root); root.insertBefore(cbar, f.read);
    var bNear = btn(cbar, '法線に近づく', function () { pick('near'); }), bFar = btn(cbar, '法線から遠ざかる', function () { pick('far'); });
    function nOf() { return sc.m === 'water' ? 1.33 : 1.5; }
    function nm() { return sc.m === 'water' ? '水' : 'ガラス'; }
    function t2() { var n = nOf(), n1 = sc.d === 'in' ? 1 : n, n2 = sc.d === 'in' ? n : 1; return deg(Math.asin(n1 * Math.sin(rad(sc.th)) / n2)); }
    function bG() { return deg(Math.asin(Math.sin(rad(sc.th)) / 1.5)); }
    function pick(v) {
      if (st.done || sc.k !== 's' || st.step !== 0) return;
      var right = sc.d === 'in' ? 'near' : 'far';
      if (v === right) { ch = v; st.advance(); }
      else { st.note = '<span class="ng">× もう一度考えよう。</span>' + (sc.d === 'in' ? '空気から' + nm() + 'に入る光です。' : nm() + 'から空気に出る光です。'); render(); }
    }
    function init() { sc = SC[idx]; ang = null; ang2 = null; ch = null; st.steps = steps(); }
    function steps() {
      if (sc.k === 's') {
        var tr = r0(t2()), sm = sc.d === 'in';
        return [
          { ins: (sm ? '空気中から' + nm() + 'の中へ' : nm() + 'の中から空気中へ') + '、入射角 ' + sc.th + '° で光が進みます。屈折した光は、法線に<b>近づく</b>?それとも<b>遠ざかる</b>?下のボタンで答えよう。', done: '曲がる向きがわかった(' + (sm ? '法線に近づく' : '法線から遠ざかる') + ')', hints: ['光が進む向きに注目しよう。' + (sm ? '空気→' + nm() : nm() + '→空気') + 'です。', '「空気側の角のほうが大きい」と覚えよう。' + (sm ? '入射角が空気側なので、屈折角はそれより小さい。' : '屈折角が空気側なので、入射角より大きい。')] },
          { ins: '屈折した光を作図しよう。黄色い●をドラッグして、屈折光の向きを決めます。', done: '屈折光をかいた', hints: ['入射光がそのまま直進した場合を、灰色の点線でかきました。', '屈折光は、点線より法線に' + (sm ? '近い' : '遠い') + '側を通ります。屈折角は入射角' + sc.th + '°より' + (sm ? '小さく' : '大きく') + 'なります。', '紫の○のあたり(屈折角 約' + tr + '°)に●を運ぼう。'] }
        ];
      }
      return [
        { ins: '空気から入った光は、ガラス板の中でどう進む?黄色い●をドラッグして、<b>ガラスの中の光</b>をかこう。', done: 'ガラスの中の光をかいた', hints: ['入射光がそのまま直進した場合を、灰色の点線でかきました。', '空気→ガラスなので、法線に<b>近づく</b>向きに曲がります(屈折角＜入射角)。点線より法線側を通ります。', '紫の○のあたり(屈折角 約' + r0(bG()) + '°)に●を運ぼう。'] },
        { ins: '次に、ガラス板から<b>出ていく光</b>をかこう。黄色い●をドラッグしてね。', done: 'ガラス板から出る光をかいた', hints: ['ガラスから空気に出るので、法線から<b>遠ざかる</b>向きに曲がります。', '入る光と出る光は<b>平行</b>になります。入ってきた光(青)と同じ向きに合わせよう。', '紫の○のあたりに●を運ぼう。(屈折角＝最初の入射角 ' + sc.th + '°)'] }
      ];
    }
    function render() {
      clear(gD); clear(gS);
      var s = st.done ? 99 : st.step, h = st.hint, tgt = null, from = null;
      cbar.style.display = (sc.k === 's' && s === 0) ? '' : 'none';
      if (sc.k === 's') {
        var med = sc.m === 'water' ? '#D4EBFB' : '#DCEFE4', sm = sc.d === 'in', T2 = t2();
        S('rect', { x: 0, y: O.y, width: 640, height: 200, fill: med }, gS);
        line(gS, 0, O.y, 640, O.y, { c: COL.mirror, w: 3 }); line(gS, O.x, O.y - L - 15, O.x, O.y + L + 15, { c: '#78909C', w: 2, dash: '6 5' });
        T(gS, 45, 30, '空気', { size: 16, fill: '#78909C' }); T(gS, 55, 365, nm(), { size: 16, fill: sc.m === 'water' ? '#1976D2' : '#2E7D32' }); T(gS, O.x + 8, 24, '法線', { size: 13, fill: '#546E7A', anchor: 'start' });
        var Sx = O.x - L * Math.sin(rad(sc.th)), Sy = sm ? O.y - L * Math.cos(rad(sc.th)) : O.y + L * Math.cos(rad(sc.th));
        ray(gD, [{ x: Sx, y: Sy }, O], { c: COL.inc, w: 3.5 });
        T(gD, Sx - 10, Sy + (sm ? -12 : 22), '入射角 ' + sc.th + '°', { size: 14, fill: COL.inc, anchor: 'end' });
        var sg = sm ? 1 : -1, ep = function (a) { return { x: O.x + L * Math.sin(rad(a)), y: O.y + sg * L * Math.cos(rad(a)) }; };
        if (s === 1) {
          if (h >= 1) line(gD, O.x, O.y, ep(sc.th).x, ep(sc.th).y, { c: '#9E9E9E', w: 2, dash: '7 5' });
          if (h >= 3) ring(gD, ep(T2), '#8E24AA', 16);
          var a0 = ang == null ? sc.th : ang, e0 = ep(a0);
          ray(gD, [O, e0], { c: COL.ray, w: 3.5, op: 0.8 });
          arc(gD, O.x, O.y, 62, 0, a0, sm ? 'down' : 'up', COL.ray, 3); T(gD, O.x + 90, O.y + sg * 40, 'いまの屈折角 ' + r0(a0) + '°', { size: 13, fill: COL.ray, anchor: 'start' });
          hR.show(true); hR.move(e0.x, e0.y); tgt = ep(T2); from = e0;
        } else if (s === 99) {
          var e1 = ep(T2); ray(gD, [O, e1], { c: COL.ray, w: 4 }); arc(gD, O.x, O.y, 62, 0, T2, sm ? 'down' : 'up', COL.ray, 3);
          T(gD, e1.x, e1.y + sg * 16, '屈折光 屈折角 約' + r0(T2) + '°', { size: 13, fill: COL.ray }); hR.show(false);
        } else hR.show(false);
        root.__drag = tgt ? { f: from, t: tgt } : null;
        f.read.innerHTML = st.html('　' + (sm ? '空気→' + nm() : nm() + '→空気') + '：入射角 <span class="num">' + sc.th + '°</span> → 屈折角 <span class="num">' + r0(T2) + '°</span>（空気側の角のほうが大きい）');
        return;
      }
      // ガラス板
      var a = sc.th, b = bG(), O2 = { x: O1.x + LG * Math.tan(rad(b)) * (120 / LG) , y: y2 };
      O2 = { x: O1.x + (y2 - y1) * Math.tan(rad(b)), y: y2 };
      S('rect', { x: 110, y: y1, width: 500, height: y2 - y1, fill: '#DCEFE4', stroke: '#7FA98E', 'stroke-width': 2 }, gS);
      T(gS, 160, y1 + 24, 'ガラス板', { size: 15, fill: '#2E7D32' }); T(gS, 60, 60, '空気', { size: 15, fill: '#78909C' }); T(gS, 60, 330, '空気', { size: 15, fill: '#78909C' });
      line(gS, O1.x, y1 - 70, O1.x, y1 + 70, { c: '#78909C', w: 1.5, dash: '6 5' });
      var Sx2 = O1.x - 120 * Math.sin(rad(a)), Sy2 = y1 - 120 * Math.cos(rad(a));
      ray(gD, [{ x: Sx2, y: Sy2 }, O1], { c: COL.inc, w: 3.5 }); T(gD, Sx2 - 10, Sy2 + 4, '入射角 ' + a + '°', { size: 13, fill: COL.inc, anchor: 'end' });
      var dir = function (O, an, Ln) { return { x: O.x + Ln * Math.sin(rad(an)), y: O.y + Ln * Math.cos(rad(an)) }; };
      if (s === 0) {
        if (h >= 1) { var d0 = dir(O1, a, 100); line(gD, O1.x, O1.y, d0.x, d0.y, { c: '#9E9E9E', w: 2, dash: '7 5' }); }
        if (h >= 3) ring(gD, dir(O1, b, 100), '#8E24AA', 16);
        var a1 = ang == null ? a : ang, e1b = dir(O1, a1, 100);
        ray(gD, [O1, e1b], { c: COL.ray, w: 3.5, op: 0.85 }); T(gD, e1b.x + 14, e1b.y, 'いまの角 ' + r0(a1) + '°', { size: 13, fill: COL.ray, anchor: 'start' });
        hR.show(true); hR.move(e1b.x, e1b.y); tgt = dir(O1, b, 100); from = e1b;
      } else {
        ray(gD, [O1, O2], { c: COL.ray, w: 3.5 }); line(gD, O2.x, O2.y - 55, O2.x, O2.y + 70, { c: '#78909C', w: 1.5, dash: '6 5' });
        if (s === 1) {
          if (h >= 2) { var dd = dir(O2, a, 110); line(gD, O2.x, O2.y, dd.x, dd.y, { c: '#CE93D8', w: 2, dash: '4 6' }); }
          if (h >= 3) ring(gD, dir(O2, a, 100), '#8E24AA', 16);
          var a2 = ang2 == null ? b : ang2, e2 = dir(O2, a2, 100);
          ray(gD, [O2, e2], { c: COL.ray, w: 3.5, op: 0.85 }); T(gD, e2.x + 14, e2.y, 'いまの角 ' + r0(a2) + '°', { size: 13, fill: COL.ray, anchor: 'start' });
          hR.show(true); hR.move(e2.x, e2.y); tgt = dir(O2, a, 100); from = e2;
        } else {
          var ee = dir(O2, a, 110); ray(gD, [O2, ee], { c: COL.ray, w: 4 }); var dd2 = dir(O1, a, 200); line(gD, O1.x, O1.y, dd2.x, dd2.y, { c: '#9E9E9E', w: 2, dash: '6 6' });
          T(gD, O1.x + 40, y1 - 20, 'a', { size: 15, fill: COL.inc }); T(gD, O2.x + 40, y2 + 52, 'd', { size: 15, fill: COL.ray }); hR.show(false);
        }
      }
      root.__drag = tgt ? { f: from, t: tgt } : null;
      f.read.innerHTML = st.html('　入射角 a ＝ ' + a + '°、ガラスの中の角 b ＝ 約' + r0(b) + '°。出ていく角 d ＝ a。入る光と出る光は<b>平行</b>になります。');
    }
    st = quest(f, root, render, function () { idx = (idx + 1) % SC.length; init(); }); init();
    drag(svg, hR.g, function (p) {
      if (st.done) return;
      if (sc.k === 's') {
        if (st.step !== 1) return;
        var sm = sc.d === 'in', vx = Math.max(p.x - O.x, 0.5), vy = Math.max(sm ? p.y - O.y : O.y - p.y, 1);
        ang = clamp(deg(Math.atan2(vx, vy)), 0, 88);
        if (Math.abs(ang - t2()) < 3.5) { ang = t2(); st.advance(); } else render();
      } else {
        if (st.step === 0) { var vx0 = Math.max(p.x - O1.x, 0.5), vy0 = Math.max(p.y - O1.y, 1); ang = clamp(deg(Math.atan2(vx0, vy0)), 0, 88); if (Math.abs(ang - bG()) < 3.5) { ang = bG(); st.advance(); } else render(); }
        else if (st.step === 1) { var O2c = { x: O1.x + (y2 - y1) * Math.tan(rad(bG())), y: y2 }, vx1 = Math.max(p.x - O2c.x, 0.5), vy1 = Math.max(p.y - O2c.y, 1); ang2 = clamp(deg(Math.atan2(vx1, vy1)), 0, 88); if (Math.abs(ang2 - sc.th) < 3.5) { ang2 = sc.th; st.advance(); } else render(); }
      }
    });
    st.steps = steps(); render();
  };

  /* ---- おわんのコイン：屈折点と見える位置をかく ---- */
  W.drawbowl = function (root) {
    var f = frame(root, 640, 400), svg = f.svg;
    var gS = S('g', {}, svg), gD = S('g', {}, svg), gH = S('g', {}, svg);
    var WL = 160, WR = 480, RIM = 140, BOT = 330, C = { x: 340, y: BOT - 6 }, ys = 140, n = 1.33;
    var SC = [{ x: 90, y: 60 }, { x: 100, y: 100 }, { x: 130, y: 40 }, { x: 110, y: 85 }];
    var idx = 0, E = SC[0], st, S0p, mk;
    var hS = mkHandle(gH, '', '#FFE082', 13), hM = mkHandle(gH, '', '#E1BEE7', 14);
    S('path', { d: 'M138 ' + RIM + ' H160 V' + BOT + ' H480 V' + RIM + ' H502 V352 Q502 358 496 358 H144 Q138 358 138 352 Z', fill: '#B0BEC5', stroke: '#78909C', 'stroke-width': 2 }, gS);
    S('rect', { x: WL, y: ys, width: WR - WL, height: BOT - ys, fill: 'rgba(100,181,246,0.42)' }, gS);
    line(gS, WL, ys, WR, ys, { c: '#1E88E5', w: 2.5 }); T(gS, WR - 10, ys - 6, '水面', { size: 13, fill: '#1565C0', anchor: 'end' });
    S('ellipse', { cx: C.x, cy: C.y, rx: 24, ry: 6, fill: '#FFCA28', stroke: '#F57F17', 'stroke-width': 2 }, gS); T(gS, C.x, C.y + 26, '10円玉（本当の位置）', { size: 12, fill: '#8D6E63' });
    function solve(cx, d, xe, hy) {
      var lo = Math.min(cx, xe), hi = Math.max(cx, xe);
      function fn(x) { return n * (x - cx) / Math.hypot(x - cx, d) - (xe - x) / Math.hypot(xe - x, hy); }
      var flo = fn(lo);
      for (var i = 0; i < 60; i++) { var m = (lo + hi) / 2, fm = fn(m); if ((fm < 0) === (flo < 0)) { lo = m; flo = fm; } else { hi = m; } }
      return (lo + hi) / 2;
    }
    function xs() { return solve(C.x, C.y - ys, E.x, ys - E.y); }
    function appar() { var x = xs(), m = (ys - E.y) / (x - E.x); return { x: C.x, y: ys + m * (C.x - x) }; }
    function init() { E = SC[idx]; S0p = { x: 250, y: ys }; mk = { x: C.x + 60, y: C.y - 60 }; }
    function steps() {
      return [
        { ins: 'おわんに水を満たすと、10円玉が目(●)に見えました。コインから出た光は、水面のどこで折れ曲がって目に届く?黄色い●を水面の上でドラッグして、<b>光が水面から出る点</b>を決めよう。', done: '光が水面で屈折する点を決めた', hints: ['光は「コイン → 水面の1点 → 目」の順に進みます。点線で、コインと目から水面に向かう線をかきました。', '水から空気に出るとき、光は法線から<b>遠ざかる</b>向きに曲がります。水中の角より、空気中の角のほうが大きくなる点を探そう。', '紫の○のあたりに●を運ぼう。'] },
        { ins: '目に届いた光は、まっすぐ進んできたように見えます。<b>コインが見える位置</b>は、光をうしろにのばした線のどこ?紫の●を運ぼう。', done: 'コインが見える位置をかいた', hints: ['目に届いた光を、水中へまっすぐのばした線(紫の点線)をかきました。', 'コインのまっすぐ上あたりで、この点線がある場所が見える位置です。実際より<b>浅く</b>なります。', '紫の○のところに●を運ぼう。'] }
      ];
    }
    function render() {
      clear(gD);
      var s = st.done ? 3 : st.step, h = st.hint, X = xs(), S0 = { x: X, y: ys }, ap = appar();
      S('circle', { cx: E.x, cy: E.y, r: 15, fill: '#90CAF9', stroke: '#E67838', 'stroke-width': 3 }, gD); T(gD, E.x, E.y + 1, '目', { size: 13 });
      if (s === 0) {
        if (h >= 1) { line(gD, C.x, C.y, S0p.x, S0p.y, { c: '#BDBDBD', w: 2, dash: '5 5' }); line(gD, S0p.x, S0p.y, E.x, E.y, { c: '#BDBDBD', w: 2, dash: '5 5' }); }
        if (h >= 2) line(gD, S0p.x, ys - 70, S0p.x, ys + 70, { c: '#8E24AA', w: 2, dash: '6 5' });
        if (h >= 3) ring(gD, S0, '#8E24AA', 16);
        hS.show(true); hS.move(S0p.x, ys); root.__drag = { f: { x: S0p.x, y: ys }, t: S0 }; hM.show(false);
      } else {
        ray(gD, [C, S0, E], { c: COL.ray, w: 3.2 }); S('circle', { cx: S0.x, cy: S0.y, r: 6, fill: COL.red }, gD); hS.show(false);
        line(gD, S0.x, ys - 70, S0.x, ys + 70, { c: '#78909C', w: 1.5, dash: '6 5' });
        if (s === 1) {
          if (h >= 1) line(gD, S0.x, S0.y, ap.x, ap.y + 0, { c: '#8E24AA', w: 2.5, dash: '8 5' });
          if (h >= 3) ring(gD, ap, '#8E24AA', 16);
          hM.show(true); hM.move(mk.x, mk.y); root.__drag = { f: mk, t: ap };
        } else {
          hM.show(false); S('ellipse', { cx: ap.x, cy: ap.y, rx: 24, ry: 6, fill: 'rgba(255,202,40,0.35)', stroke: '#F57F17', 'stroke-width': 2, 'stroke-dasharray': '4 3' }, gD);
          line(gD, S0.x, S0.y, ap.x, ap.y, { c: COL.virt, w: 2, dash: '6 5' }); T(gD, ap.x, ap.y - 14, '見える位置（浮き上がる）', { size: 12, fill: '#E65100' }); root.__drag = null;
        }
      }
      f.read.innerHTML = st.html('　水面で光が屈折するので、10円玉は<b>実際より浅い</b>位置に見えます。');
    }
    st = quest(f, root, render, function () { idx = (idx + 1) % SC.length; init(); }); init(); st.steps = steps();
    drag(svg, hS.g, function (p) { if (st.done || st.step !== 0) return; S0p = { x: clamp(p.x, WL + 5, WR - 5), y: ys }; if (Math.abs(S0p.x - xs()) < 10) { S0p = { x: xs(), y: ys }; st.advance(); } else render(); });
    drag(svg, hM.g, function (p) { if (st.done || st.step !== 1) return; mk = { x: clamp(p.x, WL + 5, WR - 5), y: clamp(p.y, ys + 5, BOT) }; if (dist(mk, appar()) < 15) { st.advance(); } else render(); });
    render();
  };

  /* ---- 凸レンズ：3本の光線と像の作図 ---- */
  W.drawlens = function (root) {
    var f = frame(root, 900, 380), svg = f.svg;
    var gS = S('g', {}, svg), gD = S('g', {}, svg), gH = S('g', {}, svg);
    var k = 7, LX = 300, AY = 195, HP = 42, fl = 10;
    var SC = [{ a: 30 }, { a: 15 }, { a: 6 }, { a: 25 }];
    var idx = 0, a = 30, st, p1, p3, pm;
    line(gS, 15, AY, 885, AY, { c: '#78909C', w: 2 });
    S('path', { d: 'M' + LX + ' 70 Q' + (LX + 26) + ' ' + AY + ' ' + LX + ' 320 Q' + (LX - 26) + ' ' + AY + ' ' + LX + ' 70 Z', fill: 'rgba(129,212,250,0.45)', stroke: '#0288D1', 'stroke-width': 2.5 }, gS);
    T(gS, LX, 62, '凸レンズ', { size: 14, fill: '#0277BD' });
    [[-2, '2F'], [-1, 'F'], [1, 'F'], [2, '2F']].forEach(function (q) { var x = LX + q[0] * fl * k; line(gS, x, AY - 7, x, AY + 7, { c: '#37474F', w: 2.5 }); T(gS, x, AY + 26, q[1], { size: 15, fill: '#37474F' }); });
    var h1 = mkHandle(gH, '①', '#FFCDD2', 13), h3 = mkHandle(gH, '③', '#C8E6C9', 13), hM = mkHandle(gH, '像', '#E1BEE7', 14);
    var CR = ['#E53935', '#1E88E5', '#2E7D32'];
    function geom() { var T0 = { x: LX - k * a, y: AY - HP }, Pl = { x: LX, y: T0.y }, F = { x: LX + k * fl, y: AY }, b = a * fl / (a - fl), I = { x: LX + k * b, y: AY + (b / a) * HP }; return { T0: T0, Pl: Pl, F: F, b: b, I: I, real: b > 0 }; }
    function init() { a = SC[idx].a; var g = geom(); p1 = { x: LX + 160, y: g.T0.y }; p3 = { x: LX + 160, y: g.T0.y + 30 }; pm = { x: LX + 220, y: AY + 70 }; }
    function steps() {
      return [
        { ins: 'ろうそくの先端から出る<b>①軸に平行な光</b>を作図しよう。レンズで曲がったあとの光の向きを、赤い●①をドラッグして決めます。', done: '光①(軸に平行な光)をかいた', hints: ['軸に平行な光は、レンズで曲がって<b>焦点</b>を通ります。焦点Fを紫の○で囲みました。', 'レンズの上の点(赤い線の折れ曲がる所)から焦点Fまで、直線をひこう。紫の点線が道すじです。', '●①を、紫の点線の上にのせよう。'] },
        { ins: '次に、<b>③レンズの中心を通る光</b>を作図しよう。緑の●③をドラッグして、レンズの中心を通ったあとの光の向きを決めます。', done: '光③(中心を通る光)をかいた', hints: ['レンズの中心を通る光は、曲がらずにそのまま<b>直進</b>します。', 'ろうそくの先端とレンズの中心を結んだ直線を、そのままのばした緑の点線をかきました。', '●③を、緑の点線の上にのせよう。'] },
        { ins: '最後に、2本の光が<b>交わる点</b>(または、光をうしろにのばして交わる点)が像の先端です。紫の●を、その点まで運ぼう。', done: '像の先端を見つけた', hints: ['2本の光(赤と緑)が交わる所に、像の先端ができます。', '光が交わらずに広がっていくときは、光を<b>うしろ(左)</b>にのばして交わる点が、虚像の先端です。', '紫の○に●を運ぼう。'] }
      ];
    }
    function render() {
      clear(gD);
      var g = geom(), s = st.done ? 3 : st.step, h = st.hint, xe = 885;
      // 物体
      arrowEnd(gD, g.T0.x, AY, g.T0.x, g.T0.y, '#6D4C41', 6); S('circle', { cx: g.T0.x, cy: g.T0.y - 8, r: 6, fill: '#FFB300' }, gD); T(gD, g.T0.x, AY + 26, 'ろうそく', { size: 13, fill: '#6D4C41' });
      ray(gD, [g.T0, g.Pl], { c: CR[0], w: 2.6 }); ray(gD, [g.T0, { x: LX, y: AY }], { c: CR[2], w: 2.6 });
      var dir1 = function (p) { var dx = Math.max(p.x - g.Pl.x, 5), dy = p.y - g.Pl.y, t = (xe - g.Pl.x) / dx; return { x: xe, y: g.Pl.y + dy * t }; };
      var dir3 = function (p) { var dx = Math.max(p.x - LX, 5), dy = p.y - AY, t = (xe - LX) / dx; return { x: xe, y: AY + dy * t }; };
      var sl3 = (AY - g.T0.y) / (LX - g.T0.x), end3 = { x: xe, y: AY + sl3 * (xe - LX) }, end1 = { x: xe, y: g.Pl.y + (AY - g.Pl.y) * (xe - g.Pl.x) / (g.F.x - g.Pl.x) };
      if (s === 0) {
        if (h >= 1) ring(gD, g.F, '#8E24AA', 16);
        if (h >= 2) line(gD, g.Pl.x, g.Pl.y, end1.x, end1.y, { c: '#8E24AA', w: 2, dash: '7 5' });
        ray(gD, [g.Pl, dir1(p1)], { c: CR[0], w: 2.6, op: 0.85 }); h1.show(true); h1.move(p1.x, p1.y); h3.show(false); hM.show(false);
        root.__drag = { f: p1, t: { x: g.F.x, y: AY } };
      } else {
        ray(gD, [g.Pl, end1], { c: CR[0], w: 2.6 });
        if (s === 1) {
          if (h >= 2) line(gD, LX, AY, end3.x, end3.y, { c: '#2E7D32', w: 2, dash: '7 5' });
          ray(gD, [{ x: LX, y: AY }, dir3(p3)], { c: CR[2], w: 2.6, op: 0.85 }); h3.show(true); h3.move(p3.x, p3.y); h1.show(false); hM.show(false);
          var tx = Math.min(300, 120 / Math.max(Math.abs(sl3), 0.01)), tt = { x: LX + tx, y: AY + sl3 * tx };
          root.__drag = { f: p3, t: tt };
        } else {
          ray(gD, [{ x: LX, y: AY }, end3], { c: CR[2], w: 2.6 }); h1.show(false); h3.show(false);
          if (!g.real) { line(gD, g.Pl.x, g.Pl.y, g.I.x, g.I.y, { c: CR[0], w: 2, dash: '6 5', op: 0.8 }); line(gD, LX, AY, g.I.x, g.I.y, { c: CR[2], w: 2, dash: '6 5', op: 0.8 }); }
          if (s === 2) {
            if (h >= 1) ring(gD, g.I, '#8E24AA', 22);
            if (h >= 3) ring(gD, g.I, '#8E24AA', 16);
            hM.show(true); hM.move(pm.x, pm.y); root.__drag = { f: pm, t: g.I };
          } else {
            hM.show(false);
            if (g.real) { line(gD, g.I.x, AY - 100, g.I.x, AY + 100, { c: '#9E9E9E', w: 4, op: 0.5 }); arrowEnd(gD, g.I.x, AY, g.I.x, g.I.y, COL.orange, 6); T(gD, g.I.x + 20, g.I.y + 14, '実像', { size: 14, fill: COL.orange, anchor: 'start' }); }
            else { arrowEnd(gD, g.I.x, AY, g.I.x, g.I.y, '#FFB74D', 5, '5 4', 0.9); T(gD, g.I.x - 16, g.I.y - 8, '虚像', { size: 14, fill: '#EF6C00', anchor: 'end' }); }
            root.__drag = null;
          }
        }
      }
      var rel = a > 2 * fl ? '2Fより外側' : (a === 2 * fl ? 'ちょうど2F' : (a > fl ? 'Fと2Fの間' : 'Fの内側'));
      f.read.innerHTML = st.html('　ろうそくは<b>' + rel + '</b>(レンズから' + a + 'cm、焦点距離 ' + fl + 'cm) → ' + (g.real ? '物体の<span class="num">' + r1(Math.abs(g.b / a)) + '倍</span>の倒立実像' : '物体の<span class="num">' + r1(Math.abs(g.b / a)) + '倍</span>の正立虚像'));
    }
    st = quest(f, root, render, function () { idx = (idx + 1) % SC.length; init(); }); init(); st.steps = steps();
    drag(svg, h1.g, function (p) {
      if (st.done || st.step !== 0) return; var g = geom(); p1 = { x: clamp(p.x, LX + 20, 880), y: clamp(p.y, 30, 360) };
      var a1 = Math.atan2(p1.y - g.Pl.y, p1.x - g.Pl.x), a2 = Math.atan2(AY - g.Pl.y, g.F.x - g.Pl.x);
      if (Math.abs(deg(a1 - a2)) < 3) { p1 = { x: LX + 200, y: g.Pl.y + (AY - g.Pl.y) * 200 / (g.F.x - g.Pl.x) }; st.advance(); } else render();
    });
    drag(svg, h3.g, function (p) {
      if (st.done || st.step !== 1) return; var g = geom(); p3 = { x: clamp(p.x, LX + 20, 880), y: clamp(p.y, 30, 360) };
      var a1 = Math.atan2(p3.y - AY, p3.x - LX), a2 = Math.atan2(AY - g.T0.y, LX - g.T0.x);
      if (Math.abs(deg(a1 - a2)) < 3) st.advance(); else render();
    });
    drag(svg, hM.g, function (p) { if (st.done || st.step !== 2) return; var g = geom(); pm = { x: clamp(p.x, 20, 880), y: clamp(p.y, 20, 370) }; if (dist(pm, g.I) < 16) st.advance(); else render(); });
    render();
  };

  /* =========================================================
     13. ホースの水で考える屈折／「空気は大きい」
     ========================================================= */
  W.hose = function (root) {
    var f = frame(root, 640, 360), svg = f.svg;
    var gS = S('g', {}, svg), gD = S('g', {}, svg), gH = S('g', {}, svg);
    var dir = root.getAttribute('data-dir') || 'in';
    var ta = +(root.getAttribute('data-th') || 50), n = 1.33;
    var O = { x: 320, y: 190 }, L = 170, sl, segD;
    var h = mkHandle(gH, 'ホース', '#FFE082', 16);
    S('rect', { x: 0, y: O.y, width: 640, height: 360 - O.y, fill: '#D4EBFB' }, gS);
    line(gS, 0, O.y, 640, O.y, { c: COL.mirror, w: 3 });
    T(gS, 45, 30, '空気', { size: 16, fill: '#78909C' }); T(gS, 50, 345, '水', { size: 16, fill: '#1976D2' });
    line(gS, O.x, O.y - L - 15, O.x, O.y + L + 15, { c: '#78909C', w: 2, dash: '6 5' });
    T(gS, O.x + 8, 24, '法線', { size: 13, fill: '#546E7A', anchor: 'start' });
    function render() {
      clear(gD);
      var tw = deg(Math.asin(Math.sin(rad(ta)) / n));
      var A = { x: O.x - L * Math.sin(rad(ta)), y: O.y - L * Math.cos(rad(ta)) };
      var Wp = { x: O.x + L * Math.sin(rad(tw)), y: O.y + L * Math.cos(rad(tw)) };
      var ang = deg(Math.atan2(O.y - A.y, O.x - A.x));
      // ホース（空気中。向き＝空気中の角）
      var g = S('g', { transform: 'translate(' + A.x + ',' + A.y + ') rotate(' + ang + ')' }, gD);
      S('rect', { x: -62, y: -11, width: 62, height: 22, rx: 4, fill: '#3F6FBF', stroke: '#27498A', 'stroke-width': 2 }, g);
      S('rect', { x: -8, y: -8, width: 8, height: 16, fill: '#27498A' }, g);
      // 水の流れ（ホースから水面へ）
      [-6, 0, 6].forEach(function (o) {
        var px = -Math.sin(rad(ta)) * 0, nx = Math.sin(rad(ang)), ny = -Math.cos(rad(ang));
        line(gD, A.x + o * Math.sin(rad(ang)) * -1 * -1 * 0 + o * (-Math.sin(rad(ang))), A.y + o * Math.cos(rad(ang)), O.x + o * (-Math.sin(rad(ang))), O.y + o * Math.cos(rad(ang)), { c: '#64B5F6', w: 2.5, op: 0.9 });
      });
      var inc = dir === 'in';
      ray(gD, inc ? [A, O] : [O, A], { c: COL.inc, w: 3.5 });
      ray(gD, inc ? [O, Wp] : [Wp, O], { c: COL.ray, w: 3.5 });
      var cAir = '#C62828', cWat = '#1565C0';
      arc(gD, O.x, O.y, 66, 0, -ta, 'up', cAir, 3.5);
      arc(gD, O.x, O.y, 66, 0, tw, 'down', cWat, 3.5);
      var la = polarA(O.x, O.y, 98, -Math.max(ta / 2, 18), 'up'), lw = polarA(O.x, O.y, 98, Math.max(tw / 2, 18), 'down');
      T(gD, la.x, la.y, 'P ' + r0(ta) + '°', { size: 16, fill: cAir }); T(gD, lw.x, lw.y, 'Q ' + r0(tw) + '°', { size: 16, fill: cWat });
      h.move(A.x, A.y);
      f.read.innerHTML = '<b>ホースの向き＝空気中の角P</b>。ホースを動かして、水の中の角Qを見てみよう。<br>' +
        (inc ? '空気から水へ進む光は、水面で<b>法線に近づく</b>ように曲がります。' : '水から空気へ出る光は、水面で<b>法線から遠ざかる</b>ように曲がります。') +
        '<br><span class="ok">空気中P ＞ 水中Q</span>　<span class="num">' + r0(ta) + '° ＞ ' + r0(tw) + '°</span>　→ <b>どちら向きに進んでも「空気は大きい」</b>';
    }
    segD = seg(f.ctrl, '', [{ v: 'in', t: '空気→水' }, { v: 'out', t: '水→空気' }], dir, function (v) { dir = v; render(); });
    sl = slider(f.ctrl, '空気中の角P', 10, 80, 1, ta, function (v) { return v + '°'; }, function (v) { ta = v; render(); });
    drag(svg, h.g, function (p) {
      var dx = O.x - p.x, dy = Math.max(O.y - p.y, 1);
      ta = clamp(deg(Math.atan2(dx, dy)), 10, 80); sl.set(r0(ta)); render();
    });
    render();
  };

  /* =========================================================
     14. 水槽の中の鉛筆（P・Q・Rから見たときの見え方）
     ========================================================= */
  W.pencil = function (root) {
    var f = frame(root, 640, 300), svg = f.svg;
    var gS = S('g', {}, svg), gD = S('g', {}, svg);
    var VW = { P: -40, Q: 0, R: 40 }, TH = 40, n = 1.33;
    var cur = 'P', hint = 0, solved = {}, wrong = {};
    var LET = ['ア', 'イ', 'ウ'];                 // ア：左にずれる／イ：まっすぐ／ウ：右にずれる
    var ANS = { P: 2, Q: 1, R: 0 };
    var bar = H('div', { class: 'hk-ctrl' }, root); root.insertBefore(bar, f.read);
    ['P', 'Q', 'R'].forEach(function (v) { var b = btn(bar, v + 'から見る', function () { cur = v; hint = 0; render(); }); b.setAttribute('data-v', v); });
    btn(bar, '💡 ヒント', function () { hint = Math.min(3, hint + 1); render(); });
    function render() {
      clear(gD); clear(gS);
      Array.prototype.forEach.call(bar.querySelectorAll('button[data-v]'), function (b) { b.classList.toggle('on', b.getAttribute('data-v') === cur); });
      // ---- 真上から見た図（左）----
      var cx = 165, cy = 85, tw = 150, th = 60, wy = cy + th / 2, Dv = 120;
      T(gS, 150, 22, '真上から見た図', { size: 14, fill: '#546E7A' });
      S('rect', { x: cx - tw / 2, y: cy - th / 2, width: tw, height: th, fill: '#D4EBFB', stroke: '#1976D2', 'stroke-width': 2.5 }, gS);
      T(gS, cx + tw / 2 - 4, cy - th / 2 - 8, '水そう', { size: 12, fill: '#1565C0', anchor: 'end' });
      S('circle', { cx: cx, cy: cy, r: 7, fill: '#FFCA28', stroke: '#F57F17', 'stroke-width': 2 }, gS); T(gS, cx + 12, cy + 2, '鉛筆', { size: 12, fill: '#8D6E63', anchor: 'start' });
      var thw = deg(Math.asin(Math.sin(rad(TH)) / n));
      ['P', 'Q', 'R'].forEach(function (v) {
        var sg = v === 'P' ? -1 : v === 'R' ? 1 : 0, on = v === cur;
        var hx = cx + sg * (th / 2) * Math.tan(rad(thw)), vx = hx + sg * Dv * Math.tan(rad(TH)), vy = wy + Dv;
        var showBend = on && hint >= 1;
        if (showBend) {
          if (sg !== 0) ray(gS, [{ x: cx, y: cy }, { x: hx, y: wy }], { c: COL.ray, w: 2.5 });
          line(gS, hx, wy, vx, vy, { c: COL.inc, w: 3 });
          line(gS, hx, wy - 14, hx, wy + 34, { c: '#78909C', w: 1.5, dash: '5 4' });
          line(gS, hx, wy, cx + sg * (Dv + th / 2) * Math.tan(rad(TH)) * 0 + sg * 0, wy + 0, { c: '#fff', w: 0 });
        } else line(gS, cx, wy, vx, vy, { c: '#B0BEC5', w: 1.5, dash: '5 4' });
        var g = S('g', { transform: 'translate(' + vx + ',' + (vy + 16) + ')', style: 'cursor:pointer' }, gS);
        S('circle', { r: 16, fill: on ? '#FFE0B2' : '#fff', stroke: on ? COL.orange : '#90A4AE', 'stroke-width': 3 }, g);
        S('text', { 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-size': 17, 'font-weight': 'bold', fill: COL.ink, y: 1 }, g, v);
        g.addEventListener('click', function () { cur = v; hint = 0; render(); });
      });
      // ---- 3つの候補（右）----
      T(gS, 440, 22, '図2：どれに見える?', { size: 14, fill: '#546E7A' });
      var sc = 20 / 8;   // ずれの大きさ（px）
      var dsh = 22;
      LET.forEach(function (lt, i) {
        var px = 258 + i * 124, py = 40, pw = 112, ph = 150, shift = (i === 0 ? -1 : i === 2 ? 1 : 0) * dsh, midx = px + pw / 2;
        var g = S('g', { style: 'cursor:pointer' }, gD);
        var st = solved[cur] && ANS[cur] === i ? '#2E7D32' : (wrong[cur + i] ? COL.red : '#90A4AE');
        S('rect', { x: px, y: py, width: pw, height: ph, fill: '#fff', stroke: st, 'stroke-width': st === '#90A4AE' ? 2 : 4, rx: 6 }, g);
        S('rect', { x: px + 6, y: py + 78, width: pw - 12, height: 66, fill: '#D4EBFB', stroke: '#1976D2', 'stroke-width': 1.5 }, g);
        line(g, px + 6, py + 78, px + pw - 6, py + 78, { c: '#1E88E5', w: 2 });
        // 水面より上
        S('rect', { x: midx - 7, y: py + 22, width: 14, height: 56, fill: '#FFCA28', stroke: '#8D6E63', 'stroke-width': 1.5 }, g);
        S('polygon', { points: (midx - 7) + ',' + (py + 22) + ' ' + (midx + 7) + ',' + (py + 22) + ' ' + midx + ',' + (py + 6), fill: '#F5D6A8', stroke: '#8D6E63', 'stroke-width': 1.5 }, g);
        // 水中（ずれて見える）
        S('rect', { x: midx - 7 + shift, y: py + 78, width: 14, height: 56, fill: '#FFCA28', stroke: '#8D6E63', 'stroke-width': 1.5, opacity: 0.9 }, g);
        T(g, midx, py + ph + 18, lt, { size: 20, fill: COL.ink });
        g.addEventListener('click', function () {
          if (solved[cur]) return;
          if (ANS[cur] === i) { solved[cur] = true; celebrate(); } else wrong[cur + i] = true;
          render();
        });
      });
      var msg = '<b>' + cur + '</b>から鉛筆を見ると、水の中の部分は図2のア・イ・ウのどれに見える?<br>' + (cur === 'Q' ? 'Qは水そうの真正面です。' : (cur === 'P' ? 'Pは左から見ます。' : 'Rは右から見ます。')) + ' 見える図をタップして答えよう。';
      if (hint >= 1) msg += '<br><span class="ng">💡ヒント1：</span>鉛筆から出た光は、水そうのかべ（水→空気）で屈折して<b>法線から遠ざかる</b>ように曲がり、目に届きます（図の赤・青の光）。';
      if (hint >= 2) msg += '<br><span class="ng">💡ヒント2：</span>目は光が直進してきたと感じるので、水中の物は実際より<b>かべ（目）に近く</b>、浮き上がって見えます。';
      if (hint >= 3) msg += '<br><span class="ng">💡ヒント3：</span>真正面(Q)から見ると、光は曲がらないので、ずれません。ななめから見ると、見ている人から見て<b>' + (cur === 'P' ? '右' : cur === 'R' ? '左' : 'どちらにも') + '</b>' + (cur === 'Q' ? 'ずれません' : 'のほうへずれて見えます') + '。';
      if (solved[cur]) msg = '<span class="ok">◎ 正解！</span> ' + cur + 'から見ると<b>' + LET[ANS[cur]] + '</b>です。' + (cur === 'Q' ? '真正面から見ると光はかべに垂直に出るので曲がらず、鉛筆はずれません。' : '水中の部分は、かべのほうへ浮き上がって見えるため、' + (cur === 'P' ? '右' : '左') + 'のほうへずれて見えます。') + '<br>（ほかの人からの見え方も、P・Q・Rを切りかえて確かめよう）';
      else if (Object.keys(wrong).some(function (k) { return k.charAt(0) === cur; })) msg = '<span class="ng">× おしい！</span>' + msg;
      f.read.innerHTML = msg;
    }
    render();
  };

  window.HK_W = W;
  function init() {
    var els = document.querySelectorAll('[data-w]');
    for (var i = 0; i < els.length; i++) {
      var nm = els[i].getAttribute('data-w');
      if (W[nm]) {
        try { W[nm](els[i]); } catch (e) { els[i].textContent = '図の読み込みに失敗しました（' + nm + '）：' + e.message; if (window.console) console.error(e); }
      }
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
