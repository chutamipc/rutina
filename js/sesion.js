"use strict";
/* La sesion en el gym: registro de series, borrador automatico,
   temporizador de descanso y pantalla siempre encendida.
   Lo que anotas se guarda en el equipo en cada tecla (borradores, en
   datos.js) aunque no toques Guardar. Si cierras o el celular recarga la
   pagina, vuelves a donde estabas. Guardar es lo que hace que la sesion
   cuente en tu semana y se suba a la nube. */

var abierta = null, fechaAbierta = null, fechaOriginal = null, scrollT = null;
var panel = $("#panel");

function cuandoFue(t) {
  var d = new Date(t), hh = pad(d.getHours()) + ":" + pad(d.getMinutes());
  return (aTexto(d) === aTexto(new Date()) ? "hoy" : "el " + bonita(aTexto(d))) + " a las " + hh;
}
/* Abre una sesion. Sin fecha, la de hoy; con fecha, la de ese dia: la guardada
   (para verla o corregirla) o una nueva con esa fecha. Si quedo algo anotado
   sin guardar para esa sesion y ese dia, sigue desde ahi. */
function abrirSesion(id, fecha) {
  var s = fecha || hoy(), x = sesion(id); if (!x) return;
  if (abierta) guardarBorrador();
  abierta = id; fechaAbierta = s;
  var reg = registroDe(s, id), bor = borradorDe(s, id);
  fechaOriginal = reg ? reg.fecha : null;
  if (bor && !borradorUtil(bor)) { quitarBorrador(s, id); bor = null; }
  var valores = bor ? bor.ej || {} : (reg && reg.ej) || {}, nota = bor ? bor.nota || "" : (reg && reg.nota) || "";
  var principales = x.ej.filter(function (e) { return !e.opc; }), extra = x.ej.filter(function (e) { return e.opc; });
  /* Lo anotado de ejercicios que ya no estan en esta sesion tambien se muestra:
     si no, al volver a guardar se perderia. */
  var guardados = limpiarEj(valores), viejos = Object.keys(guardados).filter(function (k) { return !x.ej.some(function (e) { return e.id === k; }); })
    .map(function (k) { return Object.assign({ id: k, n: nombreEj(k), d: 90 }, EJERCICIOS[k], { s: guardados[k].length, viejo: true }); });
  var h = "<header class=\"p-top t-" + x.cal + "\"><button class=\"ico-btn\" data-acc=\"cerrar\" aria-label=\"Volver\">" + ico("arrow-left") + "</button>" +
    "<div class=\"p-tit\"><h2 id=\"p-titulo\">" + esc(x.nombre) + "</h2><p>" + esc(x.foco) + ", unos " + x.min + " minutos</p></div>" +
    "<span class=\"p-prog\"><b id=\"p-prog\"></b> series</span><i class=\"p-barra\" aria-hidden=\"true\"><b id=\"p-barra\"></b></i></header><div class=\"p-cuerpo\">";
  if (bor) h += banda("pencil", "Sigues donde te quedaste: esto lo anotaste " + cuandoFue(bor.t || Date.now()) + " y todavía no está guardado.", "<button class=\"btn btn-sec mini\" data-acc=\"descartar-borrador\">Descartar</button>", "borrador");
  if (esSemana0(s)) h += banda("info", "Semana de prueba: deja 2 o 3 reps en reserva en todo, encuentra tus pesos y anótalos.");
  if (enDescarga(s)) h += banda("info", "Semana de " + esc(enDescarga(s).nombre) + ": entrena normal si puedes. Baja la carga solo si estás muy cansado o con molestias.");
  h += "<div class=\"p-fecha\"><label for=\"fecha-sesion\">" + ico("calendar-days") + "Fecha</label><input type=\"date\" id=\"fecha-sesion\" value=\"" + ((bor && bor.fechaSesion) || s) + "\" max=\"" + hoy() + "\" required></div>";
  if (reg) h += banda("check", "Esta sesión ya está guardada con fecha " + fechaLarga(reg.fecha).toLowerCase() + ". Si cambias algo, incluida la fecha, vuelve a guardar.", "", "ok");
  h += "<details class=\"calentar\"><summary>" + ico("flame") + "<span>Calentamiento, 5 a 7 minutos</span>" + ico("chevron-down", "acc-flecha") + "</summary><p>" + esc(PLAN.calentamiento[x.cal]) + "</p></details>";
  h += principales.map(function (e, i) { return htmlEjercicio(e, i + 1, s, valores); }).join("");
  if (extra.length) h += "<h3 class=\"p-extra\">Extra</h3><p class=\"nota\">" + esc(x.notaExtra || "") + "</p>" + extra.map(function (e, i) { return htmlEjercicio(e, principales.length + i + 1, s, valores); }).join("");
  if (viejos.length) h += "<h3 class=\"p-extra\">Ya no están en esta sesión</h3><p class=\"nota\">Salieron del plan, pero lo que anotaste se conserva.</p>" + viejos.map(function (e, i) { return htmlEjercicio(e, x.ej.length + i + 1, s, valores); }).join("");
  h += "<div class=\"p-final\"><label for=\"nota-sesion\">Nota del día<span class=\"nota\">Cómo te sentiste, molestias o lo que quieras recordar.</span></label><textarea id=\"nota-sesion\" rows=\"3\">" + esc(nota) + "</textarea></div>" +
    "<p class=\"nota p-auto\">" + ico("check") + "<span>Lo que anotas se guarda automáticamente en este equipo. Al terminar, toca Guardar sesión para que cuente en tu semana y se suba a tu cuenta.</span></p></div>" +
    "<footer class=\"p-pie\"><button class=\"btn btn-tipo t-" + x.cal + " bloque grande\" data-acc=\"guardar-sesion\">" + ico("check") + "Guardar sesión</button></footer>";
  panel.innerHTML = h; panel.hidden = false; panel.scrollTop = 0;
  panel.setAttribute("aria-labelledby", "p-titulo");
  document.body.classList.add("con-panel");
  /* Si la pagina se recargo con la sesion abierta, ya hay una entrada en el historial. */
  if (history.state && history.state.panel) history.replaceState({ panel: id }, ""); else history.pushState({ panel: id }, "");
  marcarAbierta();
  actualizarProgreso();
  $$(".set.completa", panel).forEach(function (f) { f.dataset.avisada = 1; });
  pedirPantalla();
  var boton = $(".p-top .ico-btn", panel); if (boton) boton.focus({ preventScroll: true });
}
function marcarAbierta() { if (abierta) escribirJSON(CLAVE_ABIERTA, { id: abierta, fecha: fechaAbierta, t: Date.now(), y: panel.scrollTop }); }
panel.addEventListener("scroll", function () { clearTimeout(scrollT); scrollT = setTimeout(marcarAbierta, 300); }, { passive: true });
/* Una fila por serie: la vez pasada, kilos, reps y el boton de hecha. En gris va lo
   que se anota si tocas el boton sin escribir (data-sug). */
function htmlSerie(e, k, val, ph, sube) {
  var kgS = sube || (ph.kg != null ? ph.kg : ""), repsS = sube || ph.reps == null ? "" : ph.reps, antes = ph.reps != null || ph.kg != null ? setsTxt([ph]) : "";
  var campo = function (c, sug, hueco, modo, paso, nombre) {
    return '<input type="number" inputmode="' + modo + '" step="' + paso + '" min="0" data-ej="' + e.id + '" data-k="' + k + '" data-c="' + c + '" value="' + v(val[c]) + '" data-sug="' + sug + '" placeholder="' + (sug === "" ? hueco : sug) + '" aria-label="Serie ' + (k + 1) + ", " + esc(nombre) + '">';
  };
  return '<div class="set' + (serieLlena(e, val) ? " completa" : "") + '" data-fila="' + e.id + '"><span class="set-n">' + (k + 1) + "</span>" +
    (antes ? '<button type="button" class="set-ant" data-acc="copiar-serie" aria-label="Copiar la vez pasada: ' + antes + '">' + antes + "</button>" : '<span class="set-ant">–</span>') +
    campo("kg", kgS, sinCarga(e) ? "0" : "kg", "decimal", "0.5", e.kgL || "kg") + campo("reps", repsS, e.r ? e.r[0] + "-" + e.r[1] : "", "numeric", "1", e.u || "reps") +
    '<button type="button" class="ico-btn set-ok" data-acc="serie-ok" aria-label="Serie ' + (k + 1) + ' hecha: arranca el descanso">' + ico("check") + "</button></div>";
}
function htmlAproximacion(a) {
  return a ? '<div class="aprox"><p>Antes, para calentar' + (a.base ? " hasta los " + fmt(a.base, 1) + " kg" + (a.lado ? " (" + a.lado + ")" : "") : ", de tu peso de trabajo") + "</p><ol>" + a.pasos.map(function (p) {
    return "<li><b>" + p.peso + "</b>" + (p.lado ? "<small>" + p.lado + "</small>" : "") + "<span>× " + p.reps + "</span></li>";
  }).join("") + "</ol></div>" : "";
}
function htmlEjercicio(e, num, s, valores) {
  var ult = ultimaVez(e.id, s), sug = e.viejo || esSemana0(s) ? null : sugerenciaPeso(e, ult), sube = sug ? sug.kg : null, vals = valores[e.id] || [];
  var base = sube || (ult ? maxKg(ult.sets) : 0), kgL = e.kgL || "kg", u = e.u || "reps", filas = "", n = Math.max(e.s, vals.length);
  for (var k = 0; k < n; k++) filas += htmlSerie(e, k, vals[k] || {}, (ult && (ult.sets[k] || ult.sets[ult.sets.length - 1])) || {}, sube);
  return '<article class="ej" data-ej-card="' + e.id + '"><header class="ej-cab"><span class="ej-num" aria-hidden="true">' + num + "</span><div><h3>" + esc(e.n) + "</h3>" +
    (e.viejo ? "" : '<p class="ej-pres"><b>' + e.s + " series de " + e.r[0] + " a " + e.r[1] + " " + u + "</b>. " + esc(esfuerzoDe(e, s)) + "</p>") + "</div></header>" +
    (sug ? '<p class="ej-sube">' + ico("trending-up") + "<span>" + (sug.tipo === "rango" ?
      "La vez pasada te sobraron reps. Calculado con tu mejor serie, hoy prueba con <b>" + sube + " kg</b>" + (kgL === "kg c/u" ? " (o la mancuerna más cercana)" : "") + " para llegar cerca del fallo en unas " + sug.reps + " reps." :
      "Llegaste al tope en todas las series: hoy sube a <b>" + sube + " kg</b>" + (kgL === "kg c/u" ? " (o la mancuerna más cercana)" : "") + ".") + "</span></p>" : "") +
    (e.viejo ? "" : htmlAproximacion(aproximacion(e, base))) +
    '<div class="sets"><div class="set cab" aria-hidden="true"><span>Serie</span><span>' + (ult ? bonita(ult.fecha) : "Antes") + "</span><span>" + esc(kgL) + "</span><span>" + esc(u) + "</span><span></span></div>" + filas + "</div>" +
    '<div class="ej-pie"><button type="button" class="btn-texto" data-acc="timer" data-seg="' + e.d + '">' + ico("timer") + "Descanso " + mmss(e.d) + '</button><button type="button" class="btn-texto" data-acc="mas-serie" data-ej="' + e.id + '">' + ico("plus") + "Serie</button></div>" +
    (e.x && !e.viejo ? '<p class="ej-extra">' + esc(e.x) + "</p>" : "") +
    (e.viejo ? "" : '<details class="tecnica"><summary>Técnica y por qué' + ico("chevron-down", "acc-flecha") + "</summary><p>" + esc(e.tip) + "</p>" +
      (e.alt ? "<p><b>Si molesta o está ocupada:</b> " + esc(e.alt) + "</p>" : "") + (e.por ? '<p class="ej-por"><b>Por qué:</b> ' + esc(e.por) + "</p>" : "") + "</details>") + "</article>";
}
/* El ejercicio de una fila, con lo que diga la sesion abierta. */
function ejAbierto(id) { var r = null; (sesion(abierta) || { ej: [] }).ej.forEach(function (e) { if (e.id === id) r = e; }); return r || Object.assign({ d: 90 }, EJERCICIOS[id]); }
function camposDe(fila) { return { kg: $("[data-c=kg]", fila), reps: $("[data-c=reps]", fila) }; }
/* Boton de hecha: completa con lo gris lo que falte y arranca el descanso. */
function serieHecha(fila) {
  var c = camposDe(fila), e = ejAbierto(fila.dataset.fila);
  if (c.kg.value === "" && c.kg.dataset.sug !== "") { c.kg.value = c.kg.dataset.sug; seguirKg(c.kg); }
  if (c.reps.value === "" && c.reps.dataset.sug !== "") c.reps.value = c.reps.dataset.sug;
  guardarBorrador(); actualizarProgreso();
  if (!fila.classList.contains("completa")) {
    var falta = c.kg.value === "" && !sinCarga(e) ? c.kg : c.reps;
    falta.focus(); aviso(falta === c.kg ? "Anota los kilos de esta serie." : "Anota cuántas " + (e.u || "reps") + " hiciste.", "pencil"); return;
  }
  fila.dataset.avisada = 1; iniciarTimer(e.d);
}
/* Si escribes los dos numeros a mano, el descanso tambien arranca solo (una vez por serie y solo entrenando hoy). */
function serieEscrita(fila) {
  if (!fila || !fila.classList.contains("completa") || fila.dataset.avisada || fechaAbierta !== hoy() || fechaOriginal) return;
  fila.dataset.avisada = 1; iniciarTimer(ejAbierto(fila.dataset.fila).d);
}
function copiarSerie(fila) {
  var c = camposDe(fila), u = ultimaVez(fila.dataset.fila, fechaAbierta), k = +c.kg.dataset.k, st = u && (u.sets[k] || u.sets[u.sets.length - 1]); if (!st) return;
  c.kg.value = v(st.kg); c.reps.value = v(st.reps); guardarBorrador(); actualizarProgreso();
}
/* El peso de una serie pasa en gris a las siguientes que esten vacias. */
function seguirKg(inp) {
  if (inp.value === "") return;
  $$('[data-ej="' + inp.dataset.ej + '"][data-c=kg]', panel).forEach(function (x) { if (+x.dataset.k > +inp.dataset.k && x.value === "") { x.dataset.sug = inp.value; x.placeholder = inp.value; } });
}
function masSerie(id) {
  var filas = $$('.set[data-fila="' + id + '"]', panel), ult = filas[filas.length - 1], c = camposDe(ult), kg = c.kg.value !== "" ? c.kg.value : c.kg.dataset.sug;
  ult.insertAdjacentHTML("afterend", htmlSerie(ejAbierto(id), filas.length, {}, { kg: kg === "" ? null : +kg }, null));
  var nueva = ult.nextElementSibling, ant = $(".set-ant", nueva); if (ant) ant.outerHTML = '<span class="set-ant">–</span>';
  $("[data-c=reps]", nueva).focus();
}
function recolectar() {
  var ej = {};
  $$("input[data-ej]", panel).forEach(function (inp) {
    var id = inp.dataset.ej, k = +inp.dataset.k;
    if (!ej[id]) ej[id] = [];
    if (!ej[id][k]) ej[id][k] = { kg: null, reps: null };
    ej[id][k][inp.dataset.c] = numero(inp.value);
  });
  return ej;
}
/* Marca las series completas y cuenta cuantas van de las que pide el plan. */
function actualizarProgreso() {
  if (!abierta) return;
  var total = 0, hechas = 0; sesion(abierta).ej.forEach(function (e) { if (!e.opc) total += e.s; });
  $$(".set[data-fila]", panel).forEach(function (fila) {
    var c = camposDe(fila), ok = serieLlena(EJERCICIOS[fila.dataset.fila], { kg: numero(c.kg.value), reps: numero(c.reps.value) });
    fila.classList.toggle("completa", ok); if (ok) hechas++;
  });
  $("#p-prog", panel).textContent = hechas + "/" + total; $("#p-barra", panel).style.width = Math.min(100, hechas / total * 100) + "%";
}
function guardarBorrador() {
  if (!abierta) return;
  var f = $("#fecha-sesion", panel), n = $("#nota-sesion", panel);
  ponerBorrador({ id: abierta, fecha: fechaAbierta, fechaSesion: f ? f.value : fechaAbierta, ej: recolectar(), nota: n ? n.value : "", orig: fechaOriginal, t: Date.now() });
  marcarAbierta();
}
/* Guarda la sesion como hecha (en el equipo y en la nube). "orig" es la fecha
   con la que ya estaba guardada, si se le cambio la fecha. */
function registrarSesion(id, fecha, ej, nota, orig) {
  var reg = { fecha: fecha, sesion: id, ej: ej, nota: nota };
  if (orig && orig !== fecha) {
    datos.registros = datos.registros.filter(function (r) { return !(r.fecha === orig && r.sesion === id); });
    nubeRegDel(orig, id);
  }
  datos.registros = datos.registros.filter(function (r) { return !(r.fecha === fecha && r.sesion === id); });
  datos.registros.push(reg);
  datos.registros.sort(porFecha);
  guardar(); nubeReg(reg);
  if (lunesDe(fecha) === lunesDe(hoy())) cargada = id;
  var recs = recordsDe(reg);
  if (recs.length) aviso(recs.length === 1 ? "Récord en " + recs[0].nombre.toLowerCase() + ": " + fmt(recs[0].v, 1) + " " + (recs[0].u === "kg est." ? "kg estimados" : recs[0].u) : recs.length + " récords nuevos en esta sesión", "trophy");
  else aviso("Sesión guardada: " + fechaLarga(fecha).toLowerCase(), "check");
  return reg;
}
function guardarSesion() {
  var ej = limpiarEj(recolectar()), fecha = $("#fecha-sesion", panel).value, nota = $("#nota-sesion", panel).value.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha || "")) { aviso("Elige la fecha del entrenamiento.", "triangle-alert"); $("#fecha-sesion", panel).focus(); return; }
  if (fecha > hoy()) { aviso("La fecha no puede ser después de hoy.", "triangle-alert"); return; }
  if (!Object.keys(ej).length && !confirm("No anotaste ninguna serie. ¿Marcar la sesión como hecha igual?")) return;
  var id = abierta, f0 = fechaAbierta;
  registrarSesion(id, fecha, ej, nota, fechaOriginal);
  quitarBorrador(f0, id);
  cerrarSesion(false, true); irA("hoy");
}
/* Desde el aviso "Sin guardar" de Hoy: guarda lo anotado tal cual, con su fecha. */
function guardarDesdeBorrador(clave) {
  var b = borradores()[clave]; if (!b || !sesion(b.id)) return;
  var f = b.fechaSesion, fecha = /^\d{4}-\d{2}-\d{2}$/.test(f || "") && f <= hoy() ? f : b.fecha;
  registrarSesion(b.id, fecha, limpiarEj(b.ej), (b.nota || "").trim(), b.orig || null);
  quitarBorrador(b.fecha, b.id);
  render();
}
function descartarBorrador() {
  if (!abierta || !confirm("¿Borrar lo que anotaste sin guardar en esta sesión?")) return;
  var id = abierta, f = fechaAbierta;
  quitarBorrador(f, id); abierta = null;
  abrirSesion(id, f);
  aviso("Borrador descartado", "trash-2");
}
function cerrarSesion(desdeHistorial, sinDibujar) {
  if (!abierta) return;
  var id = abierta, f = fechaAbierta, bor = borradorDe(f, id), util = borradorUtil(bor);
  if (bor && !util) quitarBorrador(f, id);
  abierta = null; fechaAbierta = null; fechaOriginal = null; panel.hidden = true; panel.innerHTML = "";
  escribirJSON(CLAVE_ABIERTA, null);
  document.body.classList.remove("con-panel");
  pararTimer(); soltarPantalla();
  if (!desdeHistorial && history.state && history.state.panel) history.back();
  if (sinDibujar) return;
  render();
  if (util) aviso("Tu avance quedó en borrador. Toca Guardar sesión cuando termines.", "pencil");
  var volver = $("[data-acc=\"abrir\"][data-id=\"" + id + "\"]"); if (volver) volver.focus({ preventScroll: true });
}
window.addEventListener("popstate", function () { if (abierta) cerrarSesion(true); });

/* ---------- Temporizador de descanso ---------- */
var timer = { fin: 0, total: 1, id: null }, audio = null;
function iniciarTimer(seg) {
  try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); if (audio.state === "suspended") audio.resume(); } catch (e) { audio = null; }
  timer.fin = Date.now() + seg * 1000; timer.total = seg;
  clearInterval(timer.id); timer.id = setInterval(tick, 250);
  $("#timer").hidden = false; $("#timer").classList.remove("fin"); tick();
}
function tick() {
  var resta = Math.max(0, Math.ceil((timer.fin - Date.now()) / 1000));
  $("#timer-num").textContent = mmss(resta);
  $("#timer-barra").style.transform = "scaleX(" + (1 - resta / timer.total).toFixed(3) + ")";
  if (resta <= 0) {
    clearInterval(timer.id); timer.id = null;
    if (navigator.vibrate) navigator.vibrate([400, 200, 400]);
    pitido(); $("#timer-num").textContent = "A darle"; $("#timer").classList.add("fin");
    setTimeout(function () { if (!timer.id) $("#timer").hidden = true; }, 4000);
  }
}
function pararTimer() { clearInterval(timer.id); timer.id = null; $("#timer").hidden = true; }
function pitido() {
  if (!audio) return;
  try {
    [0, 0.35].forEach(function (t0) {
      var osc = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + t0;
      osc.frequency.value = 880; osc.connect(g); g.connect(audio.destination);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
      osc.start(t); osc.stop(t + 0.3);
    });
  } catch (e) {}
}
var bloqueoPantalla = null;
function pedirPantalla() { if ("wakeLock" in navigator) navigator.wakeLock.request("screen").then(function (l) { bloqueoPantalla = l; }).catch(function () {}); }
function soltarPantalla() { if (bloqueoPantalla) { bloqueoPantalla.release().catch(function () {}); bloqueoPantalla = null; } }
