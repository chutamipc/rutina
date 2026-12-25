"use strict";
/* Pruebas del panel "Mis nubes", con datos inventados y sin internet.
   Uso: node pruebas/panel.js  (necesita Playwright). Un grupo: node pruebas/panel.js visor */
const { chromium } = require("playwright"), fs = require("fs"), path = require("path"), vm = require("vm");
const { RAIZ, prueba, cierre } = require("./apoyo.js"), { dominio, simular, semilla } = require("./panel-apoyo.js");
const P = path.join(RAIZ, "panel"), leer = f => fs.readFileSync(path.join(P, f), "utf8"), AHORA = Date.parse("2026-12-22T17:00:00Z");

/* Los archivos sin pantalla, para probar las cuentas. */
function motor() {
  const c = { console, URL, URLSearchParams, Intl, TextEncoder, AbortSignal, navigator: { onLine: true }, location: { search: "" }, document: {}, Node: class {}, localStorage: { getItem: () => null, setItem() {} } };
  vm.createContext(c); vm.runInContext(["util", "accesos", "momentos", "github", "nube", "estado", "visor", "ventanas"].map(f => leer(`js/${f}.js`)).join("\n"), c); return x => vm.runInContext(x, c);
}

function calculos() {
  const m = motor(), val = x => JSON.stringify(m(x));
  /* Publicacion: versiones iguales en todos lados y nada privado ni que escriba en la base. */
  const html = leer("index.html"), sw = leer("sw.js"), v = /VERSION = "([\d.]+)"/.exec(sw)[1], js = fs.readdirSync(path.join(P, "js"));
  prueba("La version es la misma en index.html y sw.js", [...html.matchAll(/\?v=([\d.]+)/g)].every(x => x[1] === v), v);
  prueba("sw.js guarda todos los archivos de codigo", js.every(f => sw.includes(`"js/${f}"`)), js);
  prueba("Todos los iconos que se usan existen", js.flatMap(f => [...leer(`js/${f}`).matchAll(/"([im]-[a-z]+)"/g)].map(x => x[1])).every(i => html.includes(`id="${i}"`)));
  const codigo = js.map(f => leer(`js/${f}`)).join("\n");
  prueba("El codigo no puede escribir en las bases", !/PATCH|PUT|DELETE|:commit|:write|:batchWrite|setDoc|updateDoc|deleteDoc/.test(codigo) && !/firebase-firestore/.test(codigo));
  prueba("No usa innerHTML ni codigo en texto", !/innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\(|new Function/.test(codigo));
  prueba("Sin estilos ni codigo dentro del HTML (la CSP los bloquea)", !/ style=| on[a-z]+=|<style|<script>/.test(html));
  prueba("Solo los correos y numeros que ya son publicos", [...(codigo + html).matchAll(/[\w.]+@[\w.]+\.\w+/g)].every(x => x[0] === "chutamipc.ec@gmail.com"), [...(codigo + html).matchAll(/[\w.]+@[\w.]+\.\w+/g)].map(x => x[0]));
  prueba("La configuracion de Rutina es la misma que usa la app", fs.readFileSync(path.join(RAIZ, "js/nube.js"), "utf8").includes(m("ACCESOS.bases[0].config.apiKey")));

  prueba("Un enlace peligroso no pasa", m(`["javascript:alert(1)", " JaVaScript:1", "data:text/html,x", "vbscript:x", "blob:https://a/b"].every(u => !enlaceSeguro(u))`) && m(`["https://a.b", "/rutina/", "mailto:a@b.c", "#x"].every(enlaceSeguro)`));
  prueba("Las direcciones propias se completan y se limpian", val(`["sophos.com", "192.168.1.5:8443/x", "http://nas.local", "javascript:alert(1)", "https://u:clave@x.com", "ftp://x", "", "hola mundo"].map(limpiarUrl)`) === JSON.stringify(["https://sophos.com/", "https://192.168.1.5:8443/x", "http://nas.local/", null, null, null, null, null]), val(`["sophos.com","192.168.1.5:8443/x","http://nas.local","javascript:alert(1)","https://u:clave@x.com","ftp://x","","hola mundo"].map(limpiarUrl)`));
  prueba("Hace cuanto", val(`[30e3, 4*6e4, 7.2e6, 9e7, 3*864e5, 32*864e5, 400*864e5].map(t => haceCuanto(1e12, 1e12 + t))`) === JSON.stringify(["hace un momento", "hace 4 min", "hace 2 h", "hace 1 día", "hace 3 días", "hace un mes", "hace un año"]));
  prueba("Hora de Ecuador", m(`horaEcuador(Date.parse("2026-12-22T23:30:00Z"))`) === 18.5);
  prueba("Tipos de Firestore", val(`camposDe({ a: { integerValue: "7" }, b: { doubleValue: 1.5 }, c: { nullValue: null }, d: { arrayValue: {} }, e: { mapValue: { fields: { x: { booleanValue: false } } } }, f: { timestampValue: "2026-12-22T00:00:00Z" }, g: { stringValue: "" }, h: { mapValue: {} } })`) === JSON.stringify({ a: 7, b: 1.5, c: null, d: [], e: { x: false }, f: "2026-12-22T00:00:00.000Z", g: "", h: {} }));

  /* El parte del tiempo: siempre manda lo mas grave. */
  const parte = cambios => m(`parteDelTiempo(Object.assign({ enLinea: true, paginas: { rutina: { ok: true }, diamante: { ok: true }, chuta: { ok: true } }, candados: { rutina: "cerrada", diamante: "cerrada" }, raspberry: { revisado: new Date(${AHORA} - 4 * 6e4), estado: "ok" }, github: { repos: [] }, servicios: {} }, ${cambios}), ${AHORA})`);
  let p = parte("{}");
  prueba("Todo bien: despejado", p.clima === "bien" && p.titulo === "Cielo despejado" && p.revisa.length === 3 && !p.remedios.length && /revisó hace 4 min/.test(p.revisa[2].largo), p);
  p = parte(`{ paginas: { rutina: { ok: true }, diamante: { ok: false, codigo: 500, desde: ${AHORA - 12 * 6e4} }, chuta: { ok: true } } }`);
  prueba("Una pagina caida: tormenta sobre ella", p.clima === "caido" && p.pieza === "diamante" && p.detalle === "Responde con error 500 desde hace 12 min. Tus otras dos páginas siguen bien." && p.revisa[0].mal, p);
  p = parte(`{ candados: { rutina: "abierta", diamante: "cerrada" }, paginas: { rutina: { ok: true }, diamante: { ok: false }, chuta: { ok: true } } }`);
  prueba("Una base abierta es lo mas grave", p.clima === "caido" && /abierta/.test(p.titulo) && /rutina-9572d\/firestore\/rules$/.test(p.remedios[0].url), p);
  p = parte(`{ raspberry: { revisado: new Date(${AHORA} - 200 * 6e4), estado: "ok" } }`);
  prueba("Raspberry callada: nublado", p.clima === "aviso" && p.pieza === "diamante" && /desde hace 3 h/.test(p.detalle) && /encendida/.test(p.detalle), p);
  prueba("Raspberry sin partidas: nublado", parte(`{ raspberry: { revisado: new Date(${AHORA}), estado: "sin_datos" } }`).clima === "aviso");
  prueba("Publicacion fallida: nublado", /de rutina falló/.test(parte(`{ github: { repos: [{ nombre: "rutina", publicacion: { estado: "fallo", url: "https://github.com/x" } }] } }`).detalle));
  prueba("GitHub con problemas: nublado y no es culpa tuya", /No depende de ti/.test(parte(`{ servicios: { github: { ok: false, que: "Pages" } } }`).detalle));
  prueba("Sin internet: neblina, aunque algo figure caido", parte(`{ enLinea: false, paginas: { rutina: { ok: false }, diamante: { ok: false }, chuta: { ok: false } } }`).clima === "neblina");
  prueba("Si no contesta nada, el problema es la red de aqui", parte(`{ paginas: { rutina: { ok: false, codigo: 0 }, diamante: { ok: false, codigo: 0 }, chuta: { ok: false, codigo: 0 } }, candados: { rutina: "sin-respuesta", diamante: "sin-respuesta" } }`).clima === "neblina");
  prueba("Si solo fallan las paginas, es GitHub", parte(`{ paginas: { rutina: { ok: false, codigo: 0 }, diamante: { ok: false, codigo: 0 }, chuta: { ok: false, codigo: 0 } } }`).titulo === "Tormenta sobre tus páginas");
  prueba("Sin revisar aun no promete nada", parte(`{ paginas: {}, candados: {}, raspberry: null }`).titulo === "Mirando el cielo…");
  prueba("Un aviso viejo de Firebase no cuenta; uno abierto si", m(`leerEstadoFirebase([{ end: "x", service_name: "Cloud Firestore" }]).ok && !leerEstadoFirebase([{ service_name: "Cloud Firestore" }]).ok && leerEstadoFirebase([{ service_name: "Cloud Messaging" }]).ok`));

  /* Formas del visor. */
  prueba("Lista de fichas: tabla con lo largo al final", val(`formaDe([{ id: "0123456789012345678901234567", a: 1 }, { id: "0123456789012345678901234568", b: 2 }]).columnas`) === `["a","b","id"]`);
  prueba("Mapa por fecha: tabla, lo nuevo primero", val(`(f => [f.clave, f.filas.map(x => x.clave), f.columnas])(formaDe({ "2026-12-01": 80, "2026-12-03": 79 }))`) === `["fecha",["2026-12-03","2026-12-01"],["valor"]]`);
  prueba("Objeto comun: ficha; vacios y sueltos", val(`[formaDe({ a: 1, b: [1] }).tipo, formaDe([]).tipo, formaDe({}).tipo, formaDe(null).tipo, formaDe([[1, 2], [3, 4]]).columnas]`) === `["ficha","vacio","vacio","dato",["1","2"]]`);
  prueba("Ordena numeros como numeros y deja lo vacio al final", val(`[10, null, 9, 2].sort(comparar)`) === "[2,9,10,null]");
  prueba("Rango en espanol y el que sigue", val(`(d => [d.rango.nombre, d.rango.siguiente, d.ultima.imagen, d.racha.join("")])(resumirDiamante({ rango: { rango: "Diamond 3", rr: 1, faltan: 99 }, ultima: { id: 1, gano: null, marcador: [12, 12], mapa: "Bind", agente: "KAY/O" } }, { lista: [{ gano: 1 }, { gano: 0 }] }))`) === `["Diamante 3","Ascendente 1","kay-o","DV"]`);
  prueba("En Inmortal ya no hay barra de 100", m(`resumirDiamante({ rango: { rango: "Immortal 2", rr: 130, faltan: -30 } }, null).rango.siguiente`) === null);
  prueba("Hay tinta y vidrio para cualquier hora", m(`Array.from({ length: 96 }, (_, i) => Momentos.en(i / 4)).every(x => x.tinta.c.every(isFinite) && typeof x.claro === "boolean" && x.g.length === 6)`));
}

async function pantalla(solo) {
  const nav = await chromium.launch(), errores = [];
  async function abrir(o = {}) {
    const srv = await dominio(o.caidas), ancho = o.ancho || 1440, cel = ancho < 700, cx = await nav.newContext({ viewport: { width: ancho, height: o.alto || (cel ? 844 : 900) }, isMobile: cel, hasTouch: cel, reducedMotion: "reduce", serviceWorkers: o.sw ? "allow" : "block", permissions: ["clipboard-read", "clipboard-write"] });
    /* Sin WebGL: el cielo real se revisa aparte, aqui importa que todo funcione. */
    await cx.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return t === "webgl2" ? null : g.call(this, t, ...a); }; });
    const s = await simular(cx, o.simula || {}); await cx.addInitScript(x => { if (sessionStorage.getItem("ya")) return; sessionStorage.setItem("ya", "1"); for (const k in x) localStorage.setItem(k, JSON.stringify(x[k])); }, Object.assign(o.dentro ? { dentro: o.dentro } : {}, o.local));
    const p = await cx.newPage(); p.s = s; p.srv = srv; p.on("pageerror", e => errores.push(e.stack.slice(0, 300))); p.on("dialog", d => d.accept());
    p.on("console", m => { if (/error/.test(m.type()) && !/Failed to load resource|ERR_FAILED/.test(m.text())) errores.push(m.text().slice(0, 300)); });
    await p.goto(`${srv.url}/rutina/panel/?fecha=2026-12-22&hora=12${o.ancla || ""}`); await p.waitForFunction(o.espera || (() => /despejado|Tormenta|nublado|abierta|internet/.test(document.querySelector("#estado").textContent)), null, { timeout: 12000 }); return p;
  }
  const txt = (p, s) => p.locator(s).first().innerText(), listo = (p, f, a) => p.waitForFunction(f, a, { timeout: 6000 }).then(() => true, () => false), AMBAS = ["rutina-9572d", "diamante-plus"], DATOS = () => document.querySelectorAll(".cajones b").length >= 6;

  const grupos = {
    async inicio() {
      const p = await abrir({ dentro: AMBAS, espera: DATOS });
      prueba("Hoy toca lo mismo que dice Rutina", await listo(p, () => /Hoy toca Torso A/.test(document.querySelector("#vivo-rutina").textContent)) && /1 de 6 sesiones/.test(await txt(p, "#vivo-rutina")), await txt(p, "#vivo-rutina"));
      prueba("Rango y ultima partida de Diamante+", /Diamante 2/.test(await txt(p, "#vivo-diamante")) && /Derrota 7–13 en Lotus con Clove, −14 RR/.test(await txt(p, "#vivo-diamante")), await txt(p, "#vivo-diamante"));
      prueba("La Raspberry aparece con sesion", /Raspberry revisó hace 4 min/.test(await txt(p, "#revisiones")));
      prueba("Cuenta los datos de cada base", /21\s*sesiones/.test(await txt(p, "#puerta-rutina")) && /2\s*fotos/.test(await txt(p, "#puerta-rutina")) && /10\s*partidas/.test(await txt(p, "#puerta-diamante")), await txt(p, "#puertas, .puertas"));
      prueba("Un texto de GitHub con codigo se ve como texto", await p.locator("#cambios img").count() === 0 && /<img src=x/.test(await txt(p, "#lista-cambios")));
      prueba("Un repo nuevo aparece solo", /nuevo-proyecto/.test(await txt(p, "#repos")));
      prueba("Solo lee: ni una escritura", p.s.pedidos.every(x => /^GET|:run(Query|AggregationQuery)/.test(x)), p.s.pedidos);
      prueba("No baja las fotos para contarlas", !p.s.pedidos.some(x => /^GET .*fotos/.test(x)));
      prueba("Nada sale a otros sitios", p.s.fuera.length === 0, p.s.fuera);
      const e = await p.$$eval("a[href]", l => l.map(a => [a.getAttribute("href"), a.target, a.rel])); prueba("Los enlaces de afuera abren aparte y sin dar acceso a esta pagina", e.filter(x => /^https:/.test(x[0])).every(x => x[1] === "_blank" && /noopener/.test(x[2])) && e.length > 35, e.length);
      prueba("Nada se sale a lo ancho", await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    },
    async sinSesion() {
      const p = await abrir({ ancho: 390 });
      prueba("Sin sesion ofrece entrar en cada app", await listo(p, () => document.querySelector("#vivo-rutina button") && document.querySelector("#vivo-diamante button")));
      prueba("Sin sesion no pide datos, solo prueba el candado", p.s.pedidos.length === 2 && /Cerradas con llave/.test(await txt(p, "#llave")), p.s.pedidos);
      await p.click("#vivo-rutina button"); prueba("Al entrar aparecen los datos", await listo(p, () => /21\s*sesiones/.test(document.querySelector("#puerta-rutina").innerText) && /Hoy toca/.test(document.querySelector("#vivo-rutina").textContent)));
      await p.click("#vivo-diamante button"); prueba("La segunda base sugiere el mismo correo", await listo(p, () => SDKP.pista && SDKP.pista.login_hint === "prueba@ejemplo.com"));
      prueba("Cabe en el celular", await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth) && await p.evaluate(() => [...document.querySelectorAll("a, button")].filter(x => { const r = x.getBoundingClientRect(); return r.width && !x.closest("dialog, .saltar") && r.height < 43; }).length) === 0, await p.evaluate(() => [...document.querySelectorAll("a, button")].filter(x => { const r = x.getBoundingClientRect(); return r.width && !x.closest("dialog, .saltar") && r.height < 43; }).map(x => x.className + " " + x.getBoundingClientRect().height)));
      const q = await abrir({}); await q.evaluate(() => { globalThis.sinVentanas = true; }); await q.click("#vivo-rutina button"); prueba("Si bloquean la ventana de Google lo explica", await listo(q, () => /bloqueó la ventana/.test(document.querySelector("#aviso").textContent)));
    },
    async sesion() {
      /* La sesion de Rutina se guarda en IndexedDB: si esta, no se cargan las ventanas de Google (en el celular retrasan el arranque). */
      const p = await abrir({ espera: () => globalThis.SDKP && SDKP.apps.length === 2 });
      prueba("Usa los mismos nombres de app que las paginas", await p.evaluate(() => SDKP.apps.map(a => a.n).sort().join()) === "[DEFAULT],diamante");
      prueba("Mirar si hay sesion no crea nada en el navegador", await p.evaluate(async () => !(await indexedDB.databases()).some(d => d.name === "firebaseLocalStorageDb")) && await p.evaluate(() => SDKP.apps.every(a => a.con)));
      await p.evaluate(k => new Promise(ok => { const r = indexedDB.open("firebaseLocalStorageDb", 1); r.onupgradeneeded = () => r.result.createObjectStore("firebaseLocalStorage", { keyPath: "fbase_key" }); r.onsuccess = () => { const t = r.result.transaction("firebaseLocalStorage", "readwrite"); t.objectStore("firebaseLocalStorage").put({ fbase_key: k, value: {} }); t.oncomplete = () => { r.result.close(); ok(); }; }; }), "firebase:authUser:AIzaSyAkWGXnn5rVfgLlDEd1EL9IhSHar93OHfw:[DEFAULT]");
      await p.reload(); await listo(p, () => globalThis.SDKP && SDKP.apps.length === 2);
      prueba("Con sesion guardada arranca sin las ventanas de Google", JSON.stringify(await p.evaluate(() => Object.fromEntries(SDKP.apps.map(a => [a.n, a.con])))) === JSON.stringify({ "[DEFAULT]": false, diamante: true }) || JSON.stringify(await p.evaluate(() => Object.fromEntries(SDKP.apps.map(a => [a.n, a.con])))) === JSON.stringify({ diamante: true, "[DEFAULT]": false }), await p.evaluate(() => SDKP.apps.map(a => [a.n, a.con])));
    },
    async estados() {
      const p = await abrir({ caidas: { "/diamante-plus/": 500 }, dentro: AMBAS });
      prueba("Pagina caida: tormenta y lluvia sobre su pieza", /Tormenta sobre Diamante\+/.test(await txt(p, "#estado")) && await p.getAttribute("#app-diamante", "data-clima") === "caido" && await p.getAttribute("html", "data-clima") === "caido");
      const q = await abrir({ simula: { abierta: "rutina-9572d" } }); prueba("Base abierta: lo grita", await listo(q, () => /Base de datos abierta/.test(document.querySelector("#estado").textContent)) && /Hay una abierta/.test(await txt(q, "#llave")));
      const r = await abrir({ simula: { githubCaido: true } }); prueba("GitHub sin cupo: no rompe nada", await listo(r, () => /no contestó/.test(document.querySelector("#lista-cambios").textContent)) && /despejado/.test(await txt(r, "#estado")));
      const t = await abrir({ dentro: AMBAS, simula: { niega: "diamante-plus" } }); prueba("Cuenta sin permiso: lo dice", await listo(t, () => /no tiene permiso/.test(document.querySelector("#puerta-diamante").textContent)) && /21/.test(await txt(t, "#puerta-rutina")));
      const u = await abrir({ simula: { publicacion: "failure" } }); prueba("Publicacion fallida: nublado", await listo(u, () => /falló/.test(document.querySelector("#detalle").textContent)));
      const w = await abrir({ local: { "rutina-v1": semilla("2026-12-21") } }); prueba("Sin sesion usa lo guardado en el equipo", await listo(w, () => /Hoy toca Torso A/.test(document.querySelector("#vivo-rutina").textContent)));
      await w.context().setOffline(true); prueba("Al perder internet: neblina", await listo(w, () => /Sin internet/.test(document.querySelector("#estado").textContent)));
      await w.context().setOffline(false); prueba("Y al volver, despejado", await listo(w, () => /despejado/.test(document.querySelector("#estado").textContent)));
    },
    async visor() {
      const p = await abrir({ dentro: AMBAS, espera: DATOS }); await p.click('#puerta-rutina [data-que="sesiones"]'); await p.waitForSelector("#visor tbody tr");
      prueba("Abre las sesiones, la mas nueva primero", /21 filas/.test(await txt(p, ".barra-tabla")) && /2026-12-21_PA/.test(await txt(p, "#visor tbody tr")), await txt(p, "#visor tbody tr"));
      prueba("Dice donde esta sin mostrar tu codigo de cuenta", /usuarios \/ tu cuenta \/ registros/.test(await txt(p, "#visor-datos")) && !/u1/.test(await txt(p, "#visor-datos")));
      await p.click("#visor tbody tr"); await p.click('#visor .ficha .nido'); prueba("Se entra en lo anidado", await p.locator("#visor-camino li").count() === 3, await txt(p, "#visor-camino"));
      await p.keyboard.press("Escape"); prueba("Escape sube un nivel", await p.locator("#visor-camino li").count() === 2 && await p.locator("#visor").evaluate(x => x.open));
      await p.click("#visor-camino button"); await p.fill('.barra-tabla input', "pb"); prueba("El filtro no pierde el teclado", /4 filas de 21|\d filas de 21/.test(await txt(p, ".barra-tabla")) && await p.evaluate(() => document.activeElement.type) === "search", await txt(p, ".barra-tabla"));
      await p.click('#visor-cajones button:has-text("Peso")'); await p.waitForSelector('#visor th button[data-k="valor"]'); await p.click('#visor th button[data-k="valor"]');
      const col = await p.$$eval("#visor tbody td:nth-child(2)", l => l.map(x => +x.textContent)); prueba("Ordena por numero al tocar la columna", col.length > 5 && col.every((x, i) => !i || col[i - 1] >= x), col);
      await p.click('#visor-cajones button:has-text("Fotos")'); await p.waitForSelector("#visor tbody tr"); prueba("Las fotos se listan sin bajarlas", p.s.pedidos.filter(x => /fotos/.test(x) && /^GET/.test(x)).every(x => /mask/.test(x)) && await p.locator("#visor img.foto").count() === 0);
      await p.click("#visor tbody tr"); prueba("La foto se baja al tocarla", await p.waitForSelector("#visor img.foto", { timeout: 4000 }).then(() => true, () => false));
      await p.click('#visor-bases button:has-text("Diamante+")'); await p.waitForSelector("#visor tbody tr"); await p.click("#visor tbody tr"); prueba("Una partida abre su detalle", await listo(p, () => /rondas_detalle/.test(document.querySelector("#visor-cuerpo").textContent)));
      await p.click('#visor-cajones button:has-text("Estadísticas")'); prueba("Junta los documentos partidos", await listo(p, () => /comparacion/.test(document.querySelector("#visor-cuerpo").textContent)));
      await p.click('#visor-acciones button:has-text("JSON")'); prueba("Se ve como JSON", /"comparacion"/.test(await txt(p, "#visor pre"))); await p.click('#visor-acciones button:has-text("Copiar")'); prueba("Copiar copia el JSON", await listo(p, () => /Copiado/.test(document.querySelector("#aviso").textContent)) && /"rr"/.test(await p.evaluate(() => navigator.clipboard.readText())));
      await p.click('#visor-cajones button:has-text("Clips")'); prueba("Vacio: lo explica", await listo(p, () => document.querySelector("#visor .ficha, #visor .hueco")));
      await p.click(".cuenta .enlace"); prueba("Cerrar sesion borra lo que se veia, tambien en el tablero", await listo(p, () => /Entra con Google/.test(document.querySelector("#visor-cuerpo").textContent) && !/Diamante 2|10\s*partidas/.test(document.querySelector("#tablero").innerText) && !/Raspberry/.test(document.querySelector("#revisiones").textContent)));
      await p.click("#visor [data-cerrar]"); prueba("Al cerrar vuelve la direccion limpia", await listo(p, () => !document.querySelector("dialog[open]") && !location.hash));
      const q = await abrir({ dentro: AMBAS, ancho: 390, ancla: "#datos/diamante/rango" }); prueba("Un enlace directo abre su cajon", await listo(q, () => /partidas_total/.test(document.querySelector("#visor-cuerpo").textContent)) && await q.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await q.goBack(); prueba("El boton atras cierra la ventana", await listo(q, () => !document.querySelector("dialog[open]")));
    },
    async ventanas() {
      const p = await abrir({}); await p.keyboard.press("Control+k"); await p.keyboard.type("reglas"); const r = await p.locator("#buscar-lista li").allInnerTexts();
      prueba("Buscar reglas da las dos consolas primero", r.length >= 2 && /Firebase, Mi rutina/.test(r[0]) && /Firebase, Diamante\+/.test(r[1]), r);
      await p.fill("#buscar-texto", "zzz"); prueba("Sin resultados lo dice", await p.isVisible("#buscar-nada")); await p.fill("#buscar-texto", "peso"); await p.keyboard.press("Enter");
      prueba("Enter abre el visor", await listo(p, () => document.querySelector("#visor").open && /Entra con Google/.test(document.querySelector("#visor-cuerpo").textContent))); await p.keyboard.press("Escape"); await listo(p, () => !document.querySelector("dialog[open]"));
      await p.click('#app-chuta button:has-text("Cómo se ve")'); prueba("La vista previa carga la pagina real", await p.frameLocator("#vista-marco iframe").locator("h1").innerText() === "Chuta, Mi PC!");
      const ancho = () => p.evaluate(() => document.querySelector("#vista-marco iframe").clientWidth), a = await ancho(); await p.click('#vista-tamanos button:has-text("Celular")'); const b = await ancho(); prueba("Cambia entre PC y celular", a === 1440 && b === 390, [a, b]);
      await p.click("#vista [data-cerrar]"); prueba("Al cerrar deja de cargarla", await listo(p, () => !document.querySelector("#vista-marco iframe")));
      await p.click("#otros .agrega"); await p.fill("#agregar-nombre", "<b>Mi NAS</b>"); await p.fill("#agregar-url", "javascript:alert(1)"); await p.click('#agregar button[type="submit"]'); prueba("No acepta un enlace peligroso", await p.isVisible("#agregar-error"));
      await p.fill("#agregar-url", "nas.local:5001"); await p.click('#agregar button[type="submit"]'); prueba("Agrega un acceso propio, solo en el equipo", await p.getAttribute("#propios a", "href") === "https://nas.local:5001/" && /<b>Mi NAS<\/b>/.test(await txt(p, "#propios")));
      await listo(p, () => !location.hash); await p.reload(); prueba("Y sigue ahi al recargar", await p.waitForSelector("#propios a").then(() => true)); await p.click("#propios .quitar"); await p.click("#agregar-quitar"); prueba("Se puede quitar", await p.locator("#propios a").count() === 0);
    },
    async sinInternet() {
      const p = await abrir({ sw: true }); await p.evaluate(async () => { await navigator.serviceWorker.ready; const c = await caches.open("diamante-201"); await c.put("/x", new Response("x")); }); await listo(p, () => navigator.serviceWorker.controller); p.srv.cerrar(); p.s.sinRed = true; await p.context().setOffline(true);
      await p.reload().catch(() => 0); prueba("Abre sin internet", await listo(p, () => /Sin internet/.test(document.querySelector("#estado").textContent) && document.querySelectorAll(".pieza").length > 8));
      prueba("Y no toca las copias de las otras apps", await p.evaluate(async () => (await caches.keys()).includes("diamante-201")));
    }
  };
  /* Los grupos no dependen entre si: van a la vez, de tres en tres. */
  const cola = Object.keys(grupos).filter(n => !solo || n === solo), uno = async () => { for (let n; n = cola.shift();) await grupos[n]().catch(e => prueba(`${n}: no termino`, false, e.message.slice(0, 400))); };
  await Promise.all([uno(), uno(), uno()]); prueba("Sin errores en la consola", !errores.length, errores.slice(0, 6)); await nav.close();
}

(async () => { const solo = process.argv[2]; if (!solo || solo === "calculos") calculos(); if (solo !== "calculos") await pantalla(solo); cierre("Panel"); process.exit(); })();
