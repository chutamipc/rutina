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
function vacio() { return { version: 1, registros: [], borradores: {}, pesos: [], cinturas: [], medidas: [], diario: {}, semanal: {}, metas: {}, ajustes: {}, pendientes: [] }; }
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
function feriado(s) { for (var i = 0; i < PLAN.feriados.length; i++) if (PLAN.feriados[i].fecha === s) return PLAN.feriados[i]; return null; }
/* Dia de ejemplo de la dieta que toca: "def" o "mant" (tambien en Carnaval). */
function modoDieta(s) { return diaEspecial(s) ? "mant" : faseDe(s).comes; }
function kcalDe(s) { return diaEspecial(s) ? PLAN.kcalMantenimiento : faseDe(s).kcal; }
function comidasDe(modo) {
  return PLAN.dieta.dia.map(function (c) {
    var items = c.items.filter(function (it) { return !it.solo || it.solo === modo; }).map(function (it) {
      var x = (modo === "mant" && it.mant) || it; return { n: it.n, cant: x.cant, corto: x.corto || "", kcal: x.kcal, p: x.p };
    });
    return { comida: c.comida, hora: c.hora, items: items, kcal: sumaDe(items, "kcal"), p: sumaDe(items, "p") };
  });
}
function sumaDe(xs, k) { return xs.reduce(function (a, x) { return a + x[k]; }, 0); }
function promedioDe(xs) { return xs.length ? xs.reduce(function (a, b) { return a + b; }, 0) / xs.length : null; }
function esSemana0(s) { return faseDe(s).id === "s0"; }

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
/* Todos los ejercicios por id, incluidos los que salieron del plan, para que su
   historial se siga viendo. */
var EJERCICIOS = (function () {
  var m = {};
  PLAN.sesiones.forEach(function (x) { x.ej.forEach(function (e) { if (!m[e.id]) m[e.id] = Object.assign({ cal: x.cal }, e); }); });
  Object.keys(PLAN.retirados || {}).forEach(function (id) { if (!m[id]) m[id] = Object.assign({ id: id, retirado: true }, PLAN.retirados[id]); });
  return m;
})();
function nombreEj(id) { return EJERCICIOS[id] ? EJERCICIOS[id].n : id; }
/* Nombre sin la aclaracion entre parentesis, para listas angostas. */
function nombreCorto(id) { return nombreEj(id).replace(/ \([^)]*\)/g, ""); }
function tipoEjercicio(id) { return (EJERCICIOS[id] && EJERCICIOS[id].cal) || "neutro"; }
/* Con tu propio peso (dominadas, piernas colgado): el lastre es opcional, asi que
   una serie sin kilos tambien cuenta. */
function sinCarga(e) { return !!(e && e.pc); }
function serieLlena(e, x) { return !!x && x.reps != null && (x.kg != null || sinCarga(e)); }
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
function redondear(kg, tipo) { var r = Math.round(kg / 2.5) * 2.5; return (tipo === "barra" || tipo === "pm") ? Math.max(20, r) : Math.max(2.5, r); }
/* Series de aproximacion: que peso y cuantas reps, en orden. Con barra dice tambien
   cuanto va por lado (barra de 20 kg). Sin un peso de referencia, en porcentaje. */
function porLado(ej, kg) { return ej.a !== "mancuerna" && kg > 20 ? fmt((kg - 20) / 2, 2) + " por lado" : ""; }
function aproximacion(ej, base) {
  if (!ej.a) return null;
  var esquema = ej.a === "pm" ? [[0.5, 5], [0.7, 3], [0.85, 1]] : ej.a === "mancuerna" ? [[0.5, 8], [0.75, 3]] : [[0.5, 8], [0.7, 4], [0.85, 2]];
  return {
    base: base || null, lado: base ? porLado(ej, base) : "",
    pasos: (ej.a === "barra" ? [{ peso: "Barra sola", lado: "", reps: 10 }] : []).concat(esquema.map(function (p) {
      var kg = base ? redondear(base * p[0], ej.a) : null;
      return { peso: kg ? fmt(kg, 1) + " kg" : p[0] * 100 + " %", lado: kg ? porLado(ej, kg) : "", reps: p[1] };
    }))
  };
}
function esfuerzoDe(ej, s) { return esSemana0(s) ? "Deja 2 o 3 reps en reserva." : (ESFUERZO[ej.e] || ""); }
/* 1RM estimado (Epley). Pasadas las 20 reps ya no dice nada de la fuerza, asi que ahi se topa. */
function e1rm(st) { return (st.kg > 0 && st.reps > 0) ? st.kg * (1 + Math.min(st.reps, 20) / 30) : 0; }
function mejorE1rm(sets) { var m = 0; (sets || []).forEach(function (st) { m = Math.max(m, e1rm(st)); }); return m; }
/* Con que numero se mide el avance de un ejercicio:
   - con tu propio peso: reps. Si hubo lastre, las reps que equivalen sin lastre;
   - por metros (granjero): el peso mas alto;
   - los demas: 1RM estimado de la mejor serie. */
function unidadEj(id) { var e = EJERCICIOS[id] || {}; return sinCarga(e) ? "reps" : e.u === "metros" ? "kg" : "kg est."; }
function valorEj(id, sets, fecha) {
  var e = EJERCICIOS[id] || {};
  if (sinCarga(e)) {
    var mueve = e.pc * (pesoEn(fecha) || 70), m = 0;
    (sets || []).forEach(function (x) { if (x.reps > 0) m = Math.max(m, 30 * ((1 + (x.kg || 0) / mueve) * (1 + x.reps / 30) - 1)); });
    return m;
  }
  if (e.u === "metros") return maxKg(sets || []);
  return mejorE1rm(sets);
}
/* Peso corporal en una fecha: el pesaje mas cercano hacia atras o, si no hay, el primero. */
function pesoEn(f) {
  var p = null; datos.pesos.forEach(function (x) { if (x.fecha <= f) p = x.kg; });
  return p != null ? p : datos.pesos.length ? datos.pesos[0].kg : null;
}
function serieEjercicio(id) {
  return datos.registros.filter(function (r) { return r.ej && r.ej[id]; }).map(function (r) {
    return { fecha: r.fecha, v: valorEj(id, r.ej[id], r.fecha), top: maxKg(r.ej[id]), sets: r.ej[id] };
  }).filter(function (p) { return p.v > 0; });
}
/* Ejercicios en los que esta sesion supera la mejor marca anterior. */
function recordsDe(reg) {
  var out = [];
  Object.keys(reg.ej || {}).forEach(function (id) {
    var nuevo = valorEj(id, reg.ej[id], reg.fecha), antes = 0;
    datos.registros.forEach(function (r) { if (r !== reg && r.fecha < reg.fecha && r.ej && r.ej[id]) antes = Math.max(antes, valorEj(id, r.ej[id], r.fecha)); });
    if (antes > 0 && nuevo > antes + 0.05) out.push({ id: id, nombre: nombreCorto(id), v: nuevo, u: unidadEj(id) });
  });
  return out;
}
/* Para comparar en porcentaje: 1 rep mas sin lastre es cerca de 3 % mas de fuerza,
   no 20 % mas (de 5 a 6 reps). */
function relativo(id, val) { return sinCarga(EJERCICIOS[id]) ? 1 + val / 30 : val; }
/* Hacia donde va un ejercicio: lo mejor de las 2 ultimas sesiones contra lo mejor
   de las 2 anteriores. Menos de 2 % de diferencia es lo mismo. "caidas" cuenta
   cuantas sesiones seguidas viene bajando mas de 1 %. */
function tendenciaEj(id) {
  var s = serieEjercicio(id).map(function (p) { return relativo(id, p.v); }), n = s.length; if (n < 3) return null;
  var cambio = Math.max.apply(null, s.slice(-2)) / Math.max.apply(null, s.slice(Math.max(0, n - 4), n - 2)) - 1, caidas = 0;
  for (var i = n - 1; i > 0 && s[i] < s[i - 1] * 0.99; i--) caidas++;
  return { cambio: cambio, estado: cambio > 0.02 ? "sube" : cambio < -0.02 ? "baja" : "igual", caidas: caidas };
}
/* Fuerza en los basicos: cuanto cambio, en promedio, cada uno desde la primera
   vez que lo anotaste. Un punto por semana. */
function fuerzaBasicos() {
  var ids = Object.keys(EJERCICIOS).filter(function (id) { return EJERCICIOS[id].clave; }), series = {}, semanas = {};
  ids = ids.filter(function (id) { series[id] = serieEjercicio(id); return series[id].length >= 2; });
  if (!ids.length) return null;
  ids.forEach(function (id) { series[id].forEach(function (p) { semanas[lunesDe(p.fecha)] = 1; }); });
  var puntos = Object.keys(semanas).sort().map(function (l) {
    var fin = sumarDias(l, 6), xs = [];
    ids.forEach(function (id) {
      var hasta = series[id].filter(function (p) { return p.fecha <= fin; });
      if (hasta.length) xs.push(Math.max.apply(null, hasta.slice(-2).map(function (p) { return relativo(id, p.v); })) / relativo(id, series[id][0].v) - 1);
    });
    return { fecha: l, v: promedioDe(xs) * 100 };
  });
  var cuenta = { sube: 0, igual: 0, baja: 0 };
  ids.forEach(function (id) { var t = tendenciaEj(id); if (t) cuenta[t.estado]++; });
  return { cambio: puntos[puntos.length - 1].v, puntos: puntos, n: ids.length, cuenta: cuenta };
}

/* ---------- Series por musculo ----------
   Cada serie suma 1 a los musculos directos y 0.5 a los indirectos (Pelland 2025). */
function sumarMusculos(total, id, series) { var m = (EJERCICIOS[id] || {}).m || {}; for (var k in m) total[k] = (total[k] || 0) + m[k] * series; }
function seriesPorMusculo(desde, hasta) {
  var t = {};
  datos.registros.forEach(function (r) {
    if (r.fecha < desde || r.fecha > hasta) return;
    for (var id in r.ej || {}) sumarMusculos(t, id, r.ej[id].filter(function (x) { return x && (x.reps != null || x.kg != null); }).length);
  });
  return t;
}
var PLAN_MUSCULOS = (function () { var t = {}; PLAN.sesiones.forEach(function (x) { x.ej.forEach(function (e) { if (!e.opc) sumarMusculos(t, e.id, e.s); }); }); return t; })();

/* ---------- Semana: conteos para metas y constancia ---------- */
function contarSemana(lunes) {
  var hasta = sumarDias(lunes, 6), c = { sesiones: 0, mejora: 0, pesajes: 0, cintura: 0, proteina: 0, creatina: 0, pantalla: 0, salidas: 0, sueno: null }, su = [];
  datos.registros.forEach(function (r) { if (r.fecha >= lunes && r.fecha <= hasta) { c.sesiones++; if (mejoro(r)) c.mejora++; } });
  datos.pesos.forEach(function (p) { if (p.fecha >= lunes && p.fecha <= hasta) c.pesajes++; });
  datos.cinturas.forEach(function (p) { if (p.fecha >= lunes && p.fecha <= hasta) c.cintura++; });
  for (var i = 0; i < 7; i++) {
    var d = datos.diario[sumarDias(lunes, i)] || {};
    if (d.proteina) c.proteina++; if (d.creatina) c.creatina++; if (d.pantalla) c.pantalla++; if (d.fuera) c.salidas += d.fuera; if (d.sueno) su.push(d.sueno);
  }
  c.sueno = promedioDe(su);
  return c;
}
/* En esa sesion subio algun ejercicio respecto a la vez anterior? */
function mejoro(reg) {
  return Object.keys(reg.ej || {}).some(function (id) { var u = ultimaVez(id, reg.fecha); return !!u && valorEj(id, reg.ej[id], reg.fecha) > valorEj(id, u.sets, u.fecha) + 0.05; });
}
/* Semanas seguidas con la meta de dias cumplida. La actual solo suma: no rompe la racha. */
function rachaSemanas(s) {
  var l = lunesDe(s), dias = function (x) { return resumenRango(x, sumarDias(x, 6)).dias; }, n = dias(l) >= PLAN.diasMeta ? 1 : 0;
  for (l = sumarDias(l, -7); l >= lunesDe(inicioDatos()) && dias(l) >= PLAN.diasMeta; l = sumarDias(l, -7)) n++;
  return n;
}
/* Desde cuando hay datos: el inicio del plan o la primera sesion guardada, lo que sea antes. */
function inicioDatos() { var f = PLAN.fases[0].desde; return datos.registros.length && datos.registros[0].fecha < f ? datos.registros[0].fecha : f; }

/* ---------- Sueno ----------
   Compara como te levantas al dia siguiente de cumplir un habito y de no
   cumplirlo. Solo cuentan los dias en que marcaste algo. Pide 4 noches por lado. */
function efectoSueno(habito) {
  var si = [], no = [];
  Object.keys(datos.diario).forEach(function (f) {
    var d = datos.diario[f], sig = datos.diario[sumarDias(f, 1)];
    if (!sig || !sig.sueno || !PLAN.diario.some(function (it) { return d[it.id]; })) return;
    (d[habito] ? si : no).push(sig.sueno);
  });
  return si.length >= 4 && no.length >= 4 ? { si: promedioDe(si), no: promedioDe(no), nSi: si.length, nNo: no.length } : { faltan: true, nSi: si.length, nNo: no.length };
}
function suenoSemana(f) { var xs = []; for (var i = 0; i < 7; i++) { var d = datos.diario[sumarDias(f, -i)]; if (d && d.sueno) xs.push(d.sueno); } return promedioDe(xs); }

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
/* Ultimo valor de una medida. La cintura tambien se anota sola cada semana: vale la mas reciente. */
function ultimoValor(campo) {
  for (var i = datos.medidas.length - 1; i >= 0; i--) {
    var m = datos.medidas[i]; if (m[campo] == null) continue;
    var c = campo === "cintura" && datos.cinturas[datos.cinturas.length - 1];
    return c && c.fecha > m.fecha ? c.cm : m[campo];
  }
  return campo === "cintura" && datos.cinturas.length ? datos.cinturas[datos.cinturas.length - 1].cm : null;
}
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
/* Tendencia del peso: en cada pesaje, el promedio de los ultimos 7 dias. Borra
   las subidas y bajadas de agua de un solo dia. */
function promedio7(f) { var xs = []; datos.pesos.forEach(function (p) { if (p.fecha <= f && diasEntre(p.fecha, f) < 7) xs.push(p.kg); }); return promedioDe(xs); }
function tendenciaPeso() { return datos.pesos.map(function (p) { return { fecha: p.fecha, v: promedio7(p.fecha) }; }); }
/* Semanas completas de un bloque de definicion que sirven para medir el ritmo:
   con 2 pesajes o mas y sin la primera semana, que baja agua y no grasa. */
function semanasUtiles(f, antesDe) {
  var ini = lunesDe(f.desde);
  return promediosSemanales().filter(function (w) { return w.lunes > ini && w.lunes <= f.hasta && w.lunes < antesDe && w.n >= 2; });
}
function ritmoDe(sem) { var a = sem[0], b = sem[sem.length - 1]; return sem.length > 1 ? (b.prom - a.prom) / (diasEntre(a.lunes, b.lunes) / 7) : null; }
/* Ritmo del ultimo bloque de definicion con datos: sirve de referencia en mantenimiento. */
function ultimoRitmo(s) {
  for (var i = PLAN.fases.length - 1; i >= 0; i--) { var f = PLAN.fases[i]; if (f.def && f.desde <= s) { var r = ritmoDe(semanasUtiles(f, lunesDe(s))); if (r != null) return r; } }
  return null;
}
function ajusteCalorias(dia) {
  var s = dia || hoy(), f = faseDe(s), r = ultimoRitmo(s), hasta = f.hasta < "2099" ? " hasta el " + bonita(f.hasta) : "";
  if (!f.def) {
    if (f.id === "mant") return { tipo: "info", txt: "Estás en mantenimiento" + hasta + ": come unas " + f.kcal + " kcal. La balanza puede subir 1-2 kg por agua y no es grasa." + (r != null && r < 0 ? " En definición venías bajando " + fmt(-r, 2) + " kg por semana." : "") };
    return { tipo: "espera", txt: "El ajuste de calorías se calcula en las semanas de definición." };
  }
  var sem = semanasUtiles(f, lunesDe(s));
  if (sem.length < 3) {
    var ini = sumarDias(lunesDe(f.desde), 7);
    return { tipo: "espera", txt: "Llevas " + sem.length + " de 3 semanas para saber si hay que ajustar calorías. Cuentan las semanas completas desde el " + bonita(ini) + ", con 2 pesajes o más: la primera de cada bloque baja agua y engaña." };
  }
  var cambio = ritmoDe(sem.slice(-3)), porSem = fmt(Math.abs(cambio), 2) + " kg por semana";
  if (cambio > 0.05) return { tipo: "aviso", txt: "No estás bajando: subiste " + porSem + ". Quita unas 150 kcal, por ejemplo los ¾ de taza de arroz de la cena, y revisa tus salidas." };
  if (cambio > -0.25) return { tipo: "aviso", txt: "Bajas lento (" + porSem + "). Quita unas 150 kcal, por ejemplo los ¾ de taza de arroz de la cena, o camina 20 minutos 3 veces por semana si la tibia no molesta." };
  if (cambio < -0.9) return { tipo: "aviso", txt: "Bajas muy rápido (" + porSem + "). Suma unas 150 kcal, por ejemplo ¾ de taza más de arroz o 1 pan, para cuidar el músculo." };
  return { tipo: "ok", txt: "Vas al ritmo correcto: bajas " + porSem + ". No cambies nada." };
}
/* Fecha aproximada para llegar a la meta. En los dias que no son de definicion no se
   cuenta que bajes. Usa tu ritmo medido o, si no hay, 0.5 kg por semana. */
function proyeccion(meta) {
  var s = hoy(), actualKg = promedio7(datos.pesos.length ? datos.pesos[datos.pesos.length - 1].fecha : s);
  if (!meta || actualKg == null) return null;
  var falta = actualKg - meta; if (falta <= 0) return { falta: 0 };
  var r = ultimoRitmo(s), usa = r != null && r < -0.2 ? Math.min(-r, 0.9) : 0.5, d = s, baja = 0;
  for (var i = 0; i < 400 && baja < falta; i++) { d = sumarDias(d, 1); var f = faseDe(d); if (f.def || f.id === "eval") baja += usa / 7; }
  return { falta: falta, ritmo: usa, medido: r != null && r < -0.2, fecha: d };
}

/* ---------- Lo que falta ----------
   Como mucho 3 avisos, del mas importante al menos importante. */
function avisosPlan(s) {
  var out = [], dow = diaSemana(s), l = lunesDe(s), man = sumarDias(s, 1), fer = feriado(s) || feriado(man), sig = null;
  if (fer) out.push({ ico: "calendar-days", t: (fer.fecha === s ? "Hoy" : "Mañana") + " es feriado (" + fer.nombre + ")", d: "Confirma si tu gym abre. Si no, la sesión se corre sola al día siguiente." });
  PLAN.fases.forEach(function (f) { var d = diasEntre(s, f.desde); if (d > 0 && d <= 3) sig = f; });
  if (sig) out.push({ ico: "flag", t: (diasEntre(s, sig.desde) === 1 ? "Mañana" : "El " + fechaLarga(sig.desde).toLowerCase()) + " empieza " + sig.nombre.toLowerCase(), d: "Unas " + sig.kcal + " kcal al día. " + sig.corta });
  var malos = Object.keys(EJERCICIOS).filter(function (id) { if (!EJERCICIOS[id].clave) return false; var t = tendenciaEj(id), se = serieEjercicio(id); return t && t.caidas >= 2 && diasEntre(se[se.length - 1].fecha, s) <= 14; });
  if (malos.length) out.push({ ico: "trending-down", t: nombreCorto(malos[0]) + " bajó 2 sesiones seguidas", d: "Revisa primero sueño y comida. Si vuelve a bajar, quita 1 serie a ese ejercicio durante una semana.", prog: "fuerza", ej: malos[0], ancla: "ej-det", b: "Ver" });
  var ultMed = datos.medidas.length ? datos.medidas[datos.medidas.length - 1].fecha : null;
  if (!ultMed || diasEntre(ultMed, s) >= 28) out.push({ ico: "ruler", t: ultMed ? "Tocan medidas y fotos" : "Faltan tus medidas y fotos", d: (ultMed ? "Las últimas son del " + bonita(ultMed) + "." : "Sin ellas no se puede calcular tu grasa ni cuánto te falta en cada músculo.") + " En la mañana y relajado.", prog: "cuerpo", ancla: "medidas", b: "Anotar" });
  if (!datos.cinturas.some(function (c) { return c.fecha >= l; })) out.push({ ico: "ruler", t: "Falta tu cintura de esta semana", d: "En la mañana, antes de desayunar y a la altura del ombligo.", prog: "cuerpo", ancla: "cintura", b: "Anotar" });
  var pes = contarSemana(l).pesajes; if (dow >= 3 && pes < 2) out.push({ ico: "scale", t: pes ? "Llevas 1 pesaje esta semana" : "No te has pesado esta semana", d: "Con 2 o más se puede saber si vas al ritmo correcto." });
  if (datos.pesos.length && !(datos.metas.peso && datos.metas.peso.kg)) out.push({ ico: "target", t: "Pon tu meta de peso", d: "Con ella ves cuánto falta y cuándo llegarías.", prog: "cuerpo", ancla: "meta", b: "Poner" });
  return out.slice(0, 3);
}
