"use strict";
/* Lo que comparten las pruebas: datos inventados, un servidor local, una nube
   simulada (en vez de Firebase) y el contador de aciertos. */
const fs = require("fs"), path = require("path"), http = require("http"), vm = require("vm");
const RAIZ = path.join(__dirname, "..");

/* plan.js y datos.js sin navegador, con la fecha y los datos que se pidan. */
function motor(fecha, datos) {
  const c = { console, URLSearchParams, location: { search: "?fecha=" + fecha }, document: {}, aviso() {},
    localStorage: { getItem: k => (k === "rutina-v1" && datos ? JSON.stringify(datos) : null), setItem() {}, removeItem() {} } };
  c.window = c; vm.createContext(c);
  for (const f of ["plan.js", "datos.js"]) vm.runInContext(fs.readFileSync(path.join(RAIZ, "js", f), "utf8"), c, { filename: f });
  return x => vm.runInContext(x, c);
}
const sumar = (s, n) => { const [a, m, d] = s.split("-").map(Number), f = new Date(a, m - 1, d + n), p = x => String(x).padStart(2, "0"); return `${f.getFullYear()}-${p(f.getMonth() + 1)}-${p(f.getDate())}`; };

/* Cuatro semanas de registros inventados, hasta la fecha que se pida. */
function semilla(hasta) {
  const PLAN = motor(hasta)("PLAN"), ses = Object.fromEntries(PLAN.sesiones.map(s => [s.id, s])), veces = {};
  const dias = [["2026-11-23", "PA"], ["2026-11-24", "TA"], ["2026-11-26", "HA"], ["2026-11-27", "PB"], ["2026-11-28", "TB"], ["2026-11-30", "PA"], ["2026-12-01", "TA"], ["2026-12-03", "PB"], ["2026-12-05", "TB"],
    ["2026-12-07", "PA"], ["2026-12-08", "TA"], ["2026-12-09", "HA"], ["2026-12-10", "PB"], ["2026-12-12", "TB"], ["2026-12-14", "PA"], ["2026-12-15", "TA"], ["2026-12-16", "HA"], ["2026-12-17", "PB"], ["2026-12-18", "TB"], ["2026-12-19", "HB"], ["2026-12-21", "PA"]];
  const registros = dias.filter(d => d[0] <= hasta).map(([fecha, sesion]) => {
    const ej = {};
    ses[sesion].ej.filter(e => !e.opc).forEach((e, i) => {
      const n = veces[e.id] = (veces[e.id] || 0) + 1, kg = e.pc ? null : 20 + i * 5 + Math.floor((n - 1) / 2) * (e.inc || 2.5);
      ej[e.id] = Array.from({ length: e.s }, (_, k) => ({ kg, reps: Math.max(e.r[0], Math.min(e.r[1], e.r[0] + 1 + (n % 2) * 2 - k)) }));
    });
    return { fecha, sesion, ej, nota: "" };
  });
  const serie = (ini, cada, val, paso) => { const r = []; for (let f = ini, v = val; f <= hasta; f = sumar(f, cada), v -= paso) r.push([f, Math.round(v * 10) / 10]); return r; };
  const diario = {}; let x = 7; const azar = () => (x = (x * 16807) % 2147483647) / 2147483647;
  for (let f = "2026-11-23"; f <= hasta; f = sumar(f, 1)) diario[f] = { creatina: azar() > .15, proteina: azar() > .3, sinjugo: azar() > .3, cafe: azar() > .5, pantalla: azar() > .5, agua: azar() > .1, sueno: 4 + Math.floor(azar() * 5) };
  return { version: 1, registros, borradores: {}, pesos: serie("2026-11-23", 2, 80, .15).map(([fecha, kg]) => ({ fecha, kg })), cinturas: serie("2026-11-23", 7, 90, .5).map(([fecha, cm]) => ({ fecha, cm })),
    medidas: [{ fecha: "2026-11-28", peso: 80, cintura: 90, cuello: 38, pecho: 100, brazoCon: 36, muslo: 56, pantorrilla: 36, muneca: 17, tobillo: 22, estatura: 175 }],
    diario, semanal: {}, metas: {}, ajustes: { ultimoRespaldo: hasta }, pendientes: [] };
}

const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json" };
function servidor() {
  const s = http.createServer((q, r) => {
    const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, "http://x").pathname).replace(/\/$/, "/index.html"));
    if (!f.startsWith(RAIZ) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { "Content-Type": TIPOS[path.extname(f)] || "application/octet-stream", "Cache-Control": "no-store" }); fs.createReadStream(f).pipe(r);
  });
  return new Promise(ok => s.listen(0, "127.0.0.1", () => ok({ url: `http://127.0.0.1:${s.address().port}/index.html`, cerrar: () => s.close() })));
}

/* Firebase de mentira. Guarda los documentos en localStorage ("nube"), asi
   sobreviven a una recarga. nubeModo = "rechaza" hace fallar las escrituras. */
const NUBE = {
  app: "export const initializeApp = c => ({ c });",
  auth: `const N = globalThis.NB = globalThis.NB || {}; const u = () => JSON.parse(localStorage.getItem("nubeUsuario") || "null");
    export const indexedDBLocalPersistence = 1, browserLocalPersistence = 2, browserPopupRedirectResolver = 3;
    export const initializeAuth = () => ({}), getAuth = () => ({}), getRedirectResult = async () => null, signInWithRedirect = async () => null;
    export class GoogleAuthProvider {}
    export const onAuthStateChanged = (a, cb) => { N.cb = cb; setTimeout(() => cb(u()), 20); };
    export const signInWithPopup = async () => { localStorage.setItem("nubeUsuario", JSON.stringify({ uid: "u1", email: "prueba@ejemplo.com" })); N.cb(u()); };
    export const signOut = async () => { localStorage.removeItem("nubeUsuario"); N.cb(null); };`,
  firestore: `const N = globalThis.NB = globalThis.NB || {}; N.oyen = []; N.pidio = []; const BORRA = { borra: 1 };
    const leer = () => JSON.parse(localStorage.getItem("nube") || "{}"), poner = d => localStorage.setItem("nube", JSON.stringify(d));
    const esBorra = v => v && v.borra === 1, mapa = v => v && typeof v === "object" && !Array.isArray(v);
    const unir = (a, b) => { const r = { ...a }; for (const k in b) { if (esBorra(b[k])) delete r[k]; else r[k] = mapa(b[k]) && mapa(r[k]) ? unir(r[k], b[k]) : mapa(b[k]) ? unir({}, b[k]) : b[k]; } return r; };
    const foto = r => { const d = leer(); if (r.col) { const docs = Object.keys(d).filter(k => k.startsWith(r.p + "/")).map(k => ({ id: k.slice(r.p.length + 1), ref: { p: k }, data: () => d[k] })); return { docs, empty: !docs.length, metadata: { fromCache: false } }; } return { exists: () => r.p in d, data: () => d[r.p], metadata: { fromCache: false } }; };
    const avisar = () => N.oyen.forEach(o => o.cb(foto(o.r)));
    const escribir = async f => { await new Promise(ok => setTimeout(ok, 15)); if (globalThis.nubeModo === "rechaza") throw Object.assign(new Error("no"), { code: "permission-denied" }); const d = leer(); f(d); poner(d); avisar(); };
    export const initializeFirestore = () => ({}), getFirestore = () => ({}), persistentLocalCache = () => 0, persistentMultipleTabManager = () => 0, deleteField = () => BORRA;
    export const doc = (db, ...p) => ({ p: p.join("/") }), collection = (db, ...p) => ({ p: p.join("/"), col: true });
    export const getDocs = async r => { N.pidio.push(r.p); return foto(r); }, getDoc = async r => foto(r);
    export const setDoc = (r, v, o) => escribir(d => { d[r.p] = o && o.merge ? unir(d[r.p] || {}, v) : v; }), deleteDoc = r => escribir(d => { delete d[r.p]; });
    export const onSnapshot = (r, cb) => { N.pidio.push(r.p); const o = { r, cb }; N.oyen.push(o); setTimeout(() => cb(foto(r)), 15); return () => { N.oyen = N.oyen.filter(x => x !== o); }; };
    export const writeBatch = () => { const c = []; return { set: (r, v, o) => c.push(d => { d[r.p] = o && o.merge ? unir(d[r.p] || {}, v) : v; }), delete: r => c.push(d => { delete d[r.p]; }), commit: () => escribir(d => c.forEach(f => f(d))) }; };`
};

let bien = 0; const mal = [];
function prueba(nombre, ok, detalle) { if (ok) bien++; else { mal.push(nombre); console.log("  FALLA  " + nombre + (detalle === undefined ? "" : "\n         " + (typeof detalle === "string" ? detalle : JSON.stringify(detalle)))); } }
function cierre(titulo) { console.log(`${titulo}: ${bien} bien, ${mal.length} mal`); process.exitCode = mal.length ? 1 : 0; }

module.exports = { RAIZ, motor, semilla, sumar, servidor, NUBE, prueba, cierre };
