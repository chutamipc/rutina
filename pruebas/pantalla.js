"use strict";
/* Pruebas en el navegador, con datos inventados y una nube simulada.
   Necesita Playwright: node pruebas/pantalla.js */
const { chromium } = require("playwright"), { semilla, servidor, NUBE, prueba, cierre } = require("./apoyo.js");
const HOY = "2026-12-22";

(async () => {
  const srv = await servidor(), nav = await chromium.launch(), errores = [];
  /* Abre la app. o: { fecha, datos, ancho, nube (true = con cuenta posible), usuario, antes (codigo previo) } */
  async function abrir(o = {}) {
    const ancho = o.ancho || 390, cx = await nav.newContext({ viewport: { width: ancho, height: 844 }, isMobile: ancho < 700, hasTouch: ancho < 700, serviceWorkers: "block", reducedMotion: "reduce" });
    await cx.route(/gstatic|googleapis|firebaseapp|apis\.google/, r => {
      const m = o.nube && /firebase-(app|auth|firestore)\.js/.exec(r.request().url());
      return m ? r.fulfill({ contentType: "text/javascript", headers: { "Access-Control-Allow-Origin": "*" }, body: NUBE[m[1]] }) : r.abort();
    });
    await cx.addInitScript(x => {
      if (localStorage.getItem("sembrado")) return; localStorage.setItem("sembrado", "1");
      if (x.datos) localStorage.setItem("rutina-v1", JSON.stringify(x.datos));
      if (!x.nube) localStorage.setItem("rutina-sesion", "local");
      if (x.usuario) localStorage.setItem("nubeUsuario", JSON.stringify({ uid: "u1", email: "prueba@ejemplo.com" }));
      if (x.docs) localStorage.setItem("nube", JSON.stringify(x.docs));
    }, { datos: o.datos === undefined ? semilla("2026-12-21") : o.datos, nube: o.nube, usuario: o.usuario, docs: o.docs });
    const p = await cx.newPage();
    p.on("pageerror", e => errores.push(e.message)); p.on("dialog", d => d.accept());
    p.on("console", m => { if (m.type() === "error" && !/ERR_FAILED|Failed to load/.test(m.text())) errores.push(m.text()); });
    await p.goto(srv.url + "?fecha=" + (o.fecha || HOY)); await p.waitForSelector(".tab.activa > *");
    return p;
  }
  const val = (p, f, a) => p.evaluate(f, a), fila = (ej, k) => `.set[data-fila="${ej}"] >> nth=${k}`, campo = (ej, k, c) => `input[data-ej="${ej}"][data-k="${k}"][data-c="${c}"]`;
  const listo = (p, f, a) => p.waitForFunction(f, a, { timeout: 4000 }).then(() => true, () => false);

  const grupos = {
    async "Sesion: marcar series"() {
      const p = await abrir(); await p.click('.hero [data-acc="abrir"]');
      await p.click(`${fila("press-inclinado-mancuernas", 0)} >> .set-ok`);
      prueba("El boton de hecha anota lo gris", await p.inputValue(campo("press-inclinado-mancuernas", 0, "kg")) !== "" && await p.inputValue(campo("press-inclinado-mancuernas", 0, "reps")) !== "");
      prueba("Y arranca el descanso del ejercicio", await p.textContent("#timer-num") === "3:00" && await p.isVisible("#timer"));
      prueba("Cuenta la serie", await p.textContent("#p-prog") === "1/20", await p.textContent("#p-prog"));
      await p.click('[data-acc="timer-parar"]');
      await p.fill(campo("remo-barra-t", 0, "kg"), "50"); await p.fill(campo("remo-barra-t", 0, "reps"), "7"); await p.locator(campo("remo-barra-t", 0, "reps")).blur();
      prueba("Escribir los dos numeros tambien arranca el descanso", await p.isVisible("#timer"));
      prueba("El peso pasa en gris a la serie siguiente", await p.getAttribute(campo("remo-barra-t", 1, "kg"), "placeholder") === "50");
      await p.click('[data-acc="mas-serie"][data-ej="jalon-pecho"]'); await p.click(`${fila("jalon-pecho", 2)} >> .set-ok`);
      prueba("La serie de mas pide las reps y no se marca sola", !(await p.getAttribute(fila("jalon-pecho", 2), "class")).includes("completa"));
      await p.fill(campo("jalon-pecho", 2, "reps"), "6");
      await p.reload(); await p.waitForSelector("#panel:not([hidden])");
      prueba("Si la pagina se recarga vuelve a la sesion con todo, incluida la serie de mas", await p.inputValue(campo("remo-barra-t", 0, "kg")) === "50" && await p.inputValue(campo("jalon-pecho", 2, "reps")) === "6");
      await p.click('[data-acc="cerrar"]');
      prueba("Hoy dice cuantas series llevas", /^3/.test((await p.textContent(".plato-num")).trim()) && /Continuar/.test(await p.textContent(".hero-acc")), await p.textContent(".plato-num"));
      await p.click('.hero [data-acc="abrir"]'); await p.click('[data-acc="guardar-sesion"]');
      prueba("Al guardar cuenta en la semana", /Sesión guardada/.test(await p.textContent(".hero")) && await p.locator(".disco-col.hecha").count() === 2);
      prueba("Y no queda borrador", await val(p, () => borradoresUtiles().length) === 0);
    },
    async "Sesion: casos especiales"() {
      const d = semilla("2026-12-21"), vieja = { "gemelos-pie": [9, 8, 7, 6].map(reps => ({ kg: 60, reps })), "curl-muneca-espalda": [{ kg: 20, reps: 15 }], "crunch-polea": [{ kg: 25, reps: 12 }] };
      d.registros.unshift({ fecha: "2026-11-20", sesion: "HB", ej: vieja, nota: "" });
      const p = await abrir({ datos: d }); await val(p, () => abrirSesion("HB", "2026-11-20"));
      await p.fill("#nota-sesion", "corregida"); await p.click('[data-acc="guardar-sesion"]');
      const r = await val(p, () => registroDe("2026-11-20", "HB"));
      prueba("Corregir una sesion vieja no borra series ni ejercicios retirados", JSON.stringify(Object.keys(r.ej).sort().map(k => r.ej[k])) === JSON.stringify(Object.keys(vieja).sort().map(k => vieja[k])) && r.nota === "corregida", r.ej);
      await val(p, () => abrirSesion("TB")); await p.fill(campo("dominadas", 0, "reps"), "7");
      prueba("Las dominadas cuentan sin escribir lastre", await p.textContent("#p-prog") === "1/20");
      await p.click('[data-acc="cerrar"]'); await val(p, () => { descartarTodo = Object.keys(borradores()).forEach(k => quitarBorrador(k.slice(0, 10), k.slice(11))); });
      await val(p, () => abrirSesion("PB"));
      prueba("Un ejercicio al tope sube de peso en gris y pide las reps", await val(p, () => {
        const e = EJERCICIOS["femoral-sentado"], u = ultimaVez(e.id, hoy()); u.sets.forEach(x => { x.reps = 10; }); abrirSesion("PB");
        const f = document.querySelector('.set[data-fila="femoral-sentado"]'); f.querySelector(".set-ok").click();
        return f.querySelector("[data-c=kg]").value === String(u.sets[0].kg + 2.5) && !f.classList.contains("completa");
      }));
      const v = await abrir({ datos: null }); await v.click('.hero [data-acc="abrir"]'); await v.click(`${fila("sentadilla", 0)} >> .set-ok`);
      prueba("La primera vez no inventa numeros", await v.inputValue(campo("sentadilla", 0, "kg")) === "" && /kilos/.test(await v.textContent("#toast")));
    },
    async "Hoy: anotar"() {
      const p = await abrir({ datos: Object.assign(semilla("2026-12-21"), { diario: {} }) });
      await p.fill("#peso-dia", "77.3"); await p.click('[data-diario="creatina"]');
      prueba("Escribir el peso y tocar un habito guarda los dos", await val(p, () => datos.pesos.some(x => x.fecha === hoy() && x.kg === 77.3) && datos.diario[hoy()].creatina === true));
      prueba("Las metas cambian al momento", /1 de 7/.test(await p.textContent("#metas")));
      await p.click('[data-acc="fuera"][data-d="1"]'); await p.click('[data-acc="fuera"][data-d="1"]'); await p.click('[data-acc="fuera"][data-d="-1"]');
      prueba("Las salidas suman y restan", await val(p, () => datos.diario[hoy()].fuera) === 1 && /quedan 2 salidas/.test(await p.textContent("#salidas")), await p.textContent("#salidas"));
      await p.locator('input[type="range"]').press("ArrowRight");
      prueba("El sueno se guarda", await val(p, () => datos.diario[hoy()].sueno) === 6 && /6 de 10/.test(await p.textContent(".sueno output")));
      await p.click('[data-acc="hab-dia"][data-d="-1"]'); await p.click('[data-diario="creatina"]');
      prueba("Las flechas corrigen el dia anterior", await val(p, () => datos.diario["2026-12-21"].creatina) === true && /ayer/.test(await p.textContent("#anota-t")));
      await p.fill("#peso-dia", "9"); await p.locator("#peso-dia").blur();
      prueba("No acepta un peso imposible", await val(p, () => !datos.pesos.some(x => x.kg === 9)));
      await p.click('[data-acc="ver-prog"][data-ancla="meta"]');
      prueba("Te falta lleva al campo exacto", await val(p, () => document.activeElement.id) === "meta-kg");
      await p.fill("#meta-kg", "75"); await p.press("#meta-kg", "Enter");
      prueba("La meta de peso se guarda y se ve en la grafica", await val(p, () => datos.metas.peso.kg) === 75 && await p.locator(".g-meta").count() === 1);
      await p.click('.nav [data-tab="hoy"]');
      prueba("Y en el indicador de Hoy", /para tu meta/.test(await p.textContent("#kpis")));
    },
    async "Progreso y consulta"() {
      const p = await abrir({ ancho: 1440 });
      await p.click('.nav [data-tab="progreso"]');
      await p.fill("#cintura-cm", "86.5"); await p.press("#cintura-cm", "Enter");
      prueba("La cintura se guarda con su fecha", await val(p, () => datos.cinturas[datos.cinturas.length - 1].cm) === 86.5);
      await p.click('[data-prog="fuerza"]'); await p.click('[data-acc="ej-ver"][data-ej="peso-muerto"]');
      prueba("Tocar un ejercicio muestra su grafica", /Peso muerto/.test(await p.textContent("#ej-det")));
      await p.fill("#marca-kg", "140"); await p.press("#marca-kg", "Enter");
      prueba("La mejor marca se guarda y se compara", await val(p, () => datos.metas.marcas["peso-muerto"]) === 140 && /de 140 kg/.test(await p.textContent(".prog")));
      await p.click('[data-prog="series"]'); await p.click('[data-acc="sem-series"][data-d="-1"]');
      prueba("Series: la semana pasada completa", /12 de 12/.test(await p.textContent(".musculos")) && /Semana pasada/.test(await p.textContent(".paso-txt")));
      await p.click('[data-prog="constancia"]'); await p.click('[data-acc="dia-sel"][data-f="2026-12-19"]');
      prueba("Constancia: el dia elegido dice que hiciste", /Hombros, brazos y gemelos B/.test(await p.textContent("#dia-caja")));
      await p.click('[data-diario="agua"][data-f="2026-12-19"]');
      prueba("Y se corrige ahi mismo", await val(p, () => typeof datos.diario["2026-12-19"].agua) === "boolean" && /19 de diciembre/.test(await p.textContent("#dia-caja h2")));
      await p.fill("#peso-dia", "78.4"); await p.click('[data-diario="creatina"][data-f="2026-12-19"]'); await p.waitForTimeout(400);
      prueba("Peso y habito seguidos se guardan los dos en otro dia", await val(p, () => datos.pesos.some(x => x.fecha === "2026-12-19" && x.kg === 78.4)) && await p.getAttribute('[data-diario="creatina"]', "aria-pressed") === String(await val(p, () => datos.diario["2026-12-19"].creatina)));
      await p.click('[data-barras="mes"]'); prueba("Dias por mes", /nov/.test(await p.textContent(".b-cols")) && await p.locator(".b-col").count() === 2);
      await p.locator(".g-dibujo").first().focus(); await p.keyboard.press("ArrowLeft");
      prueba("Las graficas se leen con el teclado", await p.locator(".g-tip:not([hidden])").count() === 1);
      await p.click('.nav [data-tab="dieta"]'); const mant = await p.textContent("#tab-dieta h1"); await p.click('[data-dieta="def"]');
      prueba("La dieta cambia entre definicion y mantenimiento", /2450/.test(mant) && /2000/.test(await p.textContent("#tab-dieta h1")) && !/Pan/.test(await p.textContent(".platos")));
      await p.click('.nav [data-tab="guia"]'); await p.click('#tab-guia .acc > summary:has-text("Molestias")'); await val(p, () => render());
      prueba("Lo desplegado sigue abierto si la vista se actualiza", await val(p, () => [...document.querySelectorAll("#tab-guia .acc")].find(x => x.querySelector("summary").textContent === "Molestias").open));
    },
    async "Sin datos"() {
      const p = await abrir({ datos: null, ancho: 1440 }), vistas = ["hoy", "rutina", "dieta", "progreso:cuerpo", "progreso:fuerza", "progreso:series", "progreso:constancia", "guia", "cuenta"];
      const vacias = await val(p, vs => vs.filter(v => { const [t, s] = v.split(":"); if (s) progSec = s; irA(t); const x = document.querySelector(".tab.activa").textContent; return x.length < 40 || /undefined|NaN|null|Infinity/.test(x); }), vistas);
      prueba("Una cuenta nueva abre todas las pestanas", !vacias.length, vacias);
      const q = await abrir({ ancho: 1440 }), raras = await val(q, vs => vs.filter(v => { const [t, s] = v.split(":"); if (s) progSec = s; irA(t); return /undefined|NaN|Infinity|\bnull\b/.test(document.querySelector(".tab.activa").textContent); }), vistas);
      prueba("Con datos no sale ningun numero roto", !raras.length, raras);
    },
    async "Nube"() {
      const p = await abrir({ nube: true, usuario: true, datos: Object.assign(semilla("2026-12-21"), { metas: { peso: { kg: 75 } } }) });
      const doc = k => val(p, x => JSON.parse(localStorage.getItem("nube") || "{}")[x], k);
      prueba("La primera vez sube todo, incluidas las metas", await listo(p, () => { const n = JSON.parse(localStorage.getItem("nube") || "{}"); return n["usuarios/u1/datos/principal"] && n["usuarios/u1/datos/principal"].metas.peso.kg === 75 && n["usuarios/u1/registros/2026-12-21_PA"]; }));
      await val(p, () => { nubeModo = "rechaza"; }); await p.click('[data-diario="agua"]'); await val(p, () => guardarPeso(hoy(), 76.6)); await p.waitForTimeout(80);
      prueba("Si la nube rechaza, el cambio queda en el equipo y en cola", await val(p, () => datos.pesos.some(x => x.kg === 76.6) && datos.pendientes.length >= 2));
      await val(p, () => { nubeModo = ""; }); await p.reload(); await p.waitForSelector(".tab.activa > *");
      prueba("Y se envia al volver", await listo(p, () => datos.pendientes.length === 0) && (await doc("usuarios/u1/datos/principal")).pesos["2026-12-22"] === 76.6);
      prueba("Las fotos no se bajan al abrir la app", await val(p, () => !NB.pidio.some(x => /fotos/.test(x))));
      await p.click('.nav [data-tab="progreso"]');
      prueba("Se bajan al abrir Progreso, Cuerpo", await listo(p, () => nube.fotos === "listas" && NB.pidio.some(x => /fotos/.test(x))));
      await val(p, () => abrirSesion("TA")); await p.click(`${fila("remo-barra-t", 0)} >> .set-ok`); await p.click('[data-acc="guardar-sesion"]');
      prueba("Una sesion guardada llega a la nube", await listo(p, () => "usuarios/u1/registros/2026-12-22_TA" in JSON.parse(localStorage.getItem("nube"))));
      const otro = await abrir({ nube: true, usuario: true, datos: null, docs: await val(p, () => JSON.parse(localStorage.getItem("nube"))) });
      prueba("Otro equipo ve lo mismo", await listo(otro, () => datos.registros.length === 22 && datos.metas.peso && datos.metas.peso.kg === 75 && datos.pesos.some(x => x.kg === 76.6)));
      const px = "data:image/gif;base64,R0lGODlhAQABAAAAACw=", conFotos = await abrir({ nube: true, usuario: true, docs: { "usuarios/u1/fotos/2026-11-28_frente": { fecha: "2026-11-28", tipo: "frente", img: px }, "usuarios/u1/fotos/2026-12-20_frente": { fecha: "2026-12-20", tipo: "frente", img: px } } });
      await conFotos.click('.nav [data-tab="progreso"]');
      prueba("Las fotos se comparan entre dos fechas", await listo(conFotos, () => document.querySelectorAll(".comparar img").length === 2 && document.querySelectorAll(".fotos figure").length === 2));
      const viejo = await abrir({ nube: true, usuario: true, datos: null, docs: { "usuarios/u1/datos/principal": { pesos: { "2026-12-20": 77 } } } });
      prueba("Una cuenta sin metas sigue funcionando", await listo(viejo, () => datos.pesos.length === 1 && !!document.querySelector("#kpis")));
      await val(p, () => irA("cuenta")); await p.click('[data-acc="salir"]');
      prueba("Al cerrar sesion pide entrar", await listo(p, () => !document.querySelector("#inicio").hidden && !document.querySelector("#inicio-entrar").hidden));
      await p.click("#inicio-entrar"); prueba("Entrar con Google vuelve a la app", await listo(p, () => document.querySelector("#inicio").hidden && !!nube.user));
    },
    async "Sin internet"() {
      const cx = await nav.newContext({ viewport: { width: 390, height: 844 } }), p = await cx.newPage(); p.on("pageerror", e => errores.push(e.message));
      await cx.addInitScript(() => localStorage.setItem("rutina-sesion", "local"));
      await p.goto(srv.url); await val(p, () => navigator.serviceWorker.ready); await listo(p, () => caches.keys().then(async k => k.length && (await (await caches.open(k[0])).keys()).length >= 16));
      await cx.setOffline(true); await p.reload();
      prueba("La app abre sin internet", await listo(p, () => !!document.querySelector(".hero") && !!document.querySelector("#kpis") && getComputedStyle(document.querySelector(".kpis")).display === "grid"));
      await cx.close();
    },
    async "Copias de otras apps"() {
      /* El dominio es compartido: Diamante+ y el panel guardan ahi sus propias copias. */
      const cx = await nav.newContext(), p = await cx.newPage(); await cx.route(/gstatic|googleapis|firebaseapp|apis\.google/, r => r.abort());
      await p.goto(srv.url.replace("index.html", "manifest.webmanifest")); await val(p, async () => { for (const n of ["diamante-201", "panel-v1.0", "rutina-v0.1"]) await (await caches.open(n)).put("/x", new Response("x")); });
      await p.goto(srv.url); await listo(p, () => navigator.serviceWorker.controller);
      const quedan = await val(p, () => caches.keys());
      prueba("Al actualizarse borra su copia vieja y ninguna ajena", !quedan.includes("rutina-v0.1") && quedan.includes("diamante-201") && quedan.includes("panel-v1.0"), quedan);
      await cx.close();
    },
    async "Diseno en 8 anchos"() {
      await Promise.all([360, 390, 820, 1000, 1200, 1280, 1366, 1440].map(async ancho => {
        const p = await abrir({ ancho }), malo = [];
        for (const [tab, sec] of [["hoy"], ["rutina"], ["dieta"], ["progreso", "cuerpo"], ["progreso", "fuerza"], ["progreso", "series"], ["progreso", "constancia"], ["guia"], ["cuenta"], ["sesion"]]) {
          await val(p, ([t, s]) => { if (t === "sesion") { abrirSesion("HB"); return; } if (s) progSec = s; irA(t); document.querySelectorAll("#tab-" + t + " details").forEach(d => { d.open = true; }); }, [tab, sec]);
          malo.push(...await val(p, n => {
            const r = [], raiz = document.querySelector(n === "sesion" ? "#panel" : ".tab.activa"), ve = e => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0; };
            if (document.documentElement.scrollWidth > innerWidth || raiz.scrollWidth > raiz.clientWidth + 1) r.push(n + ": se sale de ancho");
            raiz.querySelectorAll("button, summary, select, input:not([type=file])").forEach(e => { if (!ve(e) || e.closest(".sr")) return; const b = e.getBoundingClientRect(); if (b.height < 40 || b.width < 28) r.push(`${n}: ${e.className || e.id || e.tagName} mide ${Math.round(b.width)}x${Math.round(b.height)}`); });
            raiz.querySelectorAll("*").forEach(e => { if (ve(e) && !e.closest("svg") && [...e.childNodes].some(x => x.nodeType === 3 && x.data.trim()) && parseFloat(getComputedStyle(e).fontSize) < 12) r.push(`${n}: texto de ${getComputedStyle(e).fontSize} en ${e.className || e.tagName}`); });
            return r;
          }, sec || tab));
        }
        await val(p, () => { document.querySelector("[data-acc=cerrar]").click(); irA("hoy"); });
        const tapa = await val(p, () => PLAN.sesiones.map(x => x.nombre).concat("Descanso", "Semana completa").filter(t => {
          document.querySelector(".hero").outerHTML = hero({ cal: "torso", pre: "Hoy toca", titulo: t, sub: "Pecho alto y remos. 7 ejercicios, unos 85 minutos.", cuerpo: "", disco: disco(20, "series", "TORSO A", "85 MIN", 0.5) });
          const r = document.createRange(); r.selectNodeContents(document.querySelector(".hero-titulo")); const a = r.getBoundingClientRect(), b = document.querySelector(".plato").getBoundingClientRect();
          return a.right > b.left - 2 && a.top < b.bottom - 4;
        }));
        prueba(`${ancho} px: el disco no tapa el titulo`, !tapa.length, tapa);
        prueba(`${ancho} px: nada se sale, botones para el dedo y texto legible`, !malo.length, [...new Set(malo)].slice(0, 8));
      }));
    }
  };
  const pedido = process.argv[2];
  await Promise.all(Object.entries(grupos).filter(([n]) => !pedido || n.includes(pedido)).map(([n, f]) => f().catch(e => prueba(n, false, e.message.split("\n").slice(0, 4).join(" | ")))));
  prueba("Sin errores de JavaScript", !errores.length, errores.slice(0, 5));
  await nav.close(); srv.cerrar(); cierre("Pantalla");
})();
