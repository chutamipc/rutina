"use strict";
/* HOY: el tablero. De arriba abajo: donde estas en el plan, que toca hoy, tu
   semana, lo que anotas cada dia, lo que falta, como vas, que comes y cuantas
   series lleva cada punto debil. */

/* Dia que se ve en Anota (null = hoy): con las flechas se corrigen dias anteriores. */
var diaHab = null, cargada = null;
var ICONOS_DIARIO = { creatina: "pill", proteina: "beef", sinjugo: "cup-soda", cafe: "coffee", pantalla: "smartphone", agua: "glass-water" };

function vistaHoy() {
  var s = hoy(), sug = sugerir(s);
  return avisosHoy(s) + pendientesHoy(s, sug) + mapaFases(s) +
    '<div class="tablero hoy-t"><div class="col">' + heroHoy(s, sug) + semanaCaja(s, sug) + '</div><div class="col">' + anotaCaja(diaHab || s) + faltaCaja(s) + comidaCaja(s) + "</div>" +
    indicadores(s) + debilesCaja(s) + "</div>";
}
/* Redibuja solo lo que cambia al anotar algo. Asi no se pierde el toque
   siguiente ni lo que se este escribiendo. */
function repintarHoy() {
  if (actual !== "hoy") return;
  var s = hoy();
  [["#metas", metasSemana(s)], ["#kpis", indicadores(s)], ["#falta", faltaCaja(s)], ["#salidas", salidasSemana(s)]].forEach(function (x) { var el = $(x[0]); if (el) el.outerHTML = x[1]; });
}
function avisosHoy(s) {
  var h = "", desc = enDescarga(s), esp = diaEspecial(s), ult = datos.ajustes.ultimoRespaldo;
  if (desc) h += banda("info", "Semana de " + esc(desc.nombre) + ": si faltas por las fiestas, no pasa nada. Baja la carga solo si estás muy cansado o te duelen los tendones: mismos pesos, 1 serie menos y 2 o 3 reps en reserva.");
  if (esp) h += banda("sparkles", esc(esp.nombre) + ": hoy comes a mantenimiento, unas " + PLAN.kcalMantenimiento + " kcal. Mañana vuelves al plan.");
  if (!nube.user && datos.registros.length && (!ult || diasEntre(ult, s) >= 14)) h += banda("download", "Hace " + (ult ? diasEntre(ult, s) + " días" : "rato") + " que no guardas una copia de tus datos.", '<button class="btn btn-sec mini" data-acc="exportar">Descargar copia</button>');
  return h;
}
/* Lo anotado en sesiones sin tocar Guardar (menos lo que ya muestra el inicio). */
function pendientesHoy(s, sug) {
  var enHero = {};
  if (sug.hechaHoy) enHero[s + "_" + sug.hechaHoy] = 1; else if (sug.siguiente) enHero[s + "_" + sug.siguiente] = 1;
  var bs = borradoresUtiles().filter(function (b) { return !enHero[b.fecha + "_" + b.id]; });
  if (!bs.length) return "";
  return '<section class="caja pendiente" aria-labelledby="pend-t"><div class="caja-cab"><h2 id="pend-t">' + ico("pencil") + 'Sin guardar</h2><span class="dato-s">' + bs.length + "</span></div>" +
    '<p class="nota">Lo anotaste pero no tocaste Guardar, así que todavía no cuenta en tu semana.</p>' + bs.map(function (b) {
      var x = sesion(b.id), n = seriesDe(b.ej), f = b.fechaSesion || b.fecha, k = b.fecha + "_" + b.id;
      return '<div class="bor-fila t-' + x.cal + '"><i class="pt" aria-hidden="true"></i><div class="bor-txt"><b>' + esc(x.nombre) + "</b><span>" + (f === s ? "Hoy" : fechaLarga(f)) + ", " + n + (n === 1 ? " serie" : " series") + (b.orig ? ". Cambios a una sesión ya guardada" : "") + "</span></div>" +
        '<div class="bor-acc"><button class="btn btn-sec mini" data-acc="abrir" data-id="' + b.id + '" data-f="' + b.fecha + '">' + ico("pencil") + "Continuar</button>" +
        '<button class="btn btn-tipo mini" data-acc="guardar-borrador" data-k="' + esc(k) + '">' + ico("check") + "Guardar</button>" +
        '<button class="ico-btn" data-acc="descartar" data-k="' + esc(k) + '" aria-label="Descartar ' + esc(x.nombre) + ' sin guardar">' + ico("trash-2") + "</button></div></div>";
    }).join("") + "</section>";
}

/* ---------- Las fases del plan en una linea ---------- */
function mapaFases(s) {
  var f = faseDe(s), fs = PLAN.fases.filter(function (x) { return x.hasta < "2099"; }), quedan = diasEntre(s, f.hasta) + 1;
  var barra = f.hasta < "2099" && s >= fs[0].desde ? '<div class="mapa-barra" aria-hidden="true">' + fs.map(function (x) {
    var dias = diasEntre(x.desde, x.hasta) + 1, est = x.hasta < s ? "pasada" : x === f ? "actual" : "sigue", pct = (diasEntre(x.desde, s) + 0.5) / dias * 100;
    return '<span class="' + est + '" style="flex:' + dias + '"><i>' + (est === "actual" ? '<b style="width:' + pct.toFixed(1) + '%"></b>' : "") + "</i>" + (dias >= 14 ? "<em>" + esc(x.corto) + "</em>" : "") + "</span>";
  }).join("") + "</div>" : "";
  return '<section class="mapa" aria-label="Fase del plan"><p class="mapa-cab"><b>' + esc(f.def ? "Definición, semana " + semanaDef(s) + " de " + PLAN.semanasDefinicion : f.nombre) + "</b>" +
    (f.hasta < "2099" ? "<span>" + (quedan === 1 ? "último día" : "quedan " + quedan + " días") + "</span>" : "") + "</p>" + barra + '<p class="nota">' + (f.hasta < "2099" ? "Hasta el " + bonita(f.hasta) + ". " : "") + esc(f.corta) + "</p></section>";
}

/* ---------- La sesion que toca ---------- */
/* Evita que la letra final de un nombre quede sola en otra linea ("Torso" / "A"). */
function titulo(t) { return esc(t).replace(/ (\S{1,2})$/, "\u00a0$1"); }
function hero(o) {
  return '<section class="hero t-' + o.cal + (o.clase ? " " + o.clase : "") + '" aria-labelledby="hero-t"><div class="hero-cab"><div class="hero-txt"><p class="hero-fecha">' + fechaLarga(hoy()) + '</p><p class="hero-pre">' + o.pre + "</p>" +
    '<h1 id="hero-t" class="hero-titulo' + (o.titulo.length > 16 ? " largo" : /\S{8}/.test(o.titulo) ? " medio" : "") + '">' + titulo(o.titulo) + "</h1></div>" + o.disco + '<p class="hero-sub">' + o.sub + "</p></div>" + o.cuerpo + "</section>";
}
function heroHoy(s, sug) {
  if (sug.hechaHoy) {
    var x = sesion(sug.hechaHoy), sig = sug.siguiente ? sesion(sug.siguiente) : null, reg = registroDe(s, x.id), series = reg ? seriesDe(reg.ej) : 0;
    var cambios = borradorUtil(borradorDe(s, x.id)), manana = sumarDias(s, 1), recs = reg ? recordsDe(reg) : [];
    var txtSig = sig ? (diaSemana(manana) === 6 ? "Mañana, domingo, puedes recuperar " + esc(sig.nombre) + " si quieres." : "Mañana toca " + esc(sig.nombre) + ".")
      : sug.domingo ? "Mañana empieza otra semana con " + esc(sesion(ORDEN[0]).nombre) + "." : "Mañana descansas.";
    return hero({ cal: x.cal, clase: "guardada", pre: ico("check") + "Sesión guardada", titulo: x.nombre, disco: disco(series, series === 1 ? "serie" : "series", x.corto.toUpperCase(), "HECHO", 1),
      sub: txtSig, cuerpo: (recs.length ? '<p class="hero-nota">' + ico("trophy") + "<span>" + (recs.length === 1 ? "Récord en " : "Récords en ") + esc(recs.slice(0, 3).map(function (r) { return r.nombre.toLowerCase(); }).join(", ")) + (recs.length > 3 ? " y " + (recs.length - 3) + " más" : "") + ".</span></p>" : "") +
        (reg && reg.nota ? '<blockquote class="hero-nota-dia"><span class="sr">Tu nota: </span>' + esc(reg.nota) + "</blockquote>" : "") +
        (cambios ? '<p class="hero-nota">' + ico("pencil") + "<span>Tienes cambios sin guardar en esta sesión.</span></p>" : "") +
        '<div class="hero-acc"><button class="btn btn-sec" data-acc="abrir" data-id="' + x.id + '" data-f="' + s + '">' + ico(cambios ? "pencil" : "rotate-ccw") + (cambios ? "Seguir corrigiendo" : "Ver o corregir") + "</button></div>" + botonesSesiones() });
  }
  var hechas = Object.keys(sug.hechas).length;
  if (sug.descanso) return hero({ cal: "neutro", pre: "Domingo", titulo: "Descanso", disco: disco(hechas, "de 6", "DOMINGO", "DESCANSO", hechas / 6),
    sub: (hechas >= 6 ? "Hiciste las 6 sesiones de la semana. " : "Esta semana hiciste " + hechas + " de 6 sesiones. ") + "Prepara la comida de la semana y mañana, antes de desayunar, mide tu cintura.", cuerpo: botonesSesiones("Entrenar igual hoy") });
  if (!sug.siguiente) return hero({ cal: "hecho", pre: ico("trophy") + "6 de 6", titulo: "Semana completa", disco: disco(6, "de 6", "SEMANA", "COMPLETA", 1),
    sub: "Hiciste todas las sesiones. Descansa y come bien.", cuerpo: botonesSesiones() });
  var t = sesion(sug.siguiente), ej = t.ej.filter(function (e) { return !e.opc; }), total = sumaDe(ej, "s"), suben = 0;
  var bor = borradorDe(s, t.id), nb = borradorUtil(bor) ? seriesDe(bor.ej) : -1, nota = "";
  if (sug.domingo) {
    nota = '<p class="hero-nota">' + ico("calendar-days") + "<span>" + (sug.faltas ? "Faltaste " + sug.faltas + (sug.faltas === 1 ? " día" : " días") + " esta semana. Si te sientes bien, hoy puedes recuperar esta sesión; si no, descansa: el lunes empieza otra semana."
      : "Ya entrenaste 6 días: lo ideal es descansar. Si igual quieres, te quedó pendiente esta.") + "</span></p>";
  } else if (ORDEN[diaSemana(s)] !== t.id && t.dia < diaSemana(s)) {
    nota = '<p class="hero-nota">' + ico("rotate-ccw") + "<span>Te toca esta porque quedó pendiente del " + DIAS[t.dia].toLowerCase() + ". Las demás se corren un día" + (sug.usaDomingo ? " y la última queda para el domingo." : ".") + "</span></p>";
  }
  var filas = ej.map(function (e) {
    var ult = ultimaVez(e.id, s), sg = esSemana0(s) ? null : sugerenciaPeso(e, ult), kg = sg ? sg.kg : ult ? maxKg(ult.sets) : 0; if (sg) suben++;
    return "<li" + (sg ? ' class="sube"' : "") + "><span>" + esc(nombreCorto(e.id)) + '</span><span class="previa-d">' + e.s + " × " + e.r[0] + "-" + e.r[1] + (e.u === "metros" ? " m" : "") + "</span><b>" + (kg ? fmt(kg, 1) + " kg" : sinCarga(e) ? "tu peso" : "–") + (sg ? ico("arrow-up") + '<span class="sr"> (sube)</span>' : "") + "</b></li>";
  }).join("");
  return hero({ cal: t.cal, pre: sug.domingo ? "Domingo para recuperar" : "Hoy toca", titulo: t.nombre,
    disco: disco(nb >= 0 ? nb : total, nb >= 0 ? "de " + total : "series", t.corto.toUpperCase(), t.min + " MIN", nb >= 0 ? nb / total : 0),
    sub: esc(t.foco) + ". " + ej.length + " ejercicios, unos " + t.min + " minutos." + (suben ? " <b>Hoy subes peso en " + suben + ".</b>" : ""),
    cuerpo: nota +
      '<div class="hero-acc"><button class="btn btn-tipo grande" data-acc="abrir" data-id="' + t.id + '">' + ico(nb >= 0 ? "pencil" : "play") + (nb >= 0 ? "Continuar sesión" : sug.domingo ? "Recuperar hoy" : "Empezar sesión") + "</button></div>" +
      (nb >= 0 ? '<p class="hero-nota">' + ico("pencil") + "<span>Llevas " + nb + (nb === 1 ? " serie anotada" : " series anotadas") + " sin guardar. Sigue donde te quedaste.</span></p>" : "") +
      (sug.salta.length && !sug.domingo ? '<p class="hero-nota">' + ico("info") + "<span>Esta semana ya no alcanza para todo: se salta " + sug.salta.map(function (id) { return esc(sesion(id).nombre); }).join(" y ") + ". Pierna y torso nunca se saltan.</span></p>" : "") +
      '<details class="previa"' + (ANCHO.matches ? " open" : "") + "><summary>Los " + ej.length + " ejercicios y tus pesos" + ico("chevron-down", "acc-flecha") + "</summary><ul>" + filas + "</ul></details>" + botonesSesiones() });
}

/* ---------- La semana: una barra con 6 discos y las metas ----------
   Cada sesion hecha "carga" su disco. */
function semanaCaja(s, sug) {
  var n = Object.keys(sug.hechas).length, meta = PLAN.diasMeta, racha = rachaSemanas(s), mes = resumenRango(mesDe(s) + "-01", s);
  var discos = ORDEN.map(function (id, i) {
    var x = sesion(id), est = "pend";
    if (sug.hechas[id]) est = "hecha";
    else if (!sug.descanso && !sug.hechaHoy && id === sug.siguiente) est = "hoy";
    else if (sug.salta.indexOf(id) >= 0) est = "salta";
    var fd = est === "hecha" ? sug.hechas[id] : (sug.fechas && sug.fechas[id]) || null;
    var dia = est === "hecha" ? DCORTO[diaSemana(fd)] : est === "hoy" ? "Hoy" : est === "salta" ? "No va" : fd ? DCORTO[diaSemana(fd)] : DCORTO[i];
    var txt = { hecha: "hecha el " + (fd ? fechaLarga(fd).toLowerCase() : ""), hoy: "toca hoy", salta: "se salta esta semana", pend: fd ? "toca el " + fechaLarga(fd).toLowerCase() : "pendiente" }[est];
    return '<li class="disco-col t-' + x.cal + " " + est + (cargada === id ? " carga" : "") + '"><span class="disco" aria-hidden="true">' + (est === "hecha" ? ico("check") : "") + "</span>" +
      '<span class="disco-dia" aria-hidden="true">' + dia + '</span><span class="disco-nom" aria-hidden="true">' + esc(x.corto) + '</span><span class="sr">' + esc(x.nombre) + ": " + txt + ".</span></li>";
  }).join("");
  return '<section class="caja semana" aria-labelledby="sem-t"><div class="caja-cab"><h2 id="sem-t">Tu semana</h2><p class="dato-s"><b>' + n + "</b> de 6 sesiones" + (n >= meta ? ", meta cumplida" : ", tu meta es " + meta) + '</p></div><ol class="barra">' + discos + "</ol>" +
    '<div class="sem-pie">' + (racha > 1 ? "<p>" + ico("flame") + "<span><b>" + racha + " semanas</b> seguidas con " + meta + " días o más</span></p>" : "") +
    '<button class="btn-texto" data-acc="ver-prog" data-sec="constancia">' + ico("calendar-days") + "<span><b>" + mes.dias + (mes.dias === 1 ? " día" : " días") + "</b> de gym en " + MESES_LARGO[aFecha(s).getMonth()] + "</span>" + ico("chevron-right") + "</button></div>" +
    "<h3>Metas de la semana</h3>" + metasSemana(s) + "</section>";
}
/* Se cuentan solas con lo que anotas. */
function metasSemana(s) {
  var c = contarSemana(lunesDe(s));
  return '<ul class="metas" id="metas">' + PLAN.metasSemana.map(function (m) {
    var val = c[m.id], total = m.tope || m.min || Math.max(PLAN.diasMeta, c.sesiones), ok = m.tope ? false : val >= total, mal = m.tope && val > m.tope;
    return '<li class="' + (ok ? "ok" : mal ? "mal" : "") + '"><span class="metas-n">' + esc(m.txt) + "</span>" + rayas(val, total, val + " de " + total + (m.tope ? " como máximo" : "")) + '<span class="metas-v" aria-hidden="true">' + (ok ? ico("check") : "") + val + " de " + total + "</span></li>";
  }).join("") + "</ul>";
}

/* ---------- Anota: peso, sueno, salidas y habitos de un dia ---------- */
function anotaCaja(f) {
  var s = hoy(), rel = relDia(f, s);
  return '<section class="caja anota" aria-labelledby="anota-t"><h2 id="anota-t">' + (rel === "hoy" ? "Anota tu día" : rel === "ayer" ? "Corrige lo de ayer" : "Corrige el " + diaCorto(f)) + "</h2>" +
    paso("hab-dia", rel ? cap(rel) + ", " + diaCorto(f) : cap(fechaLarga(f).toLowerCase()), "Día anterior", "Día siguiente", f >= s) +
    anotaBloque(f, rel) + (f !== s ? '<button class="btn-texto" data-acc="hab-hoy">Volver a hoy</button>' : "") + "</section>";
}
function anotaBloque(f, rel) {
  var dd = datos.diario[f] || {}, p = null, idS = "sueno-" + f, fuera = dd.fuera || 0;
  datos.pesos.forEach(function (x) { if (x.fecha === f) p = x; });
  var ult = pesoEn(f);
  return '<div class="an-fila"><label for="peso-dia">' + ico("scale") + 'Peso</label><div class="an-peso"><input id="peso-dia" type="number" inputmode="decimal" step="0.1" min="30" max="200" data-f="' + f + '" placeholder="' + (ult ? fmt(ult, 1) : "kg") + '" value="' + v(p && p.kg) + '"><span aria-hidden="true">kg</span><button class="btn btn-sec" data-acc="guardar-peso-dia" data-f="' + f + '">Guardar</button></div></div>' +
    '<div class="an-fila sueno"><label for="' + idS + '">' + ico("moon") + "¿Cómo te levantaste" + (rel ? "" : " ese día") + '?</label><output for="' + idS + '">' + (dd.sueno ? dd.sueno + " de 10" : "sin marcar") + '</output><input id="' + idS + '" type="range" min="1" max="10" step="1" value="' + (dd.sueno || 5) + '" style="--v:' + ((dd.sueno || 5) - 1) / 9 + '" data-sueno data-f="' + f + '"' + (dd.sueno ? "" : ' class="vacio-r"') + "></div>" +
    '<div class="an-fila"><span class="an-nom">' + ico("utensils") + 'Salidas a comer</span><div class="cuenta-mas"><button class="ico-btn" data-acc="fuera" data-d="-1" data-f="' + f + '" aria-label="Quitar una salida"' + (fuera ? "" : " disabled") + ">" + ico("minus") + '</button><b aria-live="polite">' + fuera + '</b><button class="ico-btn" data-acc="fuera" data-d="1" data-f="' + f + '" aria-label="Agregar una salida">' + ico("plus") + "</button></div></div>" +
    '<div class="chips">' + PLAN.diario.map(function (it) {
      return '<button class="chip" type="button" data-diario="' + it.id + '" data-f="' + f + '" aria-pressed="' + (dd[it.id] ? "true" : "false") + '">' + ico(ICONOS_DIARIO[it.id] || "check") + "<span>" + esc(it.txt) + "</span>" + ico("check", "chip-ok") + "</button>";
    }).join("") + "</div>";
}

/* ---------- Lo que falta ---------- */
function faltaCaja(s) {
  var xs = avisosPlan(s);
  return '<div id="falta">' + (xs.length ? '<section class="caja falta" aria-labelledby="falta-t"><h2 id="falta-t">Te falta</h2><ul>' + xs.map(function (x) {
    return "<li>" + ico(x.ico) + "<div><b>" + esc(x.t) + "</b><p>" + esc(x.d) + "</p></div>" + (x.b ? '<button class="btn btn-sec mini" data-acc="ver-prog" data-sec="' + x.prog + '"' + (x.ancla ? ' data-ancla="' + x.ancla + '"' : "") + (x.ej ? ' data-ej="' + x.ej + '"' : "") + ">" + x.b + "</button>" : "") + "</li>";
  }).join("") + "</ul></section>" : "") + "</div>";
}

/* ---------- Como vas: 4 indicadores con su linea ---------- */
function indicador(o) {
  return '<button class="kpi" type="button" data-acc="ver-prog" data-sec="' + o.sec + '"><span class="kpi-n">' + ico(o.ico) + o.nombre + '</span><span class="kpi-v">' + o.valor + "</span>" + (o.linea || "") + '<span class="kpi-d">' + o.detalle + "</span></button>";
}
function cambioTxt(dif, unidad, desde) { return (Math.abs(dif) < 0.05 ? "Igual" : fmt(Math.abs(dif), 1) + " " + unidad + (dif < 0 ? " menos" : " más")) + " desde el " + bonita(desde); }
function indicadores(s) {
  var tp = tendenciaPeso(), ci = datos.cinturas, fu = fuerzaBasicos(), su = suenoSemana(s), meta = datos.metas.peso && datos.metas.peso.kg, kg = tp.length ? tp[tp.length - 1].v : null, noches = [];
  for (var i = 20; i >= 0; i--) { var f = sumarDias(s, -i), m = suenoSemana(f); if (m != null) noches.push({ fecha: f, v: m }); }
  return '<section id="kpis" aria-label="Cómo vas"><div class="kpis">' +
    indicador({ sec: "cuerpo", ico: "scale", nombre: "Peso", valor: kg == null ? "–" : fmt(kg, 1) + "<small> kg</small>", linea: chispa(tp.slice(-24), "s-tiza"),
      detalle: kg == null ? "Anota tu peso para empezar" : meta ? (kg <= meta ? "Llegaste a tu meta de " + fmt(meta, 1) + " kg" : "Faltan " + fmt(kg - meta, 1) + " kg para tu meta") : tp.length > 1 ? cambioTxt(kg - tp[0].v, "kg", tp[0].fecha) : "Promedio de 7 días" }) +
    indicador({ sec: "cuerpo", ico: "ruler", nombre: "Cintura", valor: ci.length ? fmt(ci[ci.length - 1].cm, 1) + "<small> cm</small>" : "–", linea: chispa(ci.map(function (c) { return { fecha: c.fecha, v: c.cm }; }).slice(-12), "s-tiza"),
      detalle: ci.length > 1 ? cambioTxt(ci[ci.length - 1].cm - ci[0].cm, "cm", ci[0].fecha) : ci.length ? "Mídela cada lunes" : "Mídela en la mañana" }) +
    indicador({ sec: "fuerza", ico: "dumbbell", nombre: "Fuerza", valor: fu ? (fu.cambio > 0 ? "+" : "") + fmt(fu.cambio, 0) + "<small> %</small>" : "–", linea: fu ? chispa(fu.puntos, "s-tiza") : "",
      detalle: fu ? (fu.cuenta.baja ? fu.cuenta.baja + (fu.cuenta.baja === 1 ? " básico baja, " : " básicos bajan, ") + (fu.cuenta.sube + fu.cuenta.igual) + " no" : "En tus " + fu.n + " básicos, desde que anotas") : "Sale con 2 sesiones de cada básico" }) +
    indicador({ sec: "constancia", ico: "moon", nombre: "Sueño", valor: su == null ? "–" : fmt(su, 1) + "<small> de 10</small>", linea: chispa(noches, "s-tiza"),
      detalle: su == null ? "Marca cómo te levantas" : "Promedio de 7 días" }) + "</div></section>";
}

/* ---------- Que comes hoy ---------- */
function rangoProt(f) { return f.pMin && f.p > f.pMin ? f.pMin + "-" + f.p : f.p; }
function comidaCaja(s) {
  var f = faseDe(s), modo = modoDieta(s);
  return '<section class="caja comida" aria-labelledby="comida-t"><h2 id="comida-t">Qué comes hoy</h2><p class="comida-n"><b>' + kcalDe(s) + "</b> kcal <b>" + rangoProt(f) + "</b> g de proteína</p><dl>" + comidasDe(modo).map(function (c) {
    return "<div><dt>" + esc(c.comida) + "</dt><dd>" + esc(c.items.map(function (it) { return it.corto; }).filter(Boolean).join(", ")) + "</dd></div>";
  }).join("") + "</dl>" + salidasSemana(s) + '<button class="btn-texto" data-tab="dieta">Ver gramos y qué puedo cambiar' + ico("chevron-right") + "</button></section>";
}
function salidasSemana(s) {
  var tope = 3, n = contarSemana(lunesDe(s)).salidas; PLAN.metasSemana.forEach(function (m) { if (m.id === "salidas") tope = m.tope; });
  return '<p class="nota" id="salidas">' + (n >= tope ? (n > tope ? "Pasaste las " + tope + " salidas de la semana: llevas " + n + ". Lo que queda, en casa." : "Ya usaste tus " + tope + " salidas de la semana.") : "Te " + (tope - n === 1 ? "queda 1 salida" : "quedan " + (tope - n) + " salidas") + " a comer esta semana.") + "</p>";
}

/* ---------- Series de los puntos debiles ---------- */
function filaMusculo(m, hecho, total) {
  return '<li class="t-' + m.cal + '"><span class="mus-n">' + esc(m.n) + "</span>" + rayas(hecho, total, fmt(hecho, 1) + " de " + fmt(total, 1) + " series") + '<span class="mus-v" aria-hidden="true">' + (hecho >= total ? ico("check") : "") + "<b>" + fmt(hecho, 1) + "</b> de " + fmt(total, 1) + "</span></li>";
}
function debilesCaja(s) {
  var h = seriesPorMusculo(lunesDe(s), s);
  return '<section class="caja debiles" aria-labelledby="deb-t"><h2 id="deb-t">Tus puntos débiles esta semana</h2><p class="nota">Series hechas y las que pide el plan. Una serie indirecta cuenta media.</p><ul class="musculos">' +
    PLAN.musculos.filter(function (m) { return m.debil; }).map(function (m) { return filaMusculo(m, h[m.id] || 0, PLAN_MUSCULOS[m.id]); }).join("") + '</ul><button class="btn-texto" data-acc="ver-prog" data-sec="series">Ver todos los músculos' + ico("chevron-right") + "</button></section>";
}
