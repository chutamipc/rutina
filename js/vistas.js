"use strict";
/* Piezas comunes, navegacion y las pestanas de consulta: Rutina, Dieta, Guia y
   Cuenta. El tablero Hoy esta en hoy.js y Progreso en progreso.js. */

var actual = "hoy", ultimoDia = hoy(), dietaModo = null;
var ANCHO = matchMedia("(min-width: 900px)");

/* ---------- Piezas comunes ---------- */
function lista(items) { return '<ul class="lista">' + items.map(function (t) { return "<li>" + md(t) + "</li>"; }).join("") + "</ul>"; }
function caja(titulo, cuerpo, clase) { return '<section class="caja' + (clase ? " " + clase : "") + '">' + (titulo ? "<h2>" + esc(titulo) + "</h2>" : "") + cuerpo + "</section>"; }
function acc(titulo, icono, cuerpo, abierto) {
  return '<details class="acc"' + (abierto ? " open" : "") + "><summary>" + ico(icono) + "<span>" + esc(titulo) + "</span>" + ico("chevron-down", "acc-flecha") + '</summary><div class="acc-cuerpo">' + cuerpo + "</div></details>";
}
function banda(icono, texto, boton, clase) { return '<div class="banda' + (clase ? " " + clase : "") + '">' + ico(icono) + "<p>" + texto + "</p>" + (boton || "") + "</div>"; }
function num(valor, unidad, etiqueta) { return '<div class="num"><span class="num-v">' + valor + (unidad ? "<small> " + unidad + "</small>" : "") + '</span><span class="num-e">' + etiqueta + "</span></div>"; }
function vacia(icono, titulo, texto, boton) { return '<section class="caja vacia">' + ico(icono, "vacia-ico") + "<h2>" + esc(titulo) + "</h2><p>" + texto + "</p>" + (boton || "") + "</section>"; }
/* Botones para elegir una vista dentro de una seccion. */
function selector(nombre, dato, opciones, elegida) {
  return '<div class="seg" role="group" aria-label="' + esc(nombre) + '">' + opciones.map(function (x) { return '<button type="button" class="seg-btn" data-' + dato + '="' + x[0] + '" aria-pressed="' + (elegida === x[0]) + '">' + x[1] + "</button>"; }).join("") + "</div>";
}
function botonesSesiones(texto, fecha) {
  return '<details class="otra"><summary>' + (texto || "Elegir otra sesión") + '</summary><div class="otra-lista">' + PLAN.sesiones.map(function (x) {
    return '<button class="btn btn-sec t-' + x.cal + '" data-acc="abrir" data-id="' + x.id + '"' + (fecha ? ' data-f="' + fecha + '"' : "") + '><i class="pt" aria-hidden="true"></i>' + esc(x.nombre) + "</button>";
  }).join("") + "</div></details>";
}
function cap(t) { return t ? t.charAt(0).toUpperCase() + t.slice(1) : t; }
function relDia(f, s) { return f === s ? "hoy" : f === sumarDias(s, -1) ? "ayer" : null; }
function diaCorto(f) { return DCORTO[diaSemana(f)].toLowerCase() + " " + bonita(f); }
/* Flechas para moverse entre dias, semanas o meses. */
function paso(acc, texto, ant, sig, sinSig, sinAnt) {
  return '<div class="paso"><button class="ico-btn" type="button" data-acc="' + acc + '" data-d="-1" aria-label="' + ant + '"' + (sinAnt ? " disabled" : "") + ">" + ico("chevron-left") + "</button>" +
    '<span class="paso-txt" aria-live="polite">' + texto + "</span>" +
    '<button class="ico-btn" type="button" data-acc="' + acc + '" data-d="1" aria-label="' + sig + '"' + (sinSig ? " disabled" : "") + ">" + ico("chevron-right") + "</button></div>";
}

/* ---------- Navegacion ---------- */
function irA(tab) {
  actual = tab;
  $$(".tab").forEach(function (t) { t.classList.toggle("activa", t.id === "tab-" + tab); });
  $$(".nav button, #cuenta").forEach(function (b) { if (b.dataset.tab === tab) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
  render(); window.scrollTo(0, 0);
}
function render() {
  var s = hoy();
  if (s !== ultimoDia) { diaHab = null; mesSel = null; diaSel = null; semSel = null; }
  ultimoDia = s;
  var vistas = { hoy: vistaHoy, rutina: vistaRutina, dieta: vistaDieta, progreso: vistaProgreso, guia: vistaGuia, cuenta: vistaCuenta };
  /* Solo la pestana visible tiene contenido: asi no quedan dos controles con el mismo id. */
  $$(".tab").forEach(function (t) { if (t.id !== "tab-" + actual) { t.innerHTML = ""; delete t.dataset.v; } });
  /* Si solo se actualiza la misma vista, lo que estaba desplegado sigue asi. */
  var cont = $("#tab-" + actual), clave = actual + progSec, abiertos = cont.dataset.v === clave ? $$("details", cont).map(function (d) { return d.open; }) : null;
  cont.innerHTML = vistas[actual](); cont.dataset.v = clave;
  var ds = $$("details", cont); if (abiertos && ds.length === abiertos.length) ds.forEach(function (d, i) { d.open = abiertos[i]; });
  pintarCuenta();
  cargada = null;
}

/* ---------- RUTINA ---------- */
function vistaRutina() {
  var s = hoy(), sug = sugerir(s);
  return '<header class="vista-cab"><h1>Rutina</h1><p>Seis días, de lunes a sábado. Cada músculo, 2 veces por semana o más. Si faltas, la sesión se corre al día siguiente y lo primero que se cae son los días de brazos.</p></header><div class="rutina">' + PLAN.sesiones.map(function (x) {
    var hecha = sug.hechas[x.id], ej = x.ej.filter(function (e) { return !e.opc; }), extra = x.ej.length - ej.length;
    return '<details class="ses t-' + x.cal + '"' + (ANCHO.matches || x.id === sug.siguiente ? " open" : "") + '><summary><span class="ses-dia">' + DIAS[x.dia] + (hecha ? " " + ico("check") + '<span class="ses-ok">hecha el ' + diaCorto(hecha) + "</span>" : x.id === sug.siguiente && !sug.hechaHoy ? ' <span class="ses-ok">toca hoy</span>' : "") + '</span><span class="ses-nom">' + titulo(x.nombre) + "</span>" +
      '<span class="ses-det">' + esc(x.foco) + ". " + sumaDe(ej, "s") + " series, unos " + x.min + " minutos.</span>" + ico("chevron-down", "acc-flecha") + "</summary><ol>" + ej.map(function (e) {
        var u = ultimaVez(e.id, "9999"), kg = u ? maxKg(u.sets) : 0;
        return "<li><span>" + esc(nombreCorto(e.id)) + '</span><span class="previa-d">' + e.s + " × " + e.r[0] + "-" + e.r[1] + (e.u === "metros" ? " m" : "") + "</span><b>" + (kg ? fmt(kg, 1) + " kg" : sinCarga(e) && u ? "tu peso" : "") + "</b></li>";
      }).join("") + "</ol>" + (extra ? '<p class="nota">Más ' + extra + (extra === 1 ? " ejercicio opcional." : " ejercicios opcionales.") + "</p>" : "") +
      '<button class="btn ' + (x.id === sug.siguiente && !sug.hechaHoy ? "btn-tipo" : "btn-sec") + ' bloque" data-acc="abrir" data-id="' + x.id + '"' + (hecha ? ' data-f="' + hecha + '"' : "") + ">" + (hecha ? ico("rotate-ccw") + "Ver o corregir" : ico("play") + "Abrir la sesión") + "</button></details>";
  }).join("") + '</div><p class="nota rutina-pie">El peso de la derecha es el de tu última vez. <button class="btn-texto" data-tab="guia">Cómo entrenar y por qué cada ejercicio' + ico("chevron-right") + "</button></p>";
}

/* ---------- DIETA ---------- */
function vistaDieta() {
  var s = hoy(), f = faseDe(s), D = PLAN.dieta, esp = diaEspecial(s), hoyModo = modoDieta(s), modo = dietaModo || hoyModo;
  var ref = modo === hoyModo ? f : PLAN.fases.filter(function (x) { return x.comes === modo && x.id !== "s0"; })[0], dia = comidasDe(modo), kcal = modo === hoyModo ? kcalDe(s) : ref.kcal;
  var comidas = dia.map(function (c) {
    return '<section class="caja plato-c"><div class="caja-cab"><h2>' + esc(c.comida) + '</h2><span class="dato-s">' + esc(c.hora) + "</span></div><ul>" + c.items.map(function (it) {
      return "<li><b>" + esc(it.n) + "</b><span>" + esc(it.cant) + "</span></li>";
    }).join("") + '</ul><p class="plato-t"><b>' + c.kcal + "</b> kcal y <b>" + c.p + "</b> g de proteína</p></section>";
  }).join("");
  var tabla = '<div class="scroll"><table class="tabla"><thead><tr><th scope="col">Alimento</th><th scope="col" class="n">kcal</th><th scope="col" class="n">Proteína</th></tr></thead><tbody>' + dia.map(function (c) {
    return '<tr class="grupo"><th colspan="3" scope="colgroup">' + esc(c.comida) + "</th></tr>" + c.items.map(function (it) { return "<tr><td>" + esc(it.n) + '</td><td class="n">' + it.kcal + '</td><td class="n">' + it.p + " g</td></tr>"; }).join("");
  }).join("") + '</tbody><tfoot><tr><td>Total</td><td class="n">' + sumaDe(dia, "kcal") + '</td><td class="n">' + sumaDe(dia, "p") + " g</td></tr></tfoot></table></div>";
  var fuera = "<p>" + esc(D.fueraIntro) + "</p>" + D.fuera.map(function (x) {
    return '<div class="fuera"><h3>' + esc(x.lugar) + '</h3><p><b class="si">' + ico("check") + "Pide:</b> " + esc(x.si) + '</p><p><b class="no">' + ico("x") + "Evita:</b> " + esc(x.no) + "</p></div>";
  }).join("");
  var equiv = D.equivalencias.map(function (g) { return "<h3>" + esc(g.grupo) + "</h3>" + lista(g.items); }).join("");
  return '<header class="dieta-hero"><p class="nota">' + esc(modo === hoyModo ? (esp ? esp.nombre + ", hoy a mantenimiento" : f.nombre) : modo === "mant" ? "Así comes en mantenimiento" : "Así comes en definición") + '</p><h1><span class="kcal-v">' + kcal + '</span> kcal al día</h1><p class="macros"><span><b>' + rangoProt(ref) + " g</b> proteína</span>" +
    (ref.g ? "<span><b>" + ref.g + " g</b> grasa</span><span><b>" + ref.c + " g</b> carbohidratos</span>" : "") + "</p></header>" +
    selector("Fase", "dieta", [["def", "Definición"], ["mant", "Mantenimiento"]], modo) + '<div class="platos">' + comidas + '</div><p class="nota">' + esc(D.notaDia) + "</p>" +
    '<div class="acordeon"><div class="col">' + acc("Reglas simples", "list-checks", lista(D.reglas), true) + acc("Qué puedo cambiar por qué", "scale", equiv) + acc("Si te da hambre", "info", lista(D.hambre) + "<h3>Entre comidas</h3><p>" + esc(D.meriendasIntro) + "</p>" + lista(D.meriendas)) + acc("Calorías de cada alimento", "beef", tabla) +
    '</div><div class="col">' + acc("Si compras el almuerzo", "utensils", lista(D.almuerzoComprado)) + acc("Comer fuera", "flame", fuera) + acc("Lista de compras", "copy", "<p>" + esc(D.comprasIntro) + "</p>" + lista(D.compras)) + acc("Después del gym", "dumbbell", "<p>" + esc(D.postEntreno) + "</p>") + acc("Fiestas", "sparkles", lista(D.fiestas)) + "</div></div>";
}

/* ---------- GUIA ---------- */
/* Cada sesion con sus ejercicios: series, rango, esfuerzo y por que. Sale del plan, asi nunca se desactualiza. */
function ejerciciosPorQue() {
  return '<p class="nota">Series × reps y esfuerzo de cada ejercicio, con la razón y el estudio que la respalda. Los nombres de los estudios están en Estudios en los que se basa.</p>' + PLAN.sesiones.map(function (x) {
    return "<h3>" + esc(x.nombre) + '</h3><ul class="lista por-que">' + x.ej.map(function (e) {
      return "<li><b>" + esc(e.n) + (e.opc ? " (opcional)" : "") + '</b><span class="pq-dosis">' + e.s + " × " + e.r[0] + "-" + e.r[1] + " " + esc(e.u || "reps") + ". " + esc(ESFUERZO[e.e] || "") + "</span>" + (e.por ? '<span class="pq-txt">' + esc(e.por) + "</span>" : "") + "</li>";
    }).join("") + "</ul>";
  }).join("");
}
function vistaGuia() {
  var G = PLAN.guia, fa = faseDe(hoy()).id;
  var fases = '<ol class="fases">' + PLAN.fases.map(function (f) {
    return '<li class="' + (f.id === fa ? "actual" : "") + '"><h3>' + esc(f.nombre) + (f.id === fa ? ' <span class="aqui">Estás aquí</span>' : "") + '</h3><p class="nota">Del ' + bonita(f.desde) + (f.hasta < "2099" ? " al " + bonita(f.hasta) : " en adelante") + ". " + (f.kcalTexto ? "Comes como siempre." : "Unas " + f.kcal + " kcal al día.") + "</p><p>" + esc(f.nota) + "</p></li>";
  }).join("") + '</ol><p class="nota">Semanas para bajar la carga si hace falta: ' + PLAN.descargas.map(function (d) { return "del " + bonita(d.desde) + " al " + bonita(d.hasta) + " (" + d.nombre + ")"; }).join(" y ") + ".</p>";
  return '<header class="vista-cab"><h1>Guía</h1><p>Por qué el plan es así y cómo sacarle provecho.</p></header><div class="acordeon"><div class="col">' +
    acc("Por qué este plan", "sparkles", lista(G.claves), true) + acc("Las fases", "calendar-days", fases) + acc("Cada ejercicio y por qué", "list-checks", ejerciciosPorQue()) + acc("Estudios en los que se basa", "book-open", '<p class="nota">' + G.fuentes.length + " estudios revisados en PubMed por su resumen. Toca el número para abrirlo.</p>" + lista(G.fuentes)) +
    '</div><div class="col">' + acc("Cómo entrenar", "dumbbell", lista(G.entreno), ANCHO.matches) + acc("Molestias", "triangle-alert", lista(G.molestias)) + acc("Sueño", "moon", lista(G.sueno)) + acc("Creatina, café y suplementos", "pill", lista(G.suplementos)) +
    acc("Cómo usar esta página", "info", lista(G.pagina)) + "</div></div>";
}

/* ---------- CUENTA ---------- */
var avisoInstalar = null;
window.addEventListener("beforeinstallprompt", function (ev) { ev.preventDefault(); avisoInstalar = ev; if (actual === "cuenta") render(); });
function vistaCuenta() {
  var h = htmlCuenta();
  if (avisoInstalar) h += caja("Instalar como app", '<p>Ponla en tu pantalla de inicio y ábrela como una app, a pantalla completa.</p><button class="btn btn-sec" data-acc="instalar">' + ico("download") + "Instalar</button>");
  h += caja("Copia de tus datos", "<p>" + (nube.user ? "Tus datos ya se guardan en la nube. Igual puedes descargar una copia." : "Sin cuenta, tus datos están solo en este equipo. Descarga una copia cada 2 semanas o entra con Google para sincronizar.") + (datos.ajustes.ultimoRespaldo ? " Última copia: " + bonita(datos.ajustes.ultimoRespaldo) + "." : "") + "</p>" +
    '<div class="fila"><button class="btn btn-sec" data-acc="exportar">' + ico("download") + 'Descargar copia</button><button class="btn btn-sec" data-acc="importar">' + ico("upload") + "Cargar copia</button></div>" +
    '<button class="btn btn-peligro" data-acc="borrar-todo">' + ico("trash-2") + "Borrar todos mis datos</button>");
  return '<header class="vista-cab"><h1>Cuenta</h1></header><div class="angosta">' + h + "</div>";
}
