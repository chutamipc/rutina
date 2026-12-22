"use strict";
/* Pruebas del plan y de los calculos, sin navegador: node pruebas/calculos.js */
const fs = require("fs"), path = require("path"), { RAIZ, motor, semilla, prueba, cierre } = require("./apoyo.js");
const cerca = (a, b, m = 0.01) => Math.abs(a - b) <= m;

/* ---------- El plan ---------- */
{
  const v = motor("2026-12-22"), P = v("PLAN"), T = v("PLAN_MUSCULOS"), ids = new Set();
  for (const s of P.sesiones) {
    const ej = s.ej.filter(e => !e.opc), series = ej.reduce((a, e) => a + e.s, 0);
    prueba(`${s.nombre}: 20 series o menos`, series <= 20, series);
    prueba(`${s.nombre}: 3 series o menos por ejercicio`, s.ej.every(e => e.s <= 3));
    prueba(`${s.nombre}: cada ejercicio dice sus musculos, tecnica y por que`, s.ej.every(e => e.m && e.tip && e.por));
    s.ej.forEach(e => ids.add(e.id));
  }
  const texto = JSON.stringify(P);
  prueba("No quedan ejercicios que duelen", !["femoral-acostado", "fondos", "rompecraneos"].some(id => ids.has(id)) && !/alt":"[^"]*[Ff]emoral acostado/.test(texto));
  prueba("Los retirados conservan nombre y musculo", Object.values(P.retirados).every(e => e.n && e.m) && !!P.retirados["femoral-acostado"]);
  prueba("Pecho en 12 series y femoral en 9", T.pecho === 12 && T.femoral === 9, T);
  prueba("Los puntos debiles van de 9 a 15 series, como dice la Guia", P.musculos.filter(m => m.debil).every(m => T[m.id] >= 9 && T[m.id] <= 15), T);
  prueba("En un dia ningun musculo pasa de 6 series, como dice la Guia", P.sesiones.every(s => { const t = {}; s.ej.filter(e => !e.opc).forEach(e => { for (const k in e.m) t[k] = (t[k] || 0) + e.s * e.m[k]; }); return Math.max(...Object.values(t)) <= 6; }));
  prueba("La Guia no dice que el pecho crece facil", !/pecho y espalda, que crecen f/.test(texto));
  prueba("Todos los musculos del plan tienen nombre", Object.keys(T).every(k => P.musculos.some(m => m.id === k)));
  prueba("Las fases no dejan huecos", P.fases.every((f, i) => !i || v(`sumarDias("${P.fases[i - 1].hasta}", 1)`) === f.desde));
  for (const [modo, kcal] of [["def", 2000], ["mant", 2450]]) {
    const d = v(`comidasDe("${modo}")`), k = d.reduce((a, c) => a + c.kcal, 0), p = d.reduce((a, c) => a + c.p, 0);
    prueba(`Dieta ${modo}: 3 comidas, cerca de ${kcal} kcal y 130 g de proteina o mas`, d.length === 3 && Math.abs(k - kcal) <= 60 && p >= 130, { k, p });
  }
  prueba("Desayuno sin pan y dieta sin yogur, aguacate ni chocho", !/[Pp]an\b/.test(JSON.stringify(P.dieta.dia[0])) && !/yogur|aguacate|chocho|h[ií]gado/i.test(JSON.stringify(P.dieta)));
  const lista = P.guia.fuentes.join(" "), citas = [...new Set(JSON.stringify([P.sesiones, P.guia.claves, P.guia.entreno, P.fases]).match(/\p{Lu}[\p{L}-]+ 20\d\d/gu))], sueltas = citas.filter(c => !lista.includes(c));
  prueba("Cada estudio citado esta en la lista", citas.length > 20 && !sueltas.length, { citas: citas.length, sueltas });
}
/* ---------- Ajuste de calorias ---------- */
{
  const anota = "function sem(l, k) { [0, 2, 4].forEach(function (d) { datos.pesos.push({ fecha: sumarDias(l, d), kg: k }); }); }";
  let v = motor("2027-01-18"); v(anota); v("sem('2026-12-28', 81.5); sem('2027-01-04', 80); sem('2027-01-11', 79.5)");
  prueba("Tras las fiestas no avisa que bajas muy rapido", v("ajusteCalorias().tipo") === "espera", v("ajusteCalorias().txt"));
  v("sem('2027-01-18', 79); sem('2027-01-25', 78.5)");
  prueba("Con 3 semanas a 0.5 kg dice que vas bien", v("ajusteCalorias('2027-02-01').tipo") === "ok", v("ajusteCalorias('2027-02-01').txt"));
  v = motor("2027-02-08"); v(anota); v("sem('2027-01-11', 80); sem('2027-01-18', 79.9); sem('2027-02-01', 79.8)");
  prueba("Mide bien aunque falte una semana en medio", /lento \(0\.07/.test(v("ajusteCalorias('2027-02-08').txt")), v("ajusteCalorias('2027-02-08').txt"));
  v = motor("2027-02-08"); v(anota); v("sem('2027-01-11', 82); sem('2027-01-18', 80.8); sem('2027-01-25', 79.6)");
  prueba("Avisa si bajas demasiado rapido", /muy rápido/.test(v("ajusteCalorias('2027-02-01').txt")));
  v = motor("2026-12-22", semilla("2026-12-21"));
  prueba("En mantenimiento dice que comas 2450, no que no cambies nada", /mantenimiento.*2450/.test(v("ajusteCalorias().txt")) && !/No cambies/.test(v("ajusteCalorias().txt")));
}
/* ---------- Medidas, fuerza y series ---------- */
{
  const v = motor("2026-12-22", semilla("2026-12-21"));
  prueba("El % de grasa usa la cintura mas reciente", v("ultimoValor('cintura')") === v("datos.cinturas[datos.cinturas.length - 1].cm"));
  prueba("Las dominadas sin lastre tienen historial en reps", v("serieEjercicio('dominadas').length") === 4 && v("unidadEj('dominadas')") === "reps");
  prueba("El lastre suma reps equivalentes", v("valorEj('dominadas', [{ kg: 5, reps: 6 }], '2026-12-21') > valorEj('dominadas', [{ kg: null, reps: 6 }], '2026-12-21')"));
  prueba("El granjero se mide por kilos", v("valorEj('granjero', [{ kg: 30, reps: 40 }], '2026-12-21')") === 30);
  prueba("Una serie de 25 reps no infla el 1RM", cerca(v("e1rm({ kg: 10, reps: 25 })"), v("e1rm({ kg: 10, reps: 20 })")));
  prueba("Una semana completa iguala las series del plan", (() => { const h = v("seriesPorMusculo('2026-12-14', '2026-12-20')"), t = v("PLAN_MUSCULOS"); return Object.keys(t).every(k => h[k] === t[k]); })());
  prueba("Racha de 4 semanas con 4 dias o mas", v("rachaSemanas(hoy())") === 4, v("rachaSemanas(hoy())"));
  prueba("La meta de peso da una fecha dentro de la definicion", (() => { const p = v("proyeccion(77)"); return p.falta > 0 && p.fecha > "2027-01-04"; })(), v("proyeccion(77)"));
  prueba("Sin meta no hay proyeccion y pasada la meta no falta nada", v("proyeccion(null)") === null && v("proyeccion(90).falta") === 0);
  prueba("Hoy muestra 3 avisos como mucho", v("avisosPlan(hoy()).length") <= 3);
  prueba("Avisa la vispera de un feriado", /Mañana es feriado \(Navidad\)/.test(v("avisosPlan('2026-12-24')[0].t")));
  prueba("Avisa que empieza la definicion", v("avisosPlan('2027-01-02').some(function (x) { return /definición, bloque 2/.test(x.t); })"));
  prueba("El sueno se compara con la manana siguiente", (() => { v("datos.diario = {}; for (var i = 0; i < 12; i++) { datos.diario[sumarDias('2026-12-01', i)] = { agua: true, pantalla: i % 2 === 0, sueno: i % 2 ? 8 : 5 }; }"); const e = v("efectoSueno('pantalla')"); return e.si === 8 && e.no === 5; })());
  prueba("Sin noches suficientes no saca conclusiones", v("datos.diario = {}; efectoSueno('pantalla').faltan") === true);
}
/* ---------- Que toca y que peso ---------- */
{
  const v = motor("2026-12-22", semilla("2026-12-21")), v2 = motor("2026-12-24", semilla("2026-12-21"));
  prueba("Martes tras Pierna A toca Torso A", v("sugerir(hoy()).siguiente") === "TA");
  prueba("Si faltas 2 dias se corre y se saltan primero los brazos", v2("sugerir(hoy()).siguiente") === "TA" && v2("sugerir(hoy()).salta.join()") === "HB", v2("sugerir(hoy()).salta"));
  const sug = (id, sets) => v(`sugerenciaPeso(EJERCICIOS['${id}'], { sets: ${JSON.stringify(sets)} })`);
  prueba("Tope del rango: sube un paso", sug("press-plano-mancuernas", [8, 8, 8].map(reps => ({ kg: 20, reps }))).kg === 22.5);
  prueba("Peso muerto sube de 5 en 5", sug("peso-muerto", [6, 6].map(reps => ({ kg: 100, reps }))).kg === 105);
  prueba("Sin llegar al tope no sube", sug("press-plano-mancuernas", [8, 8, 7].map(reps => ({ kg: 20, reps }))) === null);
  prueba("Dominadas al tope: propone lastre", sug("dominadas", [8, 8, 8].map(reps => ({ kg: null, reps }))).kg === 2.5);
  prueba("La aproximacion dice cuanto va por lado", v("aproximacion(EJERCICIOS.sentadilla, 60).pasos[2].lado") === "11.25 por lado" && v("aproximacion(EJERCICIOS.sentadilla, 60).lado") === "20 por lado", v("aproximacion(EJERCICIOS.sentadilla, 60)"));
}
/* ---------- Archivos ---------- */
{
  const leer = f => fs.readFileSync(path.join(RAIZ, f), "utf8"), html = leer("index.html"), sw = leer("sw.js");
  const enlaces = [...html.matchAll(/(?:src|href)="((?:js|css)\/[^"]+)"/g)].map(x => x[1].split("?v=")), version = sw.match(/VERSION = "([^"]+)"/)[1];
  const usados = enlaces.map(x => x[0]).filter(f => f.endsWith(".js")), guardados = sw.match(/var BASE = \[([^\]]+)\]/)[1].match(/"[^"]+"/g).map(x => x.slice(1, -1));
  prueba("index.html y sw.js tienen la misma version", enlaces.length === 11 && enlaces.every(x => x[1] === version), enlaces.filter(x => x[1] !== version));
  prueba("La copia sin internet incluye todos los scripts", usados.every(f => guardados.includes(f)), usados.filter(f => !guardados.includes(f)));
  prueba("Y todo lo que lista existe", guardados.every(f => f === "./" || fs.existsSync(path.join(RAIZ, f))));
  const js = usados.map(leer).join("\n"), iconos = new Set([...js.matchAll(/ico\("([a-z0-9-]+)"/g), ...js.matchAll(/ico: "([a-z0-9-]+)"/g)].map(x => x[1]));
  prueba("Cada icono usado esta en la pagina", [...iconos].every(i => html.includes(`id="i-${i}"`)), [...iconos].filter(i => !html.includes(`id="i-${i}"`)));
}
cierre("Calculos");
