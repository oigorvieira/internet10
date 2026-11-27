/* Gráficos simples em SVG (sem bibliotecas). Barras e linhas, com comparação tracejada e dica ao tocar/passar o mouse. */
(function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";

  function el(name, attrs, parent) {
    var n = document.createElementNS(NS, name);
    for (var k in attrs) if (Object.prototype.hasOwnProperty.call(attrs, k)) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }

  function nice(max, inteiro) {
    if (!(max > 0)) return { max: 4, step: 1 };
    if (inteiro && max <= 4) return { max: 4, step: 1 };
    var pow = Math.pow(10, Math.floor(Math.log10(max / 4))), c = [1, 2, 2.5, 3, 4, 5, 6, 8, 10, 20, 25, 30, 40, 50, 60, 80];
    for (var i = 0; i < c.length; i++) {
      var step = c[i] * pow;
      if ((inteiro || max >= 3) && step % 1 !== 0) continue;
      if (4 * step >= max - 1e-9) return { max: 4 * step, step: step };
    }
    return { max: Math.ceil(max / 4) * 4, step: Math.ceil(max / 4) };
  }

  function compact(v) {
    var a = Math.abs(v);
    if (a >= 1e6) return (v / 1e6).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + " mi";
    if (a >= 1e4) return (v / 1e3).toLocaleString("pt-BR", { maximumFractionDigits: 0 }) + " mil";
    if (a >= 1e3) return v.toLocaleString("pt-BR", { maximumFractionDigits: 0 });
    return v.toLocaleString("pt-BR", { maximumFractionDigits: 2 });
  }

  function draw(host, cfg) {
    host._cfg = cfg;
    host.innerHTML = "";
    var labels = cfg.labels || [];
    var n = labels.length;
    if (!n) { host.innerHTML = '<div class="vazio">Sem dados neste período.</div>'; return; }

    var W = Math.max(260, host.clientWidth || 600);
    var H = cfg.height || (W < 480 ? 210 : 260);
    var yfmt = cfg.yfmt || compact;
    var padL = 8, padR = 8, padT = 12, padB = 26;

    var series = cfg.series || [];
    var max = 0, i, s;
    for (s = 0; s < series.length; s++) for (i = 0; i < n; i++) max = Math.max(max, series[s].values[i] || 0);
    if (cfg.prev) for (i = 0; i < n; i++) max = Math.max(max, cfg.prev[i] || 0);
    var todosInt = true;
    for (s = 0; s < series.length; s++) for (i = 0; i < n; i++) if ((series[s].values[i] || 0) % 1 !== 0) todosInt = false;
    var sc = nice(max, todosInt && !cfg.yfmt);
    // largura do eixo Y conforme o maior rótulo
    var maxLabel = yfmt(sc.max);
    padL = Math.max(30, 10 + maxLabel.length * 6.4);

    var plotW = W - padL - padR, plotH = H - padT - padB;
    var band = plotW / n;
    var X = function (i) { return padL + band * (i + 0.5); };
    var Y = function (v) { return padT + (1 - v / sc.max) * plotH; };

    var svg = el("svg", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": cfg.aria || "Gráfico" }, host);
    svg.style.touchAction = "pan-y";

    // grade + eixo Y
    for (var g = 0; g <= 4; g++) {
      var v = (sc.max / 4) * g, y = Y(v);
      el("line", { x1: padL, x2: W - padR, y1: y, y2: y, "class": "grid-line" }, svg);
      var t = el("text", { x: padL - 8, y: y + 4, "text-anchor": "end", "class": "eixo" }, svg);
      t.textContent = yfmt(v);
    }

    // rótulos do eixo X
    var maxLabels = Math.max(2, Math.floor(plotW / 58));
    var every = Math.ceil(n / maxLabels);
    var xf = cfg.xfmt || function (l) { return l; };
    for (i = 0; i < n; i++) {
      if (i % every !== 0 && i !== n - 1) continue;
      if (i !== n - 1 && n - 1 - i < every * 0.6 && i !== 0) continue;
      var tx = el("text", { x: X(i), y: H - 7, "text-anchor": "middle", "class": "eixo" }, svg);
      tx.textContent = xf(labels[i], i);
    }

    var type = cfg.type || "bar";
    var hoverLine = el("line", { x1: 0, x2: 0, y1: padT, y2: padT + plotH, stroke: "#7686A0", "stroke-width": 1, "stroke-dasharray": "3 3", opacity: 0 }, svg);

    if (type === "bar") {
      var sr = series[0];
      var bw = Math.max(2, Math.min(band * 0.7, 30));
      for (i = 0; i < n; i++) {
        var val = sr.values[i] || 0;
        if (val <= 0) continue;
        var h = Math.max(2, plotH - (Y(val) - padT));
        el("rect", { x: X(i) - bw / 2, y: Y(val), width: bw, height: h, rx: Math.min(4, bw / 2), fill: sr.color || "#236CBF" }, svg);
      }
    } else {
      for (s = 0; s < series.length; s++) {
        var sx = series[s], pts = [];
        for (i = 0; i < n; i++) pts.push([X(i), Y(sx.values[i] == null ? 0 : sx.values[i])]);
        if (cfg.area && s === 0) {
          var gid = "gr" + Math.floor(Math.random() * 1e6);
          var defs = el("defs", {}, svg);
          var lg = el("linearGradient", { id: gid, x1: 0, x2: 0, y1: 0, y2: 1 }, defs);
          el("stop", { offset: "0%", "stop-color": sx.color, "stop-opacity": 0.28 }, lg);
          el("stop", { offset: "100%", "stop-color": sx.color, "stop-opacity": 0 }, lg);
          var d = "M" + pts[0][0] + "," + (padT + plotH) + " " + pts.map(function (p) { return "L" + p[0] + "," + p[1]; }).join(" ") + " L" + pts[n - 1][0] + "," + (padT + plotH) + " Z";
          el("path", { d: d, fill: "url(#" + gid + ")" }, svg);
        }
        el("polyline", { points: pts.map(function (p) { return p[0] + "," + p[1]; }).join(" "), fill: "none", stroke: sx.color, "stroke-width": 2.6, "stroke-linejoin": "round", "stroke-linecap": "round" }, svg);
        if (n <= 31) pts.forEach(function (p) { el("circle", { cx: p[0], cy: p[1], r: 2.6, fill: "#fff", stroke: sx.color, "stroke-width": 1.8 }, svg); });
      }
    }

    // comparação com o período anterior
    if (cfg.prev) {
      var pp = [];
      for (i = 0; i < n; i++) if (cfg.prev[i] != null) pp.push(X(i) + "," + Y(cfg.prev[i]));
      if (pp.length > 1) el("polyline", { points: pp.join(" "), fill: "none", stroke: "#7686A0", "stroke-width": 1.8, "stroke-dasharray": "5 4", "stroke-linejoin": "round" }, svg);
    }

    // dica (tooltip)
    host.style.position = "relative";
    var tip = document.createElement("div");
    tip.className = "tip";
    host.appendChild(tip);
    var hit = el("rect", { x: padL, y: 0, width: plotW, height: H - padB + 6, "class": "hit" }, svg);
    var last = -1;

    function show(clientX) {
      var r = svg.getBoundingClientRect();
      var px = (clientX - r.left) * (W / r.width);
      var idx = Math.max(0, Math.min(n - 1, Math.floor((px - padL) / band)));
      if (idx === last) return;
      last = idx;
      var top = 0;
      for (var q = 0; q < series.length; q++) top = Math.max(top, series[q].values[idx] || 0);
      tip.innerHTML = cfg.tip ? cfg.tip(idx) : "";
      var scale = r.width / W;
      var cx = X(idx) * scale;
      var cy = Y(top) * scale;
      var half = tip.offsetWidth / 2;
      cx = Math.max(half + 2, Math.min(r.width - half - 2, cx));
      tip.style.left = cx + "px";
      tip.style.top = Math.max(cy - 8, tip.offsetHeight + 6) + "px";
      tip.classList.add("on");
      hoverLine.setAttribute("x1", X(idx)); hoverLine.setAttribute("x2", X(idx)); hoverLine.setAttribute("opacity", 1);
    }
    function hide() { last = -1; tip.classList.remove("on"); hoverLine.setAttribute("opacity", 0); }
    hit.addEventListener("pointermove", function (e) { show(e.clientX); });
    hit.addEventListener("pointerdown", function (e) { show(e.clientX); });
    hit.addEventListener("pointerleave", hide);
    hit.addEventListener("pointercancel", hide);
  }

  // redesenha quando a largura do contêiner muda
  var ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(function (entries) {
    entries.forEach(function (en) {
      var h = en.target;
      var w = Math.round(en.contentRect.width);
      if (h._cfg && h._w !== w) { h._w = w; draw(h, h._cfg); }
    });
  }) : null;

  window.Charts = {
    draw: function (host, cfg) {
      if (!host) return;
      host._w = Math.round(host.clientWidth);
      draw(host, cfg);
      if (ro && !host._ro) { host._ro = true; ro.observe(host); }
    },
    compact: compact
  };
})();
