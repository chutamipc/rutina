"use strict";
/* Graficas y piezas que dibujan datos: lineas, mini lineas, rayas (una por
   serie), barras y el disco del inicio.
   Las lineas son SVG que se estira al ancho disponible
   (preserveAspectRatio="none"); los trazos no se deforman gracias a
   vector-effect y los textos van en HTML para que siempre se lean igual. */

var graficaN = 0;
function pasoBonito(rango) {
  var bruto = rango / 3, mag = Math.pow(10, Math.floor(Math.log10(bruto))), r = bruto / mag;
  return (r <= 1 ? 1 : r <= 2 ? 2 : r <= 2.5 ? 2.5 : r <= 5 ? 5 : 10) * mag;
}
/* series: [{ nombre, clase: "s-tiza"|"s-pierna"|..., puntos: [{fecha, v, t}], marcas: bool, area: bool, solo: bool }]
     t = texto propio para el globo (si no, el valor con su unidad); solo = puntos sin linea.
   o: { desde, hasta, unidad, dec, vacio, titulo, rangoMin,
        meta: { v, txt }              linea de referencia punteada
        bandas: [{ desde, hasta, txt }] } fondos con nombre (fases) */
function grafico(series, o) {
  o = o || {};
  var todos = [];
  series.forEach(function (s) { s.puntos.forEach(function (p) { todos.push(p); }); });
  if (todos.length < 2) return '<p class="vacio">' + esc(o.vacio || "Con 2 datos o más aparece la gráfica.") + "</p>";
  var fechas = todos.map(function (p) { return p.fecha; }).sort();
  var desde = o.desde || fechas[0], hasta = o.hasta || fechas[fechas.length - 1], span = Math.max(1, diasEntre(desde, hasta));
  var vals = todos.map(function (p) { return p.v; }); if (o.meta) vals.push(o.meta.v);
  var min = Math.min.apply(null, vals), max = Math.max.apply(null, vals);
  var paso = pasoBonito(Math.max(max - min, o.rangoMin || 1)), lo = Math.floor(min / paso) * paso, hi = Math.ceil(max / paso) * paso;
  if (hi - lo < paso * 2) hi = lo + paso * 2;
  function X(f) { return Math.max(0, Math.min(100, diasEntre(desde, f) / span * 100)); }
  function Y(val) { return (1 - (val - lo) / (hi - lo)) * 100; }
  function xy(p) { return X(p.fecha).toFixed(2) + "," + Y(p.v).toFixed(2); }
  var id = "g" + (++graficaN), svg = "", ejeY = "", ejeX = "", fondo = "", porX = {}, k;
  (o.bandas || []).forEach(function (b) {
    var x1 = X(b.desde < desde ? desde : b.desde), x2 = X(b.hasta > hasta ? hasta : b.hasta); if (x2 - x1 < 1) return;
    fondo += '<span class="g-banda" style="left:' + x1.toFixed(2) + "%;width:" + (x2 - x1).toFixed(2) + '%">' + (x2 - x1 > 22 ? "<b>" + esc(b.txt) + "</b>" : "") + "</span>";
  });
  for (var t = lo; t <= hi + paso / 2; t += paso) {
    svg += '<line class="g-rej" x1="0" x2="100" y1="' + Y(t).toFixed(2) + '" y2="' + Y(t).toFixed(2) + '" vector-effect="non-scaling-stroke"/>';
    ejeY += '<span style="top:' + Y(t).toFixed(2) + '%">' + fmt(t, paso % 1 ? 1 : 0) + "</span>";
  }
  var nx = Math.min(4, span); for (k = 0; k <= nx; k++) ejeX += "<span>" + bonita(sumarDias(desde, Math.round(span * k / nx))) + "</span>";
  if (o.meta) svg += '<line class="g-meta" x1="0" x2="100" y1="' + Y(o.meta.v).toFixed(2) + '" y2="' + Y(o.meta.v).toFixed(2) + '" vector-effect="non-scaling-stroke"/>';
  series.forEach(function (s, i) {
    var pts = s.puntos.slice().sort(porFecha), g = '<g class="' + s.clase + '">';
    if (s.area && pts.length > 1) g += '<defs><linearGradient id="' + id + "-" + i + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="g-stop" stop-opacity=".18"/><stop offset="1" class="g-stop" stop-opacity="0"/></linearGradient></defs>' +
      '<path fill="url(#' + id + "-" + i + ')" d="M' + X(pts[0].fecha).toFixed(2) + ",100 L" + pts.map(xy).join(" L") + " L" + X(pts[pts.length - 1].fecha).toFixed(2) + ',100 Z"/>';
    if (!s.solo && pts.length > 1) g += '<polyline class="g-linea" points="' + pts.map(xy).join(" ") + '" vector-effect="non-scaling-stroke"/>';
    if (s.marcas || s.solo) g += pts.map(function (p) { return '<path class="g-marca" d="M' + X(p.fecha).toFixed(2) + " " + Y(p.v).toFixed(2) + 'h0" vector-effect="non-scaling-stroke"/>'; }).join("");
    svg += g + "</g>";
    pts.forEach(function (p) {
      var c = porX[p.fecha] || (porX[p.fecha] = { x: +X(p.fecha).toFixed(2), y: +Y(p.v).toFixed(2), c: s.clase, f: bonita(p.fecha), l: [] });
      c.y = +Y(p.v).toFixed(2); c.c = s.clase;
      c.l.push([s.clase, p.t || fmt(p.v, o.dec == null ? 1 : o.dec) + (o.unidad ? " " + o.unidad : ""), series.length > 1 ? s.nombre.toLowerCase() : ""]);
    });
  });
  var tip = Object.keys(porX).sort().map(function (f) { return porX[f]; });
  var leyenda = series.length > 1 ? '<div class="g-ley">' + series.map(function (s) { return '<span class="' + s.clase + '"><i class="' + (s.solo ? "punto" : "raya") + '"></i>' + esc(s.nombre) + "</span>"; }).join("") + "</div>" : "";
  return '<figure class="graf" data-g="' + esc(JSON.stringify(tip)) + '"><div class="g-caja"><div class="g-ejey" aria-hidden="true">' + ejeY + "</div>" +
    '<div class="g-dibujo" tabindex="0" role="group" aria-label="' + esc(o.titulo || "Gráfica") + ", del " + bonita(desde) + " al " + bonita(hasta) + '. Usa las flechas para leer cada valor.">' + fondo +
    '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' + svg + "</svg>" +
    (o.meta ? '<span class="g-meta-txt" style="top:' + Y(o.meta.v).toFixed(2) + '%">' + esc(o.meta.txt) + "</span>" : "") +
    '<i class="g-guia" hidden></i><i class="g-punto" hidden></i><span class="g-tip" role="status" hidden></span></div></div>' +
    '<div class="g-ejex" aria-hidden="true">' + ejeX + "</div>" + leyenda + "</figure>";
}

/* ---------- Valor al tocar, pasar el mouse o usar las flechas ---------- */
function puntosDe(caja) { try { return JSON.parse(caja.closest(".graf").dataset.g || "[]"); } catch (e) { return []; } }
function mostrarPunto(caja, pts, i) {
  var p = pts[i]; if (!p) return;
  var guia = $(".g-guia", caja), punto = $(".g-punto", caja), tip = $(".g-tip", caja);
  caja.dataset.i = i; guia.hidden = punto.hidden = tip.hidden = false;
  guia.style.left = punto.style.left = p.x + "%"; punto.style.top = p.y + "%"; punto.className = "g-punto " + p.c;
  tip.innerHTML = "<small>" + esc(p.f) + "</small>" + p.l.map(function (x) { return '<span class="' + x[0] + '"><i></i><b>' + esc(x[1]) + "</b>" + (x[2] ? " " + esc(x[2]) : "") + "</span>"; }).join("");
  tip.classList.toggle("izq", p.x > 55);
  tip.style.left = p.x + "%";
}
function moverGuia(ev) {
  var caja = ev.target.closest && ev.target.closest(".g-dibujo"); if (!caja) return;
  var pts = puntosDe(caja); if (!pts.length) return;
  var r = caja.getBoundingClientRect(), xp = (ev.clientX - r.left) / r.width * 100, m = 0;
  pts.forEach(function (p, i) { if (Math.abs(p.x - xp) < Math.abs(pts[m].x - xp)) m = i; });
  mostrarPunto(caja, pts, m);
}
function ocultarGuia(ev) {
  var caja = ev.target.closest && ev.target.closest(".g-dibujo"); if (!caja || ev.pointerType === "touch" || (ev.relatedTarget && caja.contains(ev.relatedTarget))) return;
  $$(".g-guia, .g-punto, .g-tip", caja).forEach(function (el) { el.hidden = true; });
}
document.addEventListener("pointermove", moverGuia);
document.addEventListener("pointerdown", moverGuia);
document.addEventListener("pointerout", ocultarGuia);
document.addEventListener("focusout", ocultarGuia);
document.addEventListener("keydown", function (ev) {
  var caja = ev.target.classList && ev.target.classList.contains("g-dibujo") ? ev.target : null; if (!caja || (ev.key !== "ArrowLeft" && ev.key !== "ArrowRight")) return;
  var pts = puntosDe(caja), i = caja.dataset.i == null || $(".g-tip", caja).hidden ? pts.length - 1 : +caja.dataset.i + (ev.key === "ArrowLeft" ? -1 : 1);
  ev.preventDefault(); mostrarPunto(caja, pts, Math.max(0, Math.min(pts.length - 1, i)));
});

/* ---------- Mini linea para los indicadores ---------- */
function chispa(puntos, clase) {
  if (puntos.length < 2) return "";
  var vs = puntos.map(function (p) { return p.v; }), min = Math.min.apply(null, vs), max = Math.max.apply(null, vs), r = max - min || 1;
  var a = puntos[0].fecha, sp = Math.max(1, diasEntre(a, puntos[puntos.length - 1].fecha));
  var xy = puntos.map(function (p) { return (diasEntre(a, p.fecha) / sp * 96 + 1).toFixed(1) + " " + (26 - (p.v - min) / r * 22).toFixed(1); });
  return '<svg class="chispa ' + (clase || "s-tiza") + '" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true"><polyline points="' + xy.join(" ") + '" vector-effect="non-scaling-stroke"/><path d="M' + xy[xy.length - 1] + 'h0" vector-effect="non-scaling-stroke"/></svg>';
}

/* ---------- Rayas: una por serie, como marcas de tiza ----------
   Llenas las hechas, a medias las medias series y vacias las que faltan. */
function rayas(hecho, total, etiqueta) {
  var tope = Math.ceil(total), n = Math.max(tope, Math.ceil(hecho)), h = "";
  for (var i = 0; i < n; i++) h += '<i class="' + (hecho >= i + 1 ? "si" : hecho > i ? "media" : "no") + (i >= tope ? " extra" : "") + '"></i>';
  return '<span class="rayas" role="img" aria-label="' + esc(etiqueta) + '">' + h + "</span>";
}

/* ---------- Barras apiladas por tipo de dia ----------
   Pierna abajo, luego torso y hombros y brazos. El total va sobre cada barra; el
   detalle sale al tocarla o enfocarla. o.meta dibuja la linea de la meta. */
var TIPOS = [["pierna", "Pierna"], ["torso", "Torso"], ["brazos", "Hombros y brazos"]];
function leyendaTipos(extra) { return '<div class="g-ley">' + TIPOS.map(function (t) { return '<span class="t-' + t[0] + '"><i class="pt" aria-hidden="true"></i>' + t[1] + "</span>"; }).join("") + (extra || "") + "</div>"; }
function barras(items, o) {
  var alto = function (x) { return (Math.min(x, o.max) / o.max * 100).toFixed(2) + "%"; };
  var cols = items.map(function (it, i) {
    var partes = TIPOS.map(function (t) { return it.tipos[t[0]] ? '<i class="t-' + t[0] + '" style="flex-grow:' + it.tipos[t[0]] + '"></i>' : ""; }).join("");
    var detalle = TIPOS.filter(function (t) { return it.tipos[t[0]]; }).map(function (t) { return t[1].toLowerCase() + " " + it.tipos[t[0]]; }).join(", ");
    var tip = it.nombre + ": " + it.total + (it.total === 1 ? " día" : " días") + (detalle ? " (" + detalle + ")" : "");
    var k = Math.max(1, Math.floor(items.length / 3)), lado = i < k ? " izq" : i >= items.length - k ? " der" : "";
    return '<div class="b-col' + (it.actual ? " actual" : "") + lado + '" tabindex="0" role="img" aria-label="' + esc(tip) + '" data-tip="' + esc(tip) + '">' +
      '<span class="b-val">' + it.total + '</span><span class="b-pila" style="height:' + alto(it.total) + '">' + partes + '</span><span class="b-x">' + esc(it.etiqueta) + "</span></div>";
  }).join("");
  return '<figure class="barras' + (items.length > 7 ? " densa" : "") + '"><figcaption class="sr">' + esc(o.titulo) + '</figcaption><div class="b-caja"><div class="b-ejey" aria-hidden="true">' +
    o.marcas.map(function (m) { return '<span style="bottom:' + alto(m) + '">' + m + "</span>"; }).join("") + '</div><div class="b-plot">' +
    o.marcas.map(function (m) { return '<i class="b-rej" style="bottom:' + alto(m) + '"></i>'; }).join("") + '<div class="b-cols">' + cols + "</div>" +
    (o.meta ? '<i class="b-meta" style="bottom:' + alto(o.meta) + '"></i><span class="b-meta-txt" style="bottom:' + alto(o.meta) + '">Meta ' + o.meta + "</span>" : "") + "</div></div>" + leyendaTipos() + "</figure>";
}

/* ---------- El disco del inicio ----------
   Un disco de pesas visto de frente con el color de la sesion. El centro dice
   cuantas series llevas y la linea de tiza del borde se llena con cada una. */
function disco(centro, abajo, grabado, minutos, avance) {
  var r = 96, largo = 2 * Math.PI * r;
  return '<svg class="plato" viewBox="0 0 200 200" aria-hidden="true"><defs><path id="plato-a" d="M37.5 100a62.5 62.5 0 0 1 125 0"/><path id="plato-b" d="M26.5 100a73.5 73.5 0 0 0 147 0"/></defs>' +
    '<circle class="plato-pista" cx="100" cy="100" r="' + r + '"/>' +
    (avance > 0 ? '<circle class="plato-avance" cx="100" cy="100" r="' + r + '" transform="rotate(-90 100 100)" stroke-dasharray="' + (largo * Math.min(1, avance)).toFixed(1) + " " + largo.toFixed(1) + '"/>' : "") +
    '<circle class="plato-goma" cx="100" cy="100" r="89"/><circle class="plato-surco" cx="100" cy="100" r="82"/><circle class="plato-surco" cx="100" cy="100" r="55"/>' +
    '<text class="plato-letra"><textPath href="#plato-a" startOffset="50%">' + esc(grabado) + '</textPath></text><text class="plato-letra"><textPath href="#plato-b" startOffset="50%">' + esc(minutos) + "</textPath></text>" +
    '<circle class="plato-centro" cx="100" cy="100" r="48"/><text class="plato-num" x="100" y="' + (abajo ? 108 : 116) + '">' + esc(centro) + "</text>" + (abajo ? '<text class="plato-sub" x="100" y="127">' + esc(abajo) + "</text>" : "") + "</svg>";
}
