"use strict";
/* Datos y calculos: utilidades, fechas, almacenamiento, fases, que toca hoy,
   historial de ejercicios y formulas. No dibuja nada. */

var CLAVE = "rutina-v1";
var DIAS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
var DCORTO = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
var MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
var MESES_LARGO = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
var ESFUERZO = {
  rir2: "Deja 1 o 2 reps en reserva.",
  rir1: "Deja 1 rep en reserva.",
  ult: "1 rep en reserva; la última serie, al fallo.",
  fallo: "Al fallo, con técnica limpia.",
  "fallo+": "Al fallo, con un extra opcional en la última serie.",
  duro: "Hasta que el agarre casi se suelte."
};
var ORDEN = PLAN.sesiones.map(function (s) { return s.id; });

/* ---------- Utilidades ---------- */
function $(sel, raiz) { return (raiz || document).querySelector(sel); }
function $$(sel, raiz) { return Array.prototype.slice.call((raiz || document).querySelectorAll(sel)); }
function esc(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
/* Negritas con **texto** y enlaces a PubMed con [texto](https://pubmed.ncbi.nlm.nih.gov/123/). */
function md(t) {
  return esc(t).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
    .replace(/\[([^\]]+)\]\((https:\/\/pubmed\.ncbi\.nlm\.nih\.gov\/\d+\/)\)/g, "<a href=\"$2\" target=\"_blank\" rel=\"noopener\">$1</a>");
}
function numero(x) { if (x == null || x === "") return null; var n = parseFloat(String(x).replace(",", ".")); return isFinite(n) ? n : null; }
function fmt(n, d) { if (n == null || !isFinite(n)) return "–"; var f = Math.pow(10, d || 0); return String(Math.round(n * f) / f); }
function v(x) { return x == null ? "" : x; }
function mmss(s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ":" + (s % 60 < 10 ? "0" : "") + (s % 60); }
function o(k, val) { var x = {}; x[k] = val; return x; }
function ico(nombre, clase) { return "<svg class=\"ico" + (clase ? " " + clase : "") + "\" aria-hidden=\"true\"><use href=\"#i-" + nombre + "\"/></svg>"; }

/* ---------- Fechas (siempre hora local del equipo) ---------- */
function pad(n) { return (n < 10 ? "0" : "") + n; }
function aTexto(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
function aFecha(s) { var p = s.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
function sumarDias(s, n) { var d = aFecha(s); d.setDate(d.getDate() + n); return aTexto(d); }
function diasEntre(a, b) { return Math.round((aFecha(b) - aFecha(a)) / 86400000); }
function diaSemana(s) { return (aFecha(s).getDay() + 6) % 7; }
function lunesDe(s) { return sumarDias(s, -diaSemana(s)); }
function bonita(s) { var d = aFecha(s); return d.getDate() + " " + MESES[d.getMonth()]; }
function fechaLarga(s) { var d = aFecha(s); return DIAS[diaSemana(s)] + " " + d.getDate() + " de " + MESES_LARGO[d.getMonth()]; }
/* El dia cambia a las 3 am: una sesion guardada despues de medianoche cuenta
   para el dia en que entrenaste. */
var CORTE_DIA = 3;
function hoy() {
  var q = new URLSearchParams(location.search).get("fecha");
  if (q && /^\d{4}-\d{2}-\d{2}$/.test(q)) return q;
  var d = new Date(); d.setHours(d.getHours() - CORTE_DIA);
  return aTexto(d);
}

/* ---------- Datos guardados en el equipo ---------- */
function vacio() { return { version: 1, registros: [], borradores: {}, pesos: [], cinturas: [], medidas: [], diario: {}, semanal: {}, ajustes: {}, pendientes: [] }; }
function porFecha(a, b) { return a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : 0; }
function normalizar(d) {
  var base = vacio();
  for (var k in base) if (d[k] === undefined || d[k] === null) d[k] = base[k];
  d.registros.sort(porFecha); d.pesos.sort(porFecha); d.cinturas.sort(porFecha); d.medidas.sort(porFecha);
  return d;
}
function cargar() {
  try { var t = localStorage.getItem(CLAVE); return t ? normalizar(JSON.parse(t)) : vacio(); }
  catch (e) { return vacio(); }
}
var datos = cargar();
function guardar() {
  try { localStorage.setItem(CLAVE, JSON.stringify(datos)); }
  catch (e) { aviso("No se pudo guardar en este navegador."); }
}

/* ---------- Borradores: lo anotado en una sesion sin tocar Guardar ----------
   Van en su propia clave y se escriben en cada tecla, asi no los pisa la nube
   ni otra pestana. Se identifican por dia y sesion ("2026-12-08_TA") y solo se
   borran al guardar esa sesion o al tocar Descartar. CLAVE_ABIERTA recuerda la
   sesion abierta para volver a ella si el celular recarga la pagina. */
var CLAVE_BOR = "rutina-borradores", CLAVE_ABIERTA = "rutina-abierta";
function leerJSON(clave, def) { try { var t = localStorage.getItem(clave); return t ? JSON.parse(t) : def; } catch (e) { return def; } }
function escribirJSON(clave, val) {
  try { if (val == null) localStorage.removeItem(clave); else localStorage.setItem(clave, JSON.stringify(val)); return true; }
  catch (e) { return false; }
}
function borradores() { var b = leerJSON(CLAVE_BOR, {}); return b && typeof b === "object" ? b : {}; }
function borradorDe(fecha, id) { return borradores()[fecha + "_" + id] || null; }
function ponerBorrador(b) { var todos = borradores(); todos[b.fecha + "_" + b.id] = b; return escribirJSON(CLAVE_BOR, todos); }
function quitarBorrador(fecha, id) { var todos = borradores(); if (todos[fecha + "_" + id]) { delete todos[fecha + "_" + id]; escribirJSON(CLAVE_BOR, todos); } }
/* Deja solo las series con algun dato. */
function limpiarEj(ej) {
  var out = {};
  for (var id in ej || {}) {
    var sets = (ej[id] || []).filter(function (x) { return x && (x.kg != null || x.reps != null); });
    if (sets.length) out[id] = sets;
  }
  return out;
}
function seriesDe(ej) { var n = 0; for (var id in ej || {}) (ej[id] || []).forEach(function (x) { if (x && (x.kg != null || x.reps != null)) n++; }); return n; }
function mismoEj(a, b) {
  var par = function (x) { return [x.kg == null ? null : x.kg, x.reps == null ? null : x.reps]; };
  var ka = Object.keys(a).sort(), kb = Object.keys(b).sort();
  return ka.join() === kb.join() && ka.every(function (k) { return JSON.stringify(a[k].map(par)) === JSON.stringify(b[k].map(par)); });
}
/* Un borrador sirve si trae algo que no esta guardado. */
function borradorUtil(b) {
  if (!b || !sesion(b.id)) return false;
  var ej = limpiarEj(b.ej), nota = (b.nota || "").trim(), reg = b.orig ? registroDe(b.orig, b.id) : null;
  if (!reg) return Object.keys(ej).length > 0 || nota !== "";
  return !mismoEj(ej, limpiarEj(reg.ej)) || nota !== (reg.nota || "").trim() || (b.fechaSesion || b.fecha) !== reg.fecha;
}
/* Borradores con algo sin guardar, del mas reciente al mas antiguo. */
function borradoresUtiles() {
  var todos = borradores();
  return Object.keys(todos).filter(function (k) { return borradorUtil(todos[k]); }).map(function (k) { return todos[k]; })
    .sort(function (a, b) { return (b.t || 0) - (a.t || 0); });
}
/* Antes los borradores iban dentro de los datos, uno por sesion. */
function migrarBorradores() {
  var viejos = datos.borradores || {}, ids = Object.keys(viejos); if (!ids.length) return;
  var todos = borradores();
  ids.forEach(function (id) {
    var b = viejos[id]; if (!b || !b.fecha || todos[b.fecha + "_" + id]) return;
    todos[b.fecha + "_" + id] = { id: id, fecha: b.fecha, fechaSesion: b.fechaSesion || b.fecha, ej: b.ej || {}, nota: b.nota || "", orig: registroDe(b.fecha, id) ? b.fecha : null, t: Date.now() };
  });
  if (escribirJSON(CLAVE_BOR, todos)) { datos.borradores = {}; guardar(); }
}

/* ---------- Fases del plan ---------- */
function faseDe(s) {
  for (var i = 0; i < PLAN.fases.length; i++) { var f = PLAN.fases[i]; if (s >= f.desde && s <= f.hasta) return f; }
  return s < PLAN.fases[0].desde ? PLAN.fases[0] : PLAN.fases[PLAN.fases.length - 1];
}
function semanaDef(s) {
  var n = 0;
  for (var i = 0; i < PLAN.fases.length; i++) {
    var f = PLAN.fases[i]; if (!f.def) continue;
    if (s > f.hasta) { n += Math.ceil((diasEntre(f.desde, f.hasta) + 1) / 7); continue; }
    if (s >= f.desde) return n + Math.floor(diasEntre(f.desde, s) / 7) + 1;
  }
  return 0;
}
function enDescarga(s) { for (var i = 0; i < PLAN.descargas.length; i++) { var d = PLAN.descargas[i]; if (s >= d.desde && s <= d.hasta) return d; } return null; }
function diaEspecial(s) { for (var i = 0; i < PLAN.diasMantenimiento.length; i++) if (PLAN.diasMantenimiento[i].fecha === s) return PLAN.diasMantenimiento[i]; return null; }
function esSemana0(s) { return faseDe(s).id === "s0"; }
function nombreFaseCorto(s) {
  var f = faseDe(s);
  return f.def ? "Definición, semana " + semanaDef(s) + " de " + PLAN.semanasDefinicion : f.corto;
}

/* ---------- Que toca hoy ----------
   Orden fijo de lunes a sabado. Si faltas, al dia siguiente toca la sesion
   pendiente y las demas se corren un dia. El domingo es descanso, pero si
   faltaste algun dia de la semana queda libre para recuperar. Si aun asi la
   semana no alcanza, se saltan primero los dias marcados como "saltable"
   (hombros y brazos), nunca pierna ni torso. */
function sesion(id) { for (var i = 0; i < PLAN.sesiones.length; i++) if (PLAN.sesiones[i].id === id) return PLAN.sesiones[i]; return null; }
function tipoDe(id) { var x = sesion(id); return x ? x.cal : "neutro"; }
function hechasEnSemana(lunes) {
  var fin = sumarDias(lunes, 6), h = {};
  datos.registros.forEach(function (r) { if (r.fecha >= lunes && r.fecha <= fin && !h[r.sesion]) h[r.sesion] = r.fecha; });
  return h;
}
function registroDe(fecha, id) { for (var i = datos.registros.length - 1; i >= 0; i--) { var r = datos.registros[i]; if (r.fecha === fecha && r.sesion === id) return r; } return null; }
/* Dias de lunes a ayer (sin contar el domingo) en los que no se guardo ninguna sesion. */
function diasSinEntrenar(s) {
  var l = lunesDe(s), hasta = Math.min(diaSemana(s), 6), hubo = {}, n = 0;
  datos.registros.forEach(function (r) { hubo[r.fecha] = true; });
  for (var i = 0; i < hasta; i++) if (!hubo[sumarDias(l, i)]) n++;
  return n;
}
function sugerir(s) {
  var dow = diaSemana(s), hechas = hechasEnSemana(lunesDe(s)), hechaHoy = null;
  datos.registros.forEach(function (r) { if (r.fecha === s) hechaHoy = r.sesion; });
  var faltas = diasSinEntrenar(s);
  /* Dias que quedan desde hoy: hasta el sabado, mas el domingo si faltaste algun dia. */
  var dias = (dow === 6 ? 1 : 6 - dow + (faltas > 0 ? 1 : 0)) - (hechaHoy ? 1 : 0);
  var plan = ORDEN.filter(function (x) { return !hechas[x]; }), salta = [], exceso = plan.length - Math.max(0, dias), i;
  for (i = plan.length - 1; i >= 0 && exceso > 0; i--) if (sesion(plan[i]).saltable) { salta.unshift(plan[i]); plan.splice(i, 1); exceso--; }
  for (i = plan.length - 1; i >= 0 && exceso > 0; i--) { salta.unshift(plan[i]); plan.splice(i, 1); exceso--; }
  /* Dia en que toca cada sesion pendiente: hoy (o manana si ya entrenaste) y siguientes. */
  var fechas = {}, base = hechaHoy ? 1 : 0, usaDomingo = false;
  plan.forEach(function (x, k) { fechas[x] = sumarDias(s, base + k); if (diaSemana(fechas[x]) === 6) usaDomingo = true; });
  return {
    descanso: dow === 6 && !hechaHoy && !plan.length, domingo: dow === 6, faltas: faltas, usaDomingo: usaDomingo,
    hechas: hechas, hechaHoy: hechaHoy, plan: plan, salta: salta, fechas: fechas, siguiente: plan[0] || null
  };
}

/* ---------- Historial de ejercicios ---------- */
/* Incluye los ejercicios que salieron del plan, para que su historial se siga viendo. */
function nombresEjercicios() {
  var n = {};
  PLAN.sesiones.forEach(function (x) { x.ej.forEach(function (e) { if (!n[e.id]) n[e.id] = e.n; }); });
  Object.keys(PLAN.retirados || {}).forEach(function (id) { if (!n[id]) n[id] = PLAN.retirados[id].n; });
  return n;
}
function tipoEjercicio(exId) {
  for (var i = 0; i < PLAN.sesiones.length; i++) for (var j = 0; j < PLAN.sesiones[i].ej.length; j++) if (PLAN.sesiones[i].ej[j].id === exId) return PLAN.sesiones[i].cal;
  return (PLAN.retirados && PLAN.retirados[exId] && PLAN.retirados[exId].cal) || "neutro";
}
function ultimaVez(exId, antesDe) {
  for (var i = datos.registros.length - 1; i >= 0; i--) {
    var r = datos.registros[i]; if (r.fecha >= antesDe) continue;
    var sets = r.ej && r.ej[exId];
    if (sets && sets.some(function (x) { return x.kg != null || x.reps != null; })) return { fecha: r.fecha, sets: sets };
  }
  return null;
}
function maxKg(sets) { var m = 0; sets.forEach(function (x) { if (x.kg > m) m = x.kg; }); return m; }
/* Peso para hoy segun la vez pasada.
   "rango": hiciste 2 o mas reps por encima del rango en la mitad de las series
   o mas (por ejemplo, porque el rango del ejercicio bajo). Con tu mejor serie
   (formula de Epley) se calcula el peso para llegar cerca del fallo en el
   rango nuevo, en vez de subir de a 2.5 kg varias semanas.
   "tope": llegaste al maximo del rango en todas las series; toca el salto normal. */
function sugerenciaPeso(ej, ult) {
  if (!ult || (ej.u || "reps") !== "reps") return null;
  var ok = ult.sets.filter(function (x) { return x.reps != null; });
  if (!ok.length) return null;
  var paso = ej.inc || 2.5, max = maxKg(ok);
  var sobran = ok.filter(function (x) { return x.reps >= ej.r[1] + 2; }).length;
  if (max > 0 && sobran * 2 >= ok.length) {
    var objetivo = ej.r[0] + 1, enReserva = ej.e === "rir2" ? 2 : ej.e === "rir1" ? 1 : 0;
    var kg = Math.floor(mejorE1rm(ok) / (1 + (objetivo + enReserva) / 30) / paso) * paso;
    if (kg > max) return { kg: kg, tipo: "rango", reps: objetivo };
  }
  if (ok.length < ej.s || !ok.every(function (x) { return x.reps >= ej.r[1]; })) return null;
  return { kg: max + paso, tipo: "tope" };
}
function subirPeso(ej, ult) { var r = sugerenciaPeso(ej, ult); return r ? r.kg : null; }
function redondear(kg, tipo) { var r = Math.round(kg / 2.5) * 2.5; return (tipo === "barra" || tipo === "pm") ? Math.max(20, r) : Math.max(2.5, r); }
function aproximacion(ej, base) {
  if (!ej.a) return "";
  var esquema = ej.a === "pm" ? [[0.5, 5], [0.7, 3], [0.85, 1]] : ej.a === "mancuerna" ? [[0.5, 8], [0.75, 3]] : [[0.5, 8], [0.7, 4], [0.85, 2]];
  if (!base) return "Series de aproximación: " + (ej.a === "barra" ? "la barra sola por 10, luego " : "") + esquema.map(function (p) { return p[0] * 100 + "% por " + p[1]; }).join(", ") + " de tu peso de trabajo. Cuando anotes tu primera sesión te pongo los kilos.";
  var partes = ej.a === "barra" ? ["barra sola × 10"] : [];
  esquema.forEach(function (p) { partes.push(redondear(base * p[0], ej.a) + " kg × " + p[1]); });
  return "Aproximación para " + base + " kg: " + partes.join(", ") + ".";
}
function esfuerzoDe(ej, s) { return esSemana0(s) ? "Deja 2 o 3 reps en reserva." : (ESFUERZO[ej.e] || ""); }
function e1rm(st) { return (st.kg > 0 && st.reps > 0 && st.reps <= 15) ? st.kg * (1 + st.reps / 30) : 0; }
function mejorE1rm(sets) { var m = 0; (sets || []).forEach(function (st) { m = Math.max(m, e1rm(st)); }); return m; }
function serieEjercicio(id) {
  return datos.registros.filter(function (r) { return r.ej && r.ej[id]; }).map(function (r) {
    var top = 0; r.ej[id].forEach(function (st) { top = Math.max(top, st.kg || 0); });
    return { fecha: r.fecha, v: mejorE1rm(r.ej[id]), top: top };
  }).filter(function (p) { return p.v > 0; });
}
/* Ejercicios en los que esta sesion supera el mejor 1RM estimado anterior. */
function recordsDe(reg) {
  var out = [], nombres = nombresEjercicios();
  Object.keys(reg.ej || {}).forEach(function (id) {
    var nuevo = mejorE1rm(reg.ej[id]), antes = 0;
    datos.registros.forEach(function (r) { if (r !== reg && r.fecha < reg.fecha && r.ej && r.ej[id]) antes = Math.max(antes, mejorE1rm(r.ej[id])); });
    if (antes > 0 && nuevo > antes + 0.05) out.push({ id: id, nombre: nombres[id] || id, kg: nuevo });
  });
  return out;
}

/* ---------- Semana: conteos para metas y constancia ---------- */
function contarSemana(lunes) {
  var hasta = sumarDias(lunes, 6), c = { sesiones: Object.keys(hechasEnSemana(lunes)).length, pesajes: 0, cintura: 0, proteina: 0, creatina: 0, pantalla: 0 };
  datos.pesos.forEach(function (p) { if (p.fecha >= lunes && p.fecha <= hasta) c.pesajes++; });
  datos.cinturas.forEach(function (p) { if (p.fecha >= lunes && p.fecha <= hasta) c.cintura++; });
  for (var i = 0; i < 7; i++) { var d = datos.diario[sumarDias(lunes, i)] || {}; if (d.proteina) c.proteina++; if (d.creatina) c.creatina++; if (d.pantalla) c.pantalla++; }
  return c;
}

/* ---------- Mes: dias de gym y resumen para Constancia ---------- */
function mesDe(s) { return s.slice(0, 7); }
function sumarMeses(ym, n) { var p = ym.split("-"), d = new Date(+p[0], +p[1] - 1 + n, 1); return d.getFullYear() + "-" + pad(d.getMonth() + 1); }
function diasDelMes(ym) { var p = ym.split("-"), n = new Date(+p[0], +p[1], 0).getDate(), out = []; for (var d = 1; d <= n; d++) out.push(ym + "-" + pad(d)); return out; }
function nombreMes(ym) { var p = ym.split("-"); return MESES_LARGO[+p[1] - 1] + " " + p[0]; }
/* Dias entrenados entre dos fechas: cada dia cuenta una vez y toma el tipo de su primera sesion. */
function resumenRango(desde, hasta) {
  var porDia = {}, sesiones = 0, series = 0, tipos = { pierna: 0, torso: 0, brazos: 0 };
  datos.registros.forEach(function (r) {
    if (r.fecha < desde || r.fecha > hasta) return;
    sesiones++; series += seriesDe(r.ej);
    (porDia[r.fecha] = porDia[r.fecha] || []).push(r.sesion);
  });
  Object.keys(porDia).forEach(function (f) { var t = tipoDe(porDia[f][0]); if (t in tipos) tipos[t]++; });
  return { dias: Object.keys(porDia).length, sesiones: sesiones, series: series, tipos: tipos, porDia: porDia };
}
/* Dias de lunes a sabado entre dos fechas: los que el plan pide entrenar. */
function diasPosibles(desde, hasta) { var n = 0; for (var f = desde; f <= hasta; f = sumarDias(f, 1)) if (diaSemana(f) < 6) n++; return n; }

/* ---------- Peso y medidas ---------- */
function promedioSemana(lunes) {
  var hasta = sumarDias(lunes, 6), xs = datos.pesos.filter(function (p) { return p.fecha >= lunes && p.fecha <= hasta; });
  if (!xs.length) return null;
  return { lunes: lunes, prom: xs.reduce(function (a, p) { return a + p.kg; }, 0) / xs.length, n: xs.length };
}
function promediosSemanales() {
  var vistos = {}, out = [];
  datos.pesos.forEach(function (p) { var l = lunesDe(p.fecha); if (!vistos[l]) { vistos[l] = 1; out.push(promedioSemana(l)); } });
  return out.sort(function (a, b) { return a.lunes < b.lunes ? -1 : 1; });
}
var CAMPOS = [
  ["peso", "Peso (kg)"], ["cintura", "Cintura, a la altura del ombligo"], ["cuello", "Cuello, bajo la manzana de Adán"], ["cadera", "Cadera, parte más ancha"],
  ["pecho", "Pecho, a la altura de los pezones"], ["brazoRel", "Brazo relajado"], ["brazoCon", "Brazo contraído"], ["antebrazo", "Antebrazo, puño cerrado"],
  ["muslo", "Muslo, parte más gruesa"], ["pantorrilla", "Pantorrilla, parte más gruesa"], ["muneca", "Muñeca, entre la mano y el huesito"],
  ["tobillo", "Tobillo, parte más delgada"], ["estatura", "Estatura (cm)"]
];
function ultimoValor(campo) { for (var i = datos.medidas.length - 1; i >= 0; i--) { var x = datos.medidas[i][campo]; if (x != null) return x; } return null; }
function pesoActual() { if (datos.pesos.length) return datos.pesos[datos.pesos.length - 1].kg; return ultimoValor("peso"); }
/* % de grasa, metodo de la Marina de EE. UU. (hombres, cm). */
function grasaMarina(cintura, cuello, est) { if (!(cintura > cuello) || !est) return null; return 495 / (1.0324 - 0.19077 * Math.log10(cintura - cuello) + 0.15456 * Math.log10(est)) - 450; }
/* Techo natural estimado, formulas de Casey Butt (cm y kg). */
function potencial(est, mu, to) {
  return {
    lbm: Math.pow(est, 1.5) * (Math.sqrt(mu) / 322.4 + Math.sqrt(to) / 241.9) * (10 / 224 + 1),
    medidas: [
      ["Brazo contraído", "brazoCon", 1.2033 * mu + 0.1236 * est], ["Antebrazo", "antebrazo", 0.9626 * mu + 0.0989 * est],
      ["Pecho", "pecho", 1.6817 * mu + 1.3759 * to + 0.3314 * est], ["Cuello", "cuello", 1.1424 * mu + 0.1236 * est],
      ["Muslo", "muslo", 1.3868 * to + 0.1805 * est], ["Pantorrilla", "pantorrilla", 0.9298 * to + 0.1210 * est]
    ]
  };
}
function ajusteCalorias() {
  var s = hoy(), sem = promediosSemanales().filter(function (w) { return w.lunes < lunesDe(s) && w.n >= 2; });
  if (sem.length < 3) return { tipo: "espera", txt: "Con 3 semanas completas, de 2 pesajes o más cada una, te digo si hay que ajustar calorías." };
  var u = sem.slice(-3);
  if (!faseDe(u[1].lunes).def || !faseDe(u[2].lunes).def) return { tipo: "espera", txt: "El ajuste solo se calcula con semanas de definición." };
  if (semanaDef(u[2].lunes) < 3) return { tipo: "espera", txt: "Las 2 primeras semanas de definición la balanza baila por agua y creatina. El ajuste empieza en la semana 3." };
  var cambio = (u[2].prom - u[0].prom) / 2;
  if (cambio > -0.25) return { tipo: "aviso", txt: "Bajas lento (" + fmt(cambio, 2) + " kg por semana). Quita unas 150 kcal, por ejemplo el pan del desayuno o 50 g de arroz en cada comida, o suma 20 minutos de caminata 3 veces por semana." };
  if (cambio < -0.9) return { tipo: "aviso", txt: "Bajas muy rápido (" + fmt(cambio, 2) + " kg por semana). Suma unas 150 kcal, por ejemplo 1 pan o 50 g más de arroz al día, para cuidar el músculo." };
  return { tipo: "ok", txt: "Vas al ritmo correcto (" + fmt(cambio, 2) + " kg por semana). No cambies nada." };
}
