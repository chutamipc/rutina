"use strict";
/* Eventos de la pagina, copias de seguridad y avisos. */

var avisoT = null;
function aviso(t, icono) {
  var el = $("#toast");
  el.innerHTML = ico(icono || "info") + "<span>" + esc(t) + "</span>";
  el.hidden = false; el.classList.remove("sale"); void el.offsetWidth; el.classList.add("entra");
  clearTimeout(avisoT); avisoT = setTimeout(function () { el.hidden = true; el.classList.remove("entra"); }, 2800);
}

/* ---------- Copia de seguridad ---------- */
function exportar() {
  var nombre = "rutina-copia-" + hoy() + ".txt", texto = JSON.stringify(datos);
  var marcar = function () { datos.ajustes.ultimoRespaldo = hoy(); guardar(); render(); };
  var archivo = null;
  try { archivo = new File([texto], nombre, { type: "text/plain" }); } catch (e) {}
  if (archivo && navigator.canShare && navigator.canShare({ files: [archivo] })) {
    navigator.share({ files: [archivo], title: "Copia de mi rutina" }).then(marcar).catch(function () {});
    return;
  }
  var url = URL.createObjectURL(new Blob([texto], { type: "text/plain" })), a = document.createElement("a");
  a.href = url; a.download = nombre; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function () { URL.revokeObjectURL(url); }, 3000);
  marcar(); aviso("Copia descargada", "download");
}
function importar(archivo) {
  var lector = new FileReader();
  lector.onload = function () {
    var d; try { d = JSON.parse(lector.result); } catch (e) { d = null; }
    if (!d || d.version !== 1 || !Array.isArray(d.registros)) { aviso("Ese archivo no es una copia de la rutina.", "triangle-alert"); return; }
    if (!confirm("Esto reemplaza los datos de este equipo por los de la copia. ¿Seguir?")) return;
    var sub = datos.ajustes.subidoA; datos = normalizar(d); datos.ajustes.subidoA = sub; datos.pendientes = []; guardar(); aviso("Copia cargada", "check"); render();
    if (nube.user) subirTodo().catch(errNube);
  };
  lector.readAsText(archivo);
}

/* ---------- Guardado de datos sueltos ---------- */
/* Despues de anotar algo: en Hoy solo cambian los bloques afectados; en las demas, todo. */
function trasAnotar(foco) {
  if (actual === "hoy") { repintarHoy(); return; }
  render(); if (foco) enfocar(foco);
}
function guardarPeso(fecha, kg) {
  if (kg == null || kg < 30 || kg > 200) { aviso("Escribe tu peso en kg, entre 30 y 200.", "triangle-alert"); return; }
  if (datos.pesos.some(function (p) { return p.fecha === fecha && p.kg === kg; })) return;
  datos.pesos = datos.pesos.filter(function (p) { return p.fecha !== fecha; });
  datos.pesos.push({ fecha: fecha, kg: kg }); datos.pesos.sort(porFecha);
  nubeSet({ pesos: o(fecha, kg) });
  guardar(); aviso("Peso guardado: " + kg + " kg" + (fecha === hoy() ? "" : ", " + diaCorto(fecha)), "check");
  /* Fuera de Hoy se redibuja todo: se espera un momento para no perder el toque que hizo salir del campo. */
  if (actual === "hoy") repintarHoy(); else setTimeout(refrescar, 300);
}
function guardarCintura() {
  var s = $("#cintura-fecha").value || hoy(), cm = numero($("#cintura-cm").value);
  if (cm == null || cm < 40 || cm > 200) { aviso("Escribe la cintura en cm, entre 40 y 200.", "triangle-alert"); return; }
  if (s > hoy()) { aviso("La fecha no puede ser después de hoy.", "triangle-alert"); return; }
  datos.cinturas = datos.cinturas.filter(function (c) { return c.fecha !== s; }); datos.cinturas.push({ fecha: s, cm: cm }); datos.cinturas.sort(porFecha);
  nubeSet({ cinturas: o(s, cm) });
  guardar(); aviso("Cintura guardada: " + cm + " cm", "check"); render();
}
/* Metas propias: se guardan en tus datos y no en el codigo, porque la pagina es publica. */
function guardarMeta(grupo, clave, val, txt) {
  var g = datos.metas[grupo] = datos.metas[grupo] || {}; g[clave] = val;
  nubeSet({ metas: o(grupo, o(clave, val)) }); guardar(); aviso(val == null ? "Meta quitada" : txt, "target"); render();
}
/* Salidas a comer de un dia: suma o quita una. */
function contarSalida(f, d) {
  var dd = datos.diario[f] = datos.diario[f] || {}, n = Math.max(0, Math.min(5, (dd.fuera || 0) + d)); dd.fuera = n;
  nubeSet({ diario: o(f, { fuera: n }) }); guardar();
  if (actual === "hoy") { $$('[data-acc=fuera]').forEach(function (b) { if (b.dataset.d === "-1") b.disabled = !n; }); $(".cuenta-mas b").textContent = n; }
  trasAnotar('[data-acc=fuera][data-d="' + d + '"]');
}
function guardarMedidas(s) {
  var m = { fecha: s }, alguno = false;
  $$("[data-medida]").forEach(function (i) { var n = numero(i.value); if (n != null && n > 0) { m[i.dataset.medida] = n; if (i.dataset.medida !== "estatura") alguno = true; } });
  if (!alguno) { aviso("Escribe al menos una medida.", "triangle-alert"); return; }
  datos.medidas = datos.medidas.filter(function (x) { return x.fecha !== s; }); datos.medidas.push(m); datos.medidas.sort(porFecha);
  if (m.peso) { datos.pesos = datos.pesos.filter(function (p) { return p.fecha !== s; }); datos.pesos.push({ fecha: s, kg: m.peso }); datos.pesos.sort(porFecha); }
  if (m.cintura) { datos.cinturas = datos.cinturas.filter(function (c) { return c.fecha !== s; }); datos.cinturas.push({ fecha: s, cm: m.cintura }); datos.cinturas.sort(porFecha); }
  var copia = Object.assign({}, m); delete copia.fecha;
  var up = { medidas: o(s, copia) }; if (m.peso) up.pesos = o(s, m.peso); if (m.cintura) up.cinturas = o(s, m.cintura);
  nubeSet(up);
  guardar(); aviso("Medidas guardadas", "check"); render();
}
/* Habitos de cualquier dia: el boton trae su fecha (hoy o un dia anterior). */
function alternarDiario(b) {
  var f = b.dataset.f || hoy(), clave = b.dataset.diario, d = datos.diario[f] = datos.diario[f] || {};
  d[clave] = !d[clave];
  nubeSet({ diario: o(f, o(clave, d[clave])) }); guardar();
  b.setAttribute("aria-pressed", d[clave] ? "true" : "false");
  trasAnotar('[data-diario="' + clave + '"]');
}
function borrarTodo() {
  if (!confirm(nube.user ? "¿Borrar TODOS tus datos de la nube y de este equipo?" : "¿Borrar TODOS tus datos de este equipo?") || !confirm("¿Seguro? Esto no se puede deshacer si no tienes una copia.")) return;
  var subido = datos.ajustes.subidoA;
  datos = vacio(); datos.ajustes.subidoA = subido; guardar(); escribirJSON(CLAVE_BOR, null); render();
  opsEnVuelo = {};
  if (nube.user) borrarNube().then(function () { aviso("Datos borrados", "trash-2"); }).catch(errNube); else aviso("Datos borrados", "trash-2");
}

/* ---------- Eventos ---------- */
document.addEventListener("click", function (ev) {
  var b = ev.target.closest("[data-tab],[data-acc],[data-diario],[data-prog],[data-barras],[data-dieta]"); if (!b) return;
  if (b.dataset.tab) { irA(b.dataset.tab); return; }
  if (b.dataset.diario) { alternarDiario(b); return; }
  if (b.dataset.prog) { progSec = b.dataset.prog; render(); enfocar('[data-prog="' + progSec + '"]'); return; }
  if (b.dataset.barras) { barrasPor = b.dataset.barras; render(); enfocar('[data-barras="' + barrasPor + '"]'); return; }
  if (b.dataset.dieta) { dietaModo = b.dataset.dieta; render(); enfocar('[data-dieta="' + dietaModo + '"]'); return; }
  var acc = b.dataset.acc, s = hoy();
  if (acc === "abrir") abrirSesion(b.dataset.id, b.dataset.f || null);
  else if (acc === "cerrar") cerrarSesion(false);
  else if (acc === "guardar-sesion") guardarSesion();
  else if (acc === "serie-ok") serieHecha(b.closest(".set"));
  else if (acc === "copiar-serie") copiarSerie(b.closest(".set"));
  else if (acc === "mas-serie") masSerie(b.dataset.ej);
  else if (acc === "timer") iniciarTimer(+b.dataset.seg);
  else if (acc === "timer-mas") { timer.fin += 30000; timer.total += 30; if (!timer.id) { timer.id = setInterval(tick, 250); $("#timer").hidden = false; $("#timer").classList.remove("fin"); } tick(); }
  else if (acc === "timer-parar") pararTimer();
  else if (acc === "borrar-peso") { datos.pesos = datos.pesos.filter(function (p) { return p.fecha !== b.dataset.f; }); nubeDel("pesos", b.dataset.f); guardar(); render(); }
  else if (acc === "borrar-cintura") { datos.cinturas = datos.cinturas.filter(function (c) { return c.fecha !== b.dataset.f; }); nubeDel("cinturas", b.dataset.f); guardar(); render(); }
  else if (acc === "guardar-medidas") guardarMedidas(s);
  else if (acc === "borrar-medida") { if (confirm("¿Borrar las medidas del " + bonita(b.dataset.f) + "?")) { datos.medidas = datos.medidas.filter(function (x) { return x.fecha !== b.dataset.f; }); nubeDel("medidas", b.dataset.f); guardar(); render(); } }
  else if (acc === "borrar-registro") { if (confirm("¿Borrar esta sesión del historial?")) { datos.registros = datos.registros.filter(function (r) { return !(r.fecha === b.dataset.f && r.sesion === b.dataset.id); }); nubeRegDel(b.dataset.f, b.dataset.id); guardar(); render(); } }
  else if (acc === "exportar") exportar();
  else if (acc === "importar") $("#archivo").click();
  else if (acc === "borrar-todo") borrarTodo();
  else if (acc === "entrar") entrar();
  else if (acc === "sin-cuenta") { modoSesion("local"); pantallaInicio("oculto"); render(); }
  else if (acc === "salir") salir();
  else if (acc === "copiar-uid") { if (navigator.clipboard) navigator.clipboard.writeText(nube.user.uid).then(function () { aviso("Código copiado", "copy"); }); }
  else if (acc === "elegir-foto") $("#foto-archivo").click();
  else if (acc === "borrar-foto") { if (confirm("¿Borrar esta foto?")) nube.F.deleteDoc(nube.F.doc(nube.db, "usuarios", nube.user.uid, "fotos", b.dataset.id)).catch(errNube); }
  else if (acc === "descartar-borrador") descartarBorrador();
  else if (acc === "guardar-borrador") guardarDesdeBorrador(b.dataset.k);
  else if (acc === "descartar") {
    var bd = borradores()[b.dataset.k];
    if (bd && confirm("¿Borrar lo que anotaste sin guardar en " + sesion(bd.id).nombre + "?")) { quitarBorrador(bd.fecha, bd.id); render(); aviso("Borrador descartado", "trash-2"); }
  }
  else if (acc === "hab-dia") { diaHab = sumarDias(diaHab || s, +b.dataset.d); if (diaHab >= s) diaHab = null; render(); enfocar("[data-acc=hab-dia][data-d=\"" + b.dataset.d + "\"]"); }
  else if (acc === "hab-hoy") { diaHab = null; render(); enfocar("[data-acc=hab-dia][data-d=\"-1\"]"); }
  else if (acc === "sem-series") { semSel = sumarDias(semSel || lunesDe(s), 7 * b.dataset.d); if (semSel >= lunesDe(s)) semSel = null; render(); enfocar("[data-acc=sem-series][data-d=\"" + b.dataset.d + "\"]"); }
  else if (acc === "fuera") contarSalida(b.dataset.f, +b.dataset.d);
  else if (acc === "ej-ver") { ejSel = b.dataset.ej; render(); enfocar('[data-acc=ej-ver][data-ej="' + ejSel + '"]'); $("#ej-det").scrollIntoView({ behavior: "smooth", block: "start" }); }
  else if (acc === "ver-prog") {
    progSec = b.dataset.sec; mesSel = diaSel = semSel = null; if (b.dataset.ej) ejSel = b.dataset.ej;
    irA("progreso");
    var ancla = b.dataset.ancla && $("#" + b.dataset.ancla), pl = ancla && $("details", ancla), campo;
    if (ancla) { if (pl && b.dataset.ancla === "medidas") pl.open = true; ancla.scrollIntoView({ block: "start" }); campo = b.dataset.ancla !== "ej-det" && $("input[type=number]", ancla); if (campo) campo.focus({ preventScroll: true }); }
  }
  else if (acc === "mes") {
    mesSel = sumarMeses(mesSel || mesDe(s), +b.dataset.d);
    var dm = diasDelMes(mesSel); diaSel = dm[dm.length - 1] < s ? dm[dm.length - 1] : s;
    render(); enfocar("[data-acc=mes][data-d=\"" + b.dataset.d + "\"]");
  }
  else if (acc === "dia-sel") {
    diaSel = b.dataset.f; render();
    var celda = $("[data-acc=dia-sel][data-f=\"" + diaSel + "\"]"), caja = $("#dia-caja");
    if (celda) celda.focus({ preventScroll: true });
    if (caja && caja.getBoundingClientRect().top > innerHeight - 140) caja.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  else if (acc === "guardar-peso-dia") guardarPeso(b.dataset.f, numero($("#peso-dia").value));
  else if (acc === "instalar" && avisoInstalar) { avisoInstalar.prompt(); avisoInstalar.userChoice.finally(function () { avisoInstalar = null; render(); }); }
});
document.addEventListener("change", function (ev) {
  var t = ev.target, s = hoy();
  if (t.hasAttribute("data-sueno")) {
    var fs = t.dataset.f || s, dd = datos.diario[fs] = datos.diario[fs] || {};
    dd.sueno = +t.value; nubeSet({ diario: o(fs, { sueno: +t.value }) }); guardar(); trasAnotar("#" + t.id);
  }
  /* El peso se guarda solo al salir del campo, aunque no toques Guardar. */
  else if (t.id === "peso-dia") { if (t.value !== "") guardarPeso(t.dataset.f, numero(t.value)); }
  else if (abierta && t.dataset.ej && panel.contains(t)) serieEscrita(t.closest(".set"));
  else if (t.hasAttribute("data-hist")) { histSel = t.value; render(); }
  else if (t.dataset.cmp) { if (t.dataset.cmp === "a") cmpA = t.value; else cmpB = t.value; render(); }
  else if (t.id === "foto-archivo" && t.files && t.files[0]) { subirFoto(t.files[0]); t.value = ""; }
  else if (t.id === "archivo" && t.files && t.files[0]) { importar(t.files[0]); t.value = ""; }
});
document.addEventListener("input", function (ev) {
  var t = ev.target;
  if (t.hasAttribute("data-sueno")) { var out = $("output", t.closest(".sueno")); if (out) out.textContent = t.value + " de 10"; t.style.setProperty("--v", (t.value - 1) / 9); t.classList.remove("vacio-r"); }
  /* Cada tecla en la sesion se guarda en el equipo, aunque no se toque Guardar. */
  if (abierta && panel.contains(t) && (t.dataset.ej || t.id === "nota-sesion" || t.id === "fecha-sesion")) { guardarBorrador(); if (t.dataset.ej) actualizarProgreso(); if (t.dataset.c === "kg") seguirKg(t); }
});
document.addEventListener("keydown", function (ev) {
  if (ev.key === "Enter" && ev.target.matches && ev.target.matches("input[type=number]")) {
    if (ev.target.id === "peso-dia") { ev.preventDefault(); ev.target.blur(); }
  }
  if (ev.key === "Escape" && abierta) cerrarSesion(false);
});
document.addEventListener("submit", function (ev) {
  var f = ev.target, que = f.dataset.form, n; if (!que) return; ev.preventDefault();
  if (que === "cintura") { guardarCintura(); return; }
  n = numero($("input[type=number]", f).value);
  if (que === "meta-peso") { if (n != null && (n < 40 || n > 150)) aviso("Escribe una meta entre 40 y 150 kg.", "triangle-alert"); else guardarMeta("peso", "kg", n, "Meta guardada: " + n + " kg"); }
  else if (que === "marca") { if (n != null && (n < 1 || n > 500)) aviso("Escribe una marca entre 1 y 500 kg.", "triangle-alert"); else guardarMeta("marcas", f.dataset.ej, n, "Marca guardada: " + n + " kg"); }
});
document.addEventListener("visibilitychange", function () {
  if (document.visibilityState !== "visible") { if (abierta) guardarBorrador(); return; }
  if (abierta) pedirPantalla();
  if (timer.id) tick();
  if (!abierta && hoy() !== ultimoDia) render();
});
window.addEventListener("pagehide", function () { if (abierta) guardarBorrador(); });
/* Si la pagina esta abierta en otra pestana (o como app y en el navegador), lo
   que se guarda alla se ve aca, y esta pestana no pisa esos datos con los viejos. */
window.addEventListener("storage", function (ev) {
  if (ev.key === CLAVE && ev.newValue) {
    try { datos = normalizar(JSON.parse(ev.newValue)); } catch (e) { return; }
    if (!abierta) refrescar();
  } else if (ev.key === CLAVE_BOR && !abierta) refrescar();
});
function enfocar(sel) { var el = $(sel); if (el && !el.disabled) el.focus({ preventScroll: true }); }
