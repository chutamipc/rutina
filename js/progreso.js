"use strict";
/* PROGRESO: Cuerpo (peso, cintura, medidas, fotos), Fuerza (por ejercicio),
   Series (cuantas recibe cada musculo) y Constancia (calendario, habitos, sueno
   e historial). */

var progSec = "cuerpo", ejSel = null, histSel = "todas", fotos = [], cmpA = null, cmpB = null;
/* Mes y dia elegidos en Constancia, semana elegida en Series y agrupacion de las barras. */
var mesSel = null, diaSel = null, semSel = null, barrasPor = "semana";
var TIPOS_FOTO = [["frente", "Frente"], ["perfil", "Perfil"], ["espalda", "Espalda"]];

function vistaProgreso() {
  var secs = { cuerpo: secCuerpo, fuerza: secFuerza, series: secSeries, constancia: secConstancia };
  return '<header class="vista-cab"><h1>Progreso</h1></header>' + selector("Secciones de progreso", "prog", [["cuerpo", "Cuerpo"], ["fuerza", "Fuerza"], ["series", "Series"], ["constancia", "Constancia"]], progSec) +
    '<div class="prog">' + secs[progSec]() + "</div>";
}
function tabla(cab, filas) { return '<div class="scroll"><table class="tabla"><thead><tr>' + cab.map(function (c, i) { return '<th scope="col"' + (i ? ' class="n"' : "") + ">" + c + "</th>"; }).join("") + "</tr></thead><tbody>" + filas + "</tbody></table></div>"; }
function plegado(titulo, cuerpo, abierto) { return '<details class="mini-lista"' + (abierto ? " open" : "") + "><summary>" + titulo + "</summary>" + cuerpo + "</details>"; }

/* ---------- CUERPO ---------- */
function secCuerpo() {
  var s = hoy();
  return pesoCaja(s) + '<div class="tablero mitades"><div class="col">' + cinturaCaja(s) + potencialCaja() + '</div><div class="col">' + grasaCaja() + medidasCaja() + "</div></div>" + fotosCaja();
}
function pesoCaja(s) {
  var tp = tendenciaPeso(), kg = tp.length ? tp[tp.length - 1].v : null, meta = datos.metas.peso && datos.metas.peso.kg, pr = proyeccion(meta), aj = ajusteCalorias(), r = ultimoRitmo(s), nums = "";
  if (kg != null) {
    nums = '<div class="nums">' + num(fmt(kg, 1), "kg", "promedio de 7 días") + (tp.length > 1 ? num((kg > tp[0].v ? "+" : "") + fmt(kg - tp[0].v, 1), "kg", "desde el " + bonita(tp[0].fecha)) : "") +
      (r != null ? num((r > 0 ? "+" : "") + fmt(r, 2), "kg", "por semana en definición") : "") +
      (pr ? (pr.falta ? num(fmt(pr.falta, 1), "kg", "para tu meta de " + fmt(meta, 1) + ". " + (pr.medido ? "A tu ritmo" : "A 0.5 kg por semana") + ", hacia el " + bonita(pr.fecha)) : num("Listo", "", "llegaste a tu meta de " + fmt(meta, 1) + " kg")) : "") + "</div>";
  }
  var pts = datos.pesos.map(function (p) { return { fecha: p.fecha, v: p.kg }; }), bandas = PLAN.fases.filter(function (f) { return f.id === "mant"; }).map(function (f) { return { desde: f.desde, hasta: f.hasta, txt: "Mantenimiento" }; });
  var sem = promediosSemanales().slice(-12), filas = sem.map(function (w, i) {
    var a = i ? sem[i - 1] : null, ch = a ? (w.prom - a.prom) / (diasEntre(a.lunes, w.lunes) / 7) : null, f = faseDe(w.lunes), est = "–";
    if (f.def && w.lunes === lunesDe(f.desde)) est = "Agua"; else if (f.def && ch != null) est = ch > -0.25 ? "Lento" : ch < -0.9 ? "Rápido" : "Bien"; else if (f.id === "mant") est = "Mantener";
    return "<tr><td>" + bonita(w.lunes) + ' <span class="suave">(' + w.n + ')</span></td><td class="n">' + fmt(w.prom, 1) + ' kg</td><td class="n">' + (ch == null ? "–" : (ch > 0 ? "+" : "") + fmt(ch, 2)) + '</td><td class="n">' + est + "</td></tr>";
  }).reverse().join("");
  return '<section class="caja" id="peso"><h2>Peso</h2>' + nums +
    grafico([{ nombre: "Pesaje del día", clase: "s-suave", puntos: pts, solo: true }, { nombre: "Promedio de 7 días", clase: "s-tiza", puntos: tp, area: true }],
      { unidad: "kg", titulo: "Peso", vacio: "Con 2 pesajes o más aparece aquí tu gráfica de peso. Anótalos en Hoy.", bandas: bandas, meta: meta ? { v: meta, txt: "Meta " + fmt(meta, 1) } : null }) +
    '<p class="ajuste ' + aj.tipo + '">' + ico(aj.tipo === "ok" ? "check" : aj.tipo === "aviso" ? "triangle-alert" : "info") + "<span>" + esc(aj.txt) + "</span></p>" +
    '<form class="fila-form" id="meta" data-form="meta-peso"><label for="meta-kg">Tu meta de peso, en kg</label><div class="fila"><input id="meta-kg" type="number" inputmode="decimal" step="0.5" min="40" max="150" placeholder="kg" value="' + v(meta) + '"><button class="btn btn-sec">' + (meta ? "Cambiar" : "Guardar") + "</button></div></form>" +
    (sem.length ? plegado("Promedio de cada semana", tabla(["Semana del", "Promedio", "Cambio", "Ritmo"], filas) + '<p class="nota">Entre paréntesis, cuántos pesajes. La primera semana de cada bloque baja agua, por eso no cuenta para el ritmo.</p>') : "") +
    (pts.length ? plegado("Pesajes anotados", datos.pesos.slice(-21).reverse().map(function (p) { return filaDato(p.fecha, fmt(p.kg, 1) + " kg", "borrar-peso", "pesaje"); }).join("") + '<p class="nota">Para anotar o corregir otro día usa las flechas de Anota, en Hoy.</p>') : "") + "</section>";
}
function filaDato(f, txt, acc, que) {
  return '<div class="fila-dato"><span>' + bonita(f) + "</span><span>" + txt + '</span><button class="ico-btn" data-acc="' + acc + '" data-f="' + f + '" aria-label="Borrar ' + que + " del " + bonita(f) + '">' + ico("trash-2") + "</button></div>";
}
function cinturaCaja(s) {
  var c = datos.cinturas.map(function (x) { return { fecha: x.fecha, v: x.cm }; }), u = c[c.length - 1];
  return '<section class="caja" id="cintura"><h2>Cintura</h2>' + (u ? '<div class="nums">' + num(fmt(u.v, 1), "cm", "el " + bonita(u.fecha)) + (c.length > 1 ? num((u.v > c[0].v ? "+" : "") + fmt(u.v - c[0].v, 1), "cm", "desde el " + bonita(c[0].fecha)) : "") + "</div>" : "") +
    '<form class="fila-form" data-form="cintura"><p class="nota">Cada lunes en la mañana, antes de desayunar, a la altura del ombligo y sin meter la panza. Es tu mejor señal de que bajas grasa.</p><div class="fila"><label class="sr" for="cintura-fecha">Fecha</label><input id="cintura-fecha" type="date" value="' + s + '" max="' + s + '"><label class="sr" for="cintura-cm">Cintura en cm</label><input id="cintura-cm" type="number" inputmode="decimal" step="0.1" placeholder="cm"><button class="btn btn-sec">Guardar</button></div></form>' +
    grafico([{ nombre: "Cintura", clase: "s-tiza", puntos: c, marcas: true, area: true }], { unidad: "cm", titulo: "Cintura", vacio: "Con 2 medidas aparece la gráfica.", rangoMin: 2 }) +
    (c.length ? plegado("Medidas anotadas", datos.cinturas.slice(-12).reverse().map(function (x) { return filaDato(x.fecha, fmt(x.cm, 1) + " cm", "borrar-cintura", "cintura"); }).join("")) : "") + "</section>";
}
function grasaCaja() {
  var ci = ultimoValor("cintura"), cu = ultimoValor("cuello"), est = ultimoValor("estatura"), peso = pesoActual(), bf = grasaMarina(ci, cu, est);
  if (bf == null) return caja("Grasa y músculo", '<p class="vacio">Guarda cintura, cuello y estatura en Medidas y aquí aparece tu porcentaje de grasa estimado.</p>');
  var h = '<div class="nums">' + num(fmt(bf, 1), "%", "de grasa");
  if (peso) {
    var magra = peso * (1 - bf / 100), m = est / 100, ffmi = magra / (m * m) + 6.1 * (1.8 - m);
    h += num(fmt(magra, 1), "kg", "de masa magra") + num(fmt(ffmi, 1), "", "FFMI") + "</div>" +
      "<p>Con el músculo que tienes hoy pesarías <b>" + fmt(magra / 0.88, 1) + " kg al 12 %</b> de grasa y <b>" + fmt(magra / 0.9, 1) + " kg al 10 %</b>.</p>" +
      '<p class="nota">Usa tu última cintura (' + fmt(ci, 1) + " cm). El FFMI mide cuánto músculo tienes para tu estatura: cerca de 20 es lo promedio, 22 es muy entrenado y 24 a 25 es el techo natural aproximado. Es una estimación por el método de la Marina de EE. UU.; compárala contigo mismo cada mes.</p>";
  } else h += "</div>";
  return caja("Grasa y músculo", h);
}
function medidasCaja() {
  var cols = [["peso", "Peso"], ["cintura", "Cintura"], ["cuello", "Cuello"], ["cadera", "Cadera"], ["pecho", "Pecho"], ["brazoCon", "Brazo"], ["antebrazo", "Antebrazo"], ["muslo", "Muslo"], ["pantorrilla", "Pantorrilla"]], est = ultimoValor("estatura"), n = datos.medidas.length;
  var h = '<section class="caja" id="medidas"><h2>Medidas</h2><p class="nota">Cada 4 semanas. En cm, en la mañana, relajado y con la cinta pegada a la piel sin apretar.' + (n ? " Las últimas son del " + bonita(datos.medidas[n - 1].fecha) + "." : "") + '</p><details class="mini-lista"' + (n ? "" : " open") + '><summary>Anotar medidas de hoy</summary><div class="campos">' +
    CAMPOS.map(function (c) { var ph = c[0] === "estatura" ? v(est) : ""; return "<label>" + esc(c[1]) + '<input type="number" inputmode="decimal" step="0.1" data-medida="' + c[0] + '" value="' + ph + '"></label>'; }).join("") +
    '</div><p class="nota">Lo que no tengas, déjalo vacío.</p><button class="btn btn-tipo t-hecho bloque" data-acc="guardar-medidas">' + ico("check") + "Guardar medidas</button></details>";
  if (n) h += tabla(["Medida"].concat(datos.medidas.slice(-4).map(function (m) { return bonita(m.fecha); })).concat(n > 1 ? ["Cambio"] : []), cols.map(function (c) {
    var xs = datos.medidas.slice(-4), a = datos.medidas.filter(function (m) { return m[c[0]] != null; }), dif = a.length > 1 ? a[a.length - 1][c[0]] - a[0][c[0]] : null;
    return a.length ? "<tr><td>" + c[1] + "</td>" + xs.map(function (m) { return '<td class="n">' + (m[c[0]] != null ? fmt(m[c[0]], 1) : "–") + "</td>"; }).join("") + (n > 1 ? '<td class="n">' + (dif == null ? "–" : (dif > 0 ? "+" : "") + fmt(dif, 1)) + "</td>" : "") + "</tr>" : "";
  }).join("")) + plegado("Borrar una fecha", datos.medidas.slice().reverse().map(function (m) { return filaDato(m.fecha, "", "borrar-medida", "medidas"); }).join(""));
  return h + "</section>";
}
function potencialCaja() {
  var est = ultimoValor("estatura"), mu = ultimoValor("muneca"), to = ultimoValor("tobillo");
  if (!est || !mu || !to) return caja("Tu potencial natural", '<p class="vacio">Guarda estatura, muñeca y tobillo en Medidas y aquí verás tu techo natural estimado y cuánto te falta en cada músculo.</p>');
  var p = potencial(est, mu, to);
  return caja("Tu potencial natural", "<p>Techo estimado: unos <b>" + fmt(p.lbm / 0.9, 1) + " kg al 10 % de grasa</b>. Una meta más realista, el 95 %, son " + fmt(p.lbm * 0.95 / 0.9, 1) + ' kg.</p><ul class="techo">' + p.medidas.map(function (t) {
    var h = ultimoValor(t[1]), pct = h ? Math.min(100, h / t[2] * 100) : 0;
    return "<li><span>" + t[0] + '</span><span class="medidor" aria-hidden="true"><i style="width:' + pct.toFixed(0) + '%"></i></span><span class="techo-v">' + (h ? "<b>" + fmt(h, 1) + "</b> de " : "") + fmt(t[2], 1) + " cm</span></li>";
  }).join("") + '</ul><p class="nota">Fórmulas de Casey Butt: el techo de los naturales con mejor genética tras muchos años, medido en condición magra. Es una referencia, no una promesa.</p>');
}
function fotosCaja() {
  if (!nube.user) return caja("Fotos de progreso", '<p class="vacio">Las fotos se guardan en tu cuenta. Entra con Google para usarlas.</p><button class="btn btn-sec" data-acc="entrar">Entrar con Google</button>');
  escucharFotos();
  if (nube.fotos !== "listas") return caja("Fotos de progreso", '<p class="vacio">Cargando tus fotos…</p>');
  var fechas = []; fotos.forEach(function (f) { if (fechas.indexOf(f.fecha) < 0) fechas.push(f.fecha); }); fechas.sort().reverse();
  if (!cmpA || fechas.indexOf(cmpA) < 0) cmpA = fechas[fechas.length - 1] || null;
  if (!cmpB || fechas.indexOf(cmpB) < 0) cmpB = fechas[0] || null;
  function img(fe, t) { var f = fotos.filter(function (x) { return x.fecha === fe && x.tipo === t; })[0]; return f ? '<img src="' + f.img + '" alt="' + t + ", " + bonita(fe) + '" loading="lazy">' : '<div class="sin-foto">Sin foto</div>'; }
  function opts(sel) { return fechas.map(function (fe) { return '<option value="' + fe + '"' + (fe === sel ? " selected" : "") + ">" + bonita(fe) + " de " + fe.slice(0, 4) + "</option>"; }).join(""); }
  var h = '<p class="nota">Cada 4 semanas, con la misma luz y a la misma hora: frente, perfil y espalda, relajado. Se comprimen y solo tu cuenta puede verlas.</p>' +
    '<div class="campos"><label>Fecha<input type="date" id="foto-fecha" value="' + hoy() + '" max="' + hoy() + '"></label><label>Vista<select id="foto-tipo">' + TIPOS_FOTO.map(function (t) { return '<option value="' + t[0] + '">' + t[1] + "</option>"; }).join("") + "</select></label></div>" +
    '<button class="btn btn-sec bloque" data-acc="elegir-foto">' + ico("camera") + 'Subir foto</button><input type="file" id="foto-archivo" accept="image/*" hidden>';
  if (fechas.length >= 2) h += '<h3>Comparar</h3><div class="campos"><label>Antes<select data-cmp="a">' + opts(cmpA) + '</select></label><label>Después<select data-cmp="b">' + opts(cmpB) + '</select></label></div><div class="comparar">' + TIPOS_FOTO.map(function (t) { return img(cmpA, t[0]) + img(cmpB, t[0]); }).join("") + "</div>";
  h += fechas.map(function (fe) {
    return "<h3>" + bonita(fe) + " de " + fe.slice(0, 4) + '</h3><div class="fotos">' + fotos.filter(function (x) { return x.fecha === fe; }).map(function (f) {
      return '<figure><img src="' + f.img + '" alt="' + f.tipo + ", " + bonita(fe) + '" loading="lazy"><figcaption>' + f.tipo + '</figcaption><button class="ico-btn foto-borrar" data-acc="borrar-foto" data-id="' + f.id + '" aria-label="Borrar foto">' + ico("trash-2") + "</button></figure>";
    }).join("") + "</div>";
  }).join("");
  return caja("Fotos de progreso", h);
}

/* ---------- FUERZA ---------- */
function valorTxt(id, val) { return fmt(val, 1) + (unidadEj(id) === "reps" ? " reps" : " kg"); }
function flecha(t) { return t ? '<span class="tend ' + t.estado + '">' + ico(t.estado === "sube" ? "arrow-up" : t.estado === "baja" ? "arrow-down" : "minus") + '<span class="sr">' + { sube: "sube", baja: "baja", igual: "se mantiene" }[t.estado] + "</span></span>" : '<span class="tend"></span>'; }
/* "65 × 8, 65 × 7". Sin kilos (con tu propio peso): "8, 7 reps". */
function setsTxt(sets) { return sets.map(function (st) { return (st.kg ? fmt(st.kg, 1) + " × " : "") + (st.reps == null ? "–" : st.reps); }).join(", ") + (sets.some(function (st) { return st.kg; }) ? "" : " reps"); }
function marcaDe(id) { return datos.metas.marcas && datos.metas.marcas[id]; }
function secFuerza() {
  var ids = Object.keys(EJERCICIOS).filter(function (id) { return serieEjercicio(id).length; });
  if (!ids.length) return vacia("trophy", "Todavía no hay sesiones", "Cuando guardes sesiones con kilos y repeticiones, aquí verás cómo sube cada ejercicio y tus récords.", '<button class="btn btn-sec" data-tab="hoy">Ir a la sesión de hoy</button>');
  if (!ejSel || ids.indexOf(ejSel) < 0) ejSel = ids.indexOf("sentadilla") >= 0 ? "sentadilla" : ids[0];
  return '<div class="tablero fuerza"><div class="col">' + fuerzaResumen() + '</div><div class="col">' + ejDetalle(ejSel) + "</div></div>" + ejLista(ids);
}
function fuerzaResumen() {
  var fu = fuerzaBasicos(); if (!fu) return "";
  var c = fu.cuenta, marcas = Object.keys(EJERCICIOS).filter(function (id) { return marcaDe(id) && serieEjercicio(id).length; });
  var frase = [[c.sube, "sube", "suben"], [c.igual, "se mantiene", "se mantienen"], [c.baja, "baja", "bajan"]].filter(function (x) { return x[0]; }).map(function (x) { return "<b>" + x[0] + "</b> " + (x[0] === 1 ? x[1] : x[2]); });
  return '<section class="caja"><h2>Tu fuerza en los básicos</h2><div class="nums">' + num((fu.cambio > 0 ? "+" : "") + fmt(fu.cambio, 1), "%", "en promedio, desde tu primera sesión de cada uno") + "</div>" +
    (frase.length ? "<p>De tus " + fu.n + " básicos, " + frase.join(", ").replace(/, ([^,]*)$/, " y $1") + ".</p>" : "") +
    grafico([{ nombre: "Básicos", clase: "s-tiza", puntos: fu.puntos.map(function (p) { return { fecha: p.fecha, v: p.v, t: (p.v > 0 ? "+" : "") + fmt(p.v, 1) + " %" }; }), marcas: true, area: true }], { titulo: "Cambio de fuerza en los básicos, en porcentaje", vacio: "Con 2 semanas anotadas aparece la gráfica.", rangoMin: 3 }) +
    (marcas.length ? '<ul class="techo">' + marcas.map(function (id) {
      var mejor = Math.max.apply(null, serieEjercicio(id).map(function (p) { return p.v; })), m = marcaDe(id);
      return "<li><span>" + esc(nombreCorto(id)) + '</span><span class="medidor" aria-hidden="true"><i style="width:' + Math.min(100, mejor / m * 100).toFixed(0) + '%"></i></span><span class="techo-v"><b>' + fmt(mejor, 0) + "</b> de " + fmt(m, 1) + " kg</span></li>";
    }).join("") + '</ul><p class="nota">Tu 1RM estimado contra tu mejor marca de antes.</p>' : "") +
    '<p class="nota">Cuenta sentadilla, peso muerto, hack, los 2 press inclinados, press de hombro, remo en barra T y dominadas. En definición, mantener tus pesos ya es ganar.</p></section>';
}
function ejDetalle(id) {
  var se = serieEjercicio(id), e = EJERCICIOS[id], u = unidadEj(id), mejor = se.reduce(function (a, p) { return p.v > a.v ? p : a; }, se[0]), ult = se[se.length - 1], t = tendenciaEj(id), marca = marcaDe(id);
  return '<section class="caja t-' + tipoEjercicio(id) + '" id="ej-det"><h2>' + esc(nombreEj(id)) + '</h2><div class="nums">' + num(fmt(mejor.v, 1), u === "reps" ? "reps" : "kg", (u === "kg est." ? "mejor 1RM estimado" : u === "reps" ? "mejor serie" : "peso más alto") + ", el " + bonita(mejor.fecha)) +
    num(fmt(ult.v, 1), u === "reps" ? "reps" : "kg", "la última vez, el " + bonita(ult.fecha)) + num(se.length, "", se.length === 1 ? "sesión anotada" : "sesiones anotadas") + "</div>" +
    grafico([{ nombre: nombreEj(id), clase: "s-" + tipoEjercicio(id), puntos: se.map(function (p) { return { fecha: p.fecha, v: p.v, t: valorTxt(id, p.v) + " (" + setsTxt(p.sets) + ")" }; }), marcas: true, area: true }],
      { unidad: u === "reps" ? "reps" : "kg", titulo: nombreEj(id), vacio: "Con 2 sesiones de este ejercicio aparece la gráfica.", rangoMin: 2 }) +
    (t ? '<p class="ajuste ' + (t.estado === "baja" ? "aviso" : "ok") + '">' + ico(t.estado === "sube" ? "trending-up" : t.estado === "baja" ? "trending-down" : "minus") + "<span>" + (t.estado === "igual" ? "Se mantiene en tus últimas sesiones." : (t.estado === "sube" ? "Sube " : "Baja ") + fmt(Math.abs(t.cambio * 100), 0) + " % en tus 2 últimas sesiones contra las 2 anteriores.") + "</span></p>" : "") +
    tabla(["Sesión", "Series"], se.slice(-5).reverse().map(function (p) { return "<tr><td>" + bonita(p.fecha) + '</td><td class="n">' + esc(setsTxt(p.sets)) + "</td></tr>"; }).join("")) +
    (e.clave && !sinCarga(e) ? '<form class="fila-form" data-form="marca" data-ej="' + id + '"><label for="marca-kg">Tu mejor marca de antes de la app, a 1 rep</label><div class="fila"><input id="marca-kg" type="number" inputmode="decimal" step="0.5" min="1" placeholder="kg" value="' + v(marca) + '"><button class="btn btn-sec">' + (marca ? "Cambiar" : "Guardar") + "</button></div></form>" : "") +
    (u === "kg est." ? '<p class="nota">El 1RM estimado sale de tu mejor serie (peso por repeticiones): sirve para comparar sesiones aunque cambies las reps.</p>' : u === "reps" ? '<p class="nota">Se mide en reps. Si usas lastre, cuenta las reps que equivalen sin él.</p>' : "") + "</section>";
}
function ejLista(ids) {
  return '<section class="caja lista-ej"><h2>Todos tus ejercicios</h2><p class="nota">Toca uno para ver su gráfica. El número es tu mejor marca: 1RM estimado en kilos, o reps en los que haces con tu peso.</p><div class="lista-g">' + TIPOS.map(function (t) {
    var xs = ids.filter(function (id) { return tipoEjercicio(id) === t[0]; }); if (!xs.length) return "";
    return '<details class="lista-t"' + (ANCHO.matches || tipoEjercicio(ejSel) === t[0] ? " open" : "") + "><summary><h3>" + t[1] + ' <span class="suave">' + xs.length + "</span></h3>" + ico("chevron-down", "acc-flecha") + "</summary><ul>" + xs.map(function (id) {
      var se = serieEjercicio(id), m = Math.max.apply(null, se.map(function (p) { return p.v; }));
      return '<li><button type="button" class="ej-fila t-' + t[0] + '" data-acc="ej-ver" data-ej="' + id + '" aria-pressed="' + (id === ejSel) + '"><span class="ej-fila-n">' + esc(nombreCorto(id)) + (EJERCICIOS[id].retirado ? ' <small>(ya no está)</small>' : "") + "</span>" + (chispa(se, "s-" + t[0]) || "<span></span>") + "<b>" + valorTxt(id, m) + "</b>" + flecha(tendenciaEj(id)) + "</button></li>";
    }).join("") + "</ul></details>";
  }).join("") + "</div></section>";
}

/* ---------- SERIES por musculo ---------- */
function secSeries() {
  var s = hoy(), act = lunesDe(s), l = semSel || act, h = seriesPorMusculo(l, sumarDias(l, 6)), prom = {}, n = 0;
  for (var i = 1; i <= 4; i++) { var a = sumarDias(act, -7 * i); if (a < lunesMinimo()) break; var x = seriesPorMusculo(a, sumarDias(a, 6)); n++; for (var k in x) prom[k] = (prom[k] || 0) + x[k]; }
  var txt = (l === act ? "Esta semana" : l === sumarDias(act, -7) ? "Semana pasada" : "Semana") + ", " + bonita(l) + " al " + bonita(sumarDias(l, 6));
  return '<section class="caja"><h2>Series por músculo</h2>' + paso("sem-series", txt, "Semana anterior", "Semana siguiente", l >= act, l <= lunesMinimo()) + '<ul class="musculos">' +
    PLAN.musculos.map(function (m) { return filaMusculo(m, h[m.id] || 0, PLAN_MUSCULOS[m.id]); }).join("") + "</ul>" + leyendaTipos() +
    '<p class="nota">Cada raya es una serie; las vacías son las que faltan para el plan completo de 6 días. Una serie cuenta 1 para el músculo principal y media para el que ayuda, como en Pelland 2025: el press suma 1 al pecho y ½ al tríceps.</p>' +
    plegado("Comparar con tus últimas semanas", tabla(["Músculo", "Esta semana", "Promedio", "Plan"], PLAN.musculos.map(function (m) {
      return "<tr><td>" + esc(m.n) + '</td><td class="n">' + fmt(h[m.id] || 0, 1) + '</td><td class="n">' + (n ? fmt((prom[m.id] || 0) / n, 1) : "–") + '</td><td class="n">' + fmt(PLAN_MUSCULOS[m.id], 1) + "</td></tr>";
    }).join("")) + '<p class="nota">' + (n ? "El promedio es de " + (n === 1 ? "la última semana completa" : "las últimas " + n + " semanas completas") + "." : "El promedio sale cuando tengas una semana completa.") + "</p>", ANCHO.matches) + "</section>";
}
function lunesMinimo() { return lunesDe(inicioDatos()); }

/* ---------- CONSTANCIA: el mes, cada dia, sueno, habitos e historial ---------- */
function mesMinimo() { return mesDe(inicioDatos()); }
function secConstancia() {
  var s = hoy();
  if (!mesSel || mesSel > mesDe(s)) mesSel = mesDe(s);
  if (mesSel < mesMinimo()) mesSel = mesMinimo();
  if (!diaSel || diaSel > s) diaSel = s;
  return '<div class="tablero mitades const-t"><div class="col">' + mesCaja(s) + barrasCaja(s) + '</div><div class="col">' + diaCaja(diaSel, s) + suenoCaja(s) + "</div></div>" + habitosMes(s) + historial();
}
/* Calendario del mes: cada dia de gym con el color de su sesion. */
function mesCaja(s) {
  var ym = mesSel, dias = diasDelMes(ym), ini = dias[0], fin = dias[dias.length - 1], esActual = ym === mesDe(s), hasta = esActual ? s : fin;
  var r = resumenRango(ini, fin), pos = diasPosibles(ini > inicioDatos() ? ini : inicioDatos(), hasta), ymA = sumarMeses(ym, -1), dA = diasDelMes(ymA), rA = resumenRango(dA[0], dA[dA.length - 1]);
  var h = '<section class="caja mes-caja"><h2 class="sr">Calendario</h2>' + paso("mes", cap(nombreMes(ym)), "Mes anterior", "Mes siguiente", esActual, ym <= mesMinimo());
  h += '<div class="nums">' + num(r.dias, "de " + pos, "días de gym posibles" + (esActual ? " hasta hoy" : "")) + num(r.series, "", "series anotadas") + num(rA.dias, "", (rA.dias === 1 ? "día" : "días") + " en " + MESES_LARGO[+ymA.slice(5) - 1]) + "</div>";
  h += '<div class="cal-sem" aria-hidden="true">' + ["L", "M", "X", "J", "V", "S", "D"].map(function (d) { return "<span>" + d + "</span>"; }).join("") + '</div><div class="cal">';
  for (var i = 0; i < diaSemana(ini); i++) h += '<span aria-hidden="true"></span>';
  dias.forEach(function (f) {
    var ses = r.porDia[f] || [], fut = f > s, dd = datos.diario[f] || {}, nh = PLAN.diario.filter(function (it) { return dd[it.id]; }).length, dom = diaSemana(f) === 6;
    var que = ses.length ? ses.map(function (id) { return sesion(id) ? sesion(id).nombre : id; }).join(" y ") : fut ? "todavía no llega" : dom ? "descanso" : "sin gym";
    h += '<button type="button" class="cal-dia' + (ses.length ? " entreno t-" + tipoDe(ses[0]) : "") + (f === s ? " hoy" : "") + (dom ? " dom" : "") + '" data-acc="dia-sel" data-f="' + f + '" aria-pressed="' + (f === diaSel) + '" aria-label="' + esc(fechaLarga(f) + ": " + que + (nh ? ", " + nh + " de " + PLAN.diario.length + " hábitos" : "")) + '"' + (fut ? " disabled" : "") + ">" +
      '<span class="cal-n">' + aFecha(f).getDate() + "</span>" + (ses.length > 1 ? '<span class="cal-x">×' + ses.length + "</span>" : "") +
      (nh && !fut ? '<span class="cal-hab" style="--h:' + (nh / PLAN.diario.length).toFixed(2) + '"></span>' : "") + "</button>";
  });
  return h + "</div>" + leyendaTipos('<span><i class="cal-ley-hab" aria-hidden="true"></i>Hábitos marcados</span>') + '<p class="nota">Toca un día para ver qué hiciste y corregirlo.</p></section>';
}
/* Detalle de un dia: lo que se entreno, habitos, sueno y peso, todo editable. */
function diaCaja(f, s) {
  var regs = datos.registros.filter(function (r) { return r.fecha === f; }), rel = relDia(f, s);
  var h = '<section class="caja anota dia-caja" id="dia-caja"><div class="caja-cab"><h2>' + fechaLarga(f) + "</h2>" + (rel ? '<span class="etq">' + cap(rel) + "</span>" : "") + "</div>";
  h += regs.length ? regs.map(function (r) {
    var x = sesion(r.sesion) || { nombre: r.sesion, cal: "neutro" }, n = seriesDe(r.ej);
    return '<div class="dia-ses t-' + x.cal + '"><i class="pt" aria-hidden="true"></i><div><b>' + esc(x.nombre) + '</b><span class="nota">' + n + (n === 1 ? " serie" : " series") + (r.nota ? ". " + esc(r.nota) : "") + "</span></div>" +
      '<button class="btn btn-sec mini" data-acc="abrir" data-id="' + r.sesion + '" data-f="' + r.fecha + '">' + ico("rotate-ccw") + "Ver o corregir</button></div>";
  }).join("") : '<p class="vacio">' + (diaSemana(f) === 6 ? "Domingo sin sesión guardada." : "No hay sesión guardada este día.") + "</p>";
  borradoresUtiles().filter(function (b) { return b.fecha === f; }).forEach(function (b) {
    h += '<p class="hero-nota">' + ico("pencil") + "<span>" + esc(sesion(b.id).nombre) + " tiene " + seriesDe(b.ej) + " series sin guardar.</span></p>";
  });
  return h + botonesSesiones("Anotar una sesión de este día", f) + anotaBloque(f, rel) + "</section>";
}
function barrasCaja(s) {
  var items = [], suma = 0, n = 0, i, d, r;
  if (barrasPor === "semana") for (i = 11; i >= 0; i--) {
    var lu = sumarDias(lunesDe(s), -7 * i); if (lu < lunesMinimo()) continue;
    r = resumenRango(lu, sumarDias(lu, 6)); if (i) { suma += r.dias; n++; }
    items.push({ nombre: "Semana del " + bonita(lu), etiqueta: bonita(lu), total: r.dias, tipos: r.tipos, actual: i === 0 });
  } else {
    var fin = mesDe(s), ym = sumarMeses(fin, -11); if (ym < mesMinimo()) ym = mesMinimo();
    for (; ym <= fin; ym = sumarMeses(ym, 1)) { d = diasDelMes(ym); r = resumenRango(d[0], d[d.length - 1]); items.push({ nombre: cap(nombreMes(ym)), etiqueta: MESES[+ym.slice(5) - 1], total: r.dias, tipos: r.tipos, actual: ym === fin }); }
  }
  return '<section class="caja barras-caja"><div class="caja-cab"><h2>Días de gym</h2>' + selector("Agrupar por", "barras", [["semana", "Semanas"], ["mes", "Meses"]], barrasPor) + "</div>" +
    (barrasPor === "semana" ? '<p class="nota">' + (n ? "Promedio de las semanas completas: <b>" + fmt(suma / n, 1) + "</b> días." : "Tu meta es " + PLAN.diasMeta + " días o más; lo ideal, 6.") + "</p>" + barras(items, { max: 7, marcas: [0, 2, 4, 6], meta: PLAN.diasMeta, titulo: "Días de gym por semana" })
      : '<p class="nota">Un mes completo tiene unos 26 días de lunes a sábado.</p>' + barras(items, { max: 30, marcas: [0, 10, 20, 30], titulo: "Días de gym por mes" })) + "</section>";
}
/* Cruza como te levantas con lo que hiciste el dia anterior. */
function suenoCaja(s) {
  var puntos = [], media = []; for (var i = 41; i >= 0; i--) { var f = sumarDias(s, -i), x = (datos.diario[f] || {}).sueno; if (x) { puntos.push({ fecha: f, v: x }); media.push({ fecha: f, v: suenoSemana(f) }); } }
  function fila(id, con, sin) {
    var e = efectoSueno(id);
    if (e.faltan) return "<li><b>" + con + "</b><p>Faltan noches para comparar: llevas " + e.nSi + " cumpliendo y " + e.nNo + " sin cumplir. Hacen falta 4 de cada una.</p></li>";
    var d = e.si - e.no;
    return "<li><b>" + con + "</b><p>Te levantas en <b>" + fmt(e.si, 1) + "</b> (" + e.nSi + " noches); " + sin + ", en <b>" + fmt(e.no, 1) + "</b> (" + e.nNo + "). " + (d >= 0.5 ? "Te está ayudando." : d <= -0.5 ? "Por ahora no se nota que ayude." : "Casi igual por ahora.") + "</p></li>";
  }
  return '<section class="caja sueno-caja"><h2>Cómo te levantas</h2>' + grafico([{ nombre: "Cada día", clase: "s-suave", puntos: puntos, solo: true }, { nombre: "Promedio de 7 días", clase: "s-tiza", puntos: media }], { unidad: "de 10", titulo: "Cómo te levantas, de 1 a 10", vacio: "Marca cómo te levantas 2 días o más y aquí sale la gráfica.", rangoMin: 3 }) +
    "<h3>Qué cambia tu sueño</h3><ul class=\"efectos\">" + fila("pantalla", "Sin pantalla en la cama", "con pantalla") + fila("cafe", "Último café antes de las 2 pm", "con café más tarde") + '</ul><p class="nota">Compara la mañana siguiente. Son tus promedios, no una prueba: otras cosas también cambian tu sueño.</p></section>';
}
/* Un cuadro por dia y habito. */
function habitosMes(s) {
  var todos = diasDelMes(mesSel), van = todos.filter(function (f) { return f <= s; }), l = lunesDe(s), filas = "", semanas = [];
  todos.forEach(function (f, i) { if (!i || !diaSemana(f)) semanas.push([]); semanas[semanas.length - 1].push(f); });
  for (var i = 0; i < 10; i++) {
    var lu = sumarDias(l, -7 * i); if (lu < lunesMinimo()) break;
    var c = contarSemana(lu); filas += "<tr><td>" + bonita(lu) + '</td><td class="n">' + resumenRango(lu, sumarDias(lu, 6)).dias + '/6</td><td class="n">' + c.proteina + '/7</td><td class="n">' + c.creatina + '/7</td><td class="n">' + c.pantalla + '/7</td><td class="n">' + c.salidas + '</td><td class="n">' + (c.sueno == null ? "–" : fmt(c.sueno, 1)) + "</td></tr>";
  }
  return '<section class="caja"><h2>Hábitos de ' + MESES_LARGO[+mesSel.slice(5) - 1] + '</h2><ul class="mh">' + PLAN.diario.map(function (it) {
    var k = van.filter(function (f) { return (datos.diario[f] || {})[it.id]; }).length;
    return '<li><span class="mh-n">' + ico(ICONOS_DIARIO[it.id] || "check") + esc(it.txt) + '</span><span class="mh-c" role="img" aria-label="' + k + " de " + van.length + ' días">' + semanas.map(function (w) {
      return '<span style="flex:' + w.length + '">' + w.map(function (f) { return '<i class="' + (f > s ? "fut" : (datos.diario[f] || {})[it.id] ? "si" : "no") + '" title="' + diaCorto(f) + '"></i>'; }).join("") + "</span>";
    }).join("") + '</span><span class="mh-v" aria-hidden="true"><b>' + k + "</b> de " + van.length + "</span></li>";
  }).join("") + '</ul><p class="nota">Cada cuadro es un día del mes, del 1 al ' + todos.length + ". ¿Te olvidaste de marcar algo? Toca ese día en el calendario de arriba.</p>" +
    plegado("Ver por semana", tabla(["Semana del", "Gym", "Proteína", "Creatina", "Sin pantalla", "Salidas", "Sueño"], filas)) + "</section>";
}
function historial() {
  if (!datos.registros.length) return vacia("dumbbell", "Sin sesiones guardadas", "Aquí aparecerá cada sesión que guardes, con sus series.", "");
  var lst = datos.registros.filter(function (r) { return histSel === "todas" || r.sesion === histSel; }).slice(-60).reverse();
  function fila(r) {
    var x = sesion(r.sesion);
    return '<details class="hist t-' + (x ? x.cal : "neutro") + '"><summary><i class="pt" aria-hidden="true"></i><span>' + esc(x ? x.nombre : r.sesion) + '</span><span class="suave">' + diaCorto(r.fecha) + '</span></summary><div class="hist-cuerpo">' +
      Object.keys(r.ej || {}).map(function (id) { return "<p><b>" + esc(nombreCorto(id)) + ":</b> " + esc(setsTxt(r.ej[id])) + "</p>"; }).join("") + (r.nota ? '<p class="nota">Nota: ' + esc(r.nota) + "</p>" : "") +
      '<div class="fila"><button class="btn btn-sec mini" data-acc="abrir" data-id="' + r.sesion + '" data-f="' + r.fecha + '">' + ico("rotate-ccw") + 'Ver o corregir</button><button class="btn btn-peligro mini" data-acc="borrar-registro" data-f="' + r.fecha + '" data-id="' + r.sesion + '">' + ico("trash-2") + "Borrar</button></div></div></details>";
  }
  return '<section class="caja"><div class="caja-cab"><h2>Historial</h2><label class="sr" for="hist">Filtrar sesiones</label><select id="hist" data-hist class="sel-corto"><option value="todas">Todas</option>' +
    PLAN.sesiones.map(function (x) { return '<option value="' + x.id + '"' + (histSel === x.id ? " selected" : "") + ">" + esc(x.nombre) + "</option>"; }).join("") + "</select></div>" +
    (lst.length ? lst.slice(0, 6).map(fila).join("") : '<p class="vacio">No hay sesiones de ese tipo.</p>') + (lst.length > 6 ? plegado("Ver " + (lst.length - 6) + " más", lst.slice(6).map(fila).join("")) : "") + "</section>";
}
