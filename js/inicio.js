"use strict";
/* Arranque: pantalla de inicio, primera vista, nube y app instalable. */
window.addEventListener("online", pintarCuenta);
window.addEventListener("offline", pintarCuenta);
migrarBorradores();
pantallaInicio(modoSesion() ? "oculto" : "cargando");
render();
/* Si el celular recargo la pagina con una sesion abierta (por ejemplo al
   cambiar a la musica), vuelve a esa sesion, con lo anotado y en el mismo lugar. */
(function volverASesion() {
  var ab = leerJSON(CLAVE_ABIERTA, null);
  if (!ab || !ab.id || !sesion(ab.id) || !/^\d{4}-\d{2}-\d{2}$/.test(ab.fecha || "") || Date.now() - (ab.t || 0) > 12 * 3600 * 1000) { escribirJSON(CLAVE_ABIERTA, null); return; }
  abrirSesion(ab.id, ab.fecha);
  if (ab.y) panel.scrollTop = ab.y;
})();
cargarFirebase();
if ("serviceWorker" in navigator) {
  window.addEventListener("load", function () { navigator.serviceWorker.register("sw.js").catch(function () {}); });
}
