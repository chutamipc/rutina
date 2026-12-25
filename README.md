# rutina

Página personal de entrenamiento, dieta y progreso (celular y PC): https://chutamipc.github.io/rutina/

Sin frameworks ni build: se publica tal cual con GitHub Pages desde `main`. Se puede instalar como app (PWA) y funciona sin internet.

## Archivos

| Archivo | Qué tiene |
|---|---|
| `index.html` | Estructura, íconos (Lucide, licencia ISC) y pantalla de inicio de sesión |
| `css/estilos.css` | Diseño para celular y PC. Un color por tipo de día: pierna rojo, torso azul, hombros y brazos dorado. Verde solo para lo hecho |
| `js/plan.js` | El plan: fases, calorías, ejercicios, músculos y comidas. Es lo que más se cambia |
| `js/datos.js` | Utilidades, fechas, almacenamiento, qué toca hoy, fórmulas y avisos. No dibuja nada |
| `js/graficas.js` | Gráficas de línea y de barras, mini líneas, rayas por serie y el disco del inicio |
| `js/vistas.js` | Piezas comunes, navegación, Rutina, Dieta, Guía y Cuenta |
| `js/hoy.js` | Hoy: el tablero |
| `js/progreso.js` | Progreso: Cuerpo, Fuerza, Series y Constancia |
| `js/sesion.js` | La sesión en el gym: series, borrador, récords y reloj de descanso |
| `js/nube.js` | Firebase: inicio de sesión con Google y sincronización |
| `js/eventos.js` | Botones, formularios, copias de seguridad y avisos |
| `js/inicio.js` | Arranque y registro de la app instalable |
| `sw.js`, `manifest.webmanifest`, `img/` | App instalable y uso sin internet |
| `fonts/` | Archivo (Google Fonts, licencia OFL), guardada aquí para no depender de internet |
| `panel/` | "Mis nubes": otra página, con los accesos a todo lo demás. Ver [Panel](#panel) |
| `pruebas/` | Pruebas automáticas con datos inventados. La página no las usa |

## Publicar un cambio

1. Subir la versión en dos sitios: `VERSION` en `sw.js` y `?v=` en `index.html`. Así los celulares toman la nueva sin mezclar archivos.
2. Correr las pruebas: `node pruebas/calculos.js` (solo Node) y `node pruebas/pantalla.js` (necesita Playwright).
3. No cambiar los `id` de los ejercicios: con ellos se guarda el historial. Los que salen del plan pasan a `PLAN.retirados`.
4. Cada ejercicio dice en `m` qué músculos cuenta: 1 si es directo y 0.5 si es indirecto. Con eso se calculan solas las series por músculo.

## Datos

- Con sesión iniciada, todo se guarda en Firestore bajo `usuarios/{uid}/` y se sincroniza entre equipos. Sin internet, se guarda en el equipo y se sube después.
- La sesión queda guardada en el equipo hasta que se toca "Cerrar sesión".
- Cola de cambios (`datos.pendientes`): cada cambio se guarda en el equipo y se reenvía a la nube hasta que la nube lo confirma. Así no se pierde nada si se anota algo mientras la nube carga, sin internet o con mala señal.
- Borradores: lo que se anota en una sesión se guarda en cada tecla en `localStorage` (clave `rutina-borradores`, por día y sesión), aparte de los datos, así no lo pisa la nube ni otra pestaña. Solo se borra al guardar la sesión o al tocar Descartar. `rutina-abierta` recuerda la sesión abierta para volver a ella si el celular recarga la página.
- Si la página está abierta en dos pestañas, cada una toma los cambios de la otra (evento `storage`).
- El domingo es descanso, pero si faltaste algún día de la semana queda libre para recuperar (`sugerir` en `js/datos.js`).
- Cada ejercicio del plan tiene `por`: por qué está y con ese rango, con el estudio que lo respalda. La Guía los junta en "Cada ejercicio y por qué", y `guia.fuentes` lista los estudios con su enlace a PubMed (los enlaces solo se aceptan a pubmed.ncbi.nlm.nih.gov).
- `sugerenciaPeso` (en `js/datos.js`): si la vez pasada sobraron 2 o más reps sobre el rango, calcula el peso nuevo con la mejor serie (Epley); si no, sube el salto normal al llegar al tope.
- El día cambia a las 3 am (`CORTE_DIA` en `js/datos.js`).
- Sin cuenta, los datos quedan solo en el navegador (`localStorage`, clave `rutina-v1`).
- Para probar otra fecha: agregar `?fecha=2026-12-01` a la URL.
- `datos.metas` guarda la meta de peso y las mejores marcas. Van en la cuenta y no en `plan.js`, porque el código es público: no poner aquí medidas, fotos ni nombre.
- Peso: la tendencia es el promedio de 7 días. El ajuste de calorías (`ajusteCalorias`) no cuenta la primera semana de cada bloque de definición, que baja agua.
- Las fotos solo se descargan al abrir Progreso, Cuerpo.

## Panel

`panel/` es una página aparte que junta los accesos a todas las páginas, las bases y las consolas: https://chutamipc.github.io/rutina/panel/

- El cielo es el estado: despejado si todo responde, nublado si algo pide atención, tormenta si algo está caído o una base quedó abierta. La hora es la de Cuenca.
- Los accesos se cambian en `panel/js/accesos.js`. El código es público: los accesos privados se agregan desde la página, con "Agregar acceso", y quedan solo en ese equipo.
- Las bases son de solo lectura. Se usa la sesión que ya está abierta en Rutina y en Diamante+ (mismo dominio) y la API REST de Firestore, que respeta las reglas. No hay ninguna función que escriba.
- "Cerradas con llave" se comprueba de verdad: el panel intenta leer sin sesión una ruta por cada tipo de dato (`candado` en `accesos.js`) y espera un rechazo. No prueba si otra cuenta de Google podría entrar: eso se mira en las reglas.
- "Hoy toca" sale de `js/plan.js` y `js/datos.js`, los mismos de la app. Si cambia `sugerir` o `faseDe`, revisar `panel/js/trabajador-rutina.js`.
- Sin tarjeta gráfica (escritorio remoto, máquinas virtuales) usa cielos ya pintados, `panel/img/cielo-*.webp`. Si cambian los colores de `panel/js/momentos.js`, rehacerlos con `node pruebas/panel-cielos.js`.
- Para probar: `?hora=18.2`, `?estado=bien|aviso|caido|neblina`, `?fecha=2026-12-22` y `?webgl=1` (pinta el cielo aunque el equipo sea lento).
- Al publicar un cambio del panel: subir `?v=` en `panel/index.html` y `VERSION` en `panel/sw.js`. Pruebas: `node pruebas/panel.js`.
