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
  var h = "<header class=\"p-top t-" + x.cal + "\"><button class=\"ico-btn\" data-acc=\"cerrar\" aria-label=\"Volver\">" + ico("arrow-left") + "</button>" +
    "<div class=\"p-tit\"><h2 id=\"p-titulo\">" + esc(x.nombre) + "</h2><p>" + esc(x.foco) + ", unos " + x.min + " minutos</p></div>" +
    "<span class=\"p-prog\" id=\"p-prog\" aria-live=\"polite\"></span></header><div class=\"p-cuerpo\">";
  if (bor) h += banda("pencil", "Sigues donde te quedaste: esto lo anotaste " + cuandoFue(bor.t || Date.now()) + " y todavía no está guardado.", "<button class=\"btn btn-sec mini\" data-acc=\"descartar-borrador\">Descartar</button>", "borrador");
  if (esSemana0(s)) h += banda("info", "Semana de prueba: deja 2 o 3 reps en reserva en todo, encuentra tus pesos y anótalos.");
  if (enDescarga(s)) h += banda("info", "Semana de " + esc(enDescarga(s).nombre) + ": entrena normal si puedes. Baja la carga solo si estás muy cansado o con molestias.");
  h += "<div class=\"p-fecha\"><label for=\"fecha-sesion\">" + ico("calendar-days") + "Fecha del entrenamiento</label><input type=\"date\" id=\"fecha-sesion\" value=\"" + ((bor && bor.fechaSesion) || s) + "\" max=\"" + hoy() + "\" required></div>";
  if (reg) h += banda("check", "Esta sesión ya está guardada con fecha " + fechaLarga(reg.fecha).toLowerCase() + ". Si cambias algo, incluida la fecha, vuelve a guardar.", "", "ok");
  h += "<details class=\"calentar\"><summary>" + ico("flame") + "<span>Calentamiento, 5 a 7 minutos</span>" + ico("chevron-down", "acc-flecha") + "</summary><p>" + esc(PLAN.calentamiento[x.cal]) + "</p></details>";
  h += principales.map(function (e, i) { return htmlEjercicio(e, i + 1, s, valores); }).join("");
  if (extra.length) h += "<h3 class=\"p-extra\">Extra</h3><p class=\"nota\">" + esc(x.notaExtra || "") + "</p>" + extra.map(function (e, i) { return htmlEjercicio(e, principales.length + i + 1, s, valores); }).join("");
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
  pedirPantalla();
  var boton = $(".p-top .ico-btn", panel); if (boton) boton.focus({ preventScroll: true });
}
function marcarAbierta() { if (abierta) escribirJSON(CLAVE_ABIERTA, { id: abierta, fecha: fechaAbierta, t: Date.now(), y: panel.scrollTop }); }
panel.addEventListener("scroll", function () { clearTimeout(scrollT); scrollT = setTimeout(marcarAbierta, 300); }, { passive: true });
function htmlEjercicio(e, num, s, valores) {
  var ult = ultimaVez(e.id, s), sug = esSemana0(s) ? null : sugerenciaPeso(e, ult), sube = sug ? sug.kg : null, vals = valores[e.id] || [];
  var base = sube || (ult ? maxKg(ult.sets) : 0), kgL = e.kgL || "kg", u = e.u || "reps";
  var filas = "<div class=\"set cab\" aria-hidden=\"true\"><span>Serie</span><span>" + esc(kgL) + "</span><span>" + esc(u) + "</span><span></span></div>";
  for (var k = 0; k < e.s; k++) {
    var val = vals[k] || {}, ph = ult && ult.sets[k] ? ult.sets[k] : {}, completa = val.kg != null && val.reps != null;
    filas += "<div class=\"set" + (completa ? " completa" : "") + "\"><span class=\"set-n\">" + (k + 1) + "</span>" +
      "<input type=\"number\" inputmode=\"decimal\" step=\"0.5\" min=\"0\" data-ej=\"" + e.id + "\" data-k=\"" + k + "\" data-c=\"kg\" value=\"" + v(val.kg) + "\" placeholder=\"" + v(ph.kg) + "\" aria-label=\"Serie " + (k + 1) + ", " + esc(kgL) + "\">" +
      "<input type=\"number\" inputmode=\"numeric\" step=\"1\" min=\"0\" data-ej=\"" + e.id + "\" data-k=\"" + k + "\" data-c=\"reps\" value=\"" + v(val.reps) + "\" placeholder=\"" + v(ph.reps) + "\" aria-label=\"Serie " + (k + 1) + ", " + esc(u) + "\">" +
      "<button type=\"button\" class=\"ico-btn reloj\" data-acc=\"timer\" data-seg=\"" + e.d + "\" aria-label=\"Descanso de " + mmss(e.d) + "\">" + ico("timer") + "</button></div>";
  }
  var rango = e.r[0] + " a " + e.r[1] + " " + (u === "reps" ? "reps" : u);
  return "<article class=\"ej\" data-ej-card=\"" + e.id + "\"><header class=\"ej-cab\"><span class=\"ej-num\" aria-hidden=\"true\">" + num + "</span><div><h3>" + esc(e.n) + "</h3>" +
    "<p class=\"ej-pres\"><b>" + e.s + " series de " + rango + "</b>. " + esc(esfuerzoDe(e, s)) + " Descanso " + mmss(e.d) + ".</p></div></header>" +
    (e.x ? "<p class=\"ej-extra\">" + esc(e.x) + "</p>" : "") +
    (ult ? "<p class=\"ej-ult\">La vez pasada, el " + bonita(ult.fecha) + ": " + ult.sets.map(function (st) { return (st.kg == null ? "–" : st.kg) + " × " + (st.reps == null ? "–" : st.reps); }).join(", ") + ".</p>" : "<p class=\"ej-ult\">Primera vez: anota con qué peso empiezas.</p>") +
    (sug ? "<p class=\"ej-sube\">" + ico("trophy") + (sug.tipo === "rango" ?
      "La vez pasada hiciste más reps que el rango de " + e.r[0] + " a " + e.r[1] + ". Calculado con tu mejor serie, hoy prueba con " + sube + " kg" + (kgL === "kg c/u" ? " (o la mancuerna más cercana)" : "") + " para llegar cerca del fallo en unas " + sug.reps + " reps." :
      "Llegaste al tope en todas las series: hoy prueba con " + sube + " kg" + (kgL === "kg c/u" ? " (o la mancuerna más cercana)" : "") + ".") + "</p>" : "") +
    (e.a ? "<p class=\"ej-aprox\">" + esc(aproximacion(e, base)) + "</p>" : "") +
    "<div class=\"sets\">" + filas + "</div>" +
    (ult ? "<button type=\"button\" class=\"btn-texto\" data-acc=\"repetir\" data-ej=\"" + e.id + "\">" + ico("copy") + (sube ? "Llenar con " + sube + " kg" : "Usar los pesos de la vez pasada") + "</button>" : "") +
    "<details class=\"tecnica\"><summary>Técnica" + (e.por ? " y por qué" : e.alt ? " y alternativa" : "") + ico("chevron-down", "acc-flecha") + "</summary><p>" + esc(e.tip) + "</p>" +
    (e.alt ? "<p><b>Si molesta o está ocupada:</b> " + esc(e.alt) + "</p>" : "") +
    (e.por ? "<p class=\"ej-por\"><b>Por qué:</b> " + esc(e.por) + "</p>" : "") + "</details></article>";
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
function limpiar(ej) { return limpiarEj(ej); }
/* Marca las series completas y cuenta los ejercicios con al menos una serie. */
function actualizarProgreso() {
  if (!abierta) return;
  var x = sesion(abierta), total = x.ej.filter(function (e) { return !e.opc; }).length, conSerie = 0;
  $$(".set:not(.cab)", panel).forEach(function (fila) {
    var ins = $$("input", fila); fila.classList.toggle("completa", ins.length === 2 && ins[0].value !== "" && ins[1].value !== "");
  });
  x.ej.forEach(function (e) { if (!e.opc && $(".ej[data-ej-card=\"" + e.id + "\"] .set.completa", panel)) conSerie++; });
  var p = $("#p-prog", panel); if (p) p.textContent = conSerie + "/" + total;
}
function repetirPesos(exId) {
  var e = null; sesion(abierta).ej.forEach(function (x) { if (x.id === exId) e = x; });
  var f = fechaAbierta || hoy(), ult = ultimaVez(exId, f); if (!e || !ult) return;
  var sube = esSemana0(f) ? null : subirPeso(e, ult);
  $$("input[data-ej=\"" + exId + "\"][data-c=\"kg\"]", panel).forEach(function (inp) {
    var st = ult.sets[+inp.dataset.k] || ult.sets[ult.sets.length - 1];
    if (inp.value === "" && st && st.kg != null) inp.value = sube || st.kg;
  });
  guardarBorrador(); actualizarProgreso();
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
  if (recs.length) aviso(recs.length === 1 ? "Récord en " + recs[0].nombre + ": " + fmt(recs[0].kg, 1) + " kg estimados" : recs.length + " récords nuevos en esta sesión", "trophy");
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
