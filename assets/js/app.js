/* Internet10 · Relatório de anúncios — lógica da página.
   Fonte de dados: 1) /api/dados e /api/seguidores (ao vivo, Vercel + Meta)  2) dados/snapshot.json (reserva). */
(function () {
  "use strict";

  /* ============================== utilidades ============================== */
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var nf0 = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });
  var ok = function (n) { return typeof n === "number" && isFinite(n); };
  var int = function (n) { return ok(n) ? nf0.format(Math.round(n)) : "—"; };
  var brl = function (n, d) { d = d == null ? 2 : d; return ok(n) ? n.toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: d, maximumFractionDigits: d }) : "—"; };
  var pct = function (n, d) { d = d == null ? 1 : d; return ok(n) ? n.toLocaleString("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d }) + "%" : "—"; };
  var dec = function (n, d) { d = d == null ? 2 : d; return ok(n) ? n.toLocaleString("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d }) : "—"; };
  var compact = function (n) {
    if (!ok(n)) return "—";
    if (n >= 1e6) return (n / 1e6).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + " mi";
    if (n >= 1e4) return (n / 1e3).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + " mil";
    return int(n);
  };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var div = function (a, b) { return b > 0 ? a / b : NaN; };

  var MES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  var MESL = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  var P = function (s) { return new Date(s + "T00:00:00Z"); };
  var ISO = function (d) { return d.toISOString().slice(0, 10); };
  var add = function (s, n) { var d = P(s); d.setUTCDate(d.getUTCDate() + n); return ISO(d); };
  var diff = function (a, b) { return Math.round((P(b) - P(a)) / 864e5); };
  var dm = function (s) { return s.slice(8, 10) + "/" + s.slice(5, 7); };
  var dmy = function (s) { return dm(s) + "/" + s.slice(0, 4); };
  var curta = function (s) { return +s.slice(8, 10) + " " + MES[+s.slice(5, 7) - 1]; };
  var longa = function (s) { return +s.slice(8, 10) + " de " + MESL[+s.slice(5, 7) - 1]; };
  var hojeSP = function () { return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date()); };
  var diaSemana = function (s) { return ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"][P(s).getUTCDay()]; };
  var faixaTxt = function (a, b) {
    if (a.slice(0, 4) === b.slice(0, 4)) return curta(a) + " – " + curta(b) + " " + b.slice(0, 4);
    return curta(a) + " " + a.slice(0, 4) + " – " + curta(b) + " " + b.slice(0, 4);
  };
  var datas = function (a, b) { var o = []; for (var d = a; d <= b; d = add(d, 1)) o.push(d); return o; };

  var ICON = {
    chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20.5 12a8 8 0 0 1-11.7 7.1L3.5 20.5l1.4-4.9A8 8 0 1 1 20.5 12Z"/><path d="M8.5 12h.01M12 12h.01M15.5 12h.01"/></svg>',
    userplus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9.5" cy="8" r="3.6"/><path d="M2.8 20c.5-3.6 3.2-5.6 6.7-5.6s6.2 2 6.7 5.6"/><path d="M19 8v6M16 11h6"/></svg>',
    eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>',
    wallet: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10h18M16 14.5h1.5"/><path d="M6 6l9-2.5"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
    up: '<svg viewBox="0 0 12 12" fill="currentColor"><path d="M6 2 11 10H1z"/></svg>',
    down: '<svg viewBox="0 0 12 12" fill="currentColor"><path d="M6 10 1 2h10z"/></svg>',
    wifi: '<svg viewBox="0 0 120 120" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round"><path d="M12 56c26-30 70-30 96 0"/><path d="M32 78c16-16 40-16 56 0"/></svg>'
  };

  /* ============================== nomes amigáveis ============================== */
  var POSICAO = {
    "facebook|feed": "Feed do Facebook", "facebook|facebook_reels": "Reels do Facebook", "facebook|facebook_stories": "Stories do Facebook",
    "facebook|facebook_notification": "Notificações do Facebook", "facebook|facebook_profile_feed": "Perfis do Facebook",
    "instagram|feed": "Feed do Instagram", "instagram|instagram_reels": "Reels do Instagram", "instagram|instagram_stories": "Stories do Instagram",
    "instagram|instagram_explore_grid_home": "Explorar do Instagram"
  };
  var posNome = function (pl, po) { return POSICAO[pl + "|" + po] || ((pl === "instagram" ? "Instagram" : pl === "facebook" ? "Facebook" : pl) + " · " + po.replace(/_/g, " ")); };
  var platNome = function (pl) { return pl === "instagram" ? "Instagram" : pl === "facebook" ? "Facebook" : pl === "messenger" ? "Messenger" : pl === "audience_network" ? "Rede de parceiros" : pl; };
  var idadeNome = function (a) { return a === "65+" ? "65 anos ou mais" : a === "Unknown" ? "Idade não informada" : a.replace("-", " a ") + " anos"; };
  var geneNome = function (g) { return g === "female" ? "Mulheres" : g === "male" ? "Homens" : "Não informado"; };
  var geneUm = function (g) { return g === "female" ? "Feminino" : g === "male" ? "Masculino" : "Não informado"; };
  var limpaNome = function (n) { return String(n || "").replace(/\[[^\]]*\]\s*/g, "").replace(/^\s*(AD|ANÚNCIO)\s*[-–]\s*/i, "").replace(/^[-–\s]+/, "").trim() || n; };
  var TIPO = { conversas: "Conversas no WhatsApp", seguidores: "Mais seguidores", outro: "Outros objetivos" };

  /* ============================== estado ============================== */
  var S = {
    view: "resumo", preset: "30d", de: null, ate: null,
    modo: "snapshot", snap: null, seg: null, camp: {}, ref: null, disp: null,
    cur: null, prev: null, cache: {}, comparar: true, metrica: "gasto", ord: {}
  };

  /* ============================== dados ============================== */
  function getJSON(url, ms) {
    var ctl = typeof AbortController !== "undefined" ? new AbortController() : null;
    var t = ctl ? setTimeout(function () { ctl.abort(); }, ms || 25000) : null;
    return fetch(url, { headers: { Accept: "application/json" }, signal: ctl ? ctl.signal : undefined }).then(function (r) {
      if (t) clearTimeout(t);
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    });
  }

  function campMapDe(lista) { var m = {}; (lista || []).forEach(function (c) { m[c.id] = c; }); return m; }

  function dadosSnapshot(inicio, fim) {
    var sn = S.snap;
    return {
      inicio: inicio, fim: fim, fonte: "snapshot",
      campanhas: sn.campanhas,
      diario: sn.diario.filter(function (r) { return r.data >= inicio && r.data <= fim; }),
      totais: null,
      anuncios: melhorJanela(sn.anuncios_janelas, inicio, fim) || sn.anuncios,
      publico: melhorJanela(sn.publico_janelas, inicio, fim) || sn.publico,
      posicionamentos: melhorJanela(sn.posicionamentos_janelas, inicio, fim) || sn.posicionamentos
    };
  }

  function carregarPeriodo(inicio, fim) {
    var k = inicio + "|" + fim + "|" + S.modo;
    if (S.cache[k]) return S.cache[k];
    var p;
    if (S.modo === "api") {
      p = getJSON("/api/dados?since=" + inicio + "&until=" + fim).then(function (j) {
        if (j.erro) throw new Error(j.erro);
        j.inicio = inicio; j.fim = fim; j.fonte = "api";
        return j;
      });
    } else {
      p = Promise.resolve(dadosSnapshot(inicio, fim));
    }
    S.cache[k] = p;
    p.catch(function () { delete S.cache[k]; });
    return p;
  }

  /* ============================== períodos ============================== */
  function resolverPeriodo() {
    var ref = S.ref, d = S.disp, pr = S.preset, ini, fim = ref;
    if (pr === "7d") ini = add(ref, -6);
    else if (pr === "14d") ini = add(ref, -13);
    else if (pr === "30d") ini = add(ref, -29);
    else if (pr === "mes") ini = ref.slice(0, 8) + "01";
    else if (pr === "ano") ini = ref.slice(0, 4) + "-01-01";
    else if (pr === "mes_passado") {
      var y = +ref.slice(0, 4), m = +ref.slice(5, 7) - 1;
      if (m === 0) { m = 12; y--; }
      var mm = (m < 10 ? "0" : "") + m;
      ini = y + "-" + mm + "-01"; fim = ISO(new Date(Date.UTC(y, m, 0)));
    }
    else if (pr === "tudo") { ini = S.modo === "api" ? add(ref, -89) : d.inicio; }
    else if (pr === "custom") { ini = S.de || add(ref, -29); fim = S.ate || ref; }
    S.cortado = ini < d.inicio ? ini : null;
    if (ini < d.inicio) ini = d.inicio;
    if (fim > S.maxData) fim = S.maxData;
    if (ini > fim) ini = fim;
    return { inicio: ini, fim: fim };
  }
  function periodoAnterior(r) {
    if (S.preset === "tudo") return null;
    var n = diff(r.inicio, r.fim) + 1;
    var pf = add(r.inicio, -1), pi = add(pf, -(n - 1));
    if (pi < S.disp.inicio) return null;
    return { inicio: pi, fim: pf };
  }
  function rotuloPeriodo() {
    return ({ "7d": "Últimos 7 dias", "14d": "Últimos 14 dias", "30d": "Últimos 30 dias", mes: "Este mês", ano: "Este ano", mes_passado: "Mês passado", tudo: S.modo === "api" ? "Últimos 90 dias" : "Todo o período", custom: "Período escolhido" })[S.preset];
  }

  /* ============================== agregação ============================== */
  function agregar(rows, camp) {
    var t = { gasto: 0, impressoes: 0, alcance_dias: 0, cliques_link: 0, conversas: 0, visitas_perfil: 0, seguidores_anuncio: 0, engajamentos: 0, gasto_conv: 0, conv_conv: 0, gasto_seg: 0, vis_seg: 0, seg_seg: 0 };
    var dias = {};
    rows.forEach(function (r) {
      t.gasto += r.gasto; t.impressoes += r.impressoes; t.alcance_dias += r.alcance; t.cliques_link += r.cliques_link;
      t.conversas += r.conversas; t.visitas_perfil += r.visitas_perfil; t.seguidores_anuncio += r.seguidores_anuncio; t.engajamentos += r.engajamentos;
      var tp = (camp[r.campanha_id] || {}).tipo || "outro";
      if (tp === "conversas") { t.gasto_conv += r.gasto; t.conv_conv += r.conversas; }
      if (tp === "seguidores") { t.gasto_seg += r.gasto; t.vis_seg += r.visitas_perfil; t.seg_seg += r.seguidores_anuncio; }
      if (r.gasto > 0) dias[r.data] = 1;
    });
    t.dias_ativos = Object.keys(dias).length;
    return t;
  }

  function alcanceSnapshot(ini, fim, rows) {
    var js = S.snap.janelas || [];
    for (var i = 0; i < js.length; i++) if (js[i].inicio === ini && js[i].fim === fim) return { v: js[i].alcance, exato: true };
    var f = 0, c = 0;
    js.forEach(function (j) {
      var soma = S.snap.diario.filter(function (r) { return r.data >= j.inicio && r.data <= j.fim; }).reduce(function (a, r) { return a + r.alcance; }, 0);
      if (soma) { f += j.alcance / soma; c++; }
    });
    f = c ? f / c : 0.45;
    return { v: Math.round(rows.reduce(function (a, r) { return a + r.alcance; }, 0) * f), exato: false };
  }

  function melhorJanela(lista, ini, fim) {
    if (!lista || !lista.length) return null;
    var best = null, bd = 1e9;
    lista.forEach(function (w) { if (!w || !w.periodo) return; var d = Math.abs(diff(w.periodo.inicio, ini)) + Math.abs(diff(w.periodo.fim, fim)); if (d < bd) { bd = d; best = w; } });
    return best;
  }

  function resumir(p) {
    var t = agregar(p.diario, S.camp);
    var al = p.totais && ok(p.totais.alcance) ? { v: p.totais.alcance, exato: true } : alcanceSnapshot(p.inicio, p.fim, p.diario);
    t.alcance = al.v; t.alcance_exato = al.exato;
    t.frequencia = div(t.impressoes, t.alcance);
    t.cpm = div(t.gasto, t.impressoes) * 1000;
    t.ctr = div(t.cliques_link, t.impressoes) * 100;
    t.cpc = div(t.gasto, t.cliques_link);
    t.taxa_eng = div(t.engajamentos, t.impressoes) * 100;
    t.custo_conv = div(t.gasto_conv, t.conv_conv);
    t.custo_vis = div(t.gasto_seg, t.vis_seg);
    t.custo_seg = div(t.gasto_seg, t.seg_seg);
    t.n_dias = diff(p.inicio, p.fim) + 1;
    return t;
  }

  function porDia(p) {
    var mapa = {};
    p.diario.forEach(function (r) {
      var o = mapa[r.data] || (mapa[r.data] = { data: r.data, gasto: 0, impressoes: 0, alcance: 0, cliques_link: 0, conversas: 0, visitas_perfil: 0, seguidores_anuncio: 0, engajamentos: 0 });
      ["gasto", "impressoes", "alcance", "cliques_link", "conversas", "visitas_perfil", "seguidores_anuncio", "engajamentos"].forEach(function (k) { o[k] += r[k]; });
    });
    return datas(p.inicio, p.fim).map(function (d) { return mapa[d] || { data: d, gasto: 0, impressoes: 0, alcance: 0, cliques_link: 0, conversas: 0, visitas_perfil: 0, seguidores_anuncio: 0, engajamentos: 0 }; });
  }

  var SOMAR = ["gasto", "impressoes", "alcance", "cliques_link", "conversas", "visitas_perfil", "seguidores_anuncio", "engajamentos"];
  function semanaIni(s) { var dow = (P(s).getUTCDay() + 6) % 7; return add(s, -dow); }
  function agrupar(dias) {
    var n = dias.length, modo = n > 150 ? "mes" : n > 70 ? "semana" : "dia";
    if (modo === "dia") return { modo: modo, unidade: "dia", curto: function (o) { return dm(o.data); }, itens: dias.map(function (d) { return Object.assign({}, d, { fim: d.data, rotulo: dm(d.data) + " · " + diaSemana(d.data) }); }) };
    var m = {}, ordem = [];
    dias.forEach(function (d) {
      var k = modo === "mes" ? d.data.slice(0, 7) : semanaIni(d.data), o = m[k];
      if (!o) { o = m[k] = { data: modo === "mes" ? k + "-01" : k, fim: d.data, ativos: 0 }; SOMAR.forEach(function (c) { o[c] = 0; }); ordem.push(k); }
      SOMAR.forEach(function (c) { o[c] += d[c]; }); o.fim = d.data; if (d.gasto > 0) o.ativos++;
    });
    var itens = ordem.map(function (k) {
      var o = m[k];
      o.rotulo = modo === "mes" ? MESL[+o.data.slice(5, 7) - 1] + " de " + o.data.slice(0, 4) : dm(o.data) + " a " + dm(o.fim);
      return o;
    });
    return { modo: modo, unidade: modo === "mes" ? "mês" : "semana", curto: function (o) { return modo === "mes" ? MES[+o.data.slice(5, 7) - 1] + "/" + o.data.slice(2, 4) : dm(o.data); }, itens: itens };
  }

  function rotuloLinha(v, modo) {
    if (modo === "mes") return MESL[+v.slice(5, 7) - 1].slice(0, 3) + "/" + v.slice(0, 4);
    if (modo === "semana") return "Semana de " + dm(v);
    return dm(v) + " · " + diaSemana(v).slice(0, 3);
  }

  function ganhosSeg(ini, fim) {
    var s = S.seg;
    if (!s || !s.historico || !s.historico.length) return null;
    var h = s.historico, primeiro = h[0].data;
    if (ini < primeiro) return null;
    var soma = 0;
    h.forEach(function (x) { if (x.data >= ini && x.data <= fim) soma += x.ganhos; });
    return soma;
  }

  /* ============================== peças de HTML ============================== */
  function delta(cur, prev, opt) {
    opt = opt || {};
    if (!ok(cur) || !ok(prev) || prev === 0) return "";
    var d = ((cur - prev) / Math.abs(prev)) * 100;
    if (Math.abs(d) < 0.5) return '<span class="delta">≈ igual ao período anterior</span>';
    var subiu = d > 0, melhor = opt.melhor || "alto";
    var bom = melhor === "alto" ? subiu : !subiu;
    var txt = nf0.format(Math.abs(Math.round(d))) + "%";
    var arrow = subiu ? ICON.up : ICON.down;
    if (opt.neutro) return '<span class="delta">' + arrow + txt + " vs. anterior</span>";
    if (opt.tec) return '<span class="delta delta--tec ' + (bom ? "delta--up" : "delta--down") + '">' + arrow + txt + " vs. anterior</span>";
    return '<span class="delta ' + (bom ? "delta--up" : "") + '">' + arrow + txt + " vs. anterior</span>";
  }

  function kpi(o) {
    return '<article class="kpi' + (o.mini ? " kpi--mini" : "") + '">' +
      (o.ico ? '<div class="kpi__ico ' + (o.cor || "") + '">' + o.ico + "</div>" : "") +
      '<div class="kpi__rot">' + o.rot + "</div>" +
      '<div class="kpi__valor num">' + o.valor + "</div>" +
      (o.delta || "") +
      (o.sub ? '<div class="kpi__sub">' + o.sub + "</div>" : "") + "</article>";
  }

  function secHead(titulo, sub) { return '<div class="sec__head"><h2>' + titulo + "</h2>" + (sub ? "<p>" + sub + "</p>" : "") + "</div>"; }

  function hbars(itens, cor2) {
    var max = Math.max.apply(null, itens.map(function (i) { return i.v; }).concat([1]));
    return '<div class="hbar">' + itens.map(function (i) {
      return '<div class="hbar__row"><div class="hbar__nome">' + esc(i.nome) + '</div><div class="hbar__trilho"><div class="hbar__preench' + (cor2 ? " c2" : "") + '" style="width:' + Math.max(2, (i.v / max) * 100) + '%"></div></div><div class="hbar__val num">' + esc(i.txt) + "</div></div>";
    }).join("") + "</div>";
  }

  /* ============================== tabelas ============================== */
  var tabelaSeq = 0;
  function tabela(id, cols, linhas, opt) {
    opt = opt || {};
    var st = S.ord[id] || (S.ord[id] = { k: opt.ordem || cols[1].k, dir: opt.dir || "desc" });
    var ord = linhas.slice().sort(function (a, b) {
      var x = a[st.k], y = b[st.k];
      if (typeof x === "string" || typeof y === "string") { x = String(x == null ? "" : x); y = String(y == null ? "" : y); return st.dir === "asc" ? x.localeCompare(y, "pt-BR") : y.localeCompare(x, "pt-BR"); }
      x = ok(x) ? x : -Infinity; y = ok(y) ? y : -Infinity;
      return st.dir === "asc" ? x - y : y - x;
    });
    var head = cols.map(function (c) {
      var cls = st.k === c.k ? "sorted" + (st.dir === "asc" ? " asc" : "") : "";
      return '<th data-sort="' + c.k + '" data-tab="' + id + '" class="' + cls + '">' + c.t + "</th>";
    }).join("");
    var body = ord.map(function (r) {
      return "<tr>" + cols.map(function (c, i) {
        var v = r[c.k], txt = c.f ? c.f(v) : esc(v);
        return "<td" + (i === 0 ? ' class="nome"' : "") + (c.title ? ' title="' + esc(r[c.title] || "") + '"' : "") + ">" + txt + "</td>";
      }).join("") + "</tr>";
    }).join("");
    var tot = "";
    if (opt.total) {
      tot = '<tr class="tot">' + cols.map(function (c, i) {
        if (i === 0) return "<td>Total</td>";
        var v = opt.total[c.k];
        return "<td>" + (v == null ? "" : (c.f ? c.f(v) : esc(v))) + "</td>";
      }).join("") + "</tr>";
    }
    return '<div class="tabela-wrap" tabindex="0" role="region" aria-label="' + esc(opt.aria || "Tabela") + '"><table id="' + id + '"><thead><tr>' + head + "</tr></thead><tbody>" + body + "</tbody>" + (tot ? "<tfoot>" + tot + "</tfoot>" : "") + "</table></div>";
  }

  function baixarCSV(nome, cols, linhas) {
    var cab = cols.map(function (c) { return '"' + c.t.replace(/<[^>]+>/g, "").replace(/"/g, '""') + '"'; }).join(";");
    var corpo = linhas.map(function (r) {
      return cols.map(function (c) {
        var v = r[c.k];
        if (ok(v)) return String(Math.round(v * 10000) / 10000).replace(".", ",");
        return '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"';
      }).join(";");
    }).join("\n");
    var blob = new Blob(["﻿" + cab + "\n" + corpo], { type: "text/csv;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = nome; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  /* ============================== VISÃO DO CLIENTE ============================== */
  function renderResumo(c) {
    var t = c.t, pt = c.pt, p = c.p, ini = p.inicio, fim = p.fim;
    var gSeg = ganhosSeg(ini, fim);
    var gSegPrev = c.prev ? ganhosSeg(c.prev.inicio, c.prev.fim) : null;
    var novos = gSeg != null ? gSeg : t.seguidores_anuncio;
    var novosPrev = gSeg != null ? gSegPrev : (pt ? pt.seguidores_anuncio : null);
    var aprox = t.alcance_exato ? "" : "≈ ";

    var partes = [];
    if (t.conversas > 0) partes.push("<em>" + int(t.conversas) + (t.conversas === 1 ? " conversa" : " conversas") + "</em> no WhatsApp");
    if (novos > 0) partes.push("<em>" + int(novos) + (novos === 1 ? " novo seguidor" : " novos seguidores") + "</em>");
    var titulo = partes.length ? "Seus anúncios geraram " + partes.join(" e ") : "Resumo dos seus anúncios";
    var frase = "Entre " + longa(ini) + " e " + longa(fim) + ", seus anúncios apareceram para <b>" + aprox + compact(t.alcance) + " pessoas</b>" + (t.visitas_perfil > 0 ? " e levaram <b>" + int(t.visitas_perfil) + " visitas</b> ao perfil do Instagram" : "") + ", com investimento de <b>" + brl(t.gasto) + "</b>.";

    var h = '<section class="heroi"><div class="heroi__wifi">' + ICON.wifi + '</div><div class="eyebrow">' + esc(rotuloPeriodo()) + " · " + faixaTxt(ini, fim) + "</div><h1>" + titulo + "</h1><p>" + frase + "</p></section>";

    h += '<div class="kpis">' +
      kpi({ ico: ICON.chat, rot: "Conversas no WhatsApp", valor: int(t.conversas), sub: "pessoas que chamaram vocês depois de ver o anúncio", delta: delta(t.conversas, pt && pt.conversas) }) +
      kpi({ ico: ICON.userplus, cor: "kpi__ico--cyan", rot: gSeg != null ? "Novos seguidores no Instagram" : "Novos seguidores pelos anúncios", valor: int(novos), sub: gSeg != null ? int(t.seguidores_anuncio) + " vieram diretamente dos anúncios" : "pessoas que começaram a seguir o perfil", delta: delta(novos, novosPrev) }) +
      kpi({ ico: ICON.eye, cor: "kpi__ico--navy", rot: "Pessoas alcançadas", valor: aprox + compact(t.alcance), sub: "viram seus anúncios pelo menos uma vez", delta: delta(t.alcance, pt && pt.alcance) }) +
      kpi({ ico: ICON.wallet, cor: "kpi__ico--red", rot: "Investimento", valor: brl(t.gasto), sub: t.dias_ativos ? "em " + t.dias_ativos + (t.dias_ativos === 1 ? " dia" : " dias") + " de anúncios no ar" : "" }) +
      "</div>";

    // custos
    h += '<section class="sec">' + secHead("Quanto custa cada resultado", "Valores médios no período. Quanto menor o custo, mais resultado cada real investido trouxe.") +
      '<div class="kpis">' +
      kpi({ mini: 1, rot: "Custo por conversa no WhatsApp", valor: brl(t.custo_conv), delta: delta(t.custo_conv, pt && pt.custo_conv, { melhor: "baixo" }), sub: "campanhas de WhatsApp" }) +
      kpi({ mini: 1, rot: "Visitas ao perfil do Instagram", valor: int(t.visitas_perfil), delta: delta(t.visitas_perfil, pt && pt.visitas_perfil), sub: "campanha de seguidores" }) +
      kpi({ mini: 1, rot: "Custo por visita ao perfil", valor: brl(t.custo_vis), delta: delta(t.custo_vis, pt && pt.custo_vis, { melhor: "baixo" }), sub: "campanha de seguidores" }) +
      kpi({ mini: 1, rot: "Custo por novo seguidor", valor: brl(t.custo_seg), delta: delta(t.custo_seg, pt && pt.custo_seg, { melhor: "baixo" }), sub: "seguidores vindos da campanha de seguidores" }) +
      "</div></section>";

    // gráficos
    h += '<section class="sec">' + secHead("Evolução no período", "Veja como os resultados se comportaram ao longo do tempo (por dia, semana ou mês, conforme o tamanho do período). Toque ou passe o mouse sobre as barras para ver os detalhes.") +
      '<div class="grid2"><div class="card"><h3>Conversas no WhatsApp por ' + c.serie.unidade + '</h3><p class="sub" id="r-sub-conv"></p><div class="chart" id="r-graf-conv"></div></div>' +
      '<div class="card"><h3 id="r-tit-seg"></h3><p class="sub" id="r-sub-seg"></p><div class="chart" id="r-graf-seg"></div></div></div></section>';

    // destaques
    var dest = destaques(c);
    if (dest.length) h += '<section class="sec">' + secHead("Destaques do período") + '<ul class="destaques">' + dest.map(function (d) { return '<li><span class="ok">' + ICON.check + "</span><span>" + d + "</span></li>"; }).join("") + "</ul></section>";

    // público e onde aparecem
    h += '<section class="sec">' + secHead("Quem está vendo e onde", "Perfil das pessoas alcançadas e os lugares do Instagram e Facebook em que seus anúncios aparecem.") + '<div class="grid2">' + cardPublico(c) + cardOnde(c) + "</div></section>";

    // anúncios e campanhas
    h += '<section class="sec">' + secHead("Seus anúncios", "Os anúncios que estiveram no ar e o que cada um trouxe.") + listaAnuncios(c) + "</section>";
    h += '<section class="sec">' + secHead("Suas campanhas") + listaCampanhas(c) + "</section>";

    h += glossario();
    return h;
  }

  function destaques(c) {
    var t = c.t, pt = c.pt, d = [], dias = c.dias;
    var melhor = dias.reduce(function (a, x) { return x.conversas > (a ? a.conversas : 0) ? x : a; }, null);
    if (melhor && melhor.conversas >= 3) d.push("Seu melhor dia foi <b>" + longa(melhor.data) + "</b> (" + diaSemana(melhor.data) + "), com <b>" + int(melhor.conversas) + " conversas</b> no WhatsApp.");
    if (t.conversas > 0 && ok(t.custo_conv)) d.push("Em média, cada conversa no WhatsApp custou <b>" + brl(t.custo_conv) + "</b>.");
    if (pt && pt.seguidores_anuncio > 0 && t.seguidores_anuncio >= pt.seguidores_anuncio * 1.5) {
      var x = t.seguidores_anuncio / pt.seguidores_anuncio;
      d.push("Os novos seguidores vindos dos anúncios foram de <b>" + int(pt.seguidores_anuncio) + " para " + int(t.seguidores_anuncio) + "</b> em relação ao período anterior" + (x >= 2 ? " — <b>" + dec(x, 1) + " vezes mais</b>." : "."));
    }
    if (t.vis_seg > 0 && ok(t.custo_vis)) d.push("Cada visita ao perfil do Instagram custou apenas <b>" + brl(t.custo_vis) + "</b>, somando <b>" + int(t.vis_seg) + " visitas</b>.");
    if (pt && t.conversas > pt.conversas && pt.conversas > 0) d.push("As conversas no WhatsApp cresceram <b>" + nf0.format(Math.round(((t.conversas - pt.conversas) / pt.conversas) * 100)) + "%</b> sobre o período anterior.");
    if (pt && ok(t.custo_conv) && ok(pt.custo_conv) && t.custo_conv < pt.custo_conv * 0.98) d.push("O custo por conversa ficou <b>" + nf0.format(Math.round((1 - t.custo_conv / pt.custo_conv) * 100)) + "% menor</b> que no período anterior.");
    var pub = c.p.publico && c.p.publico.itens;
    if (pub && pub.length) {
      var g = pub.filter(function (x) { return x.genero !== "unknown"; }).reduce(function (a, x) { return x.conversas > (a ? a.conversas : 0) ? x : a; }, null);
      if (g && g.conversas > 0) d.push("O público que mais puxou conversa foi <b>" + geneNome(g.genero).toLowerCase() + " de " + idadeNome(g.idade) + "</b> (" + int(g.conversas) + " conversas).");
    }
    var pos = c.p.posicionamentos && c.p.posicionamentos.itens;
    if (pos && pos.length) {
      var q = pos.reduce(function (a, x) { return x.conversas > (a ? a.conversas : 0) ? x : a; }, null);
      if (q && q.conversas > 0) d.push("O lugar que mais gerou conversas foi o <b>" + posNome(q.plataforma, q.posicao) + "</b> (" + int(q.conversas) + ").");
    }
    var an = c.p.anuncios && c.p.anuncios.itens;
    if (an && an.length) {
      var b = an.filter(function (x) { return x.conversas > 0; }).sort(function (a, b) { return b.conversas - a.conversas; })[0];
      if (b) d.push("O anúncio com mais conversas foi <b>“" + esc(limpaNome(b.nome)) + "”</b> (" + int(b.conversas) + ").");
    }
    return d.slice(0, 6);
  }

  function cardPublico(c) {
    var pub = c.p.publico, nota = notaJanela(pub, c.p);
    if (!pub || !pub.itens || !pub.itens.length) return '<div class="card"><h3>Quem está vendo</h3><div class="vazio">Sem dados de público neste período.</div></div>';
    var itens = pub.itens, tot = 0, gen = { female: 0, male: 0, unknown: 0 }, idades = {};
    itens.forEach(function (x) { tot += x.alcance; gen[x.genero] = (gen[x.genero] || 0) + x.alcance; idades[x.idade] = (idades[x.idade] || 0) + x.alcance; });
    var gm = tot ? (gen.female / (gen.female + gen.male || 1)) * 100 : 0;
    var fem = Math.round(gm), mas = 100 - fem;
    var ordem = ["18-24", "25-34", "35-44", "45-54", "55-64", "65+"];
    var barras = ordem.filter(function (a) { return idades[a]; }).map(function (a) { return { nome: idadeNome(a), v: idades[a], txt: pct((idades[a] / tot) * 100, 0) }; });
    return '<div class="card"><h3>Quem está vendo seus anúncios</h3><p class="sub">Pessoas alcançadas por gênero e idade' + nota + "</p>" +
      '<div class="split"><span class="a" style="flex:' + fem + '">Mulheres ' + fem + '%</span><span class="b" style="flex:' + mas + '">Homens ' + mas + "%</span></div>" +
      hbars(barras, false) + "</div>";
  }

  function cardOnde(c) {
    var pos = c.p.posicionamentos, nota = notaJanela(pos, c.p);
    if (!pos || !pos.itens || !pos.itens.length) return '<div class="card"><h3>Onde aparecem</h3><div class="vazio">Sem dados neste período.</div></div>';
    var it = pos.itens, totImp = it.reduce(function (a, x) { return a + x.impressoes; }, 0), pl = {};
    it.forEach(function (x) { pl[x.plataforma] = (pl[x.plataforma] || 0) + x.impressoes; });
    var ig = Math.round(((pl.instagram || 0) / totImp) * 100), fb = Math.max(0, 100 - ig);
    var top = it.slice().sort(function (a, b) { return b.impressoes - a.impressoes; }).slice(0, 5).map(function (x) { return { nome: posNome(x.plataforma, x.posicao), v: x.impressoes, txt: pct((x.impressoes / totImp) * 100, 0) }; });
    return '<div class="card"><h3>Onde seus anúncios aparecem</h3><p class="sub">Participação nas visualizações' + nota + "</p>" +
      '<div class="split"><span class="a" style="flex:' + ig + '">Instagram ' + ig + '%</span><span class="b" style="flex:' + fb + '">Facebook ' + fb + "%</span></div>" +
      hbars(top, true) + "</div>";
  }

  function notaJanela(obj, p) {
    if (!obj || !obj.periodo) return "";
    if (obj.periodo.inicio === p.inicio && obj.periodo.fim === p.fim) return "";
    return " · dados de " + dm(obj.periodo.inicio) + " a " + dm(obj.periodo.fim);
  }

  function listaAnuncios(c) {
    var an = c.p.anuncios, itens = (an && an.itens) || [];
    if (!itens.length) return '<div class="vazio">Sem anúncios com entrega neste período.</div>';
    var nota = notaJanela(an, c.p);
    var cards = itens.slice().sort(function (a, b) { return (b.conversas + b.visitas_perfil) - (a.conversas + a.visitas_perfil); }).map(function (x) {
      var cp = S.camp[x.campanha_id] || {}, tipo = cp.tipo || "outro";
      var res = tipo === "seguidores" ? x.visitas_perfil : x.conversas, rot = tipo === "seguidores" ? "Visitas ao perfil" : "Conversas";
      var custo = div(x.gasto, res);
      return '<article class="item">' + (x.miniatura ? '<img class="thumb" loading="lazy" alt="" src="' + esc(x.miniatura) + '">' : "") +
        '<div class="item__topo"><h3 class="item__nome">' + esc(limpaNome(x.nome)) + '</h3><span class="chip ' + (tipo === "seguidores" ? "chip--cyan" : "chip--blue") + '">' + TIPO[tipo] + "</span></div>" +
        '<div class="item__nums"><div><small>' + rot + '</small><b class="num">' + int(res) + "</b></div><div><small>Custo por " + (tipo === "seguidores" ? "visita" : "conversa") + '</small><b class="num">' + brl(custo) + "</b></div>" +
        '<div><small>Pessoas alcançadas</small><b class="num">' + compact(x.alcance) + '</b></div><div><small>Investimento</small><b class="num">' + brl(x.gasto) + "</b></div></div></article>";
    }).join("");
    return (nota ? '<p class="tabela-nota" style="margin:-4px 0 10px">Anúncios' + nota.replace(" · dados de", ": dados de") + "</p>" : "") + '<div class="lista">' + cards + "</div>";
  }

  function porCampanha(c) {
    var m = {};
    c.p.diario.forEach(function (r) {
      var o = m[r.campanha_id] || (m[r.campanha_id] = { id: r.campanha_id, gasto: 0, impressoes: 0, alcance: 0, cliques_link: 0, conversas: 0, visitas_perfil: 0, seguidores_anuncio: 0, engajamentos: 0 });
      ["gasto", "impressoes", "alcance", "cliques_link", "conversas", "visitas_perfil", "seguidores_anuncio", "engajamentos"].forEach(function (k) { o[k] += r[k]; });
    });
    return Object.keys(m).map(function (id) {
      var o = m[id], cp = S.camp[id] || {};
      o.nome = cp.nome || id; o.tipo = cp.tipo || "outro"; o.status = cp.status || "";
      o.ctr = div(o.cliques_link, o.impressoes) * 100; o.cpm = div(o.gasto, o.impressoes) * 1000;
      var res = o.tipo === "seguidores" ? o.visitas_perfil : o.conversas;
      o.resultado = res; o.custo_res = div(o.gasto, res);
      o.custo_conv = div(o.gasto, o.conversas); o.custo_vis = div(o.gasto, o.visitas_perfil);
      return o;
    }).filter(function (o) { return o.gasto > 0 || o.impressoes > 0; });
  }

  function listaCampanhas(c) {
    var l = porCampanha(c).sort(function (a, b) { return b.gasto - a.gasto; });
    if (!l.length) return '<div class="vazio">Nenhuma campanha com entrega neste período.</div>';
    return '<div class="lista">' + l.map(function (o) {
      var seg = o.tipo === "seguidores", ativa = o.status === "ACTIVE";
      return '<article class="item"><div class="item__topo"><h3 class="item__nome">' + esc(limpaNome(o.nome)) + '</h3><span class="chip ' + (ativa ? "chip--on" : "") + '">' + (ativa ? "No ar" : "Pausada") + "</span></div>" +
        '<div><span class="chip ' + (seg ? "chip--cyan" : "chip--blue") + '">' + TIPO[o.tipo] + "</span></div>" +
        '<div class="item__nums"><div><small>' + (seg ? "Visitas ao perfil" : "Conversas") + '</small><b class="num">' + int(o.resultado) + "</b></div><div><small>Custo por " + (seg ? "visita" : "conversa") + '</small><b class="num">' + brl(o.custo_res) + "</b></div>" +
        (seg ? '<div><small>Novos seguidores</small><b class="num">' + int(o.seguidores_anuncio) + "</b></div>" : '<div><small>Cliques no link</small><b class="num">' + int(o.cliques_link) + "</b></div>") +
        '<div><small>Investimento</small><b class="num">' + brl(o.gasto) + "</b></div></div></article>";
    }).join("") + "</div>";
  }

  function glossario() {
    var g = [
      ["O que é “pessoas alcançadas”?", "É o número de pessoas diferentes que viram seus anúncios pelo menos uma vez. Se a mesma pessoa vê o anúncio três vezes, ela conta como uma só."],
      ["O que é uma “conversa no WhatsApp”?", "É quando alguém vê o anúncio, clica e começa uma conversa com vocês no WhatsApp. É o resultado mais próximo de um possível cliente."],
      ["Qual a diferença entre novos seguidores e seguidores dos anúncios?", "“Novos seguidores” é o crescimento total do perfil no período, já descontando quem deixou de seguir. “Vieram dos anúncios” são os que começaram a seguir logo depois de ver um anúncio."],
      ["O que é uma “visita ao perfil”?", "É quando a pessoa toca no anúncio e abre o perfil @internet10_ no Instagram. Muitas dessas pessoas acabam seguindo ou chamando no WhatsApp."],
      ["Como é calculado o custo por resultado?", "Dividimos o valor investido pelas campanhas daquele objetivo pelo número de resultados. Por exemplo: o valor das campanhas de WhatsApp dividido pelas conversas geradas."],
      ["O que significa “vs. anterior”?", "É a comparação com um período do mesmo tamanho imediatamente antes do escolhido. Se você vê os últimos 30 dias, comparamos com os 30 dias anteriores a eles."]
    ];
    return '<section class="sec">' + secHead("Entenda os números") + g.map(function (x) { return '<details class="glos"><summary>' + x[0] + "</summary><p>" + x[1] + "</p></details>"; }).join("") + "</section>";
  }

  /* ============================== VISÃO DETALHADA ============================== */
  var METRICAS = [
    { k: "gasto", t: "Investimento", f: brl, cor: "#0D3161" },
    { k: "impressoes", t: "Impressões", f: int, cor: "#236CBF" },
    { k: "cliques_link", t: "Cliques no link", f: int, cor: "#236CBF" },
    { k: "conversas", t: "Conversas (WhatsApp)", f: int, cor: "#236CBF" },
    { k: "visitas_perfil", t: "Visitas ao perfil", f: int, cor: "#41C7F8" },
    { k: "seguidores_anuncio", t: "Seguidores (anúncios)", f: int, cor: "#41C7F8" },
    { k: "engajamentos", t: "Engajamentos", f: int, cor: "#236CBF" }
  ];

  function renderDetalhe(c) {
    var t = c.t, pt = c.pt, tec = { tec: true };
    var grupo = function (titulo, arr) { return '<h3 style="margin:22px 0 10px;font-size:15px;color:var(--ink-2)">' + titulo + '</h3><div class="kpis kpis--auto">' + arr.join("") + "</div>"; };
    var K = function (rot, v, d, sub) { return kpi({ mini: 1, rot: rot, valor: v, delta: d, sub: sub }); };
    var aprox = t.alcance_exato ? "" : "≈ ";
    var h = secHead("Visão completa", "Todas as métricas do período, com comparação ao período anterior (" + (c.prev ? faixaTxt(c.prev.inicio, c.prev.fim) : "indisponível") + ").");
    h += grupo("Entrega", [
      K("Investimento", brl(t.gasto), delta(t.gasto, pt && pt.gasto, { neutro: true })),
      K("Impressões", int(t.impressoes), delta(t.impressoes, pt && pt.impressoes, tec)),
      K("Alcance", aprox + int(t.alcance), delta(t.alcance, pt && pt.alcance, tec), t.alcance_exato ? "" : "estimado para este intervalo"),
      K("Frequência", dec(t.frequencia, 2), delta(t.frequencia, pt && pt.frequencia, { tec: true, melhor: "baixo" }), "vezes por pessoa"),
      K("CPM", brl(t.cpm), delta(t.cpm, pt && pt.cpm, { tec: true, melhor: "baixo" }), "custo por mil impressões")
    ]);
    h += grupo("Cliques e engajamento", [
      K("Cliques no link", int(t.cliques_link), delta(t.cliques_link, pt && pt.cliques_link, tec)),
      K("CTR (link)", pct(t.ctr, 2), delta(t.ctr, pt && pt.ctr, tec)),
      K("CPC (link)", brl(t.cpc), delta(t.cpc, pt && pt.cpc, { tec: true, melhor: "baixo" })),
      K("Engajamentos", int(t.engajamentos), delta(t.engajamentos, pt && pt.engajamentos, tec), "curtidas, comentários, cliques…"),
      K("Taxa de engajamento", pct(t.taxa_eng, 2), delta(t.taxa_eng, pt && pt.taxa_eng, tec), "engajamentos ÷ impressões")
    ]);
    var gs = ganhosSeg(c.p.inicio, c.p.fim), gsp = c.prev ? ganhosSeg(c.prev.inicio, c.prev.fim) : null;
    var res = [
      K("Conversas (WhatsApp)", int(t.conversas), delta(t.conversas, pt && pt.conversas, tec)),
      K("Custo por conversa", brl(t.custo_conv), delta(t.custo_conv, pt && pt.custo_conv, { tec: true, melhor: "baixo" }), "campanhas de WhatsApp"),
      K("Visitas ao perfil", int(t.visitas_perfil), delta(t.visitas_perfil, pt && pt.visitas_perfil, tec)),
      K("Custo por visita", brl(t.custo_vis), delta(t.custo_vis, pt && pt.custo_vis, { tec: true, melhor: "baixo" }), "campanha de seguidores"),
      K("Seguidores via anúncios", int(t.seguidores_anuncio), delta(t.seguidores_anuncio, pt && pt.seguidores_anuncio, tec)),
      K("Custo por seguidor", brl(t.custo_seg), delta(t.custo_seg, pt && pt.custo_seg, { tec: true, melhor: "baixo" }), "campanha de seguidores")
    ];
    if (gs != null) res.push(K("Crescimento líquido no Instagram", (gs > 0 ? "+" : "") + int(gs), delta(gs, gsp, tec), "novos − quem deixou de seguir"));
    h += grupo("Resultados", res);

    // série
    h += '<section class="sec">' + secHead("Evolução diária", "Escolha a métrica. A linha tracejada mostra o mesmo dia do período anterior.") +
      '<div class="card"><div class="pills" id="d-pills">' + METRICAS.map(function (m) { return '<button class="pill" data-m="' + m.k + '" aria-pressed="' + (S.metrica === m.k) + '">' + m.t + "</button>"; }).join("") +
      '<label class="sw"><input type="checkbox" id="d-comp"' + (S.comparar ? " checked" : "") + '> Comparar com período anterior</label></div>' +
      '<div class="chart" id="d-graf"></div><div class="legenda" id="d-leg"></div></div></section>';

    // campanhas
    var camps = porCampanha(c);
    var tc = { gasto: t.gasto, impressoes: t.impressoes, cliques_link: t.cliques_link, ctr: t.ctr, cpm: t.cpm, conversas: t.conversas, visitas_perfil: t.visitas_perfil, seguidores_anuncio: t.seguidores_anuncio, engajamentos: t.engajamentos, custo_conv: t.custo_conv, custo_vis: t.custo_vis };
    var colsC = [
      { k: "nome", t: "Campanha", title: "nome", f: function (v) { return esc(v); } },
      { k: "tipo", t: "Objetivo", f: function (v) { return TIPO[v]; } },
      { k: "gasto", t: "Investimento", f: brl }, { k: "impressoes", t: "Impressões", f: int }, { k: "cliques_link", t: "Cliques link", f: int },
      { k: "ctr", t: "CTR", f: function (v) { return pct(v, 2); } }, { k: "cpm", t: "CPM", f: brl },
      { k: "conversas", t: "Conversas", f: int }, { k: "custo_conv", t: "Custo/conversa", f: brl },
      { k: "visitas_perfil", t: "Visitas perfil", f: int }, { k: "custo_vis", t: "Custo/visita", f: brl },
      { k: "seguidores_anuncio", t: "Seguidores", f: int }, { k: "engajamentos", t: "Engaj.", f: int }
    ];
    h += '<section class="sec">' + secHead("Campanhas") + tabela("t-camp", colsC, camps, { ordem: "gasto", total: tc, aria: "Campanhas" }) +
      '<p class="tabela-nota">Custo por conversa e por visita calculados com o investimento da própria campanha. Clique no título da coluna para ordenar.</p></section>';

    // diário
    var dias = c.serie.itens.map(function (d) { return Object.assign({}, d, { ctr: div(d.cliques_link, d.impressoes) * 100, cpm: div(d.gasto, d.impressoes) * 1000, dataf: d.data }); });
    var colsD = [
      { k: "data", t: c.serie.modo === "mes" ? "Mês" : c.serie.modo === "semana" ? "Semana" : "Dia", f: function (v, row) { return esc(rotuloLinha(v, c.serie.modo)); } },
      { k: "gasto", t: "Investimento", f: brl }, { k: "impressoes", t: "Impressões", f: int }, { k: "alcance", t: "Alcance (soma dos dias)", f: int },
      { k: "cliques_link", t: "Cliques link", f: int }, { k: "ctr", t: "CTR", f: function (v) { return pct(v, 2); } }, { k: "cpm", t: "CPM", f: brl },
      { k: "conversas", t: "Conversas", f: int }, { k: "visitas_perfil", t: "Visitas perfil", f: int }, { k: "seguidores_anuncio", t: "Seguidores", f: int }, { k: "engajamentos", t: "Engaj.", f: int }
    ];
    S._csv = { dias: { cols: colsD, rows: dias } };
    h += '<section class="sec">' + secHead(c.serie.modo === "mes" ? "Mês a mês em tabela" : c.serie.modo === "semana" ? "Semana a semana em tabela" : "Dia a dia em tabela") + '<div class="acoes"><button class="btn" id="d-csv">Baixar em planilha (CSV)</button></div>' +
      tabela("t-dia", colsD, dias, { ordem: "data", dir: "desc", total: Object.assign({}, tc, { alcance: null, data: null }), aria: "Resultados por " + c.serie.unidade }) +
      '<p class="tabela-nota">Dias com investimento zero não tiveram anúncios em veiculação. O “alcance” diário não pode ser somado entre dias (a mesma pessoa pode aparecer em vários); o alcance real do período está nos indicadores acima.</p></section>';

    // anúncios
    var an = c.p.anuncios, itens = ((an && an.itens) || []).map(function (x) {
      var cp = S.camp[x.campanha_id] || {};
      return Object.assign({}, x, { campanha: cp.nome || "", ctr: div(x.cliques_link, x.impressoes) * 100, cpm: div(x.gasto, x.impressoes) * 1000, freq: div(x.impressoes, x.alcance), custo_conv: div(x.gasto, x.conversas), custo_vis: div(x.gasto, x.visitas_perfil), nome_f: x.nome });
    });
    var colsA = [
      { k: "nome_f", t: "Anúncio", title: "campanha", f: function (v) { return esc(v); } },
      { k: "gasto", t: "Investimento", f: brl }, { k: "impressoes", t: "Impressões", f: int }, { k: "alcance", t: "Alcance", f: int }, { k: "freq", t: "Freq.", f: function (v) { return dec(v, 2); } },
      { k: "cliques_link", t: "Cliques link", f: int }, { k: "ctr", t: "CTR", f: function (v) { return pct(v, 2); } }, { k: "cpm", t: "CPM", f: brl },
      { k: "conversas", t: "Conversas", f: int }, { k: "custo_conv", t: "Custo/conv.", f: brl }, { k: "visitas_perfil", t: "Visitas perfil", f: int }, { k: "custo_vis", t: "Custo/visita", f: brl },
      { k: "seguidores_anuncio", t: "Seguidores", f: int }, { k: "engajamentos", t: "Engaj.", f: int }
    ];
    h += '<section class="sec">' + secHead("Anúncios (criativos)", notaJanela(an, c.p) ? "Dados de " + dm(an.periodo.inicio) + " a " + dm(an.periodo.fim) + "." : "") +
      (itens.length ? tabela("t-ads", colsA, itens, { ordem: "gasto", aria: "Anúncios" }) : '<div class="vazio">Sem anúncios com entrega neste período.</div>') + "</section>";

    // público
    var pub = c.p.publico, pi = ((pub && pub.itens) || []).map(function (x) { return Object.assign({}, x, { faixa: idadeNome(x.idade), gen: geneUm(x.genero), ctr: div(x.cliques_link, x.impressoes) * 100, ordem: x.idade.replace("+", "9") }); });
    var colsP = [
      { k: "faixa", t: "Faixa etária", f: function (v) { return esc(v); } }, { k: "gen", t: "Gênero", f: function (v) { return esc(v); } },
      { k: "gasto", t: "Investimento", f: brl }, { k: "impressoes", t: "Impressões", f: int }, { k: "alcance", t: "Alcance", f: int },
      { k: "cliques_link", t: "Cliques link", f: int }, { k: "ctr", t: "CTR", f: function (v) { return pct(v, 2); } }, { k: "conversas", t: "Conversas", f: int }, { k: "seguidores_anuncio", t: "Seguidores", f: int }
    ];
    h += '<section class="sec">' + secHead("Público (idade e gênero)", notaJanela(pub, c.p) ? "Dados de " + dm(pub.periodo.inicio) + " a " + dm(pub.periodo.fim) + "." : "") +
      (pi.length ? tabela("t-pub", colsP, pi, { ordem: "faixa", dir: "asc", aria: "Público" }) : '<div class="vazio">Sem dados de público.</div>') + "</section>";

    // posicionamentos
    var po = c.p.posicionamentos, pl = ((po && po.itens) || []), totG = pl.reduce(function (a, x) { return a + x.gasto; }, 0);
    var pli = pl.map(function (x) { return Object.assign({}, x, { local: platNome(x.plataforma) + " · " + posNome(x.plataforma, x.posicao).replace(/ do (Facebook|Instagram)$/, ""), pcgasto: div(x.gasto, totG) * 100, ctr: div(x.cliques_link, x.impressoes) * 100 }); });
    var colsL = [
      { k: "local", t: "Posicionamento", f: function (v) { return esc(v); } },
      { k: "gasto", t: "Investimento", f: brl }, { k: "pcgasto", t: "% do invest.", f: function (v) { return pct(v, 1); } }, { k: "impressoes", t: "Impressões", f: int }, { k: "alcance", t: "Alcance", f: int },
      { k: "cliques_link", t: "Cliques link", f: int }, { k: "ctr", t: "CTR", f: function (v) { return pct(v, 2); } }, { k: "conversas", t: "Conversas", f: int }, { k: "seguidores_anuncio", t: "Seguidores", f: int }
    ];
    h += '<section class="sec">' + secHead("Posicionamentos", notaJanela(po, c.p) ? "Dados de " + dm(po.periodo.inicio) + " a " + dm(po.periodo.fim) + "." : "") +
      (pli.length ? tabela("t-pos", colsL, pli, { ordem: "gasto", aria: "Posicionamentos" }) : '<div class="vazio">Sem dados de posicionamento.</div>') + "</section>";

    // seguidores
    h += '<section class="sec">' + secHead("Seguidores do Instagram (@" + esc((S.snap.conta || {}).instagram || "") + ")");
    if (S.seg && S.seg.atual) {
      var a = S.seg.atual;
      h += '<div class="kpis kpis--auto">' + K("Total de seguidores", int(a.total), "", "agora") + (gs != null ? K("Crescimento no período", (gs > 0 ? "+" : "") + int(gs), delta(gs, gsp, tec), "líquido") : "") +
        (ok(a.seguindo) ? K("Seguindo", int(a.seguindo)) : "") + (ok(a.midias) ? K("Publicações", int(a.midias)) : "") + "</div>" +
        '<div class="grid2" style="margin-top:14px"><div class="card"><h3>Total de seguidores</h3><div class="chart" id="d-seg-total"></div></div><div class="card"><h3>Ganho líquido por dia</h3><div class="chart" id="d-seg-dia"></div></div></div>' +
        '<p class="tabela-nota">O histórico do Instagram cobre os últimos 30 dias. Valores diários são o saldo entre quem passou a seguir e quem deixou de seguir.</p>';
    } else {
      h += '<div class="vazio">O total de seguidores do perfil aparece aqui assim que a conexão com o Instagram estiver ativa. Enquanto isso, o relatório mostra os seguidores que vieram dos anúncios.</div>';
    }
    h += "</section>";

    h += '<section class="sec">' + secHead("Notas sobre os dados") +
      '<div class="card" style="font-size:14px;color:var(--ink-2)"><p><b>Fonte:</b> Meta Ads (conta INTERNET10-ANUNCIOS) e Instagram. Valores em reais (BRL).</p><p style="margin-top:8px"><b>Resultados por objetivo:</b> “conversas” contam as iniciadas no WhatsApp; “visitas ao perfil” e “seguidores” vêm da campanha de seguidores; “seguidores via anúncios” são os atribuídos pela Meta aos anúncios.</p><p style="margin-top:8px"><b>Atribuição:</b> a Meta pode ajustar números dos últimos dias retroativamente, e pequenas diferenças (1–2 unidades) em relação ao Gerenciador de Anúncios são normais.</p></div></section>';
    return h;
  }

  /* ============================== gráficos ============================== */
  function desenharResumo(c) {
    var dias = c.serie.itens, labels = dias.map(c.serie.curto), un = c.serie.unidade;
    var xf = function (l) { return l; };
    var conv = dias.map(function (d) { return d.conversas; });
    var media = c.t.conversas / (c.t.dias_ativos || dias.length || 1);
    var sc = $("#r-sub-conv"); if (sc) sc.textContent = "Média de " + dec(media, 1) + " conversas por dia com anúncios no ar";
    Charts.draw($("#r-graf-conv"), {
      type: "bar", labels: labels, xfmt: xf, series: [{ values: conv, color: "#236CBF" }], aria: "Conversas no WhatsApp por " + un,
      tip: function (i) { var d = dias[i]; return "<b>" + d.rotulo + "</b>" + (d.gasto > 0 ? "<small>" + int(d.conversas) + " conversas · " + brl(d.gasto) + " investidos</small>" : "<small>Sem anúncios neste " + un + "</small>"); }
    });
    var hist = S.seg && S.seg.historico && S.seg.historico.filter(function (x) { return x.data >= c.p.inicio && x.data <= c.p.fim; });
    var tit = $("#r-tit-seg"), sub = $("#r-sub-seg");
    if (hist && hist.length > 1) {
      tit.textContent = "Total de seguidores no Instagram";
      sub.textContent = "Hoje: " + int(S.seg.atual.total) + " seguidores";
      var vals = hist.map(function (x) { return x.total; }), mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals);
      var base = Math.max(0, mn - Math.max(5, (mx - mn) * 0.25));
      Charts.draw($("#r-graf-seg"), {
        type: "line", area: true, labels: hist.map(function (x) { return dm(x.data); }), xfmt: xf, series: [{ values: vals.map(function (v) { return v - base; }), color: "#41C7F8" }],
        yfmt: function (v) { return int(v + base); }, aria: "Total de seguidores por dia",
        tip: function (i) { var x = hist[i]; return "<b>" + dm(x.data) + "</b><small>" + int(x.total) + " seguidores (" + (x.ganhos >= 0 ? "+" : "") + int(x.ganhos) + " no dia)</small>"; }
      });
    } else {
      tit.textContent = "Novos seguidores pelos anúncios, por " + un;
      sub.textContent = "Total no período: " + int(c.t.seguidores_anuncio) + " seguidores vindos dos anúncios";
      Charts.draw($("#r-graf-seg"), {
        type: "bar", labels: labels, xfmt: xf, series: [{ values: dias.map(function (d) { return d.seguidores_anuncio; }), color: "#41C7F8" }], aria: "Novos seguidores por " + un,
        tip: function (i) { var d = dias[i]; return "<b>" + d.rotulo + "</b><small>" + int(d.seguidores_anuncio) + " novos seguidores</small>"; }
      });
    }
  }

  function desenharDetalhe(c) {
    var m = METRICAS.filter(function (x) { return x.k === S.metrica; })[0] || METRICAS[0];
    var dias = c.serie.itens, labels = dias.map(c.serie.curto), un = c.serie.unidade;
    var prevDias = c.prevDias;
    var useP = S.comparar && c.serie.modo === "dia" && prevDias && prevDias.length === dias.length;
    Charts.draw($("#d-graf"), {
      type: "bar", labels: labels, xfmt: function (l) { return l; }, series: [{ values: dias.map(function (d) { return d[m.k]; }), color: m.cor }],
      prev: useP ? prevDias.map(function (d) { return d[m.k]; }) : null, yfmt: m.k === "gasto" ? function (v) { return "R$ " + Charts.compact(v); } : null, aria: m.t + " por " + un,
      tip: function (i) {
        var d = dias[i], extra = useP ? "<small>Período anterior (" + dm(prevDias[i].data) + "): " + m.f(prevDias[i][m.k]) + "</small>" : "";
        return "<b>" + d.rotulo + "</b><small>" + m.t + ": " + m.f(d[m.k]) + "</small>" + extra;
      }
    });
    $("#d-leg").innerHTML = '<span><i style="background:' + m.cor + '"></i>' + m.t + " (período atual)</span>" + (useP ? '<span><i class="dash"></i>Período anterior</span>' : "");
    if (S.seg && S.seg.historico && $("#d-seg-total")) {
      var hist = S.seg.historico.filter(function (x) { return x.data >= c.p.inicio && x.data <= c.p.fim; });
      if (hist.length > 1) {
        var vals = hist.map(function (x) { return x.total; }), mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals), base = Math.max(0, mn - Math.max(5, (mx - mn) * 0.25));
        Charts.draw($("#d-seg-total"), { type: "line", area: true, labels: hist.map(function (x) { return x.data; }), xfmt: dm, series: [{ values: vals.map(function (v) { return v - base; }), color: "#41C7F8" }], yfmt: function (v) { return int(v + base); }, aria: "Total de seguidores", tip: function (i) { return "<b>" + dm(hist[i].data) + "</b><small>" + int(hist[i].total) + " seguidores</small>"; } });
        Charts.draw($("#d-seg-dia"), { type: "bar", labels: hist.map(function (x) { return x.data; }), xfmt: dm, series: [{ values: hist.map(function (x) { return Math.max(0, x.ganhos); }), color: "#236CBF" }], aria: "Ganho líquido por dia", tip: function (i) { return "<b>" + dm(hist[i].data) + "</b><small>" + (hist[i].ganhos >= 0 ? "+" : "") + int(hist[i].ganhos) + " seguidores</small>"; } });
      } else { $("#d-seg-total").innerHTML = '<div class="vazio">Escolha um período dentro dos últimos 30 dias.</div>'; $("#d-seg-dia").innerHTML = ""; }
    }
  }

  /* ============================== renderização geral ============================== */
  var ctx = null;
  function renderTudo() {
    if (!ctx) return;
    var vR = $("#view-resumo"), vD = $("#view-detalhe");
    vR.hidden = S.view !== "resumo"; vD.hidden = S.view !== "detalhe";
    if (S.view === "resumo") { vR.innerHTML = renderResumo(ctx); desenharResumo(ctx); }
    else { vD.innerHTML = renderDetalhe(ctx); desenharDetalhe(ctx); }
    $$(".tab").forEach(function (b) { b.setAttribute("aria-selected", String(b.dataset.view === S.view)); });
  }

  function atualizarFaixa() {
    var el = $("#faixa");
    if (!ctx) { el.innerHTML = ""; return; }
    el.innerHTML = "<b>" + esc(rotuloPeriodo()) + "</b> · " + faixaTxt(ctx.p.inicio, ctx.p.fim) + (ctx.prev ? " · comparado a " + faixaTxt(ctx.prev.inicio, ctx.prev.fim) : "") + (S.cortado && S.preset !== "tudo" ? " · os dados começam em " + longa(S.disp.inicio) : "");
    var gen = S.geradoEm ? new Date(S.geradoEm) : null;
    var txt = gen && !isNaN(gen) ? new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).format(gen).replace(",", " às") : "";
    var meta = S.modo === "api" ? "<b>Ao vivo</b><br>Atualizado " + esc(txt) : "<b>Dados até " + dmy(S.snap.periodo_disponivel.fim) + "</b><br><span class=\"hide-sm\">Atualizado " + esc(txt) + "</span>";
    $("#topo-meta").innerHTML = meta;
    $("#rodape-fonte").textContent = S.modo === "api"
      ? "Dados do Meta Ads e do Instagram, consultados ao vivo. Valores em reais."
      : "Dados do Meta Ads até " + dmy(S.snap.periodo_disponivel.fim) + ". Valores em reais.";
  }

  function recarregar() {
    var r = resolverPeriodo(), pr = periodoAnterior(r), meu = (S.seq = (S.seq || 0) + 1);
    var host = $("#view-" + (S.view === "resumo" ? "resumo" : "detalhe"));
    host.innerHTML = '<div class="skeleton" style="height:240px"></div><div class="kpis"><div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div></div>';
    var pa = carregarPeriodo(r.inicio, r.fim), pb = pr ? carregarPeriodo(pr.inicio, pr.fim).catch(function () { return null; }) : Promise.resolve(null);
    return Promise.all([pa, pb]).then(function (res) {
      if (meu !== S.seq) return;
      var p = res[0], pv = res[1];
      S.camp = campMapDe(p.campanhas && p.campanhas.length ? p.campanhas : S.snap.campanhas);
      if (pv && pv.campanhas) pv.campanhas.forEach(function (x) { if (!S.camp[x.id]) S.camp[x.id] = x; });
      ctx = { p: p, t: resumir(p), dias: porDia(p), serie: agrupar(porDia(p)), prev: pv ? { inicio: pv.inicio, fim: pv.fim } : null, pt: pv ? resumir(pv) : null, prevDias: pv ? porDia(pv) : null };
      S.geradoEm = p.gerado_em || S.snap.gerado_em;
      atualizarFaixa(); renderTudo();
    }).catch(function (e) {
      if (S.modo === "api") { S.modo = "snapshot"; S.cache = {}; ajustarLimites(); return recarregar(); }
      host.innerHTML = '<div class="vazio">Não foi possível carregar os dados agora. Tente novamente em instantes.</div>';
      if (window.console) console.error(e);
    });
  }

  /* ============================== controles ============================== */
  function ajustarLimites() {
    var sn = S.snap;
    if (S.modo === "api") { S.ref = add(hojeSP(), -1); S.maxData = hojeSP(); S.disp = { inicio: add(hojeSP(), -400), fim: S.maxData }; }
    else { S.ref = sn.periodo_disponivel.fim; S.maxData = S.ref; S.disp = { inicio: sn.periodo_disponivel.inicio, fim: S.ref }; }
    var cu = $("#de"), ca = $("#ate");
    cu.min = ca.min = S.disp.inicio; cu.max = ca.max = S.maxData;
    var op = $("#preset option[value=tudo]"); if (op) op.textContent = S.modo === "api" ? "Últimos 90 dias" : "Todo o período disponível";
  }
  function sincronizarUrl() {
    try {
      var q = new URLSearchParams();
      if (S.preset !== "30d") q.set("periodo", S.preset);
      if (S.preset === "custom" && S.de && S.ate) { q.set("de", S.de); q.set("ate", S.ate); }
      history.replaceState(null, "", location.pathname + (q.toString() ? "?" + q.toString() : "") + "#" + S.view);
    } catch (e) { /* ignora */ }
  }

  function ligarEventos() {
    $$(".tab").forEach(function (b) {
      b.addEventListener("click", function () { S.view = b.dataset.view; sincronizarUrl(); renderTudo(); window.scrollTo({ top: 0, behavior: "smooth" }); if (!ctx) recarregar(); });
    });
    $("#preset").addEventListener("change", function (e) {
      S.preset = e.target.value;
      $(".periodo__custom").classList.toggle("on", S.preset === "custom");
      if (S.preset === "custom") { var r = ctx ? ctx.p : { inicio: add(S.ref, -29), fim: S.ref }; S.de = r.inicio; S.ate = r.fim; $("#de").value = S.de; $("#ate").value = S.ate; }
      sincronizarUrl(); recarregar();
    });
    function custom() {
      var a = $("#de").value, b = $("#ate").value;
      if (!a || !b) return;
      if (a > b) { var x = a; a = b; b = x; $("#de").value = a; $("#ate").value = b; }
      S.de = a; S.ate = b; S.preset = "custom"; sincronizarUrl(); recarregar();
    }
    $("#de").addEventListener("change", custom); $("#ate").addEventListener("change", custom);
    document.addEventListener("click", function (e) {
      var th = e.target.closest && e.target.closest("th[data-sort]");
      if (th) {
        var id = th.dataset.tab, k = th.dataset.sort, st = S.ord[id] || { k: k, dir: "desc" };
        if (st.k === k) st.dir = st.dir === "desc" ? "asc" : "desc"; else { st.k = k; st.dir = "desc"; }
        S.ord[id] = st; renderTudo(); return;
      }
      var pill = e.target.closest && e.target.closest(".pill");
      if (pill) { S.metrica = pill.dataset.m; renderTudo(); return; }
      if (e.target.id === "d-csv") { var cs = S._csv.dias; baixarCSV("internet10-dia-a-dia.csv", cs.cols, cs.rows); }
    });
    document.addEventListener("change", function (e) { if (e.target.id === "d-comp") { S.comparar = e.target.checked; renderTudo(); } });
  }

  /* ============================== início ============================== */
  function boot() {
    var q = new URLSearchParams(location.search);
    var hash = location.hash.replace("#", "");
    if (hash === "detalhado" || hash === "detalhe") S.view = "detalhe";
    return getJSON("dados/snapshot.json").then(function (sn) {
      S.snap = sn; S.geradoEm = sn.gerado_em;
      S.camp = campMapDe(sn.campanhas);
      var p = q.get("periodo"); if (p && ["7d", "14d", "30d", "mes", "mes_passado", "ano", "tudo", "custom"].indexOf(p) > -1) S.preset = p;
      if (q.get("de") && q.get("ate")) { S.de = q.get("de"); S.ate = q.get("ate"); S.preset = "custom"; }
      $("#preset").value = S.preset; $(".periodo__custom").classList.toggle("on", S.preset === "custom");
      ligarEventos();
      // tenta o modo ao vivo (se a Vercel já estiver conectada à Meta)
      S.modo = "api"; ajustarLimites();
      var ontem = S.ref;
      return getJSON("/api/dados?since=" + add(ontem, -6) + "&until=" + ontem, 20000).then(function (j) {
        if (!j || j.erro || !j.diario) throw new Error("api indisponível");
      }).catch(function () { S.modo = "snapshot"; ajustarLimites(); }).then(function () {
        if (S.preset === "custom" && S.de) { $("#de").value = S.de; $("#ate").value = S.ate; }
        // seguidores (opcional)
        var segP = getJSON("/api/seguidores", 20000).then(function (j) { if (j && !j.erro && j.atual) S.seg = j; }).catch(function () { /* sem conexão com o Instagram */ });
        return segP.then(recarregar);
      });
    }).catch(function (e) {
      $("#view-resumo").innerHTML = '<div class="vazio">Não foi possível carregar o relatório. Atualize a página.</div>';
      if (window.console) console.error(e);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
