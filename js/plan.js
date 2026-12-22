"use strict";
/* ==========================================================================
   PLAN - CAMBIAR AQUI
   Fechas (AAAA-MM-DD), calorias, sesiones, ejercicios y comidas.
   Ejercicio: n = nombre, s = series, r = [min, max] reps, e = esfuerzo
   (rir2, rir1, ult = 1 en reserva y la ultima serie al fallo, fallo,
   fallo+, duro), d = descanso en segundos, a = aproximaciones (barra,
   mancuerna, pm), opc = opcional, por = por que esta el ejercicio y con
   ese rango, con el estudio que lo respalda (lista completa en guia.fuentes).
   Fases: p = proteina ideal, pMin = minimo diario, comes = que dia de ejemplo
   de la dieta toca ("def" o "mant"), corta = resumen de una linea para Hoy.
   m = musculos que cuenta cada serie: 1 si es directa y 0.5 si es indirecta
   (Pelland 2025). Con eso se calculan solas las series por musculo.
   clave = ejercicio basico: con el se mide la fuerza en el tablero.
   pc = parte de tu peso corporal que mueves (dominadas 1): sirve para medir
   el avance en repeticiones aunque no uses lastre.
   ========================================================================== */
var PLAN = {
  fases: [
    { id: "s0", nombre: "Semana 0: prueba", corto: "Semana 0", desde: "2026-11-23", hasta: "2026-11-29",
      kcal: 2400, kcalTexto: "Normal", p: 140, pMin: 130, g: null, c: null, comes: "mant",
      corta: "Come normal, encuentra tus pesos y aprende a medir tus porciones.",
      nota: "Come como siempre, pero ya con proteína alta, sin jugo y máximo 1 pan. Pesa tus porciones para aprender. Entrena dejando 2-3 reps en reserva para encontrar tus pesos. Esta semana: medidas, fotos y empezar la creatina." },
    { id: "def1", nombre: "Definición, bloque 1", corto: "Definición", desde: "2026-11-30", hasta: "2026-12-20",
      kcal: 2000, p: 145, pMin: 130, g: 60, c: 220, def: true, comes: "def",
      corta: "Meta: bajar unos 0.5 kg por semana sin perder fuerza.",
      nota: "Meta: bajar unos 0.5 kg por semana. Entrena pesado: mantener tus pesos ya es ganar." },
    { id: "mant", nombre: "Mantenimiento de Navidad", corto: "Mantenimiento", desde: "2026-12-21", hasta: "2027-01-03",
      kcal: 2450, p: 140, pMin: 130, g: 65, c: 320, comes: "mant",
      corta: "Comes más, sobre todo arroz y fruta. Si la balanza sube 1 o 2\u00a0kg es agua, no grasa.",
      nota: "Comes más (sobre todo carbohidratos) y disfrutas las fiestas sin culpa. La balanza sube 1-2 kg por agua y glucógeno: es normal, no es grasa. En gente que entrena, hacer pausas así dio la misma pérdida de grasa y menos hambre (Peos 2021)." },
    { id: "def2", nombre: "Definición, bloque 2", corto: "Definición", desde: "2027-01-04", hasta: "2027-02-28",
      kcal: 2000, p: 145, pMin: 130, g: 60, c: 220, def: true, comes: "def",
      corta: "Meta: bajar unos 0.5 kg por semana. En Carnaval, 8 y 9 de febrero, comes a mantenimiento.",
      nota: "Igual que el bloque 1. En Carnaval (8 y 9 de febrero) comes a mantenimiento." },
    { id: "eval", nombre: "Evaluación", corto: "Evaluación", desde: "2027-03-01", hasta: "2099-12-31",
      kcal: 2000, p: 145, pMin: 130, g: 60, c: 220, comes: "def",
      corta: "Mide todo, toma fotos y decidimos: seguir definiendo o volumen limpio.",
      nota: "Mide todo y toma fotos. Con eso decidimos si sigues definiendo unas semanas o pasas a volumen limpio." }
  ],
  semanasDefinicion: 11,
  kcalMantenimiento: 2450,
  descargas: [
    { desde: "2026-12-28", hasta: "2027-01-03", nombre: "Fin de Año" },
    { desde: "2027-02-08", hasta: "2027-02-14", nombre: "Carnaval" }
  ],
  diasMantenimiento: [
    { fecha: "2027-02-08", nombre: "Carnaval" },
    { fecha: "2027-02-09", nombre: "Carnaval" }
  ],
  /* Feriados: Hoy avisa la vispera que confirmes si el gym abre. */
  feriados: [
    { fecha: "2026-12-25", nombre: "Navidad" },
    { fecha: "2027-01-01", nombre: "Año Nuevo" },
    { fecha: "2027-02-08", nombre: "Carnaval" },
    { fecha: "2027-02-09", nombre: "Carnaval" }
  ],

  /* Musculos que se cuentan. debil = punto debil: sale en Hoy. cal = color. */
  musculos: [
    { id: "posterior", n: "Hombro posterior", cal: "brazos", debil: true },
    { id: "pecho", n: "Pecho", cal: "torso", debil: true },
    { id: "cuadriceps", n: "Cuádriceps", cal: "pierna", debil: true },
    { id: "femoral", n: "Femoral", cal: "pierna", debil: true },
    { id: "gemelos", n: "Gemelos", cal: "pierna", debil: true },
    { id: "biceps", n: "Bíceps", cal: "brazos", debil: true },
    { id: "triceps", n: "Tríceps", cal: "brazos", debil: true },
    { id: "antebrazo", n: "Antebrazo", cal: "brazos", debil: true },
    { id: "espalda", n: "Espalda", cal: "torso" },
    { id: "lateral", n: "Hombro lateral", cal: "brazos" },
    { id: "gluteo", n: "Glúteo", cal: "pierna" },
    { id: "aductor", n: "Aductor", cal: "pierna" },
    { id: "abdomen", n: "Abdomen", cal: "torso" },
    { id: "trapecio", n: "Trapecio", cal: "torso" }
  ],

  calentamiento: {
    pierna: "5 min de caminadora (caminando) o bici suave. Luego 10 balanceos de pierna por lado, 5 sentadillas profundas sin peso con pausa abajo y 10 puentes de glúteo. Después, las aproximaciones del primer ejercicio.",
    torso: "5 min suaves de caminadora o bici. Luego 15 face pull muy livianos, 10 círculos grandes de hombro y 15 rotaciones externas con polea liviana por brazo. Después, las aproximaciones del primer ejercicio.",
    brazos: "Lo mismo que el día de torso y, antes del primer ejercicio de brazo, 1 serie de 20 de curl y 1 de jalón de tríceps en polea, muy livianas, para calentar los codos."
  },

  sesiones: [
    { id: "PA", nombre: "Pierna A", corto: "Pierna A", foco: "Cuádriceps y femoral", dia: 0, min: 75, cal: "pierna", ej: [
      { id: "sentadilla", n: "Sentadilla con barra (barra alta)", s: 3, r: [5, 8], e: "rir1", d: 210, m: { cuadriceps: 1, gluteo: 1, aductor: 0.5 }, clave: true, a: "barra",
        tip: "En la jaula, con las barras de seguridad un poco debajo de tu punto más bajo. Tu profundidad de siempre: baja controlado en 2-3 s con la espalda neutra y sube fuerte. Si una rep sale lenta o la técnica se rompe, esa es la última.",
        alt: "Sentadilla hack 3 × 6-8.",
        por: "Base para cuádriceps, glúteo y aductor. Ya la haces por debajo del paralelo, que es como más crecen glúteo y aductor (Kubo 2019), así que ahí no cambias nada. Queda 1 rep en reserva porque entrenas sin compañero: a 1-2 reps del fallo se crece casi igual (Refalo 2024)." },
      { id: "femoral-sentado", n: "Femoral sentado (máquina)", s: 3, r: [6, 10], e: "fallo", d: 120, m: { femoral: 1 },
        tip: "Cadera bien atrás y torso un poco inclinado adelante: así el femoral se estira más. Sube fuerte y baja en 3 s.",
        alt: "Curl femoral de pie en polea baja con tobillera, una pierna a la vez.",
        por: "Sentado, el femoral trabaja más estirado y creció +14 % frente a +9 % del femoral acostado (Maeo 2021). Por eso es de las máquinas que se quedan: hay una razón medida. 6-10 porque en un ejercicio de un solo músculo cada salto de peso es más grande que en uno compuesto." },
      { id: "femoral-sentado-una", n: "Femoral sentado a una pierna (máquina)", s: 2, r: [8, 12], e: "fallo", d: 60, m: { femoral: 1 },
        tip: "La misma máquina, una pierna a la vez y con menos de la mitad del peso. Cadera bien atrás. Mientras trabaja una pierna, descansa la otra. Anota las reps del lado más débil.",
        alt: "2 series más con las dos piernas.",
        por: "Reemplaza al femoral acostado: esa máquina te duele por el cojín y no debía estar aquí. Mantiene el femoral en 9 series por semana, en la máquina donde más creció (Maeo 2021). Son 5 series de femoral ese día, lejos de las 11 por sesión a partir de las que sumar más ya casi no se nota (Remmert 2026)." },
      { id: "extension-cuadriceps", n: "Extensión de cuádriceps", s: 3, r: [6, 10], e: "fallo+", d: 120, m: { cuadriceps: 1 },
        x: "Opcional, solo en la última serie: al llegar al fallo, sigue con 4-6 medias repeticiones en la parte de abajo (rodilla doblada).",
        tip: "Pausa de 1 s arriba y baja en 3 s.",
        por: "La sentadilla casi no hace crecer el recto femoral (Kubo 2019); la extensión sí, en todo el músculo (Zabaleta-Korta 2021). Las medias repeticiones de abajo son un extra: rindieron igual que la repetición completa, no más, en gente entrenada (Wolf 2025) y en un estudio con 297 personas (Gschneidner 2025)." },
      { id: "aductores", n: "Aductores (máquina)", s: 2, r: [8, 12], e: "fallo", d: 90, m: { aductor: 1 },
        tip: "Abre hasta sentir estiramiento y cierra apretando 1 s.",
        por: "El aductor da grosor al muslo por dentro y la sentadilla lo trabaja solo en parte. Va con 8-12 por prudencia: con mucho peso y la ingle estirada es fácil lastimarse. Esto es criterio práctico, no hay un estudio que compare rangos aquí." },
      { id: "gemelos-pie", n: "Gemelos de pie (máquina)", s: 3, r: [6, 10], e: "fallo+", d: 90, m: { gemelos: 1 },
        x: "Opcional, solo en la última serie: al llegar al fallo, sigue con medias repeticiones abajo (talón bajo) hasta no poder.",
        tip: "Abajo, pausa de 2 s con el talón lo más bajo posible. Sube completo y explosivo, rodillas casi rectas.",
        por: "Punto débil: 4 días por semana y 12 series en total, para mantener el volumen con tu máximo de 3 series por ejercicio. El gemelo creció más trabajando en la parte estirada (Kassiano 2023), por eso la pausa abajo. No hay evidencia de que el gemelo necesite muchas reps: en general, cargas altas o bajas hacen crecer igual si llegas al fallo (Schoenfeld 2017)." },
      { id: "crunch-polea", n: "Crunch en polea (de rodillas)", s: 3, r: [8, 12], e: "fallo", d: 90, m: { abdomen: 1 },
        tip: "Cuerda junto a la cabeza. Enrolla la columna llevando las costillas hacia la cadera; no jales con los brazos ni bajes la cadera.",
        por: "Abdomen con carga, para que se marque más al bajar la grasa. 8-12 porque con mucho peso se termina jalando con los brazos y la cadera." }
    ]},
    { id: "TA", nombre: "Torso A", corto: "Torso A", foco: "Pecho alto y remos", dia: 1, min: 85, cal: "torso", ej: [
      { id: "press-inclinado-mancuernas", n: "Press inclinado con mancuernas (banco a 30°)", s: 3, r: [6, 8], e: "ult", d: 180, m: { pecho: 1, triceps: 0.5 }, clave: true, a: "mancuerna", kgL: "kg c/u",
        tip: "Omóplatos juntos y abajo, codos a 45-60° del cuerpo, baja hasta sentir el pecho estirado. Las mancuernas se pueden soltar: al fallo, llévalas al pecho y gira a un lado. Para ahorrar tiempo puedes alternarlo con el remo (press, 90 s, remo, 90 s).",
        alt: "Press inclinado en máquina o en Smith.",
        por: "El press inclinado hizo crecer más el pecho alto que el plano (Chaves 2020), y el pecho alto es el que da el pecho lleno que se busca en Classic. 6-8 reps, como pediste. Solo la última serie al fallo: en entrenados, llegar al fallo cansó más y casi no dio más músculo (Refalo 2024), y así cuidas el hombro." },
      { id: "remo-barra-t", n: "Remo en barra T (remo en punta)", s: 3, r: [6, 8], e: "ult", d: 180, m: { espalda: 1, biceps: 0.5, posterior: 0.5 }, clave: true,
        tip: "Pecho arriba y espalda neutra. Jala con los codos hacia la cadera, aprieta 1 s y baja estirando la espalda. Straps permitidos.",
        alt: "Remo con barra.",
        por: "Remo pesado con peso libre para el grosor de la espalda. Tu espalda es lo único que te crece fácil, así que se queda con unas 11 series por semana y el resto va a tus puntos débiles: más series dan más músculo, pero cada una suma menos que la anterior (Pelland 2025)." },
      { id: "press-plano-mancuernas", n: "Press plano con mancuernas", s: 3, r: [6, 8], e: "ult", d: 150, m: { pecho: 1, triceps: 0.5 }, kgL: "kg c/u",
        tip: "Banco plano, omóplatos juntos y abajo, codos a 45-60° del cuerpo. Baja hasta sentir el pecho estirado, sin rebotar, y empuja. Al fallo, lleva las mancuernas al pecho y gíralas a un lado para soltarlas.",
        alt: "Press de pecho en máquina.",
        por: "Subió de 2 a 3 series: tu pecho está atrasado y es el músculo que mejor te respondió al volumen. Con esto llega a 12 series por semana, el inicio del rango de 12-20 que propone una revisión en entrenados (Tsartsapakis 2026). Va con mancuernas porque pesos libres y máquinas hacen crecer igual (Haugen 2023) y prefieres pesos libres." },
      { id: "jalon-pecho", n: "Jalón al pecho (agarre medio)", s: 2, r: [6, 8], e: "ult", d: 150, m: { espalda: 1, biceps: 0.5 },
        tip: "Pecho hacia la barra; lleva los codos hacia abajo y atrás. Arriba, estira completo.",
        por: "Dorsal ancho para la forma en V. Completa las dominadas mientras te salen pocas, y arriba trabaja el dorsal estirado." },
      { id: "laterales-mancuerna", n: "Elevaciones laterales con mancuernas", s: 3, r: [8, 12], e: "fallo+", d: 120, m: { lateral: 1 }, kgL: "kg c/u",
        x: "Biserie (tu estilo), solo en la última serie: al terminarla, toma mancuernas de la mitad del peso y sigue hasta el fallo.",
        tip: "Torso un poco inclinado adelante. Sube llevando el codo, no la mano, hasta la altura del hombro y baja en 2-3 s.",
        por: "El hombro lateral da la forma en V, clave en Classic. Van con 8-12 y no con 6 porque con mancuernas pesadas el trapecio y el balanceo hacen el trabajo, y pasar de 8 a 10 kg es subir 25 % de golpe. La biserie de la última serie hace crecer igual en menos tiempo (Sødal 2023)." },
      { id: "posterior-polea", n: "Deltoide posterior: cruce en polea alta", s: 3, r: [10, 15], e: "fallo", d: 90, m: { posterior: 1 },
        tip: "Poleas a la altura de los hombros, cables cruzados. Brazos casi rectos: abre hacia los lados como abriendo una puerta corrediza, sin juntar los omóplatos. Peso liviano; si sientes la espalda, baja el peso.",
        por: "Hombro posterior: es lo que más le falta a tu hombro. Músculo pequeño y con poco peso: con más reps es más fácil sentirlo, y cargas livianas cerca del fallo hacen crecer igual en entrenados (Schoenfeld 2015)." },
      { id: "gemelos-sentado", n: "Gemelos sentado (máquina)", s: 3, r: [6, 10], e: "fallo+", d: 90, m: { gemelos: 1 },
        x: "Opcional, solo en la última serie: al llegar al fallo, sigue con medias repeticiones abajo hasta no poder.",
        tip: "Pausa de 2 s abajo bien estirado y sube completo.",
        por: "Nuevo en este día: antes los gemelos tenían 4 series por ejercicio. Como pediste máximo 3, se reparten en un día más y siguen siendo 12 series por semana: más volumen da más crecimiento (Pelland 2025). Sentado trabaja el sóleo, que da grosor a la pantorrilla." }
    ]},
    { id: "HA", nombre: "Hombros y brazos A", corto: "Brazos A", foco: "Hombro, posterior, brazos y antebrazo", dia: 2, min: 75, cal: "brazos", saltable: true, ej: [
      { id: "press-hombro-mancuernas", n: "Press de hombro sentado con mancuernas", s: 3, r: [6, 8], e: "ult", d: 180, m: { lateral: 0.5, triceps: 0.5 }, clave: true, a: "mancuerna", kgL: "kg c/u",
        tip: "Banco casi vertical (75-80°). Codos un poco adelante del cuerpo; baja hasta la altura de la barbilla y empuja sin chocar las mancuernas.",
        alt: "Es nuevo para ti: pruébalo 4 semanas. Si no lo sientes o te molesta el hombro, cámbialo por 2 series más de laterales.",
        por: "Hombro frontal y lateral con peso libre. Solo la última serie al fallo para cuidar tu hombro: a 1 rep del fallo crece casi igual (Refalo 2024)." },
      { id: "laterales-mancuerna", n: "Elevaciones laterales con mancuernas", s: 3, r: [8, 12], e: "fallo+", d: 120, m: { lateral: 1 }, kgL: "kg c/u",
        x: "Biserie (tu estilo), solo en la última serie: al terminarla, toma mancuernas de la mitad del peso y sigue hasta el fallo.",
        tip: "Torso un poco inclinado adelante. Sube llevando el codo hasta la altura del hombro y baja en 2-3 s.",
        por: "Igual que en el Torso A: 8-12 porque con mancuernas pesadas se pierde la técnica. Mancuerna o polea hacen crecer igual (Larsen 2025)." },
      { id: "pajaros-banco", n: "Pájaros con el pecho apoyado (banco inclinado)", s: 2, r: [10, 15], e: "fallo", d: 90, m: { posterior: 1 }, kgL: "kg c/u",
        tip: "Pecho apoyado en un banco a 30-45° y pulgares hacia abajo. Abre los brazos hacia los lados, casi rectos, sin juntar los omóplatos.",
        por: "Con el pecho apoyado no hay impulso y el trabajo queda en el posterior, que con la máquina no sentías. Bajó de 3 a 2 series para acortar el día; el posterior sigue con unas 12 series por semana, contando a medias los remos." },
      { id: "curl-mancuernas", n: "Curl con mancuernas de pie", s: 3, r: [6, 10], e: "fallo", d: 120, m: { biceps: 1 }, kgL: "kg c/u",
        tip: "Codos quietos a los lados. Gira la palma hacia arriba al subir y baja en 3 s. Puedes alternarlo con el ejercicio siguiente.",
        por: "Es lo que ya hacías y te funcionaba (6-10 reps), ahora con 3 series. Llega hasta 10 porque con mancuernas livianas el salto de peso es grande: de 12 a 14 kg es subir 17 %." },
      { id: "triceps-cabeza-polea", n: "Extensión de tríceps sobre la cabeza en polea (cuerda)", s: 3, r: [8, 12], e: "fallo", d: 120, m: { triceps: 1 },
        tip: "De espaldas a la polea, codos apuntando al frente y quietos. Estira completo atrás y extiende sin bloquear de golpe. Empieza liviano.",
        alt: "Si molesta el codo: jalón de tríceps con cuerda.",
        por: "Con el brazo arriba, el tríceps entero creció 1.4 veces más que con el brazo abajo, y con menos peso (Maeo 2023). Va con 8-12 y no con 6 por tus molestias de codo: de los ejercicios de tríceps que quedan, es el que más lo carga." },
      { id: "martillo-mancuernas", n: "Curl martillo con mancuernas", s: 2, r: [6, 10], e: "fallo", d: 90, m: { biceps: 1, antebrazo: 0.5 }, kgL: "kg c/u",
        tip: "Palmas mirándose. Sube sin balancear.",
        por: "Bíceps y braquiorradial (la parte de arriba del antebrazo), dos de tus puntos débiles en un solo ejercicio." },
      { id: "curl-invertido-polea", n: "Antebrazo: curl invertido en polea (barra recta)", s: 2, r: [8, 12], e: "fallo", d: 90, m: { antebrazo: 1 },
        tip: "Palmas hacia abajo y codos quietos. Sube controlado. Alterna con el siguiente.",
        por: "Antebrazo por arriba, como lo hacías con la barra Z al revés pero sin la barra Z, que te molestaba. 8-12 para cuidar la muñeca." },
      { id: "curl-muneca", n: "Antebrazo: curl de muñeca con mancuerna", s: 2, r: [10, 15], e: "fallo", d: 60, m: { antebrazo: 1 }, kgL: "kg c/u",
        tip: "Antebrazo apoyado en el banco y palma arriba. Deja rodar la mancuerna hasta los dedos y sube enrollando la muñeca.",
        por: "Flexores del antebrazo, el grosor por dentro. 10-15 porque el recorrido es corto y con mucho peso se carga la muñeca; cargas livianas al fallo crecen igual (Schoenfeld 2017)." }
    ]},
    { id: "PB", nombre: "Pierna B", corto: "Pierna B", foco: "Peso muerto y cadena posterior", dia: 3, min: 85, cal: "pierna", ej: [
      { id: "peso-muerto", n: "Peso muerto convencional", s: 2, r: [4, 6], e: "rir2", d: 240, m: { gluteo: 1, femoral: 0.5, espalda: 0.5, trapecio: 0.5 }, clave: true, a: "pm", inc: 5,
        tip: "Barra sobre el medio del pie, espalda neutra, pecho arriba. Empuja el piso con las piernas; cadera y hombros suben juntos. Cada rep desde el piso, sin rebotar. Straps solo en las series de trabajo (el agarre se entrena aparte).",
        alt: "Peso muerto con trap bar.",
        por: "Cadena posterior completa y fuerza. Quedan 2 reps en reserva: es el ejercicio que más cansa y entrenas sin compañero, y quedarse cerca del fallo da casi lo mismo que llegar (Refalo 2023)." },
      { id: "hack", n: "Sentadilla hack (máquina)", s: 3, r: [6, 8], e: "ult", d: 180, m: { cuadriceps: 1, gluteo: 1, aductor: 0.5 }, clave: true,
        tip: "Pies a media altura de la plataforma, al ancho de los hombros. Baja profundo y controlado; sube sin bloquear las rodillas de golpe.",
        alt: "Sentadilla en Smith, o sentadilla con barra con pausa de 2 s abajo (más liviana, con barras de seguridad).",
        por: "Cuádriceps con la espalda apoyada: después del peso muerto, carga menos la zona lumbar que una sentadilla con barra (criterio práctico). Solo la última serie al fallo, porque es un compuesto pesado." },
      { id: "femoral-sentado", n: "Femoral sentado (máquina)", s: 3, r: [6, 10], e: "fallo", d: 120, m: { femoral: 1 },
        tip: "Cadera bien atrás y torso un poco inclinado adelante. Sube fuerte y baja en 3 s.",
        alt: "Curl femoral de pie en polea baja con tobillera, una pierna a la vez.",
        por: "Igual que en la Pierna A: sentado crece más que acostado (Maeo 2021). Bajó de 4 a 3 series por tu máximo de 3." },
      { id: "extension-cuadriceps", n: "Extensión de cuádriceps", s: 3, r: [6, 10], e: "fallo+", d: 120, m: { cuadriceps: 1 },
        x: "Opcional, solo en la última serie: al llegar al fallo, sigue con 4-6 medias repeticiones abajo.",
        tip: "Pausa de 1 s arriba y baja en 3 s.",
        por: "Recto femoral, que las sentadillas casi no hacen crecer (Kubo 2019, Zabaleta-Korta 2021). La hack no se estudió, pero se mueve igual que una sentadilla." },
      { id: "gemelos-sentado", n: "Gemelos sentado (máquina)", s: 3, r: [6, 10], e: "fallo+", d: 90, m: { gemelos: 1 },
        x: "Opcional, solo en la última serie: al llegar al fallo, sigue con medias repeticiones abajo hasta no poder.",
        tip: "Sentado se trabaja el sóleo, que da grosor a la pantorrilla. Pausa de 2 s abajo bien estirado y sube completo.",
        por: "Sóleo: con la rodilla doblada el gemelo se relaja y trabaja el músculo de debajo, que da grosor. Bajó de 4 a 3 series, igual que los otros días de gemelos; esas series pasaron al Torso A." },
      { id: "granjero", n: "Caminata de granjero con mancuernas", s: 3, r: [30, 40], u: "metros", kgL: "kg c/u", e: "duro", d: 120, m: { antebrazo: 1, trapecio: 1 },
        tip: "Las mancuernas más pesadas que aguantes sin straps (empieza con unos 30 kg cada una). Hombros abajo, pecho arriba y pasos cortos. Trabaja agarre, antebrazo y trapecio. Si no hay espacio, sostenlas de pie 40 s.",
        por: "Agarre, antebrazo y trapecio con peso libre y sin carga en el codo." },
      { id: "elevaciones-piernas", n: "Elevaciones de piernas colgado", s: 3, r: [8, 12], e: "fallo", d: 90, m: { abdomen: 1 }, pc: 0.35, kgL: "lastre kg",
        tip: "Sube la pelvis hacia el pecho, no solo las piernas. Sin balanceo y bajando lento. Cuando hagas 3 × 12, sostén una mancuerna liviana entre los pies.",
        por: "Abdomen bajo sin máquina, con tu peso. Con lastre se puede seguir subiendo la carga." }
    ]},
    { id: "TB", nombre: "Torso B", corto: "Torso B", foco: "Pecho alto y jalones", dia: 4, min: 80, cal: "torso",
      notaExtra: "Haz el extra solo si esta semana no vas a hacer ningún día de hombros y brazos.", ej: [
      { id: "press-inclinado-barra", n: "Press inclinado con barra (dentro de la jaula)", s: 3, r: [5, 8], e: "rir1", d: 210, m: { pecho: 1, triceps: 0.5 }, clave: true, a: "barra",
        tip: "Banco a 30° dentro de la jaula, con las barras de seguridad 2-3 cm debajo de tu pecho: si fallas, apoyas la barra ahí. Agarre un poco más ancho que los hombros; baja controlado al pecho alto, sin rebotar.",
        alt: "Press inclinado en Smith.",
        por: "Pecho alto con barra y carga alta: con cargas altas se gana más fuerza que con livianas (Lopez 2021). 1 rep en reserva por seguridad, sin compañero." },
      { id: "dominadas", n: "Dominadas", s: 3, r: [5, 8], e: "ult", d: 180, m: { espalda: 1, biceps: 0.5 }, clave: true, pc: 1, kgL: "lastre kg",
        tip: "Desde los brazos estirados hasta el pecho cerca de la barra, sin balanceo. Cuando hagas 3 × 8, agrega peso con un disco o una mancuerna entre los pies.",
        alt: "Si no salen 5 limpias: jalón al pecho pesado, 3 × 6-8.",
        por: "Dorsal con tu propio peso, el ejercicio libre clásico para la espalda ancha. Rango de 5-8 porque hoy te salen unas 5; al llegar a 3 × 8, con lastre." },
      { id: "remo-mancuerna", n: "Remo con mancuerna a una mano (apoyado en banco)", s: 2, r: [6, 8], e: "ult", d: 120, m: { espalda: 1, biceps: 0.5, posterior: 0.5 },
        tip: "Rodilla y mano en el banco, espalda plana. Jala hacia la cadera y estira bien abajo. Anota las reps del lado más débil.",
        por: "Espalda y dorsal con peso libre, un lado a la vez para que el más débil no se esconda." },
      { id: "aperturas-polea-baja", n: "Aperturas en polea, de abajo hacia arriba", s: 3, r: [8, 12], e: "fallo", d: 120, m: { pecho: 1 },
        tip: "Poleas abajo. Sube las manos en arco hasta la altura de la barbilla y aprieta; baja estirando el pecho. Trabaja el pecho alto.",
        alt: "Pec deck (máquina fly).",
        por: "Pecho alto con tensión también cuando está estirado. 8-12 para cuidar el hombro en la parte estirada, que con mucho peso se fuerza. Volvió a 3 series: el pecho está atrasado y necesita ese volumen." },
      { id: "laterales-polea", n: "Elevación lateral en polea, a un brazo", s: 3, r: [8, 12], e: "fallo", d: 90, m: { lateral: 1 },
        tip: "Polea abajo y el cable por delante del cuerpo. Sube hasta la altura del hombro con tensión constante. Anota el lado más débil.",
        por: "Polea en vez de mancuerna para variar: hacen crecer igual el hombro lateral (Larsen 2025)." },
      { id: "face-pull", n: "Face pull con cuerda", s: 3, r: [10, 15], e: "fallo", d: 90, m: { posterior: 1 },
        tip: "Polea a la altura de la frente. Jala hacia la cara abriendo la cuerda, codos altos y pulgares hacia atrás. Aprieta 1 s.",
        por: "Posterior y rotadores del hombro: ayuda a tener hombros sanos con tanto press. Con poco peso es más fácil hacerlo bien." },
      { id: "crunch-polea", n: "Crunch en polea (de rodillas)", s: 3, r: [8, 12], e: "fallo", d: 90, m: { abdomen: 1 },
        tip: "Enrolla la columna llevando las costillas hacia la cadera; no jales con los brazos.",
        por: "Pasó aquí desde el día de Brazos B, que tenía 28 series. El abdomen sigue con 9 series por semana." },
      { id: "curl-mancuernas", n: "Curl con mancuernas de pie", s: 2, r: [6, 10], e: "fallo", d: 90, m: { biceps: 1 }, kgL: "kg c/u", opc: true,
        tip: "Codos quietos, baja en 3 s. Alterna con el jalón de tríceps.",
        por: "Solo si esa semana no haces ningún día de brazos, para que no se queden sin trabajo." },
      { id: "jalon-triceps-cuerda", n: "Jalón de tríceps con cuerda", s: 2, r: [6, 10], e: "fallo", d: 90, m: { triceps: 1 }, opc: true,
        tip: "Codos pegados al cuerpo; abajo abre la cuerda y aprieta 1 s.",
        por: "Igual que el curl de arriba: solo si esa semana no haces ningún día de brazos." }
    ]},
    { id: "HB", nombre: "Hombros, brazos y gemelos B", corto: "Brazos B", foco: "Hombro, posterior, brazos, gemelos y antebrazo", dia: 5, min: 65, cal: "brazos", saltable: true,
      notaExtra: "Solo si te sobra tiempo.", ej: [
      { id: "laterales-sentado", n: "Elevaciones laterales sentado con mancuernas", s: 3, r: [8, 12], e: "fallo+", d: 120, m: { lateral: 1 }, kgL: "kg c/u",
        x: "Biserie (tu estilo), solo en la última serie: al terminarla, toma mancuernas de la mitad del peso y sigue hasta el fallo.",
        tip: "Sentado no hay impulso que valga. Sube con el codo hasta la altura del hombro y baja en 2-3 s.",
        por: "Sentado, sin impulso. Bajó de 4 a 3 series por tu máximo de 3; el hombro lateral sigue con unas 13 series por semana." },
      { id: "posterior-lado", n: "Deltoide posterior acostado de lado, a un brazo (mancuerna)", s: 2, r: [10, 15], e: "fallo", d: 60, m: { posterior: 1 },
        tip: "Acostado de lado en un banco plano, con la mancuerna en el brazo de arriba colgando por delante del pecho. Sube el brazo casi recto hasta la vertical, abriendo hacia atrás, y baja lento hasta sentir el estiramiento. Mientras trabaja un brazo, descansa el otro.",
        alt: "Cruce en polea alta, como en el Torso A.",
        por: "Cambio: antes era la máquina pec deck, pero me dijiste que con la máquina no sientes el posterior. Acostado de lado, la mancuerna lo trabaja estirado y sin impulso." },
      { id: "curl-scott", n: "Curl en banco Scott con mancuerna, a un brazo", s: 3, r: [6, 10], e: "fallo", d: 60, m: { biceps: 1 },
        tip: "Axila pegada al borde del banco. Baja casi hasta estirar, sin soltar el peso de golpe, y sube sin despegar el codo. Mientras trabaja un brazo, descansa el otro.",
        por: "El Scott carga el bíceps cuando está estirado, y entrenar esa parte hizo crecer más el bíceps cerca del codo (Pedrosa 2023)." },
      { id: "triceps-cabeza-unilateral", n: "Extensión de tríceps a un brazo sobre la cabeza (polea)", s: 3, r: [8, 12], e: "fallo", d: 60, m: { triceps: 1 },
        tip: "De espaldas a la polea baja, codo apuntando arriba y quieto. Estira completo y extiende. Liviano y controlado.",
        alt: "Si molesta el codo: jalón de tríceps a un brazo.",
        por: "Brazo arriba, como en el Brazos A: el tríceps crece más así (Maeo 2023). 8-12 por tu codo." },
      { id: "martillo-cuerda", n: "Curl martillo con cuerda en polea", s: 2, r: [6, 10], e: "fallo", d: 90, m: { biceps: 1, antebrazo: 0.5 },
        tip: "Palmas mirándose, codos quietos. Alterna con el siguiente.",
        por: "Bíceps y antebrazo con tensión constante de la polea." },
      { id: "jalon-triceps-barra", n: "Jalón de tríceps con barra recta o V", s: 2, r: [6, 10], e: "fallo", d: 90, m: { triceps: 1 },
        tip: "Codos pegados al cuerpo; extiende completo y sube controlado.",
        por: "El jalón suele molestar menos el codo que las extensiones sobre la cabeza, así que aquí puedes ir más pesado. Es criterio práctico por tus molestias." },
      { id: "gemelos-pie", n: "Gemelos de pie (máquina)", s: 3, r: [6, 10], e: "fallo+", d: 90, m: { gemelos: 1 },
        x: "Opcional, solo en la última serie: al llegar al fallo, sigue con medias repeticiones abajo hasta no poder.",
        tip: "Pausa de 2 s abajo con el talón lo más bajo posible. Sube completo y explosivo.",
        por: "Cuarto día de gemelos: 3 series aquí y 12 en la semana (Kassiano 2023 para la pausa abajo)." },
      { id: "extension-muneca", n: "Antebrazo: extensión de muñeca con mancuerna", s: 2, r: [10, 15], e: "fallo", d: 90, m: { antebrazo: 1 }, kgL: "kg c/u",
        tip: "Antebrazo apoyado y palma abajo. Sube el dorso de la mano y baja lento.",
        por: "Extensores del antebrazo, el grosor por fuera. Salió el curl de muñeca detrás de la espalda para que el día baje de 28 a 20 series; el antebrazo sigue con unas 11 por semana contando martillos y granjero." },
      { id: "encogimientos", n: "Encogimientos con mancuernas", s: 2, r: [6, 10], e: "fallo", d: 90, m: { trapecio: 1 }, kgL: "kg c/u", opc: true,
        tip: "Sube los hombros hacia las orejas, pausa 2 s arriba y baja lento.",
        por: "Trapecio: me dijiste que antes te funcionaban. Opcional porque el peso muerto y el granjero ya lo trabajan." }
    ]}
  ],

  /* Ejercicios que salieron del plan: su historial se sigue viendo en Progreso. */
  retirados: {
    "femoral-acostado": { n: "Femoral acostado (máquina)", cal: "pierna", m: { femoral: 1 } },
    "press-pecho-maquina": { n: "Press de pecho en máquina", cal: "torso", m: { pecho: 1, triceps: 0.5 } },
    "posterior-maquina": { n: "Deltoide posterior en máquina (pec deck invertido)", cal: "brazos", m: { posterior: 1 } },
    "curl-muneca-espalda": { n: "Antebrazo: curl de muñeca con barra detrás de la espalda", cal: "brazos", m: { antebrazo: 1 } }
  },

  diario: [
    { id: "creatina", txt: "Creatina 5\u00a0g" },
    { id: "proteina", txt: "Proteína, 130\u00a0g o\u00a0más" },
    { id: "sinjugo", txt: "Sin jugo ni gaseosa" },
    { id: "cafe", txt: "Café antes de las 2\u00a0pm" },
    { id: "pantalla", txt: "Sin pantalla en la cama" },
    { id: "agua", txt: "Agua, 2\u00a0a\u00a03\u00a0L" }
  ],
  /* min = cuantas para cumplir; tope = maximo permitido. Todas se cuentan solas. */
  diasMeta: 4,
  metasSemana: [
    { id: "mejora", txt: "Mejoraste algo" },
    { id: "proteina", txt: "Proteína", min: 6 },
    { id: "creatina", txt: "Creatina", min: 7 },
    { id: "pantalla", txt: "Sin pantalla", min: 5 },
    { id: "pesajes", txt: "Pesajes", min: 3 },
    { id: "salidas", txt: "Salidas a comer", tope: 3 }
  ],

  dieta: {
    reglas: [
      "**3 comidas al día, con proteína en cada una.** Mínimo 130 g; lo ideal, 140-145 g. Para llegar: un quinto huevo o una presa grande.",
      "**Sin pan en el desayuno.** En definición, el día que quieras 1 pan, quita ¾ de taza de arroz.",
      "**Jugo artificial y gaseosa normal: fuera.** Agua, gaseosa zero o jugo natural sin azúcar.",
      "**Chatarra: ya no entre semana.** Se queda en tus 3 salidas, eligiendo de Comer fuera.",
      "**Café: el último antes de las 2 pm.**",
      "**Creatina: 5 g todos los días.**",
      "**Cómo se mide:** arroz, menestra y carne, ya cocidos; la avena, en seco y antes de ponerle agua. 1 taza de menestra son 8 a 10 cucharadas; ¾ de taza de arroz, unas 6."
    ],
    /* Un dia de ejemplo. "mant" cambia ese alimento en mantenimiento; solo: "mant"
       = solo se come en mantenimiento. corto = como sale en Hoy. Valores por 100 g
       de USDA (SR Legacy): huevo 143 kcal y 12.6 g, avena seca 379 y 13.2, guineo
       89 y 1.1, muslo sin piel 179 y 24.8, frejol 127 y 8.7, lenteja 116 y 9, arroz
       cocido 130 y 2.7. */
    dia: [
      { comida: "Desayuno", hora: "7:30", items: [
        { n: "Huevos", cant: "4 enteros", corto: "4 huevos", kcal: 286, p: 25 },
        { n: "Avena con agua", cant: "60 g en seco (6 cucharadas)", corto: "60 g de avena en seco (6 cucharadas)", kcal: 227, p: 8 },
        { n: "Guineo u otra fruta", cant: "1 mediano", corto: "1 guineo", kcal: 105, p: 1 },
        { n: "Aceite para cocinar", cant: "1 cucharadita", kcal: 40, p: 0 },
        { n: "Café negro", cant: "sin azúcar", kcal: 5, p: 0 } ]},
      { comida: "Almuerzo", hora: "1:20", items: [
        { n: "Pollo sin piel o carne magra", cant: "120 g ya cocidos (1 presa mediana)", corto: "1 presa mediana sin piel", kcal: 215, p: 30 },
        { n: "Fréjol o lenteja", cant: "170 g ya cocidos (1 taza o 2 cucharones sin caldo)", corto: "1 taza de fréjol o lenteja", kcal: 210, p: 15 },
        { n: "Arroz", cant: "120 g ya cocido (¾ de taza)", corto: "¾ de taza de arroz", kcal: 156, p: 3,
          mant: { cant: "200 g ya cocido (1¼ tazas)", corto: "1¼ tazas de arroz", kcal: 260, p: 5 } },
        { n: "Verduras", cant: "1 taza, las que te gusten", corto: "verduras", kcal: 35, p: 2 },
        { n: "Aceite", cant: "1 cucharadita", kcal: 40, p: 0 },
        { n: "Fruta de postre", cant: "1 mediana", corto: "1 fruta", kcal: 100, p: 1, solo: "mant" } ]},
      { comida: "Cena", hora: "7:00, 1 hora antes del gym", items: [
        { n: "Pollo, carne, pescado o atún", cant: "120 g ya cocidos o 1 lata", corto: "1 presa, carne, pescado o 1 atún", kcal: 215, p: 30 },
        { n: "Fréjol o lenteja", cant: "170 g ya cocidos (1 taza)", corto: "1 taza de fréjol o lenteja", kcal: 210, p: 15 },
        { n: "Arroz", cant: "120 g ya cocido (¾ de taza)", corto: "¾ de taza de arroz", kcal: 156, p: 3,
          mant: { cant: "200 g ya cocido (1¼ tazas)", corto: "1¼ tazas de arroz", kcal: 260, p: 5 } },
        { n: "Verduras", cant: "1 taza", corto: "verduras", kcal: 35, p: 2 },
        { n: "Aceite", cant: "1 cucharadita", kcal: 40, p: 0 },
        { n: "Pan", cant: "1", corto: "1 pan", kcal: 140, p: 4, solo: "mant" } ]}
    ],
    notaDia: "Los valores son estimados: cambian según la presa y la marca. Pesa tus porciones 2 semanas y luego ya las calculas a ojo. Si te cuesta terminar el plato, baja la menestra a ½ taza y no toques la presa.",
    almuerzoComprado: [
      "Toma la sopa: llena mucho.",
      "Pide poco arroz, menestra si hay, y cambia el jugo por agua.",
      "La carne del almuerzo suele ser poca: lleva de casa 2 huevos duros o 1 atún y súmalos.",
      "Ese día, ningún pan.",
      "Mejor aún: lleva tupper 3 días o más por semana."
    ],
    postEntreno: "No es obligatorio. Solo si ese día no llegaste a 130 g de proteína: 1 atún o 2 huevos con 30 g de queso. Si no te da hambre, no comas por comer.",
    meriendasIntro: "Tu plan es de 3 comidas. Si un día no aguantas, come una de estas y quita el arroz de la cena.",
    meriendas: [
      "La fruta de otra comida: no cuenta como una comida más.",
      "1 atún en agua + 1 guineo o 1 taza de uvas (≈210 kcal, 20-26 g de proteína según la marca).",
      "2 huevos duros + 1 fruta (≈250 kcal, 14 g).",
      "1 pan + ½ lata de atún o 60 g de pollo + tomate (≈230-250 kcal, 15-20 g).",
      "1 pan + 40 g de queso fresco (≈260 kcal, 11 g).",
      "½ lata de sardina + 1 paquetito de galletas de sal (≈260 kcal, 16 g)."
    ],
    fueraIntro: "Puedes salir 3 veces por semana; el almuerzo que compras en el trabajo no cuenta. El día que sales, las otras comidas van igual pero con la mitad del arroz. Suma cada salida en Hoy, en Anota tu día.",
    fuera: [
      { lugar: "KFC o pollo frito", si: "2 presas (mejor pechuga y pierna) + ensalada de col + bebida zero o agua.", no: "Combos con papas grandes, puré con gravy extra, gaseosa normal, baldes." },
      { lugar: "Pollo a la brasa o asadero", si: "¼ de pollo + ensalada + 1 papa o poco arroz.", no: "Papas fritas grandes y gaseosa normal." },
      { lugar: "Hamburguesas", si: "Sencilla o doble carne, sin tocino ni salsas extra + bebida zero. Papas pequeñas y compartidas, o nada.", no: "Combo agrandado, malteada, doble queso con tocino." },
      { lugar: "Pizza", si: "2 porciones (pollo, jamón o vegetariana) + ensalada.", no: "4-5 porciones, bordes rellenos, pan de ajo." },
      { lugar: "Comida típica", si: "Pollo o carne asada, seco de pollo, parrillada (carne + ensalada + 1 papa), ceviche o encebollado con pocos chifles.", no: "Platos dobles de hornado o fritada con llapingachos y mote extra, chorizo." },
      { lugar: "Chifa", si: "Pollo o carne salteada con verduras + arroz pequeño o compartido.", no: "Chaulafán grande, wantanes fritos, combinados gigantes." },
      { lugar: "Postres y golosinas", si: "1 cosa pequeña o compartida: 1 bola de helado, 1 chocolate pequeño.", no: "Sundae, pastel con helado, funda de golosinas." },
      { lugar: "Alcohol (cada 2 semanas)", si: "Ron o whisky con cola zero o agua mineral, máximo 2-3 tragos. Cerveza: máximo 2. Come proteína antes.", no: "Ron con cola normal toda la noche, cerveza sin límite." }
    ],
    equivalencias: [
      { grupo: "En vez de 1 presa mediana de pollo", items: [
        "120 g de carne magra, cerdo o pescado, ya cocidos (1 filete del tamaño de tu mano)",
        "1 lata de atún en agua",
        "1 lata pequeña de sardina (155 g)",
        "4 huevos" ]},
      { grupo: "En vez de ¾ de taza de arroz", items: [
        "1 papa mediana (unos 170 g)",
        "1 pan",
        "40 g de avena en seco (4 cucharadas)",
        "1½ guineos",
        "¾ de taza de fideo cocido",
        "1 taza de mote o choclo" ]},
      { grupo: "Proteína cada 100 g", items: [
        "Pechuga cocida 31 g; muslo o pierna cocidos 25 g",
        "Res o cerdo magro, crudo, 21 g; tilapia 20 g",
        "Atún en agua escurrido 19-26 g (mira la etiqueta); sardina 20-24 g",
        "Queso fresco 18 g; huevo 13 g (6 g cada uno)",
        "Fréjol o lenteja cocidos 9 g" ]}
    ],
    hambre: [
      "Toma primero la sopa o un caldo: llena mucho con pocas calorías.",
      "La papa cocida es de lo que más llena por caloría: úsala en vez del arroz.",
      "Si no llegas a la cena, pasa la fruta a media tarde.",
      "Proteína y menestra en cada comida: las dos llenan mucho.",
      "2-3 L de agua al día, como ya lo haces.",
      "Dormir mal sube el hambre al día siguiente.",
      "Antojo de noche: gelatina sin azúcar, 1 huevo o 1 fruta."
    ],
    fiestas: [
      "**21 dic - 3 ene: mantenimiento (≈2450 kcal).** Navidad y Fin de Año: come normal y disfruta, sin compensar al día siguiente.",
      "**Carnaval (8 y 9 feb):** esos 2 días comes a mantenimiento; al día siguiente vuelves al plan.",
      "Tras una comida grande, la balanza sube 1-2 kg por sal y agua y baja en 2-3 días. No es grasa."
    ],
    comprasIntro: "Para 7 días de definición con tupper. Por cada almuerzo que compres, resta 1 presa y 60 g de menestra en seco.",
    compras: [
      "Pollo: 10 presas medianas (≈2.5 kg con hueso)",
      "Carne magra o cerdo: 350 g, para 2 cenas",
      "Pescado: 1 filete (≈170 g), o 1 lata de atún",
      "Atún en agua: 3 latas, para cenas y apuros",
      "Huevos: 1 cubeta (30)",
      "Fréjol o lenteja: 2 libras en seco (≈900 g)",
      "Avena: 500 g",
      "Arroz: 600 g en crudo (1 kg en mantenimiento)",
      "Fruta: 7 guineos (14 frutas en mantenimiento)",
      "Verduras: brócoli, zanahoria, vainita, tomate, pepino (≈1.5 kg)",
      "Pan: ninguno en definición; 7 en mantenimiento",
      "Creatina: 5 g al día (≈150 g al mes)"
    ]
  },

  guia: {
    claves: [
      "**Reps: 6-8 en casi todo, como pediste.** Para crecer da lo mismo hacer 6 o 30 reps si llegas cerca del fallo (Schoenfeld 2017; Lopez 2021; Schoenfeld 2015, en entrenados), y con cargas altas ganas más fuerza (Lopez 2021). Solo llevan más reps los ejercicios donde el peso alto estropea la técnica o carga una articulación que te molesta, y cada uno dice por qué.",
      "**Series: 2-3 por ejercicio y 19-20 por sesión (antes llegaba a 28).** Más series dan más músculo, pero cada una suma menos que la anterior (Pelland 2025). Tus puntos débiles reciben de 9 a 15 series por semana, contando a medias las indirectas como en ese estudio. El pecho subió a 12: está atrasado y es el que mejor te respondió al volumen. La espalda, lo único que te crece fácil, se queda en 11. En un solo día ningún músculo pasa de 6 series, lejos de las 11 a partir de las que sumar más casi no se nota (Remmert 2026).",
      "**Fallo donde cansa poco, reserva donde cansa mucho.** Cerca del fallo se crece más (Robinson 2024), pero quedarse a 1-2 reps da casi lo mismo y cansa menos (Refalo 2024; Vasconcelos 2026). Por eso los ejercicios de un solo músculo van al fallo, los compuestos con mancuerna o máquina solo en la última serie, y con barra quedas a 1-2 reps porque entrenas sin compañero.",
      "**Cada músculo 2 veces por semana.** Con el mismo volumen, la frecuencia casi no cambia el crecimiento (Schoenfeld 2019; Pelland 2025): sirve para repartir las series y que cada sesión sea corta e intensa, como prefieres.",
      "**Pesos libres primero.** Pesos libres y máquinas hacen crecer igual (Haugen 2023), así que donde da igual van pesos libres, como pediste. Las máquinas que quedan tienen una razón: femoral sentado (Maeo 2021), extensión de cuádriceps (Zabaleta-Korta 2021), gemelos y poleas que cuidan el codo y el hombro.",
      "**Tu fuerza está dormida, no perdida.** Vuelve rápido entrenando constante, aunque estés en definición.",
      "**La grasa vino de 3 sitios:** el pan diario, la chatarra entre semana y las salidas. Tu comida de casa está bien: por eso el plan son 3 comidas con lo mismo de siempre, mejor medidas.",
      "**Faltaba proteína** (≈85-100 g al día). Ahora son 130 g como mínimo y 140-145 g lo ideal: por encima de ≈1.6 g por kg ya no suma músculo (Morton 2018), pero en definición conviene ir más alto (Helms 2014).",
      "**Dormir bien decide si bajas grasa o músculo.** A dieta y durmiendo 5.5 h en vez de 8.5 h, se perdió 55 % menos grasa y 60 % más masa magra (Nedeltcheva 2010).",
      "**Bajar lento** (≈0.5 kg por semana, 0.7 % de tu peso). A ese ritmo los atletas ganaron masa magra mientras bajaban; al doble de rápido, no (Garthe 2011).",
      "**Lo que dolía se cambió:** fuera fondos, rompecráneos, barra Z y la máquina de femoral acostado."
    ],
    entreno: [
      "**Series y reps.** Cada ejercicio dice sus series y su rango. Casi todo va con 2-3 series de 6-8 reps (6-10 en los de un solo músculo, porque con pesos más livianos cada salto de peso es más grande). En la sesión, toca Técnica y por qué para ver la razón de cada ejercicio.",
      "**Esfuerzo.** Barra (sentadilla, press inclinado): 1 rep en reserva; peso muerto: 2. Compuestos con mancuerna o máquina: 1 rep en reserva y la última serie al fallo. Ejercicios de un solo músculo (curl, extensiones, laterales, femoral, gemelos): al fallo con técnica limpia.",
      "**Aproximaciones.** En el primer ejercicio pesado la página te calcula los pesos (≈50% × 8, 70% × 4, 85% × 2 de tu peso de trabajo).",
      "**Progresión doble.** Cada ejercicio tiene un rango (por ejemplo 6-8). Cuando haces el máximo del rango en todas las series, la próxima vez subes: la mancuerna siguiente, 2.5 kg en barra (5 kg en peso muerto) o una placa en máquina. Sumar reps o sumar peso hace crecer igual (Plotkin 2022). Si hiciste reps de sobra (por ejemplo, porque bajó el rango), la página calcula el peso nuevo con tu mejor serie.",
      "**Descansos.** Pesados 3-4 min, compuestos 2-3 min, un solo músculo 1.5-2 min. En entrenados, descansar 3 min hizo crecer más el muslo que 1 min (Schoenfeld 2016), y descansar más de 1 min tuvo una ventaja pequeña en un metaanálisis (Singer 2024). El reloj arranca solo al marcar la serie.",
      "**En definición, mantener tus pesos ya es ganar.** Si bajan un poco no pasa nada; si bajan mucho 2 semanas seguidas, hay que ajustar.",
      "**Si faltas.** La pestaña Hoy te dice qué toca. Al día siguiente haces la sesión pendiente y las demás se corren un día; en Tu semana ves qué día toca cada una. Lo primero que se cae son los días de hombros y brazos, nunca pierna ni torso. El domingo es descanso, pero si faltaste algún día de la semana puedes recuperar ahí lo pendiente: Hoy te lo propone. El lunes empiezas de cero.",
      "**Descargas: solo si las necesitas.** Una semana sin entrenar a mitad del programa no cambió el músculo y bajó un poco la fuerza (Coleman 2024). Si te sientes muy cansado o te duelen los tendones: mismos pesos, 1 serie menos y 2-3 reps en reserva durante una semana.",
      "**Estirado.** Baja siempre completo y con control: los ejercicios que trabajan el músculo estirado hicieron crecer más (Maeo 2021 y 2023; Kassiano 2023). Las medias repeticiones abajo rindieron igual que la repetición completa, no más (Wolf 2025; Gschneidner 2025): son un extra opcional, solo en la última serie.",
      "**Biserie en laterales.** Solo en la última serie: con la mitad del peso, hasta el fallo. Las series descendentes hacen crecer igual en menos tiempo (Sødal 2023), y hacerlas en todas las series solo suma cansancio.",
      "**Semana 0** (23 - 29 nov): todo con 2-3 reps en reserva para encontrar tus pesos y aprender los ejercicios nuevos."
    ],
    molestias: [
      "**Fuera por ahora:** fondos en paralelas, rompecráneos, curl con barra Z y femoral acostado en máquina.",
      "**Regla del dolor:** si molesta 3/10 o menos y no empeora al día siguiente, sigue. Si pasa de 3/10 o está peor al día siguiente, usa la alternativa de ese ejercicio.",
      "**Codos:** antes de brazos, 1 serie de 20 de curl y de jalón de tríceps en polea, muy livianas. Las extensiones sobre la cabeza, siempre en polea y controladas.",
      "**Bíceps cerca del hombro:** curl con mancuerna, polea o Scott; por ahora sin curl inclinado.",
      "**Hombro:** en los press, codos a 45-60° del cuerpo y sin rebotar abajo.",
      "**Tibia:** nada de correr ni saltar. En la caminadora solo caminar, y solo si no duele. Si te duele al caminar, en reposo o en un punto pequeño del hueso: médico y radiografía.",
      "Si una molestia sigue igual o peor en 4-6 semanas: fisioterapeuta."
    ],
    sueno: [
      "**Meta:** luz apagada a las 11:30 pm y levantarte 7:15-7:30. El fin de semana, misma hora ±1 h.",
      "**Llamada sí, pantalla no:** celular boca abajo o con la pantalla apagada. Nada de TikTok en la cama.",
      "**Café:** el último antes de las 2 pm. En la cena, agüita (manzanilla, hierbaluisa) o descafeinado. Prueba 2 semanas y compara cómo te levantas.",
      "**Después del gym:** ducha tibia y luz baja.",
      "**Cuarto oscuro y fresco.**",
      "Anota cada mañana cómo te levantaste (1-10) en la pestaña Hoy."
    ],
    suplementos: [
      "**Creatina:** 5 g todos los días, domingos incluidos, a cualquier hora. Empieza ya.",
      "La creatina suma ≈1 kg de agua en las primeras 2-3 semanas: la balanza puede no bajar al inicio. Guíate también por la cintura.",
      "**Preentreno:** no lo uses. Entrenas a las 8 pm y te quitaría el sueño.",
      "**Proteína en polvo:** no hace falta; con comida llegas a la meta."
    ],
    fuentes: [
      "Reps y carga · **Schoenfeld 2017** (J Strength Cond Res): metaanálisis de 21 estudios: con series al fallo, cargas altas y bajas hicieron crecer igual; las altas dieron más fuerza. [PubMed 28834797](https://pubmed.ncbi.nlm.nih.gov/28834797/)",
      "Reps y carga · **Lopez 2021** (Med Sci Sports Exerc): 28 estudios y 747 personas: el crecimiento no dependió de la carga; la fuerza fue mejor con cargas altas. [PubMed 33433148](https://pubmed.ncbi.nlm.nih.gov/33433148/)",
      "Reps y carga · **Schoenfeld 2015** (J Strength Cond Res): hombres entrenados: 8-12 y 25-35 reps al fallo hicieron crecer igual; 8-12 dio más fuerza. [PubMed 25853914](https://pubmed.ncbi.nlm.nih.gov/25853914/)",
      "Reps y carga · **Lasevicius 2018** (Eur J Sport Sci): con el mismo volumen, cargas de 40 a 80 % del máximo hicieron crecer igual; 20 % se quedó corto, y 60 y 80 % dieron más fuerza. [PubMed 29564973](https://pubmed.ncbi.nlm.nih.gov/29564973/)",
      "Fallo · **Robinson 2024** (Sports Med): metarregresiones: cuanto más cerca del fallo, más crecimiento; la fuerza no cambió con las reps en reserva. [PubMed 38970765](https://pubmed.ncbi.nlm.nih.gov/38970765/)",
      "Fallo · **Refalo 2023** (Sports Med): metaanálisis: llegar al fallo no ganó claramente a quedarse cerca. [PubMed 36334240](https://pubmed.ncbi.nlm.nih.gov/36334240/)",
      "Fallo · **Refalo 2024** (J Sports Sci): entrenados: fallo y 1-2 reps en reserva hicieron crecer igual el cuádriceps; el fallo cansó más. [PubMed 38393985](https://pubmed.ncbi.nlm.nih.gov/38393985/)",
      "Fallo · **Hermann 2025** (Med Sci Sports Exerc): con 1 sola serie por ejercicio, llegar al fallo dio un poco más de músculo que dejar 2 en reserva. [PubMed 40249908](https://pubmed.ncbi.nlm.nih.gov/40249908/)",
      "Fallo · **Vasconcelos 2026** (Muscles): entrenados, curl Scott: fallo y 1-3 reps en reserva dieron el mismo bíceps y la misma fuerza. [PubMed 42784046](https://pubmed.ncbi.nlm.nih.gov/42784046/)",
      "Volumen y frecuencia · **Pelland 2025** (Sports Med): más series, más músculo, pero cada una suma menos; las series indirectas cuentan a medias; la frecuencia casi no cambia el crecimiento. [PubMed 41343037](https://pubmed.ncbi.nlm.nih.gov/41343037/)",
      "Volumen y frecuencia · **Remmert 2026** (Sports Med): más series por sesión, más músculo, pero cada una suma menos; pasadas unas 11 por sesión la diferencia casi no se detecta. [PubMed 43155272](https://pubmed.ncbi.nlm.nih.gov/43155272/)",
      "Volumen y frecuencia · **Schoenfeld 2017** (J Sports Sci): más series por semana, más crecimiento. [PubMed 27433992](https://pubmed.ncbi.nlm.nih.gov/27433992/)",
      "Volumen y frecuencia · **Schoenfeld 2019** (J Sports Sci): 25 estudios: con el mismo volumen, entrenar un músculo 1, 2 o 3 veces por semana dio lo mismo. [PubMed 30558493](https://pubmed.ncbi.nlm.nih.gov/30558493/)",
      "Volumen y frecuencia · **Tsartsapakis 2026** (J Funct Morphol Kinesiol): revisión en entrenados: 12-20 series por semana para empezar y 1-3 reps en reserva para crecer sin fatiga de más. [PubMed 43081354](https://pubmed.ncbi.nlm.nih.gov/43081354/)",
      "Descanso · **Schoenfeld 2016** (J Strength Cond Res): entrenados: 3 min de descanso hicieron crecer más el muslo y dieron más fuerza que 1 min. [PubMed 26605807](https://pubmed.ncbi.nlm.nih.gov/26605807/)",
      "Descanso · **Singer 2024** (Front Sports Act Living): metaanálisis: descansar más de 1 min tuvo una ventaja pequeña. [PubMed 39205815](https://pubmed.ncbi.nlm.nih.gov/39205815/)",
      "Ejercicios · **Maeo 2021** (Med Sci Sports Exerc): femoral sentado +14 % frente a +9 % del femoral acostado. [PubMed 33009197](https://pubmed.ncbi.nlm.nih.gov/33009197/)",
      "Ejercicios · **Maeo 2023** (Eur J Sport Sci): el tríceps con el brazo arriba creció 1.4 veces más que con el brazo abajo, con menos peso. [PubMed 35819335](https://pubmed.ncbi.nlm.nih.gov/35819335/)",
      "Ejercicios · **Kubo 2019** (Eur J Appl Physiol): la sentadilla profunda hizo crecer más glúteo y aductor que la media; ninguna hizo crecer el recto femoral ni el femoral. [PubMed 31230110](https://pubmed.ncbi.nlm.nih.gov/31230110/)",
      "Ejercicios · **Zabaleta-Korta 2021** (J Sports Sci): la extensión de cuádriceps hizo crecer todo el recto femoral; la sentadilla en Smith, no. [PubMed 34743671](https://pubmed.ncbi.nlm.nih.gov/34743671/)",
      "Ejercicios · **Kassiano 2023** (J Strength Cond Res): en 42 mujeres jóvenes, el gemelo creció más entrenado en la parte estirada (+15 %) que con recorrido completo (+7 %). [PubMed 37015016](https://pubmed.ncbi.nlm.nih.gov/37015016/)",
      "Ejercicios · **Pedrosa 2023** (Sports): en mujeres principiantes, el curl en la parte estirada hizo crecer más el bíceps cerca del codo. [PubMed 36828324](https://pubmed.ncbi.nlm.nih.gov/36828324/)",
      "Ejercicios · **Chaves 2020** (Int J Exerc Sci): en hombres principiantes, el press inclinado hizo crecer más el pecho alto que el plano. [PubMed 32922646](https://pubmed.ncbi.nlm.nih.gov/32922646/)",
      "Ejercicios · **Larsen 2025** (Front Physiol): entrenados: laterales con mancuerna o con polea, mismo crecimiento. [PubMed 40692697](https://pubmed.ncbi.nlm.nih.gov/40692697/)",
      "Ejercicios · **Haugen 2023** (BMC Sports Sci Med Rehabil): metaanálisis: pesos libres y máquinas, mismo crecimiento. [PubMed 37582807](https://pubmed.ncbi.nlm.nih.gov/37582807/)",
      "Recorrido · **Wolf 2025** (PeerJ): entrenados: medias repeticiones en la parte estirada, igual que el recorrido completo. [PubMed 39959841](https://pubmed.ncbi.nlm.nih.gov/39959841/)",
      "Recorrido · **Gschneidner 2025** (J Sports Sci): 297 personas en 15 sitios: medias repeticiones en estiramiento y recorrido completo, prácticamente iguales. [PubMed 41055237](https://pubmed.ncbi.nlm.nih.gov/41055237/)",
      "Recorrido · **Pallarés 2021** (Scand J Med Sci Sports): metaanálisis: el recorrido completo ganó a las medias repeticiones comunes en pierna. [PubMed 34170576](https://pubmed.ncbi.nlm.nih.gov/34170576/)",
      "Progresión y descargas · **Plotkin 2022** (PeerJ): progresar sumando reps o sumando peso dio el mismo resultado. [PubMed 36199287](https://pubmed.ncbi.nlm.nih.gov/36199287/)",
      "Progresión y descargas · **Coleman 2024** (PeerJ): una semana sin entrenar a mitad del programa no cambió el músculo y bajó un poco la fuerza. [PubMed 38274324](https://pubmed.ncbi.nlm.nih.gov/38274324/)",
      "Progresión y descargas · **Sødal 2023** (Sports Med Open): las series descendentes hicieron crecer igual en menos tiempo. [PubMed 37523092](https://pubmed.ncbi.nlm.nih.gov/37523092/)",
      "Dieta · **Morton 2018** (Br J Sports Med): 49 estudios: por encima de ≈1.6 g de proteína por kg al día ya no sumó músculo. [PubMed 28698222](https://pubmed.ncbi.nlm.nih.gov/28698222/)",
      "Dieta · **Helms 2014** (Int J Sport Nutr Exerc Metab): en definición, 2.3-3.1 g de proteína por kg de masa magra. [PubMed 24092765](https://pubmed.ncbi.nlm.nih.gov/24092765/)",
      "Dieta · **Garthe 2011** (Int J Sport Nutr Exerc Metab): bajando 0.7 % del peso por semana, los atletas ganaron 2.1 % de masa magra; al 1.4 %, nada. [PubMed 21558571](https://pubmed.ncbi.nlm.nih.gov/21558571/)",
      "Dieta · **Peos 2021 (ICECAP)** (Med Sci Sports Exerc): en gente que entrena, dieta con pausas: la misma grasa perdida, la misma masa magra y menos hambre. [PubMed 33587549](https://pubmed.ncbi.nlm.nih.gov/33587549/)",
      "Sueño y creatina · **Nedeltcheva 2010** (Ann Intern Med): a dieta, durmiendo 5.5 h en vez de 8.5 h: 55 % menos grasa perdida y 60 % más masa magra perdida. [PubMed 20921542](https://pubmed.ncbi.nlm.nih.gov/20921542/)",
      "Sueño y creatina · **Lamon 2021** (Physiol Rep): una noche sin dormir bajó 18 % la síntesis de proteína muscular. [PubMed 33400856](https://pubmed.ncbi.nlm.nih.gov/33400856/)",
      "Sueño y creatina · **Drake 2013** (J Clin Sleep Med): café hasta 6 h antes de dormir quitó sueño. [PubMed 24235903](https://pubmed.ncbi.nlm.nih.gov/24235903/)",
      "Sueño y creatina · **Burke 2023** (Nutrients): la creatina con entrenamiento dio un poco más de músculo, más en jóvenes. [PubMed 37432300](https://pubmed.ncbi.nlm.nih.gov/37432300/)"
    ],
    pagina: [
      "**Hoy es tu tablero.** Arriba, en qué fase estás y qué sesión toca. Después: anotar tu día, tu semana, lo que te falta, cómo vas y qué comes.",
      "**En el gym:** abre la sesión y toca ✓ en cada serie. Si no escribiste nada, se anota lo que ves en gris (la vez pasada o el peso que te toca subir) y el descanso arranca solo. Si hiciste otra cosa, escríbela.",
      "Toca lo de la columna de la vez pasada para copiarlo, y + Serie si hiciste una de más. En dominadas y piernas colgado, el lastre es opcional.",
      "**Guardar:** lo que anotas en una sesión se guarda en el equipo mientras escribes, aunque cierres la app. Para que cuente en tu semana y se suba a tu cuenta, toca Guardar sesión. Si te olvidas, en Hoy aparece en Sin guardar.",
      "**Corregir:** en Hoy, las flechas de Anota tu día te llevan a días anteriores (peso, sueño, salidas y hábitos). Para una sesión, toca Ver o corregir en Hoy o en Progreso, Constancia.",
      "**Tu meta de peso y tus mejores marcas** se ponen en Progreso (Cuerpo y Fuerza). Se guardan en tu cuenta, no en el código de la página, que es público.",
      "**Peso:** guíate por el promedio de 7 días, no por el número de cada mañana. El aviso de calorías sale con 3 semanas de definición, sin contar la primera de cada bloque.",
      "**Series:** en Progreso, Series, ves cuántas llevó cada músculo cada semana contra las del plan.",
      "**Entra con Google** (Cuenta) y todo queda en la nube: lo ves igual en el celular y en la PC, y solo tu cuenta puede leerlo. Sin internet sigue funcionando y se sube solo cuando vuelve la conexión.",
      "El día cambia a las 3 am: si guardas la sesión después de medianoche, cuenta para el día que entrenaste.",
      "En Cuenta puedes descargar una copia de tus datos e instalar la página como app. Si no aparece Instalar, en Chrome abre el menú ⋮ y elige Añadir a pantalla de inicio."
    ]
  }
};
/* ==========================================================================
   FIN DEL PLAN. De aqui para abajo solo se dibuja la pagina y se guardan
   los registros.
   ========================================================================== */
