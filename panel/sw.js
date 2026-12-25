/* Abrir el panel sin internet y mas rapido.
   - Solo atiende los archivos de esta carpeta: las preguntas de "responde o no",
     GitHub y Firebase van siempre directo a la red.
   - index.html: primero la red; si tarda mas de 3.5 s o no hay, la copia.
   - Archivos con ?v=, fuentes e imagenes: la copia, porque cada version tiene su direccion.
   - Las caches son de todo el dominio: solo se borran las que empiezan por "panel-". */
var VERSION = "1.0", CACHE = "panel-v" + VERSION;
var CODIGO = ["css/panel.css", "js/util.js", "js/accesos.js", "js/momentos.js", "js/ciudad.js", "js/cielo.js", "js/github.js", "js/nube.js", "js/estado.js", "js/tablero.js", "js/visor.js", "js/ventanas.js", "js/inicio.js", "js/trabajador-rutina.js"];
var BASE = ["./", "manifest.webmanifest", "fonts/anek-latin.woff2", "img/icono.svg", "img/chuta.webp"].concat(CODIGO.map(function (f) { return f + "?v=" + VERSION; }));
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(BASE); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf("panel-") === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var req = e.request, url = new URL(req.url), aqui = new URL("./", self.location.href);
  if (req.method !== "GET" || url.origin !== aqui.origin || url.pathname.indexOf(aqui.pathname) !== 0) return;
  function guardar(res) { if (res.ok) { var copia = res.clone(); e.waitUntil(caches.open(CACHE).then(function (c) { return c.put(req.mode === "navigate" ? "./" : req, copia); })); } return res; }
  if (req.mode !== "navigate") { e.respondWith(caches.match(req).then(function (r) { return r || fetch(req).then(guardar); })); return; }
  var red = fetch(req).then(guardar), espera = new Promise(function (listo) { setTimeout(listo, 3500); });
  e.respondWith(Promise.race([red, espera.then(function () { return caches.match("./"); })]).then(function (r) { return r || red; }).catch(function () { return caches.match("./").then(function (r) { return r || Response.error(); }); }));
});
