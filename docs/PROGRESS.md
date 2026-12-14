# PROGRESS — app-proyectos

## 2026-12-14 · AutoDev se entera del proyecto al crearlo
- El trigger `clarity_aviso_proyecto` avisa también en el INSERT (`docs/migrations/2026-12-14-clarity-aviso-al-alta.sql`, aplicada): el repo del proyecto empieza a nacer sin esperar la sincronización de cada hora.
- Probado con un proyecto de prueba: el espejo en AutoDev apareció en un segundo.

## 2026-12-04 · Tablero: las seis columnas juntas (pedido de Nacho)
- Sin asignar, Fase 2, Fase 3, Plan de marketing, Mantenimiento mensual y **Perdidos** van en una sola fila, a lo ancho (el tablero usa el espacio de los costados). Perdidos muestra las tarjetas directo, sin tener que tocar nada; no se arrastran.
- En la columna Perdidos, "Ver por qué y qué mejorar" abre la tabla con el motivo y lo que se podría mejorar.
- Probado: `npm test` (310) y navegador local a 1440. Sin ver a 375 ni datos reales.

## 2026-12-04 · Tablero: sin tarjetas repetidas (pedido de Nacho)
- Un proyecto **ganado que ya está en la Fase 3** (cerró la Fase 2 o la tiene marcada) aparece sólo en la columna **Fase 3**; la Fase 2 sigue en su ficha y la plata ganada se sigue contando en los totales. Tampoco queda en Sin asignar.
- Cuando un cliente tiene **más de un proyecto** (ej. HiddenWire Security Group: "HiddenWire Client Portal" y "HiddenWare App"), la tarjeta muestra el nombre del **proyecto** como título y el cliente abajo, para que no parezcan la misma tarjeta repetida.
- Probado: `npm test` (310) y navegador local a 1440. Sin ver datos reales.

## 2026-12-04 · Tablero: Sin asignar y Perdido al costado, y tabla de perdidos (pedido de Nacho)
- Las cuatro tablas (Fase 2, Fase 3, Plan de marketing y Mantenimiento mensual) van juntas a la izquierda; a la derecha una columna con **Perdido** (cantidad y plata que no se cerró) y **Sin asignar**.
- Un cliente perdido sale de Sin asignar y de las fases (respeta el filtro de mes). Los totales de plata no cambian.
- Al tocar **Perdido** se abre una tabla: proyecto, cuándo, por qué se perdió (motivo y nota) y **qué se podría haber mejorado**. Cada fila tiene "Editar" y el nombre abre la ficha.
- Campo nuevo `mejora` en el seguimiento (sólo se guarda si el estado es Perdido; se pide también en el diálogo "¿Por qué se perdió?") y entra al CSV. Sin migración ni redeploy.
- Probado: `npm test` (309, 2 casos nuevos), `npm run build` y navegador en modo local a 1440 (marcar perdido → sale de Sin asignar → aparece en la tabla con su mejora). Sin ver a 375 ni con datos reales.

## 2026-12-04 · Fase 3: el tablero muestra la Fase 3 de los proyectos cerrados — parte 3 de 3 (pedido de Nacho)
- Un proyecto que cerró su Fase 2 aparece **en las dos columnas**: en **Fase 2** como ganado (con su plata) y en **Fase 3** con su propio estado ("Sin hablar" al empezar) y su propio contacto. Abrir cualquiera de las dos tarjetas lleva a la ficha, que abre en la pestaña Fase 3.
- La tarjeta de la Fase 3 de un proyecto cerrado no se arrastra (su lugar es la Fase 3). Se puede cambiar su estado desde la propia tarjeta: se guarda en el seguimiento de la Fase 3.
- La plata no se repite: los totales y el filtro por mes suman la Fase 2 ganada (en el mes en que se cobra cada cuota) y, aparte, la oportunidad de la Fase 3. Si la fila de la Fase 2 también tenía la Fase 3 marcada, no cuenta dos veces.
- Sin proyectos cerrados el tablero es el de siempre. El CSV y el "Repaso del día" siguen con la fila de la Fase 2 por ahora.
- Sin migración ni redeploy. Probado: `npm test` (307, 4 casos nuevos en `tests/fase3-rondas.test.js`) y `npm run build`; navegador en modo local a 1440 con YExamPrep cerrado (una tarjeta en cada columna, la de Fase 3 no arrastrable, totales sin repetir). Sin ver a 375 ni con datos reales.

## 2026-12-04 · Fase 3: pestañas y cierre de la Fase 2 en la ficha — parte 2 de 3 (pedido de Nacho)
- Cuando la Fase 2 de un proyecto está en **Ganado** aparece, en "En qué está", el aviso **"Esta Fase 2 ya está ganada"** con el botón **Cerrar Fase 2 y empezar Fase 3** (pide confirmación y deja un Deshacer).
- Al cerrar, arriba de la ficha, al lado de "Abrir el proyecto", aparecen dos pestañas: **Fase 2 (Ganada)** y **Fase 3**. La ficha abre en la Fase 3.
- **Fase 2 cerrada:** queda guardada y de lectura (estado, historial de contactos, oferta, semillas, precio y cuotas, calls). Un aviso dice cuándo se cerró y tiene **Reabrir la Fase 2**, que deshace el cierre.
- **Fase 3:** ficha limpia con lo mismo que la Fase 2: estado ("Sin hablar" al empezar) con su historial, Mi oferta, Oportunidad (precio y cuotas de la Fase 3), semillas y Call analizada con calls numeradas de nuevo. Las calls, el grupo de WhatsApp y el desarrollo son del cliente y se ven en las dos.
- Cómo se separa: lo anterior al cierre es de la Fase 2 y lo creado desde ese día, de la Fase 3 (seguimiento y oferta con id propio). Una call con fecha anterior al cierre que se cargue después va a la pestaña de la Fase 2.
- El tablero todavía no cambia (parte 3): sigue mostrando la Fase 2.
- Sin migración ni redeploy. Probado: `npm test` (303) y `npm run build`; navegador en modo local a 1440 (marcar Ganado, cerrar, pestañas, Fase 2 en lectura, cargar algo en la Fase 3 sin tocar la Fase 2, reabrir y Deshacer). Sin ver a 375 ni con datos reales.

## 2026-12-04 · Fase 3: reglas de las rondas — parte 1 de 3 (pedido de Nacho)
- Base para que un proyecto **ganado cierre su Fase 2 y empiece la Fase 3** con su propia ficha. Este PR es sólo la lógica: la pantalla no cambia y todavía no hay botón (llega en la parte 2).
- Cómo funciona: lo que ya existe es la Fase 2 y no se migra. Al cerrar se anota el día (`cerradaAt`) en el seguimiento de la Fase 2. Lo que se crea desde ese día es de la Fase 3: su seguimiento (`seguimiento-<proyecto>-fase3`) y su oferta (`oferta-<proyecto>-fase3`) tienen id propio, y las calls, ideas y semillas pasan a una ronda u otra según su fecha respecto del cierre. Las oportunidades y las fases posibles ya iban por fase.
- En `src/lib/fase2.js`: `cierreFase2`, `rondaDeFecha`, `puedeCerrarFase2` (sólo si está en Ganado y abierta), `cerrarFase2`, `reabrirFase2` (deshace el cierre), `idSeguimiento` e `idOfertaRonda` con ronda, y `vistaFase2` / `reunionesYSemillas` aceptan `'fase2'` (por defecto, así nada cambia) o `'fase3'`.
- Sin migración ni redeploy de datos. Ojo: `lib/fase2.js` lo comparte la función `fase2`, pero la lógica nueva no la usa, así que no hace falta redesplegarla.
- Probado: `npm test` (303, 8 casos nuevos en `tests/fase3-rondas.test.js`) y `npm run build`; navegador en modo local (la ficha de YExamPrep sigue igual, sin errores).

## 2026-12-04 · Fase 2: se saca el total repetido de abajo de las cuotas (pedido de Nacho)
- En Oportunidad, la línea "Total USD 8.000" debajo de las cuotas repetía la tarjeta grande de arriba. Se saca.
- Los avisos que sí sirven se mantienen y salen sólo cuando hacen falta: "Falta el monto de la cuota N" y "Faltan / Sobran USD X sobre USD Y" al repartir un precio en cuotas.
- Sólo cambia lo que se ve; no se toca ningún dato.
- Probado: `npm test` (295) y `npm run build`; navegador en modo local a 1440 (la línea ya no está y el total de la tarjeta sigue con la suma de las cuotas).

## 2026-12-04 · Fase 2: guía de ofertas para la IA — parte 5 de 5 (pedido de Nacho)
- "Crear oferta con IA" ahora arma el borrador y las ideas para mejorarla con una **guía de ofertas** (`GUIA_OFERTA` en `src/lib/fase2.js`), inspirada en el marco de ofertas de Alex Hormozi pero resumida con palabras propias (no es el texto del libro, no hizo falta cargarlo).
- Lo que le pide a la IA: pensar el valor como resultado grande, más certeza, más rápido y menos esfuerzo para el cliente; atar cada beneficio a un problema que el cliente dijo; resolver sus obstáculos y miedos para decir que sí; bajar el riesgo con una garantía o entregas por etapas; usar urgencia sólo si es real; y en las sugerencias señalar la palanca más floja de la oferta con algo concreto.
- Se mantienen las reglas de siempre: nada de inventar datos, precios, plazos ni resultados, y el borrador sólo llena lo que está vacío y no se guarda solo.
- **Requiere redeployar la función `fase2`**: el prompt vive en `src/lib/fase2.js` y la función lo importa. Hasta redesplegarla, la IA sigue usando el prompt anterior. La pantalla no cambia.
- Probado: `npm test` (295, un caso nuevo) y `npm run build`. No probé la respuesta de la IA (no hay conexión a la función en modo local): conviene crear una oferta de prueba en producción después del redeploy.

## 2026-12-03 · Fase 2: calls numeradas y semillas dentro del análisis — parte 4 de 5 (pedido de Nacho)
- **Call analizada:** cada llamada lleva su número, de la más vieja a la más nueva (**Call 1**, **Call 2**…), con su fecha al lado.
- Dentro del análisis de cada call, **Implementar** y **Mejorar** tienen **Gustó / No gustó** en cada punto. Lo que gustó se marca con un fondo verde y una barra al costado para que no se olvide al armar la propuesta; lo que no gustó se apaga. En lo que gustó está **Llevar a mi oferta** (con Deshacer). Abajo de cada call, **Sumar una semilla** a mano de esa call, que sale en su grupo "Sumadas a mano".
- **En qué está** se simplifica: la sección "Reuniones y semillas" con una lista por reunión desaparece y queda **Lo que se ofrece**: el resumen (Entra en / Se ofrece / No se ofrece), las semillas e ideas sueltas (sin call) en dos listas plegadas y un campo para sumar algo que le gustó al cliente.
- Las reacciones son las mismas de antes (misma nota `semilla`): lo que ya estaba marcado se ve igual en los dos lugares. La lógica pasa a un hook compartido, `useSemillas`, en `src/fase2/Semillas.jsx`. Sin migración ni redeploy.
- Probado: `npm test` (294) y `npm run build`; navegador en modo local a 1440 con dos calls (numeración, marcar Gustó, sumar a mano, llevar a la oferta y verla en Mi oferta). Sin ver a 375 ni con calls reales.

## 2026-12-03 · Fase 2: Mi oferta con los campos en el orden de la venta — parte 3 de 5 (pedido de Nacho)
- Los cuatro campos de **Mi oferta** pasan a este orden y con estos nombres: **Visión del cliente** (qué quiere lograr con una Fase 2), **Su problema** (qué necesita y cuál es su problema o sus problemas), **La oferta que pensé** y **Beneficios de la oferta** (uno por línea, en base a su problema). Antes la visión iba segunda.
- "Copiar oferta" sigue el mismo orden ("Su visión:", "Su problema:", "Lo que le ofrezco:", "Beneficios:").
- Sólo cambian los nombres y el orden: se guardan en los mismos campos de siempre, así que lo ya escrito no se mueve ni se pierde. Sin migración ni redeploy.
- Probado: `npm test` (294, se actualizó el texto esperado de la oferta copiada) y `npm run build`; navegador en modo local a 1440 (nombres y orden leídos de la página). Sin ver a 375.

## 2026-12-03 · Fase 2: Oportunidad más clara y sin Próximo paso — parte 2 de 5 (pedido de Nacho)
- **Oportunidad:** el nombre de la fase ("Fase 2") va grande con su punto de color; abajo, tres botones de color para cómo va (**Abierta / Vendida / No se cerró**); y a la derecha una tarjeta aparte con el **total** en grande (USD 8.000, por ejemplo). Con un pago es el precio editable; con varias cuotas es la suma. "Cuándo se cobra" queda igual: pagos 1, 2, 3, 4 o 6 con el día y el monto de cada cuota.
- **Próximo paso** se saca de la ficha. Para que no queden avisos que no se pueden arreglar: las tarjetas ya no dicen "Sin próximo paso" y el punto de "para repasar" sólo salta por paso vencido (si ya había uno cargado) o por más de dos semanas sin contacto. El orden del repaso del día se ajusta igual.
- Sin migración ni redeploy; los próximos pasos que ya estaban cargados quedan guardados.
- Probado: `npm test` (294, se actualizaron los dos tests de repaso) y `npm run build`; navegador en modo local a 1440 con dos cuotas. Sin ver a 375 ni con datos reales.

## 2026-12-03 · Fase 2: estados con su significado e historial de contactos — parte 1 de 5 (pedido de Nacho)
- Se saca el estado **Esperando entrega** (no tenía sentido). Lo que ya estaba marcado así se lee como "Propuesta enviada". Quedan: Sin hablar, En seguimiento, Propuesta enviada, Ganado, Perdido y En pausa, y debajo del selector una línea dice qué significa el elegido (ej.: en seguimiento = seguimos hablando para concretar la propuesta).
- **Último contacto** pasa a ser un historial: al escribir "Qué se habló" y tocar **Anotar** (o Enter) se suma una entrada con el día, el estado en que estaba la venta y el texto. Se ven las últimas 3 y el resto en "Ver todo". Cambiar sólo la fecha sigue funcionando como antes y no suma entrada.
- Sin migración ni redeploy: `historial` (hasta 30 entradas) vive en la nota `seguimiento` existente; `hablado` y `contactoAt` siguen guardando el último.
- Plan de las otras 4 partes: Oportunidad más estética y sin Próximo paso; Mi oferta con los 4 campos renombrados; Call analizada numerada con semillas adentro; guía de ofertas estilo Hormozi para la IA.
- Probado: `npm test` (294, 5 casos nuevos en `tests/fase2-historial.test.js`) y `npm run build`; navegador en modo local a 1440 (anotar dos contactos, ver estado y texto, significado del estado). Sin ver a 375 ni con datos reales.

## 2026-12-03 · Fase 2: ideas dentro de las semillas y contacto más chico — parte 3 de 3 (pedido de Nacho)
- "Ideas para ofrecerle" ya no es una sección aparte al final: las ideas que ya estaban cargadas aparecen en **Otras ideas**, dentro de Reuniones y semillas, con **Gustó / No gustó**. Se leen así: sí = Gustó, no = No gustó, pensada o presentada = sin reacción. Tocar un botón cambia el `estado` de la idea (sacar la reacción la deja en "pensada"). Lo que dijo el cliente y el dolor que resuelve se ven debajo, y se puede borrar.
- Las ideas con Gustó o No gustó cuentan en el resumen (Se ofrece / No se ofrece). Idea nueva = semilla a mano (el formulario viejo de ideas se sacó).
- "Último contacto" y "Qué se habló" quedan en una línea más chica (campos de 34 px, etiquetas más finas, "Qué se habló" sin el "en una línea").
- Sin migración ni redeploy: las ideas siguen siendo las mismas notas `tipo: 'idea'`.
- Probado: `npm test` (289) y `npm run build`; navegador en modo local a 1440 con tres ideas sembradas (se ven en Otras ideas, el resumen las suma y cambiar la reacción guarda el estado). Sin ver a 375 ni con datos reales.

## 2026-12-03 · Fase 2: resumen y "Llevar a mi oferta" — parte 2 de 3 (pedido de Nacho)
- Arriba de las reuniones, un **resumen**: **Entra en** (las fases asignadas; si no hay, "Posible X" o "Sugerido: X"; si no, "Sin definir"), **Se ofrece** (las semillas con Gustó) y **No se ofrece** (las que No gustó). Sale de las reacciones: si se cambia una, el resumen cambia.
- En cada semilla con Gustó, **Llevar a mi oferta**: suma una línea con viñeta al campo "Oferta" de Mi oferta (sin repetirla ni pasar el tope de 3000) y la marca "Ya está en tu oferta". Queda un aviso con **Deshacer** unos 7 segundos, que devuelve el texto anterior.
- Sin migración ni redeploy: `sumarALaOferta` en `fase2.js` y la pantalla en `src/fase2/Semillas.jsx`. Ojo: si se está editando Mi oferta sin guardar, al llevar una semilla ese texto sin guardar se pisa.
- Todavía no: mover "Ideas para ofrecerle" y ordenar "Último contacto" (parte 3).
- Probado: `npm test` (289) y `npm run build`; navegador en modo local a 1440 (llevar, ver la línea en Mi oferta, deshacer). Sin ver a 375 ni con llamadas reales.

## 2026-12-03 · Fase 2: "En qué está" con reuniones y semillas — parte 1 de 3 (pedido de Nacho)
- En "En qué está", debajo del estado y del posible destino, **Reuniones y semillas**: una línea por reunión (llamada ya analizada, la más nueva abierta) con "N semillas · M gustaron". Al abrirla, cada semilla tiene **Gustó / No gustó** (tocar de nuevo saca la reacción). Abajo se puede sumar una semilla a mano, a una reunión o "Sin reunión" (queda en "Otras semillas").
- Las semillas las **propone la IA**: salen del análisis de cada llamada (lo que hay que implementar y mejorar), sin tocar la función `fase2` ni redesplegar. No se guardan hasta que alguien marca una reacción: ahí se crea una nota `semilla` con id derivado de la llamada y el texto (`idSemilla`), así la misma semilla no se duplica.
- Sin migración: nota `tipo: 'semilla'` en `project_fase2` con `texto` (no `text`, para que una versión vieja no la lea como nota común), `callId`, `origen` (ia o manual), `reaccion` (gusto, no_gusto o vacía) y `llevadaAt` (lo usa la parte 2). Lógica en `fase2.js` (`reunionesYSemillas`, `nuevaSemilla`) y pantalla en `src/fase2/Semillas.jsx`.
- Todavía no: el resumen de arriba (entra en, se ofrece, no se ofrece), "Llevar a mi oferta" y mover "Ideas para ofrecerle" (partes 2 y 3).
- Probado: `npm test` (286, 7 casos nuevos en `tests/fase2-semillas.test.js`) y `npm run build`; navegador en modo local a 1440 oscuro con dos llamadas analizadas sembradas (reaccionar, sacar, sumar una a mano; sin errores en consola). Sin ver a 375 ni con llamadas reales.

## 2026-12-03 · Fase 2: nuevo orden de la ficha (pedido de Nacho)
- Orden: **En qué está → Mi oferta → Oportunidad → Próximo paso → Grupo de WhatsApp → Últimas llamadas → Call analizada → Cómo va el desarrollo**. "Ideas para ofrecerle" sigue plegado al final.
- La sección "Cargar una llamada" pasa a llamarse **Call analizada** (mismo formulario para pegar el link o el texto y mismo análisis, en un solo lugar). Se saca el botón "Cargar llamada" de arriba, que sólo bajaba hasta ahí.
- Sólo cambia el orden y ese botón: no se tocó ninguna sección por dentro.
- Probado: `npm test` (278) y `npm run build`; navegador en modo local (orden de las secciones leído de la página, sin errores en consola).

## 2026-12-03 · Fase 2: "Cuándo se cobra" siempre a la vista (ajuste de las cuotas, pedido de Nacho)
- Se sacan el botón gris "Dividir en cuotas" y los links "Agregar cuota" / "Quitar". Debajo del precio de cada fase hay un bloque **Cuándo se cobra** con **¿En cuántos pagos?** (1, 2, 3, 4, 5 o 6): al elegir, el total se reparte en partes iguales, un pago por mes, y cada pago muestra su día (calendario y en texto: "Jue, 3 Dic, 2026") y su monto, editables.
- Con 1 pago la fila dice "Pago único" y tiene su día; el campo "Mes de la propuesta" desaparece porque el día lo reemplaza (lo ya cargado con sólo mes sigue contando en ese mes, y la fila avisa "Hoy cuenta en dic 2026: elegí el día"). Con 2 o más, el total es la suma; si se edita un monto y no llega al total repartido, la línea de abajo dice "faltan USD X" o "sobran USD X". Cambiar la cantidad de pagos vuelve a repartir y pisa los montos editados a mano.
- Modelo: un pago único con día también se guarda en `cuotas` (`normalizarCuotas`); sin día manda `monto`/`mes`. Cada pago sigue contando en el mes de su día. Sin migración.
- Probado: `npm test` (279) y `npm run build`; navegador en modo local a 1440 oscuro (2 → 3 → 1 → 2 pagos, editar una cuota y ver el aviso). Sin ver a 375 ni con datos reales.

## 2026-12-03 · Se saca la página "Oportunidades" del menú (pedido de Nacho: nadie la usa)
- Fuera el ítem del menú lateral, su ruta y la pantalla (`src/oportunidades/OportunidadesView.jsx`). El precio, las cuotas y "Cómo salió" siguen en la ficha de Fase 2 ("Oportunidad").
- **No se tocó**: el panel de oportunidades dentro de cada proyecto (`Oportunidades.jsx`, `Propuesta.jsx`), `src/lib/oportunidades.js`, la tabla `project_opportunities` ni la función `oportunidades`: los usan Fase 2 y el detalle del proyecto. `tableroOportunidades`, `filtrarFilas` y `ESTADOS_FILA` en `lib/oportunidades.js` quedaron sin uso en la app (siguen con sus tests); se pueden borrar aparte si se quiere.
- Probado: `npm test` (278) y `npm run build`; navegador en modo local (menú sin "Oportunidades", Fase 2 abre, sin errores en consola).

## 2026-12-03 · Fase 2: cobrar una propuesta en cuotas (pedido de Nacho)
- **Qué se ve**: en "Oportunidad" de la ficha, debajo del precio, **Dividir en cuotas**: reparte el total en 2 (mitad y mitad, la segunda el mes siguiente) y cada cuota tiene su monto y su día. Se pueden agregar (hasta 12), quitar, y **Volver a un solo cobro**. Con cuotas el total es la suma y no se edita a mano.
- **Cada cuota cuenta en su mes** (decisión de Nacho): con USD 8.000 en 4.000 el 12/12 y 4.000 el 12/01, diciembre suma 4.000, enero 4.000 y "Todos los meses" 8.000. El filtro por mes, los totales de arriba (abierta, cerrado, perdido) y las columnas por fase lo respetan; el filtro ofrece los meses de las cuotas. Un cliente perdido pasa sus cuotas abiertas a perdidas, mes por mes. El CSV lista las cuotas.
- **Sin migración**: las cuotas viajan en la misma nota `oportunidad` (`cuotas: [{ monto, fecha }]`). Con 2 o más, `monto` es la suma y `mes` el de la primera, así lo que ya leía `monto` y `mes` sigue igual; con 0 o 1 cuota no se guarda nada (`normalizarCuotas` / `cuotasDe` en `fase2.js`). Lo cargado antes funciona sin tocarlo.
- Probado: `npm test` (278, 8 casos nuevos en `tests/fase2-cobros.test.js`) y `npm run build`; navegador en modo local a 1440 oscuro (dividir 8.000, ver diciembre 4.000 / enero 4.000 / todos 8.000). Sin ver a 375 ni con datos reales; el texto de la oferta para copiar no menciona las cuotas.

## 2026-12-03 · Fase 2: "Posible destino" en Sin asignar (pedido de Nacho)
- **Qué se ve**: en "Sin asignar" cada tarjeta suma un chip con la fase a la que iría (*Posible Fase 2 / Fase 3 / Marketing / Mantenim.*) y, debajo, el porqué en una línea. Si nadie eligió, queda "Sin definir" (punteado). En esa columna la línea de último contacto se saca para que la tarjeta no crezca; sigue en la ficha y en "Repaso del día".
- **Se elige a mano en la ficha** ("Posible destino" + "Por qué, en una línea", sólo si el proyecto no tiene fase asignada). La app sólo **sugiere** (chip punteado "Sugerido: Fase 2" y botón **Aplicar** en la ficha, a partir de `sugeridas`); nunca guarda sola. Cambiar el destino lleva Deshacer.
- **Sin migración**: `destino` y `destinoMotivo` viajan en la misma nota `seguimiento` del proyecto (`fase2.js`, `destinoPosible` en `fase2Tablero.js`). No cambia en qué columna está el proyecto: eso lo sigue marcando arrastrar a una fase.
- Probado: `npm test` (270, 3 casos nuevos en `tests/fase2-comercial.test.js`) y `npm run build`; navegador en modo local a 1440 oscuro (elegir destino, escribir el porqué, ver la tarjeta, Deshacer). Sin ver con datos reales ni a 375.

## 2026-12-03 · Fase 2: todos los proyectos con su estado comercial y repaso del día (pedido de Fede, daily del 03/12)
- **Todos adentro**: el tablero muestra todos los proyectos de clientes sin sumarlos a mano (antes 10 de 29). Los que nadie ubicó van en "Sin asignar", a lo ancho arriba de las fases. Se fueron "Agregar proyecto" y "Sacar del tablero"; las filas `tablero` de `project_fase2` quedan porque guardan el trabajo de la oferta.
- **Estado comercial** en la tarjeta (`src/fase2/Comercial.jsx`, `COMERCIAL` en `fase2Tablero.js`): Sin hablar, En seguimiento, Propuesta enviada, Esperando entrega, Ganado, Perdido, En pausa. Lo que marca la persona manda; si nadie marcó sale de la etapa del upsell y de la etapa del proyecto (`estadoComercial`). Se cambia desde el chip de la tarjeta o de la fila, optimista y con Deshacer.
- **Último contacto y próximo paso** en la tarjeta. El contacto es lo más reciente entre lo anotado a mano, el último mensaje del grupo de WhatsApp (`wa_groups.last_team_msg_at` / `last_client_msg_at`) y la última call. Punto de color = para repasar: abierto sin próximo paso, con el paso vencido o con más de `DIAS_REPASO` (14) días sin contacto.
- **Perdido pide el motivo** (lista corta + texto) y queda a la vista. La plata abierta de un perdido cuenta como perdida sin tocar la propuesta (`totalesOportunidad`).
- **Repaso del día**: segunda vista de la misma pantalla (se recuerda en `localStorage`, `f2_vista`). Dona por estado (filtra al tocar la leyenda), a cuántos se les puede vender algo, plata abierta y una fila por proyecto ordenada por lo que más urge (`repasoDelDia`).
- **Chat del grupo** en la ficha: últimos 30 mensajes de `wa_messages` del grupo vinculado al proyecto, leídos con la sesión (RLS `pm_puede_ver()`), sin función ni clave nueva.
- **Sin migración**: todo vive en una nota `tipo: 'seguimiento'` por proyecto (id `seguimiento-<proyecto>`). "Qué se habló" va en `hablado` y no en `text`, para que la función `fase2` desplegada no la tome como nota común: no hace falta redesplegarla.
- Probado: `npm test` (267) y `npm run build`; navegador en modo local a 1440 y 375 (cambiar estado, perder con motivo, anotar contacto, Deshacer); el modelo corrido contra los datos reales (29 proyectos, 23 con grupo) y el insert de la nota ensayado en la base con rollback. Sin ver con sesión real: el chat del grupo y el último contacto por WhatsApp en pantalla.

## 2026-11-30 · Notas en el tablero Fase 2 (pedido de Nacho)
- Caja `Notas` arriba en la columna derecha del proyecto elegido (`src/fase2/Notas.jsx`): anotar, editar tocando la nota y borrar, con Deshacer en editar y borrar. El borrador queda en `localStorage` (`f2t_nota_<proyecto>`).
- Son las mismas filas `kind: nota` de la sección Fase 2 del detalle (se ven en los dos lados y la IA las lee al armar la propuesta). Sin migración.
- De paso: el texto de los botones violetas del tablero se leía mal en tema claro (`.f2t-go` usa `--accent-contrast`).
- Probado: `npm test` y `npm run build`, navegador en modo local (1440 oscuro, 375 claro); permiso de Nacho para insertar y editar ensayado en la base con rollback.

## 2026-11-28 · Tablero "Fase 2" en el menú: calls de Fathom → qué venderle y cuánto (pedido de Manuel y Nacho)
- Nueva entrada del menú `Fase 2` (`route.view === 'fase2'`, `src/fase2/Fase2Tablero.jsx`), visible con el mismo criterio que la sección Fase 2 (`puedeVerFase2`: un rol developer no la ve). Arriba las tarjetas de los proyectos elegidos y la punteada "Sumar proyecto"; abajo el proyecto elegido: **qué le podemos vender (con precio), total, próxima llamada y lo que hablaron**. Nacho no usaba el análisis largo por call ("no me ayudó a aclarar lo que quería venderles"): quería cargar 2 o 3 calls y que salga la propuesta con cotización para mostrarla en la última llamada.
- "Cargar Fathom" acepta varios links y sugiere los que ya están vinculados al proyecto (calls de la app, `fathom_calls` y links dentro de los datos del proyecto, `sugerenciasFathom`). Cuando terminan de bajarse, la propuesta se arma sola (`armar_propuesta`, 202 y segundo plano). Precio editable y "Sacar de la propuesta" en el cajón de cada ítem; "Copiar" deja el texto listo para pegar. Deshacer en sacar proyecto, quitar call, cambiar precio, sacar ítem y rehacer.
- Base: `project_fase2` suma los tipos `tablero` y `propuesta` y la función `fase2_guardar_propuesta` (`docs/migrations/2026-11-28-fase2-tablero.sql`, APLICADA). Edge `fase2` y `oportunidades` REDESPLEGADAS.
- **Arreglo de raíz: ninguna call de Fathom se podía bajar** (`fathom_accounts` estaba vacía y las calls son de la cuenta de Nacho). Ahora, si la call no está en las cuentas cargadas, la función lee el link público de share (`datosDeShare` + "copiar transcripción", `textoDeTranscripcionCopiada`): anda con cualquier link fathom.video/share/… sin cuenta. Probado en node con la call real de Miguel (41 mil caracteres); dentro de la función no se pudo probar sin una sesión de usuario.
- Probar el prompt sin la función: `envkit run -g --only SUPABASE_ACCESS_TOKEN,API_KEY_CLAUDE_VENTAS -- bash -c 'ANTHROPIC_API_KEY=$API_KEY_CLAUDE_VENTAS node scripts/fase2-propuesta-prueba.mjs <proyecto>'` (Plataforma de Afiliados: 25 s, ~37 mil tokens).
- Tests: `tests/fase2-tablero.test.js` (13). Navegador: banco local con el store simulado y la propuesta real (1440 oscuro y claro, 390); no se probó logueado contra la base.

## 2026-11-28 · El portafolio se traduce solo
- Edge function `portafolio-traducir` (DESPLEGADA, verify_jwt off, puerta `x-catalogo-secret` contra `catalogo_web_config.secret`): traduce al inglés lo que falta de `portafolio_en` y avisa a la web. La despierta pg_cron `portafolio-traducir` todos los días a las 12:30 UTC (`docs/migrations/2026-11-28-portafolio-traducir-cron.sql`). `?seco=1` dice qué traduciría sin gastar. Comparte con `scripts/portafolio-traducir.mjs` la lógica de `src/lib/traduccion.js`: si cambia, redesplegar con `supabase functions deploy portafolio-traducir --project-ref yzmtzyuncekspgtsetwk --use-api --no-verify-jwt --yes`.
- Editar proyecto tiene "Mostrar en la web de Insights" (`data.portafolio.web`), #76.

## 2026-11-23 · Fase 2 por proyecto: link de Fathom, análisis de la call y plan para el upsell
- La sección "Fase 2" **reemplaza a "Oportunidades" en el detalle del proyecto y en el panel del Recorrido/Oficina** (pedido de Nacho): notas libres, link de Fathom ("Traer call") o texto pegado, análisis por call y un plan "Cómo llevarlo a Fase 2". `OportunidadesSection` ya no se monta ahí; el tablero "Oportunidades" de todos los clientes (`OportunidadesView`) sigue como estaba. Spec: `docs/superpowers/specs/2026-11-23-fathom-resumen-fase2-design.md`; plan: `docs/superpowers/plans/2026-11-23-fase2-fathom.md`.
- Análisis por call: resumen, Cargar / Mejorar / Implementar con la cita del cliente, objeciones, señales de compra y pendientes. "Pasar a oportunidad" crea una oportunidad `mejora` (sin duplicar títulos parecidos) y deja el vínculo en el ítem; esas oportunidades se ven en el tablero de Oportunidades. El plan se marca desactualizado cuando hay calls o notas nuevas y se rehace a pedido.
- Base: tabla por fila `project_fase2` (`docs/migrations/2026-11-23-fase2.sql`, ensayo en `.ensayo.sql`: equipo lee/crea/edita, lector lee y no escribe, ajeno 0 filas, anon bloqueado, sin DELETE). **Acceso (pedido de Nacho): sólo personas autorizadas; un developer no ve la Fase 2.** Ven los de acceso completo y lectura (`pm_puede_ver_fase2()`), editan sólo los de acceso completo (`pm_puede_editar_fase2()`), y las dos dejan afuera a cualquier rol developer aunque tenga acceso completo (`is_team()` mira el acceso y no el rol); colaboradores y clientes ya quedaban afuera. La pantalla esconde la sección con el mismo criterio (`puedeVerFase2`/`puedeEditarFase2` en `src/lib/fase2.js`) y la función `fase2` exige `pm_puede_editar_fase2`. Únicas escrituras de la función: `fase2_guardar_call` y `fase2_guardar_plan` (definer, sólo service role). **PENDIENTE: aplicar la migración (se decidió saltear el ensayo; los permisos de developer no están ensayados en la base).**
- Edge function `fase2` (acciones `analizar_call` y `armar_plan`, verify_jwt off, `is_team()` con el JWT de quien llama): baja la call con las cuentas de `fathom_accounts` (el token no sale de la función), limpia mails/teléfonos/claves con `limpiarTexto` y analiza con `MODELO`. El texto de la call se lee de la base, nunca viaja del navegador a la IA. **PENDIENTE: desplegar** `fase2` y `oportunidades` (`supabase functions deploy <nombre> --project-ref yzmtzyuncekspgtsetwk --use-api --no-verify-jwt --yes`); hay que redesplegar las dos si cambia `src/lib/fase2.js`.
- `armarContexto` suma "Fase 2: calls y notas con el cliente" (plan, últimas 6 calls analizadas y 8 notas, con tope de 7.000 caracteres): "Buscar oportunidades" y "Volver a pensar" mejoran con cada call.
- API de Fathom: **PENDIENTE** correr `FATHOM_API_KEY=... node scripts/fathom-probe.mjs` para saber si el endpoint de reuniones devuelve la transcripción o solo el resumen (`textoDeReunion` acepta las dos). Un link de una cuenta de Fathom que no esté cargada en la app no se puede bajar: la pantalla ofrece pegar el texto.
- Los estilos de la sección son propios (`.f2-*`): antes dependía de los de Oportunidades.
- **Arreglo (23/11, con la primera call real): la tarjeta quedaba trabada en "Analizando".** La pantalla esperaba la respuesta de la función y, con una call larga, Supabase cortaba la conexión (~150 s) sin que nadie anotara el error. Ahora `analizar_call` contesta 202 enseguida y trabaja en segundo plano (`EdgeRuntime.waitUntil`) con un tope de 330 s: el resultado o el error siempre queda en la fila. La pantalla mira la fila cada 5 s mientras haya una call en curso (`mergeRemote` en `useRowCollection`: toma lo del servidor sin volver a guardarlo, para no pisar el resultado con una copia vieja) y una call sin novedades por más de 6 minutos (`llamadaTrabada`) muestra "Probar de nuevo". Esfuerzo del modelo bajado a `medium`, `maxRetries` 0 y topes de tokens/tiempo más cortos; el plan sigue contestando en la misma llamada pero con `timeoutMs` 110 s. **Hay que redesplegar la función `fase2`.** Tests: 19 en `tests/fase2.test.js` (188 en total).
- **Lectura (23/11, pedido de Nacho con la primera call real):** el análisis salía como tres columnas largas y pegadas. Ahora el resumen va en su caja, las listas van apiladas y ordenadas Implementar / Mejorar / Cargar (cada una con su color y su cantidad), cada ítem en su fila con la cita del cliente como una cita con barra al costado y el botón "Pasar a oportunidad" a la derecha; objeciones, señales de compra y pendientes quedan en tres columnas más chicas, y el plan usa el mismo formato. En celular las filas se apilan. Sólo cambia la presentación (`Fase2.jsx`).
- `npm test` 186 en verde (18 casos nuevos: 17 en `tests/fase2.test.js` y 1 en `tests/oportunidades.test.js`), `npm run build` verde. Navegador en modo local con entradas sembradas en `rc_fase2_v1`: 1440 oscuro y claro, 390 oscuro sin scroll horizontal; notas, "Pasar a oportunidad" y aviso de duplicado probados. Sin la base no se probaron "Traer call", "Pegar el texto" ni "Rehacer plan" (necesitan la función desplegada).

## 2026-11-16 · Logo real de cada proyecto en vez de las iniciales (pedido de Manuel)
- `project.logo` (en `data`, sin columna) es la ruta del archivo en el bucket privado `project-logos` (`<projectId>/<hash>.webp`, por contenido). Migración `docs/migrations/2026-11-16-logos-de-proyectos.sql`, APLICADA; ensayo revertido en `.ensayo.sql`: equipo sube/lee/cambia, lector lee y no sube ni cambia, ajeno 0, anon 0 y 42501, sólo webp/png/jpeg hasta 1 MB.
- Un solo avatar para toda la app: `src/ui/ProyectoAvatar.jsx` (Oportunidades, Oficina, Recorrido y su panel, Bot). Las iniciales quedan siempre debajo y el logo aparece recién cuando cargó: sin cuadro roto ni salto. Toma tamaño y radio de la clase de cada vista. La URL es firmada por 30 días, todas las de una pantalla en un solo `createSignedUrls`, cacheadas en `localStorage.ip.logos.firmas.v1`; el archivo es inmutable (cache 1 año).
- Subir, cambiar o sacar: el cuadrito al lado del nombre en el detalle del proyecto (`src/ui/LogoEditable.jsx`). Se achica en el navegador a un webp de 192 px (`src/lib/logoImagen.js`): recorta lo transparente, centra con margen, aplana sobre blanco (o sobre oscuro si la tinta es clara); el SVG se dibuja como `<img>`, así que se rasteriza sin correr scripts. Sacar lleva Deshacer 6 s y se guarda al vencer. Sin base (modo local) el logo queda como `data:` en el navegador.
- `soloLectura.esEscritura`: firmar una URL (`/storage/v1/object/sign/`) es un POST que sólo lee; un lector tiene que ver los logos (y de paso las imágenes del bot).
- Lógica pura en `src/lib/logos.js` con `tests/logos.test.js` (ruta válida, iniciales, encuadre, fondo, parseo de íconos del HTML y del manifest, orden de fuentes, vigencia de la firma).
- Relleno: `scripts/logos-rellenar.mjs` (`--seco` baja candidatos y propone; `--aplicar --elegidos <json>` sube y escribe sólo `logo` subiendo `updatedAt`). Corrido el 16/11: 14 de 32 con logo, todos mirados a ojo. Los otros 18 no tienen tienda, sitio ni repo con un ícono que sirva (o el sitio es una plantilla, un dominio estacionado o la agencia de otro): quedan con iniciales hasta que alguien lo suba a mano.

## 2026-11-16 · Sección "Oportunidades": todos los clientes en una pantalla (pedido de Manuel)
- Nueva entrada del menú (`Oportunidades`, entre MVPs y Calls, `route.view === 'oportunidades'`, `src/oportunidades/OportunidadesView.jsx`). Contesta "a quién le podemos ofrecer algo y qué" sin abrir 30 proyectos: una fila por cliente a la izquierda, sus ideas a la derecha. La derecha es la MISMA `OportunidadesSection` del detalle del proyecto (prop `embedded`: sin el título `pd-h`, con la barra de "Pensadas el … / Volver a pensar" y la grilla de varias columnas), así que ofrecer, descartar, deshacer y el cruce con Finanzas se comportan igual en los dos lados y no hay lógica duplicada.
- Cabecera con 4 números: ideas para ofrecer, cuánto suman de una vez, cuánto por mes y cuántos clientes nadie miró todavía. Filtros: pestañas (Todos / Para ofrecer / Sin explorar / Ya decididas), búsqueda (cliente, proyecto, título, por qué y señal) y chips por categoría con su conteo.
- **"Buscar en los N que faltan"** es la única puerta a gastar en la IA desde acá: pide confirmación diciendo cuántas consultas son y cuánto tarda, va de a un proyecto (secuencial, nunca en paralelo), muestra en cuál está y se puede cortar en el medio. Nunca arranca solo; un lector o la app sin conexión no lo ven.
- Lógica pura nueva en `src/lib/oportunidades.js` (`tableroOportunidades`, `filaOportunidades`, `filtrarFilas`, `esVendible`), con 3 casos en `tests/oportunidades.test.js`: internos y cancelados quedan afuera, el orden es "lo que hay para ofrecer primero y por plata", y el filtro cruza pestaña, categoría y texto.
- `Tarjeta` pasa a `forwardRef`: `AnimatePresence mode="popLayout"` mide el hijo que sale y sin el ref React avisaba en consola.
- `.claude/launch.json` suma `app-proyectos-local` (`npm run dev` en el 5174, sin envkit): levanta la app con los datos semilla, sin tocar producción ni gastar en la IA. Las oportunidades de prueba se siembran en `localStorage.rc_oportunidades_v1`.
- Verificado en el navegador a 1440 y 390, oscuro y claro: lista → detalle, pestañas, chips, búsqueda, confirmación del lote, "Ya decididas" con "Ya vistas", y en celular el detalle reemplaza a la lista y sube al principio solo (botón "‹ Clientes" para volver). `npm test` 134 en verde, `npm run build` verde.

## 2026-11-13 · Oportunidades por proyecto (call del equipo del 13/11)
- Sección "Oportunidades" en el detalle del proyecto (debajo de Notas del servicio) y en el panel del Recorrido/Oficina. "Buscar oportunidades" le pide a Claude (`claude-opus-5-5`, effort high, salida con JSON schema, `fallbacks: "default"`) de 3 a 5 ideas concretas: título, por qué, la señal del proyecto que la dispara, categoría (Fase 2, plan mensual, marketing, ciberseguridad, nuevo sistema, mejora, otra), estimado en USD si hay base y la frase para abrir la charla. Queda guardada con su fecha; "Volver a pensar" reemplaza sólo las que nadie tocó.
- "La ofrecí" la deja `ofrecido` en el tablero de Upsell de Speed Funnels (con quién y cuándo, entra en el historial y en el resumen semanal); "No va" la pasa a "Ya vistas" y se puede deshacer. Las ya ofrecidas o descartadas viajan al prompt para no repetirlas.
- Base: tabla por-fila `project_opportunities` (`docs/migrations/2026-11-13-oportunidades.sql`, APLICADA; ensayo revertido en `.ensayo.sql`: equipo lee/crea/edita, lector lee y no escribe, ajeno 0 filas, anon 42501, sin DELETE). `project_id` es columna generada del JSON. `oportunidades_reemplazar` y `oportunidad_aplicar` (definer, sólo service role) son las únicas escrituras de la edge function; `oportunidad_aplicar` mezcla con `||` y sube `updatedAt` por encima del que había, para que un navegador con el reloj adelantado no ignore el resultado.
- Edge function `oportunidades` (DESPLEGADA, verify_jwt off: valida `is_team()` con el JWT de quien llama; un lector o un colaborador reciben 403). Importa `src/lib/oportunidades.js` (puro, `tests/oportunidades.test.js`): se despliega desde la raíz con `supabase functions deploy oportunidades --project-ref yzmtzyuncekspgtsetwk --use-api --no-verify-jwt --yes`. Al modelo no viajan mails, teléfonos, contraseñas, bóveda ni credenciales.
- Keys: secrets `ANTHROPIC_API_KEY` (cuenta personal, `API_KEY_ANTHROPIC_CUENTA_SECUNDARIA`) y `ANTHROPIC_API_KEY_RESPALDO` (Insights, `ANTHROPIC_API_KEY_CREDITOS`). Salta a la de respaldo con 400 de saldo, 401, 403 y 429.
- Cruce con Finanzas de Speed Funnels: lo hace `if_upsell_desde_proyectos` allá (por `if-proyectos`, con el secreto del puente que ya está en `sf_puente_config`). Escalera: cliente elegido a mano → ventas que el puente empareja → mail → nombre del proyecto de Finanzas → nombre del cliente; dos clientes en un escalón no eligen. Sin cliente, la tarjeta muestra "Elegir el cliente" con los clientes de Finanzas con ventas, y la elección queda guardada. Al 13/11 cruzan solos 25 de 31 proyectos.
- UI: el click se refleja en el mismo frame (estado local que gana hasta que llega la fila de la base); generando hay skeleton en la sección, nunca en la pantalla; error visible con "Probar de nuevo".

## 2026-11-12 · Acceso de lectura para Mati y Axel (pedido de Manuel)
- Acceso nuevo `read` en team_members ("Lectura · ve todo, no edita" en Usuarios). Ven lo mismo que un fundador, pueden recorrer, abrir, filtrar y mover la cámara o las salas de la Oficina (eso vive en localStorage), pero ningún cambio de datos se guarda.
- Base: `pm_puede_ver()` reemplaza a `is_team()` en las 25 políticas SELECT; las de escritura siguen con `is_team()`. La bóveda, las altas y `mvp-sync` siguen exigiendo `full`. Migración en `docs/migrations/2026-11-12-acceso-lectura.sql`, aplicada.
- Front: `src/lib/soloLectura.js` frena en los stores antes del optimista y en el fetch de Supabase (tablas y storage); `src/ui/SoloLecturaAviso.jsx` muestra el aviso sólo si el intento vino de un click o tecla. Pill "Solo lectura" en el header.
- Cuentas: Mati y Axel entran con el mismo mail y contraseña que en Speed Funnels (se copió el hash de `rlausjxxgmtapvozrttw` a `yzmtzyuncekspgtsetwk`). Si cambian la clave en Speed Funnels no se sincroniza sola.

## 2026-11-03 · Oficina con salas móviles, zoom y Nuevo sistema (pedido de Manuel)
- Cada sala se arrastra como en Miro: mouse a los 5 px, touch apretando 260 ms (si el dedo se desliza antes, es pan). Va pegada al puntero con sus proyectos, un recuadro punteado marca la baldosa libre donde cae (`freeSpot`: entera y con 1 de separación, nunca dos salas encimadas) y Escape la devuelve. Flechas con la sala enfocada también la mueven. La posición va en `localStorage` (`ip.oficina.salas`), por navegador, igual que el lienzo del Recorrido; "Ordenar" vuelve al original.
- Cámara en `src/insights/useViewport.js`: ruedita y pinch hacen zoom hacia el cursor, el fondo se arrastra, botones Ajustar y 100 %. Todo en motion values: un render de la vista por wheel se nota. El zoom interpola k, x e y con el mismo factor para que el punto bajo el cursor no se corra.
- Las salas se dibujan en el origen y las mueve `RoomSpot`. Los pasillos ya no son polígonos fijos: `route`/`corridor` en `iso.js` los recalculan (recto si se enfrentan, una curva si no) y `paintLinks` escribe `points` a mano: si fuera un prop de React saltarían a su forma final un cuadro antes del resorte.
- Etapa y tramo `nuevo` ("Nuevo sistema", grupo En obra, `--pink`), en la Oficina y en el Recorrido: funciona como Fase 2 (`resale` en stages.js: sella `devAt`, cuenta sus días, pide confirmación si el proyecto venía cobrando) y es también oferta de Upsell. Sin migración: `stage` es texto.
- Tocados: stages.js, journey.js, iso.js, InsightsView, useViewport (nuevo), RecorridoCanvas/View, ProjectPanel, InsightsApp. `tests/oficina.test.js`.

## 2026-10-31 · Pestaña INSIGHTS: la oficina isométrica (pedido de Manuel)
- Primera entrada del sidebar. Cada sala es un tramo del Recorrido (`journeyLane`, mismos umbrales que guarda el Recorrido en este navegador) y cada proyecto de cliente es una ficha que, cuando cambia de etapa por realtime, camina sola a la sala nueva (misma `key`, spring de framer).
- Tocar un proyecto abre la ficha en un panel lateral, sin navegar; "Abrir el proyecto completo" es la única salida al detalle. Tocar una sala lista quiénes están.
- SVG + HTML, sin Three.js: la geometría está en `src/insights/iso.js` (puro) y la vista en `src/insights/InsightsView.jsx`. Más de 12 proyectos en una sala se muestran 11 + "+N".

## 2026-10-30 · Recorrido: ramas Partners y Plan anual (call del 30/10, pedido de Fede)
- Etapas nuevas `anual` y `partner` (grupo "Acuerdos") y tramos del Recorrido con el mismo nombre. No tocan el lifecycle ni el cobro mensual (el aviso de cobro se oculta en esas etapas). Sin migración: `stage` es texto y los datos van en el JSON del proyecto (`annual.startAt`, `partner.{pct,note}`).
- Lógica en `src/lib/agreements.js`. Plan anual: cuenta los días que quedan del año desde `annual.startAt` (editable en el panel del Recorrido; por defecto, el día en que entra a la rama) y alerta con `annualWarnDays` (60) y `annualCritDays` (15) en Umbrales.
- Tocados: stages.js, journey.js (carriles, `laneDropStage`, layout del lienzo), parts.jsx, ProjectPanel.jsx, RecorridoView/Canvas, contextExport.js (secciones nuevas 6 y 7), card de la grilla.

## 2026-07-20 · Fin del clobbing: migración del blob `app_state` a tablas por-fila

### Problema (causa raíz, verificada)
El estado compartido vivía en **un documento monolítico** (`app_state`, 1 fila JSONB de ~1.6 MB, dominado por `projects`). Cada cambio reescribía el blob entero (`upsert`) → **last-write-wins**. Además `app_state` **no estaba en la publicación de realtime** y **no tenía resync al reconectar**, así que las pestañas nunca veían los cambios ajenos y, al guardar, colapsaban la base a su versión vieja. Esto borraba trabajo de otros. `plans`/`tasks` ya se habían blindado antes (commit `d9a5c76`); faltaba el resto.

### Solución (patrón por-fila, generalizado)
`src/InsightsApp.jsx`:
- **`useRowCollection`** (sección 6d): factory genérica que generaliza `usePlans`/`useTasks`. Una fila por entidad (`id text pk, data jsonb, updated_at, deleted_at`), merge por `updatedAt`, soft-delete (tombstone), **resync al reconectar** el socket, flush en `pagehide`/`visibilitychange`, cache local (offline instantáneo), realtime por tabla.
- **8 colecciones migradas** a tablas propias: `projects, clients, team_members, calls, activity, sops_categories, sops_processes, assistant_chats`.
- **`dataView`** en `AppShell` ensambla la forma histórica de `data` (para no tocar los cientos de reads `data.*`). Toda MUTACIÓN pasa por acciones de store (`create/patch/upsert/remove`) — nunca por `setData`.
- `useAppData` (blob) quedó **sin llamadas** (código muerto inerte; se puede borrar en un pase de limpieza).

Supabase (proyecto `yzmtzyuncekspgtsetwk`):
- Tablas nuevas con RLS `authenticated` (idéntico a `plans`/`tasks`) + en la publicación `supabase_realtime` + índice parcial `where deleted_at is null`.
- Backup pristino del blob en `app_state_backup_pre_split` (el blob original queda intacto → rollback trivial).
- Datos migrados (idempotente): projects 12 · clients 13 · team_members 6 (excluye `u4`) · calls 1 · activity 109 (actor desconocido→Nacho) · sops_cat 1 · sops_proc 1 · assistant_chats 3.

`supabase/functions/*` (actualizadas para leer/escribir tablas por-fila; **NO están desplegadas** hoy — `list_edge_functions` vacío, comentario `/* fn no desplegada */`):
- `onboarding-signup` — inserta filas (clients/projects/activity) en vez de reescribir el blob (elimina otro vector de clobbing).
- `project-share` — lee projects/team/clients/calls de las tablas.
- `fathom-sync` — matchea contra clients/projects de las tablas.

### Verificado
- **Build**: `npm run build` verde (816 módulos).
- **Permanencia (DB, sentencias reales del store)**: pestaña vieja que guarda NO pisa lo de otro (B sobrevive) ✓; tombstone NO resucita por un edit viejo ✓.
- **Runtime (preview modo local)**: `AppShell` monta, 8 stores instancian, reads via `dataView`, crear proyecto → navegar a detalle, **cero errores de consola**.
- **Integridad de datos**: 0 proyectos sin `updatedAt`/`sprints`, 0 clientes sin `company`, 0 fuga de `u4`, p8 con sus 12 sprints.

### Auditoría adversarial (code-reviewer) + fixes aplicados
Invariantes anti-clobbing **confirmadas** (soft-delete de una vía, payload upsert siempre `{id,data,updated_at}`, guard por `updatedAt`, resync, flush, wiring de AppShell, rules of hooks). **Sin camino de pérdida permanente de datos.**
Fixes aplicados (robustez del borrado — transitorios/self-healing, pero corregidos):
- Set `deletedIds` en la factory: `loadRows` ya no resucita una edición pendiente de una fila borrada en otra pestaña; el eco fuera de orden no re-agrega algo recién borrado; `remove` marca el tombstone local.
- `dataView.team` filtra `REMOVED_MEMBER_IDS` (defensa en profundidad; `u4` ya excluido en la migración).
Diferidos (menores, anotados): badge de sync no refleja "saving" de plans/tasks (cosmético); sin gating de inputs mientras `!ready`; borrar el código muerto `useAppData` (inerte, 0 callers); `create` de la factory es más defensivo que `usePlans/useTasks` ante doble-click (pre-existente).

### PENDIENTE (deploy / cutover)
1. **Re-sync final** blob→tablas antes de deployar (captura ediciones hechas en la app vieja desde la migración): `ON CONFLICT (id) DO UPDATE`. (El blob es la verdad hasta el instante del cutover porque el código viejo lo escribe.)
2. **git push** a `origin` (developers-insights/app-proyectos) → GH Actions dispara deploy Render.
3. **El equipo debe refrescar** (hard reload) para pasar a la versión nueva. Durante la ventana de deploy, ediciones en la app vieja van al blob; el re-sync del paso 1 las cubre si se corre justo antes.
4. **Edge functions**: desplegar las 3 versiones nuevas cuando se usen. ⚠️ El cliente llama `project-share-` (con guión final) pero la carpeta es `project-share` — resolver el slug (renombrar deploy a `project-share-` o actualizar el cliente a `project-share`).

### Rollback
Redeployar el commit anterior (código viejo lee el blob, intacto). Backup adicional en `app_state_backup_pre_split`.

---

# 2026-08-01 · Rework de diseño + ciclo de vida de proyectos

Sesión larga con 6 agentes en serie/paralelo sobre `src/InsightsApp.jsx` (6953 → 7664 líneas)
y 5 módulos nuevos. `npm run build` verde en cada corte.

## Decisiones de producto (tomadas por Manuel en esta sesión)
- **El % de avance sale del plan**, contando TODAS las tareas (equipo + cliente). El sistema
  viejo de sprints (`project.sprints`) se **eliminó entero** (−764 líneas).
- **Tres fases de ciclo de vida** por proyecto: 1 Desarrollo (contador de días ascendente,
  arranca en el onboarding) · 2 Prueba + marketing gratis (30 días, cuenta regresiva) ·
  3 Mantenimiento (cobro mensual, aviso 7 días antes). **El cambio de fase es manual**; el
  sistema solo sugiere (plan al 100% → fase 2; prueba cumplida → fase 3) y nunca mueve nada solo.
- **Visibilidad por rol**: `role === 'dev'` ve solo los proyectos donde es el dev asignado, con
  switch "ver todos" apagado por defecto. `pm` / `fundador` / sin rol ven todo. NO es un control
  de seguridad (todos están autenticados y pueden leer todo): es comodidad de la interfaz.
- **Card**: anillo de progreso circular (verde), contador de días + fase, último avance, estado
  arriba a la derecha. Sin tags, sin iniciales, sin email, sin engranaje. Toda la card abre el detalle.
- Iconos: set duotono propio (`src/ui/icons2.jsx`, 65). Se descartó generarlos con Gemini (raster,
  no heredan color del tema) y se descartó Phosphor (9 de los necesarios no existían ahí).
- Logo: **sin cambios**, se mantiene el cuadrado naranja con la "I".

## Archivos nuevos
- `src/lib/lifecycle.js` — fases, contadores, `suggestedTransition`, `billingNotice` (aviso 7 días
  antes, uno por ciclo mensual, anti-duplicado contra `lastNoticeSentAt`).
- `src/lib/progress.js` — `projectProgress` / `progressBreakdown` desde el plan.
- `src/lib/visibility.js` — filtro por rol.
- `src/ui/icons2.jsx` — 65 iconos duotono (drop-in de `I`).
- `src/emails/maintenanceNotice.js` + `preview.html` — mail de aviso de cobro (tablas + CSS inline,
  bulletproof VML, escape de valores y `safeHref`). **El envío NO existe todavía**: se copia a mano.
- `docs/migrations/2026-08-01-lifecycle.sql` — **APLICADA** (backfill `lifecycle` en los 14 proyectos
  + normalización de roles por email).
- `docs/migrations/2026-08-01-drop-sprints.sql` — **NO aplicada**. Vacía `data->'sprints'` con backup
  previo. Los sprints siguen en la base, inertes.

## Edge Function
`project-share` reescrita: el payload del cliente sale del plan (`kpis` + `plan.weeks`), no de sprints.
**Deployada y verificada en vivo** (Chamber OS: 62%, 29/47 tareas, 17 semanas; contraseña mala → 401).
Del plan solo viaja lo público: sin `detalle` operativo, sin bloqueos, sin notas internas.
⚠️ Deploy por API: usar **multipart** `POST /v1/projects/{ref}/functions/deploy?slug=…`.
El `PATCH …/functions/{slug}` con `{"body": …}` sube el código VACÍO y deja la function en BOOT_ERROR.

## Bugs encontrados por la revisión y corregidos (con evidencia)
1. `EditProjectModal` hacía reemplazo total al guardar → pisaba `lifecycle` (fase y aviso de cobro),
   `activity`, `avances`, `clientTasks` si el proyecto cambiaba mientras el modal estaba abierto.
   Ahora mergea sobre el proyecto vivo con whitelist de campos del formulario.
2. `suggestedTransition` leía el `progress` legacy de proyectos sin plan → sugería empezar a facturar
   mostrando "Tareas del plan: 0". Ahora exige un plan con tareas reales.
3. El botón del mail se renderizaba fuera de la tarjeta (foster parenting de una `<table>` anidada).
4. Copiar el mail sellaba el aviso como enviado; ahora solo lo sella el botón explícito.
5. `const NOW = new Date()` a nivel de módulo congelaba "último avance" en pestañas de días.
6. `docs/migrations/…drop-sprints.sql` declaraba la PK como `uuid` (los ids son `text`) → abortaba entero.

## PENDIENTE
1. **Mirar la app con ojos humanos**: en este entorno el Browser pane no compone frames
   (`document.hidden === true`), así que todo se verificó midiendo el DOM. Nadie vio un píxel.
2. `git commit` + push a `origin` → GH Actions deploya a Render.
3. Correr `docs/migrations/2026-08-01-drop-sprints.sql` cuando la UI esté validada en producción.
4. Envío real del mail de mantenimiento (falta proveedor: Resend + dominio verificado + cron).
5. Valentín Toledo quedó sin rol (no tiene email cargado) → ve todos los proyectos.

---

# 2026-08-07 · La ETAPA reemplaza al estado; la consola pasa al encabezado

## Qué cambió
- **`project.stage`** (`src/lib/stages.js`) es el único eje de clasificación: Desarrollo · Free Maint. ·
  Starter · Kaizen · Scale. Reemplaza a `project.status` (activo/pendiente/pausado/entregado) y al
  stepper visual "Ciclo de vida" del detalle. La etapa **manda** sobre `lifecycle.phase`
  (desarrollo→1, free→2, planes pagos→3) vía `applyStage()` → `advancePhase()`, así que el cobro
  recurrente y su aviso siguen intactos. Los proyectos viejos derivan su etapa de la fase.
- **Retroceder de etapa borra fechas selladas** → confirmación obligatoria en los 3 puntos donde se
  cambia (card, tabla, detalle). Avanzar es directo. Entre planes pagos no se reinicia nada.
- **Encabezado del detalle**: las filas ENLACES y PANELES se volvieron dos desplegables. Los cuatro
  controles (Enlaces · Paneles · Etapa · Editar proyecto) son un cluster con jerarquía
  (`.pdh-*`, neutro → color de estado → CTA). Token nuevo `--violet` para Scale.
- **Se fue**: el stack de tecnologías de toda la UI, la fecha estimada de ingreso (existía solo para
  "pendiente") y el CSS muerto de la consola vieja y el stepper.

## Bugs que la revisión encontró y se corrigieron antes del deploy
1. Sin la sección de ciclo de vida, un proyecto en plan pago **sin monto** mandaba el mail diciendo
   "USD 0" (`Number(null) || 0`). Ahora el mail no se arma sin monto y hay una alerta que lo pide.
2. `trackInfo` perdió el corte de "entregado" → los proyectos en mantenimiento marcaban rojo para
   siempre. Ahora lo corta `isPaidStage()`, que además los saca del pop-up del PM.
3. "Proyectos activos" en Clientes contaba todos; se corrigió la etiqueta y el texto del borrado.
4. `planAgent.js` seguía leyendo `project.status`/`stack` → ahora manda la etapa.
5. `role="option"` usaba `aria-checked` en vez de `aria-selected`, y los encabezados de grupo colgaban
   sueltos del listbox.

## Verificado
Build verde. En el browser (harness temporal, dark + light, 1280 y 375 px): 5 pestañas con sus
contadores, los 3 menús con su posición y contenido, el cambio de etapa tiñendo el control, la
confirmación de retroceso sin aplicar el cambio, y los 3 estados del aviso de cobro (falta cargar /
falta avisar / ya avisado). Sin overflow horizontal; alturas táctiles 38-44 px en mobile.
Prod: bundle servido por Render contiene "Free Maint.", "Kaizen" y la alerta de cobro; "Ciclo de vida"
ya no aparece. Edge Function `onboarding-signup` redeployada (v2) creando proyectos con `stage`.

## PENDIENTE
- El workflow `Deploy a Render` sigue fallando con **401**: el secret `RENDER_API_KEY` está vencido o
  mal cargado en `developers-insights/app-proyectos`. El deploy igual sale por el autoDeploy propio de
  Render, pero el workflow no sirve de nada hasta arreglar el secret.
- Nadie miró la app con ojos humanos todavía (el Browser pane no compone frames; se midió el DOM).

---

# 2026-10-01 · Sección MVPs (pedido de Licho)

Las demos de ventas caen solas al CRM y se vinculan a un proyecto (creado o futuro).

- **Fuente**: org GitHub `insightsapps-mvp` + repos `*-demo`/`*-mvp` de `developers-insights` (las dos cuentas se usan hoy).
- **Link de demo**: Render API (workspace INSIGHTS) → `homepage` del repo → GitHub Pages → `render.yaml` + HEAD a `https://<name>.onrender.com` (las del org nuevo se publican desde otra cuenta de Render que no vemos). Si no aparece, se carga a mano (`demoUrlManual`).
- **Tabla** `mvps` (patrón por-fila, RLS authenticated, realtime). Migración en `docs/migrations/2026-10-01-mvps.sql`.
- **Edge Function** `mvp-sync` (deployada, verify_jwt off, valida JWT de miembro interno o header `x-cron-key`). Secrets: `GITHUB_TOKEN_MVP`, `RENDER_API_KEY`, `MVP_CRON_KEY`. Escribe por la RPC `mvp_apply_sync` que nunca pisa `projectId`/notas/demo manual.
- **pg_cron** `mvp-sync` cada 15 min.
- **Auto-vínculo**: solo si el nombre coincide fuerte y la coincidencia es única en los dos sentidos (GoReach tiene dos demos → lo decide una persona). Desvincular a mano marca `autoLinkOff`.
- **UI**: sidebar "MVPs" (badge = nuevos sin vincular de los últimos 7 días), `src/mvps/MvpsView.jsx`; en el detalle del proyecto, "Demo de ventas"/"Repo de la demo" en Enlaces y panel "MVP / demo" con sugerencias.

---

# 2026-10-16 · Despliegue en tiendas (Google Play / App Store), en paralelo a la etapa

Pedido de Nacho en la reunión del 16/10: marcar que una app se está desplegando en las tiendas SIN reemplazar la etapa ("en paralelo, porque el proceso puede arrancar antes") y que se vea como una etiqueta chica con los logos.

**Reemplaza a la etapa "Desplegando" (#10)**, que hacía lo contrario: una etapa más que sustituía a Desarrollo, con `project.stores` como arreglo de claves. Se revirtió en esta misma rama y los proyectos que ya la tuvieran se migran solos (ver Modelo).

## Modelo
- `project.stores = { play: { status, startedAt, publishedAt }, apple: { … } }` dentro del JSON del proyecto (tabla por-fila `projects`, columna `data`): **sin migración**. `status` es `tramite` o `publicada`; "sin empezar" es la clave ausente, así que los proyectos que ya existen quedan bien sin backfill.
- Nunca toca `stage` ni `lifecycle` (de ahí sale el cobro). La lógica es pura y vive en `src/lib/stores.js`.
- Publicar conserva `startedAt` (el export dice cuánto tardó); volver de Publicada a En trámite lo deja como estaba. Solo "Sin empezar" borra las fechas.
- **Migración al leer** (`upgradeLegacyDeploying`, enganchada en `normalizeProject`): un proyecto con `stage: 'desplegando'` vuelve a `desarrollo` (misma fase 1: el cobro no se mueve) y las tiendas que tenía marcadas (`apple`, `google`; sin dato = las dos) quedan En trámite, sin fecha de inicio porque no hay de dónde sacarla. Es idempotente y no escribe en la base: cada fila se reescribe la próxima vez que alguien la edita. Un arreglo suelto en `stores` de un proyecto que no estaba en esa etapa se ignora.

## Dónde se ve
- **Card**: chip arriba a la izquierda (frente al selector de etapa) con los logos de las tiendas que tienen estado. Punto ámbar que late = en trámite, tilde verde = publicada; el texto dice "Desplegando" o "Publicada". Solo lee: el tooltip y el `aria-label` de la card traen el detalle y los días.
- **Detalle**: grupo "Tiendas" en la fila de Equipo y Etiquetas. Sin nada marcado es un botón "Marcar despliegue" (Google Play, App Store o las dos); con algo marcado, una pastilla por tienda con su estado y los días ("En trámite · hace 13 d"). Un click abre el menú con los tres estados y la fecha editable. Cada cambio queda en la actividad.
- **Listado**: atajo "Desplegando en tiendas · N" en la barra (cuenta todas las etapas; al activarlo pasa a "Todas las etapas" y al soltarlo vuelve a la pestaña anterior), filtro "Tiendas" en el panel y `?stores=` en la URL.
- **Seguimiento del PM** (el pop-up de inicio con comunicación y avance de sus proyectos): cada proyecto con algo marcado suma su línea de tiendas, para que al escribirle al cliente no se pase el trámite.
- **Export de contexto** (Ajustes → Descargar .md): línea en el resumen, sección 3 "Despliegue en tiendas" (en trámite primero, la más antigua arriba) y columna "Tiendas" en el detalle. Las secciones 3 a 8 pasaron a 4 a 9.
- **Asistente IA** (global y por proyecto): una línea "Despliegue en tiendas" solo cuando hay algo marcado.

## Trampas
- Los logos son los paths de Wikimedia Commons (`Google_Play_2022_icon.svg`, `App_Store_(iOS).svg`), inline en `src/ui/storeLogos.jsx`. El gradiente del App Store lleva un id por instancia (`useId`).
- La clase `.sb` ya es del sidebar: nombrar así el renglón de estado del pill le daba fondo y borde. Las clases nuevas llevan prefijo `st-`.
- El estado no se dice con el color del texto (ámbar a 11px no llega a AA en claro): vive en la insignia del logo y en las palabras.

## Verificado
Build verde. Lógica pura con node (transiciones, fechas, filtros, export, migración de #10). En el navegador (modo local), dark y light a 1280, 768 y 375: card, detalle, menú, filtro, atajo y foco de teclado; contraste AA medido; sin errores de consola.

## PENDIENTE
- No se muestra en el link público del cliente: `project-share` arma su propio payload. Si Nacho quiere que el cliente vea "estamos publicando en Google Play", hay que sumarlo ahí.

---

# 2026-10-24 · Recorrido de clientes, Fase 2 y notas de upsell (pedido de Fede, call del 23/10)

Fede entraba a Proyectos y solo veía porcentajes. Ahora hay una pestaña **Recorrido** (switch Grilla / Recorrido arriba a la derecha, `?vista=recorrido`) con el mapa Onboarding → MVP → 30 días gratis → Plan mensual / Fase 2 / Stand-by. La grilla no cambió.

## Modelo
- **Fase 2 es una etapa real** (`stage: 'fase2'`, grupo En obra, fase 1 del lifecycle, color `--violet`). Entrar sella `lifecycle.devAt`: los días de la Fase 2 se cuentan desde ahí y `startedAt` (el onboarding original) no se toca. Volver a Desarrollo limpia `devAt`. Desde un plan pago es retroceso (fase 3 → 1): pide confirmación con texto propio, porque deja de contar el cobro. Si el cliente sigue pagando mantenimiento aparte, se lo deja en su plan y la Fase 2 se anota en Upsell.
- **`project.stageAt`**: `applyStage` lo sella en cada cambio de etapa (no al repetir la misma). Es la única fecha de los terminales: sin ella no hay "días en stand-by". Los proyectos viejos no la tienen y muestran "sin fecha" hasta su próximo cambio de etapa.
- **Onboarding** = Desarrollo sin tareas de plan y sin avance heredado. **Stand-by** = Pausado + Finalizado. Cancelados e internos quedan fuera del mapa.
- **`project.upsell = { entries: [{ id, offer: plan|fase2, status: ofrecido|acepta|paga|no_quiere, at, by, payDay, note }], objections }`** en el JSON del proyecto: sin migración. El último registro de cada oferta es su estado. `normalizeUpsell` descarta lo mal formado.
- Lógica pura en `src/lib/journey.js` (`journeyBoard`, `journeyEntry`, `offerCandidates`, `upsellState`…), con `now` inyectable. **`offerCandidates(projects, ctx, now, thresholds)`** es lo que va a leer el puente con Speed Funnels para avisarle al closer.

## Alertas (umbrales editables en "Umbrales", se guardan en localStorage del navegador)
MVP > 90 días (amarillo) · desarrollo o Fase 2 > 120 días (rojo) · plan al 100% todavía en Desarrollo · prueba vencida sin plan · tienda en trámite > 15 días (rojo al doble) · stand-by > 30 días.

## Para ofrecer
Prueba con 7 días o menos (o vencida), MVP con el plan ≥ 85% y Finalizados. Sale si ya aceptó o paga todo lo ofrecible; si dijo que no, queda al final atenuado, con la objeción a la vista.

## Dónde se ve
- Recorrido: cada cliente es una fila con sus iniciales, días en el tramo, una barrita de cuánto lleva contra el umbral y su alerta o último estado de upsell. Click abre el proyecto. Debajo, "Para ofrecer" (con botón Anotar) y "Alertas" agrupadas por cliente.
- Detalle del proyecto: tira "Upsell" debajo del aviso de cobro con el estado de cada oferta, la última nota y la objeción; abre el modal con el historial.

## Trampas
- La clase `.sb` es del sidebar (otra vez): el renglón secundario del punto se llama `.jr-sub`.
- El mapa usa container queries (`.jr-wrap`): horizontal desde 900 px de contenido, línea de tiempo vertical abajo de eso. Los conectores dependen de que `.jr-sh` mida 44 px.

## Verificado
`npm test` (node --test, 15 casos: tramos, alertas, Fase 2 sin romper `billingNotice`, datos viejos, upsell mal formado, candidatos). `npm run build` verde. Navegador en modo local con datos de prueba: 1280, 768 y 375, oscuro y claro, modal de upsell guardando, panel en el detalle, umbrales, búsqueda vacía; sin errores de consola.

## PENDIENTE
- Umbrales por navegador: si el equipo quiere los mismos para todos, hace falta guardarlos en una tabla de settings.
- Puente con Speed Funnels (avisar al closer) usando `offerCandidates`.

# 2026-10-24 · Encuesta a clientes (pedido de Fede, call 23/10)

21 preguntas en 5 bloques (cómo llegaron a la IA, qué consumen, por qué nos eligieron, cómo decidieron, cierre con NPS), en español e inglés. Fede la usa para marketing; Nacho la manda por privado.

- **Cliente**: `/?encuesta=<token>` (`src/survey/SurveyPage.jsx`). Sin login, una pregunta por pantalla, avanza solo en las de opción única, guarda en localStorage al instante y en la base a los 900 ms (y al ocultar la pestaña). Al enviarla queda cerrada: la RPC no deja pisarla.
- **Equipo**: sidebar → Encuesta (`src/survey/SurveyAdmin.jsx`). Por cliente: crear link (queda copiado el mensaje listo para WhatsApp), copiar link/mensaje, ver respuestas. Resumen: conteos por opción, promedio/NPS y lista de textos con el nombre del cliente.
- **Base**: `docs/migrations/2026-10-24-client-surveys.sql`, **APLICADA** el 24/10 (aditiva). Tabla `client_surveys` (una fila por proyecto) + RPC `survey_public_get` / `survey_public_save` (anon, por token de 24 caracteres) + `survey_is_team()`.
- **Trampa**: la base es compartida con otras apps y `auth.users` tiene gente ajena al equipo. Por eso `client_surveys` NO usa `to authenticated using (true)` como las tablas viejas: las políticas piden `survey_is_team()` (mail del JWT en `team_members` aprobado, sin colaboradores). Ensayado: un mail ajeno lee 0 filas.
- Los ids de pregunta/opción son lo que queda guardado: cambiar textos es libre, cambiar ids deja respuestas huérfanas. `npm test` corre `src/survey/model.test.js`.

# 2026-10-24 · Puente con Speed Funnels: notas para el closer y aviso "para ofrecer"

Pedido de Juan y Fede (call del 23/10): el closer que le cobra a un cliente ve desde Speed Funnels (Propuestas → Cuotas) cómo va el proyecto, se entera de lo urgente que anota Nacho y sabe cuándo ofrecer el plan mensual o la Fase 2.

## Qué se hizo acá
- **Para el closer** (detalle del proyecto, debajo de Upsell): `project.closerNotes = [{ id, text, at, by, resolvedAt, resolvedBy }]` en el JSON del proyecto, sin migración. Lógica pura en `src/lib/closerNotes.js`. Una nota abierta viaja a Speed Funnels; "Resuelta" la saca de allá (queda en el historial y se puede reabrir).
- **`src/lib/bridge.js`**: la foto que viaja por proyecto de cliente. Reusa `journeyEntry`, `offerCandidates`, `upsellState`, `projectProgress` y el plan (`currentWeekNumber`, `hitoForWeek`) para el próximo hito. Datos mínimos: nombre, empresa, mail y teléfono del cliente (para emparejar con la venta), etapa, tramo, días, avance, hito, alertas, upsell, candidato a oferta y notas abiertas. Sin presupuesto ni notas internas (lo fija `tests/puente.test.js`).
- **Edge function `sf-puente`** (DESPLEGADA el 24/10, verify_jwt off): GET = todos, POST `{ids}` = esos (devuelve `bajas` para borrados o internos). Puerta `x-puente-secret` contra `sf_puente_config.secret`, en tiempo constante. Importa `../../../src/lib/bridge.js`, así que se despliega desde la raíz del repo con `supabase functions deploy sf-puente --project-ref yzmtzyuncekspgtsetwk --use-api --no-verify-jwt` (el CLI sube los archivos de `src/` que importa). Si cambian `journey.js`, `progress.js`, `stages.js`, `lifecycle.js` o `planModel.js`, hay que redesplegarla.
- **Migración `docs/migrations/2026-10-24-sf-puente.sql`** (APLICADA el 24/10, aditiva): tabla `sf_puente_config` (RLS sin políticas ni grants a sesión) + trigger `sf_puente_aviso` en `projects` que, si cambian notas, upsell, etapa, lifecycle, plan, cliente, nombre o borrado, le avisa a Speed Funnels (`if-proyectos`) con el id. Nunca frena el guardado: un error queda como warning.
- **`?proyecto=<id>`** abre el detalle de ese proyecto: es el link "Abrir en Proyectos" de la ficha de Speed Funnels.

## Por qué así
- La lógica del Recorrido vive en un solo lugar (acá): Speed Funnels no la copia, recibe el resultado.
- Speed Funnels guarda la última foto y su pantalla nunca espera a esta base; si esto se cae, el closer ve lo último conocido con "hace N min".
- Empuje (trigger) + reconciliación cada 15 min, el mismo patrón que Clarity (`clarity_aviso_proyecto`). Los cambios del plan no disparan el trigger y llegan por la reconciliación.

## Seguridad
Un solo secreto en los dos sentidos: `sf_puente_config.secret` acá, `if_platform_settings.proyectos.secret` en Speed Funnels, `PROYECTOS_PUENTE_SECRET` en envkit (`speed-funnels`). Rotarlo = cambiar los tres. Nunca pasa por el navegador. Speed Funnels lo usa sólo para el espacio Insights; un closer ve sólo los proyectos de sus ventas.

## Verificado
`npm test` (31 casos, 4 nuevos en `tests/puente.test.js`), `npm run build`. Navegador en modo local: nota creada y listada, 1280 y 375. `sf-puente` en vivo: sin secreto 401; con secreto 26 proyectos en ~2,5 s.

## PENDIENTE
- Acá no se ve si el closer leyó la nota (el "visto" vive en Speed Funnels).
- La foto usa los umbrales default del Recorrido (`DEFAULT_THRESHOLDS`): los editados viven en el localStorage de cada navegador.

# 2026-10-24 · Sólo el equipo lee y escribe proyectos, clientes, planes y miembros

Auditoría del 24/10: con el signup abierto de la base compartida, cualquier cuenta podía insertarse en `team_members` (el default del front la daba por aprobada y full), leer `client_surveys`, mandarle notas a los closers por `sf_puente_aviso` y editar mails de clientes.

## Qué quedó (APLICADO en `yzmtzyuncekspgtsetwk` el 24/10)
- **Migración `docs/migrations/2026-10-24-solo-el-equipo.sql`**. `is_team()`: fila viva con `status='approved'` y `access='full'` explícitos y mail de `auth.users` confirmado (por `auth.uid()`, no por el JWT). Backfill explícito de las dos filas vivas sin status/access (u5, f9lvnlr3). `survey_is_team()` llama a `is_team()` (antes dejaba pasar a clientes del portal).
- `projects`/`clients`/`plans`: el equipo todo; un colaborador lee y edita sus proyectos asignados y el cliente y plan de esos proyectos (puede crear planes); un cliente del portal sólo los lee. Sin política de DELETE (todo es soft-delete). anon sin grants; sin TRUNCATE para nadie de sesión.
- `team_members`: un no-miembro sólo crea su fila `pending`/`project` con su mail, y sólo ve la suya (también con tombstone). `team_members_guard` frena que alguien fuera del equipo cambie status, access, proyectos asignados, email o deleted_at. Como el front guarda con upsert y Postgres aplica el WITH CHECK de INSERT a la fila propuesta, `pm_fila_propia_igual` deja pasar la fila propia sin cambios en lo protegido.
- `sf_puente_aviso`: un aviso por proyecto cada 30 s; lo que cae en la ventana queda en `sf_puente_cola` y el cron `sf-puente-vaciar` (cada minuto) lo manda en un solo POST.
- **Edge functions** (desplegadas): `register-user` (v9) rechaza `@insightsapps.tech` y mails que ya están en `team_members`, porque crea cuentas confirmadas sin probar el buzón; `invite-member` (v3) exige mail confirmado y aprobado+full (un colaborador ya no da altas).

## Verificado
Ensayo revertido `docs/migrations/2026-10-24-solo-el-equipo.ensayo.sql` (ajeno, mail sin confirmar, equipo, colaborador, service_role, anon y freno del puente): todo como se espera. En vivo: anon a `projects` 401, `survey_public_get` responde, `register-user` frena dominio y mail del equipo. `npm test` 31/31, `npm run build`.

## PENDIENTE
- Un colaborador que abre "Equipo" y agrega a alguien queda con un guardado que falla (la base lo rechaza): esconder ese botón para `collab`.
- `tasks`, `activity`, `app_state`, `app_secrets`, `published_plans`, `plan_notes`, `fathom_calls`, `wa_*`, `mvps` siguen con políticas abiertas a cualquier `authenticated`: mismo arreglo con `is_team()`.
- `onboarding-signup` es público y cada alta dispara el puente y Clarity: sin tope de volumen.

# 2026-10-24 · El resto de las tablas, sólo el equipo

Siguiente paso del blindaje: `tasks`, `activity`, `app_state`, `app_secrets`, `calls`, `sops_*`, `assistant_chats`, `editor_projects`, `videos`, `mvps`, `fathom_calls`, `wa_*`, `published_plans` y `plan_notes` tenían políticas `true` para cualquier cuenta de la base compartida.

## Qué quedó
- **Migración `docs/migrations/2026-10-24-el-resto-solo-equipo.sql`** (APLICADA el 24/10). Sólo equipo (`is_team()`): app_state, calls, sops, assistant_chats, editor_projects (+delete), videos, mvps, fathom_calls, wa_* (el bot escribe con service_role). Colaborador: tareas de sus proyectos o sin proyecto asignadas a él, actividad propia (`actorId`), `wa_groups` de sus proyectos, publicar sus planes y marcar leídas sus notas.
- **Link público del plan sin cambios**: anon sigue leyendo `published_plans`, `plan_acceptances` y `plan_notes`, y creando notas. Se sacaron las escrituras de anon que nadie usaba.
- **Token del carrusel**: `carousel_token()` (definer, sólo equipo); el front lo pide por RPC. `delete_plan_note(uuid)` no existía (el borrado de notas fallaba mudo): ahora existe, para equipo o el colaborador dueño del plan.
- **Front**: "Gestionar equipo" no aparece para colaboradores ni clientes del portal (`isExternalMember`), y si llegan al modal lo ven sólo lectura.

## PENDIENTE
- Cuando el front de este PR esté en producción: correr `docs/migrations/2026-10-24-app-secrets-sin-sesion.sql` (nadie con sesión lee `app_secrets`). Antes rompería el carrusel del front viejo.
- `plan_notes` expone `delete_token_hash` a anon (hash sha256 del token de borrado).

# 2026-10-26 · Recorrido: Fase 2 ofrecida a la vista, mapa más compacto y motivo del stand-by (call del 26/10)

Pedido de Fede, Juan y Nacho: ver a quién ya se le ofreció la Fase 2 o el plan aunque siga en otro tramo (Comunidad Latina sigue en MVP al 95% con la Fase 2 ofrecida), un mapa más "tipo Lucid" y el porqué de cada stand-by.

## Qué cambió
- **Marca en la card**: "F2 ofrecida" / "Plan ofrecido" (último estado `ofrecido` de `upsell`) y "F2 aceptada" / "Plan aceptado" (acepta o paga) cuando el proyecto todavía no está en ese tramo. "No quiere" no lleva marca: ya está en "Para ofrecer" con la objeción. Si la marca muestra esa oferta, la línea de abajo ya no repite el upsell. `upsellBadges(project, lane)`.
- **Arco punteado MVP → Fase 2** con "N con Fase 2 ofrecida": SVG absoluto detrás de las columnas, medido con `offsetLeft/offsetTop` (la animación de entrada usa transform y no lo mueve) y `ResizeObserver`. El botón del vértice abre la lista (Esc cierra y devuelve el foco; clic en uno abre el proyecto). Con el mapa vertical (contenedor < 900 px) el arco se cambia por una fila-botón arriba del mapa. Sin nadie, no se dibuja y el mapa no reserva el espacio de arriba. `fase2Offered(board)`: Fase 2 en `ofrecido`, en cualquier tramo menos Fase 2, respeta la búsqueda.
- **Fase 2 quedó arriba de la bifurcación** (Fase 2, Plan mensual, Stand-by) para que el arco caiga en su borde y no cruce Plan mensual.
- **Más compacto y estirado**: cards de 40 px (antes 48), tipografía un punto menor, 56 px entre columnas (antes 22) y conectores con punta de flecha. Las medidas viven en `--jr-pad`, `--jr-sh` y `--jr-gap` de `.jr-map`: los conectores se calculan con ellas (ya no dependen de que `.jr-sh` mida 44 px).
- **Tope por columna**: 5 (`LANE_CAP`) y "Ver N más" / "Ver menos". Con 6 se muestran los 6: el botón ocupa casi lo mismo que una card. `capLane(items, expanded)`.
- **Motivo del stand-by**: `project.standbyNote` (texto, máx. 140) en el JSON del proyecto, sin migración, como `upsell`. Se anota y edita desde la card del stand-by (Enter guarda, Esc cancela, salir del campo guarda) y aparece también en Alertas. No se borra al salir del stand-by: si vuelve a pausarse se edita.

## Verificado
`npm test` (37 casos, 5 nuevos en `tests/recorrido-marcas.test.js`: marcas, quiénes tienen la F2 ofrecida, tope, motivo). `npm run build` verde. Navegador en modo local (`npx vite`): 1280 oscuro y claro, 375 sin scroll horizontal; Fase 2 anotada desde el modal → marca, arco y lista; teclado (Enter abre, foco al primero, Esc vuelve al botón); motivo guardado con Enter; "Ver más/menos" con el tope bajado a mano a 2 (y vuelto a 5); sin errores de consola.

## PENDIENTE
- `sf-puente` no necesita redeploy: las funciones que usa el puente no cambiaron (sólo se agregaron exports). El motivo del stand-by no viaja a Speed Funnels.

# 2026-10-26 · Recorrido como lienzo: arrastrar, zoom y detalle sin salir del mapa

Pedido de Manuel: que el Recorrido se use como el Schema Visualizer de Supabase (o Miro/Lucid) y que un clic en un proyecto muestre su información ahí mismo, sin saltar a la pestaña del proyecto.

## Qué cambió
- **Lienzo con React Flow** (`@xyflow/react` 12.12, MIT, compatible con React 18; es lo que usa Supabase). Cada tramo es un nodo tipo tabla: encabezado con color, nombre y cantidad; filas = proyectos (las mismas de antes: nombre, cliente o alerta, días, marcas F2/Plan, barra de umbral). Conexiones Onboarding → MVP → 30 días → {Fase 2, Plan mensual, Stand-by} con punta de flecha, y la punteada violeta animada MVP → Fase 2 con "N con Fase 2 ofrecida" clickeable.
- **Orden automático** (`canvasLayout` en `journey.js`): izquierda a derecha, Fase 2 a la altura del flujo y Plan mensual debajo; Stand-by cuelga debajo de 30 días. Así el lienzo es más ancho que alto y entra con zoom legible en una notebook (con los tres desvíos apilados quedaba al 52% a 1280×820). `laneNodeHeight` estima el alto para no encimar antes de medir.
- **Mover tramos**: se arrastran desde el encabezado (las filas siguen siendo clickeables). Posición con snap de 8 px, guardada en `localStorage` (`ip.recorrido.lienzo.v1.<usuario>`); `mergePositions` descarta valores rotos y tramos nuevos caen al automático. "Ordenar" vuelve al automático y borra lo guardado. Con teclado: Tab al tramo, Enter lo selecciona y las flechas lo mueven (a11y propia de React Flow, textos en español).
- **Zoom y paneo**: rueda/pinch, arrastrar el fondo, − / % / + (el % vuelve al 100), "Ajustar" (fitView animado), minimapa chico abajo a la derecha (se oculta bajo 1100 px), fondo de puntos. Doble clic no hace zoom.
- **Tope por tramo**: siguen 5 + "Ver N más"; al expandir, la lista scrollea adentro del nodo (rueda = scroll de la lista, no zoom) y el nodo no crece.
- **Búsqueda**: el lienzo no oculta nada: atenúa lo que no coincide (filas, tramos sin coincidencias y sus conexiones), sube lo que coincide al principio de su tramo, muestra "3 / 8" en el encabezado y encuadra los tramos con coincidencias. "Para ofrecer", "Alertas" y los contadores siguen filtrando como antes.
- **Panel lateral** (`ProjectPanel.jsx`), no modal: clic en cualquier proyecto (lienzo, lista móvil, Para ofrecer, Alertas, cancelados) lo abre a la derecha (abajo como hoja en celular). Muestra tramo y días con el umbral, avance del plan, alertas, motivo del stand-by editable (Enter o salir del campo guarda, Esc deshace), estado de Plan mensual y Fase 2 con fecha y quién, última nota y objeción, "Para el closer" abiertas (sólo lectura) y fechas clave. "Anotar oferta" abre el modal de Upsell de siempre; "Abrir proyecto" es la única salida a la pestaña. El botón "N con Fase 2 ofrecida" abre la lista en el mismo panel y desde ahí se entra a cada uno (con "volver"). Esc cierra (si el modal de Upsell está abierto, Esc cierra sólo el modal); el foco va al título al abrir y vuelve a la fila al cerrar. La fila abierta queda resaltada.
- **Angosto** (contenedor < 720 px): cae a la lista vertical de antes (sin scroll horizontal), con la misma apertura del panel.
- **Peso**: React Flow va en un chunk aparte que se baja sólo al abrir el Recorrido en pantalla ancha (`RecorridoCanvas` ~202 kB / 65,5 kB gzip + 11,4 kB de CSS). El bundle principal creció ~15 kB (3 kB gzip) por el panel.
- `parts.jsx` junta `Point`, `ClientMark` y helpers que usan el lienzo, la lista y el panel. El arco medido a mano (`useArc`) y el popover de Fase 2 se fueron: los reemplazan la conexión de React Flow y el panel.
- Se deja visible la marca "React Flow" (chica, abajo al centro): sacarla pide la suscripción Pro.

## Verificado
`npm test` (41 casos, 4 nuevos en `tests/recorrido-lienzo.test.js`: orden automático sin encimar con 55 proyectos, alto con tope, posiciones guardadas, orden al buscar). `npm run build` verde. Navegador en modo local con ~40 proyectos de prueba (sembrados a mano, no commiteados): 1280 oscuro y claro, 375 oscuro y claro; arrastrar y recargar (queda), Ordenar, zoom con rueda y botones, Ajustar, Ver más con scroll interno, búsqueda (atenúa y encuadra), panel con mouse y teclado (Tab, Enter, Esc, foco que vuelve), lista de Fase 2 → proyecto → volver, modal de Upsell encima del panel, Abrir proyecto; Tab hacia filas fuera de pantalla recentra el lienzo; sin errores de consola.

## PENDIENTE
- Las posiciones son por navegador: si se quieren compartidas entre el equipo, van a `app_state`.
- Pinch real en un iPad no se probó (sólo emulación).

# 2026-10-26 · Notas del servicio por proyecto (pedido de Nacho, call del 26/10)

Nacho anotaba en Google Docs lo que le saca a cada cliente en el onboarding y en las calls. Ahora vive en la app, por proyecto. Fede lo usa para contenido y Juan para ventas.

## Qué hay
- **Sidebar → Notas** (`src/notes/ServiceNotes.jsx`, `NotesView`): proyectos a la izquierda (por última nota, con cantidad y resumen; los sin notas abajo), notas del elegido a la derecha; en mobile apilado. Buscador sin tildes (texto, respuestas guiadas, proyecto, cliente) con resaltado; filtro por tipo. `/` busca, `n` escribe.
- **Detalle del proyecto → "Notas del servicio"** (`ProjectNotesBlock`, debajo de "Para el closer"): escribir, las 3 más relevantes y "Abrir en Notas".
- Tipos: Onboarding, Call, Por qué compró, Qué consume, Idea / pedido, General. Onboarding ofrece seis preguntas opcionales (por qué ahora, qué lo frenaba, qué consume, referentes de IA, cómo llegó a la IA, qué espera a futuro).

## Cómo se guarda
Tabla `project_service_notes` en `yzmtzyuncekspgtsetwk` (migración `docs/migrations/2026-10-26-notas-del-servicio.sql`, APLICADA el 26/10, ensayo revertido en `.ensayo.sql`). Una fila por nota: `id` uuid (lo genera el front), `project_id` text → `projects.id`, `type`, `body`, `answers` jsonb, `pinned`, `noted_at`, `updated_at`, `author_id`, `edited_by`, `deleted_at`, `created_at`. RLS forzado, select/insert/update sólo `is_team()`, sin DELETE ni grants a anon; en `supabase_realtime`. Store `src/notes/useServiceNotes.js` (optimista, realtime, reintento cada 5 s con aviso visible; sin base queda en localStorage `rc_service_notes_v1`).

## Por qué tabla y no el JSON del proyecto
Un cliente del portal (`access='project'`) lee por RLS la fila entera de su proyecto: habría visto lo que anotamos de él. Ensayado: equipo lee/crea/fija/borra suave/deshace; ajeno, colaborador, portal y anon, 0 filas o denegado.

## PENDIENTE
- Lo mismo para `closerNotes`, `scopeNotes`, `sharePassword` y presupuesto, que siguen en el JSON del proyecto.
- Probar con sesión del equipo en producción: guardar, realtime entre dos pestañas y el aviso de error.

# 2026-10-26 · El cliente del portal no lee datos internos de su proyecto

Un cliente del portal (`access='project'`) leía por RLS la fila entera de su proyecto, de su cliente y de su plan (`closerNotes`, `scopeNotes`, `sharePassword`, `totalAmount`/`paidAmount`, `vault`, `accounts`, `lifecycle.maintenanceAmount`, `upsell`, riesgos y bloqueos de las tareas) y todo `team_members` (mails y accesos del equipo y de otros clientes). El front no lo mostraba, pero viajaba y quedaba en `rc_projects_v1`.

## Qué quedó (APLICADO en `yzmtzyuncekspgtsetwk` el 26/10)
- **Migración `docs/migrations/2026-10-26-portal-sin-internos.sql`**. Los SELECT de `projects`, `clients` y `plans` pasan a `pm_*(true)` (equipo y colaboradores como antes; el portal, nada). `team_members`: fuera del equipo sólo el colaborador ve al resto; el portal ve su fila. El portal nunca escribió en esas tablas: no se le dejó ninguna escritura.
- **`portal_projects()`** (definer, `search_path=''`, sin `public`/`anon`, `authenticated` con execute): por cada proyecto asignado de un `project` aprobado (por `auth.uid()` vía `pm_mi_email()`) devuelve sólo id, nombre, etapa, `lifecycle` {phase, phase2At, phase3At}, % legacy, empresa del cliente y semanas del plan con `text` y `done` de cada tarea. Al equipo y a los colaboradores les devuelve `[]`.
- **Front**: `MemberPortal` lee por la RPC (`usePortalProjects`, caché `rc_portal_v1`, relee al volver a la pestaña porque no tiene realtime) y arma la vista con `portalView`/`portalProject` (`src/lib/portal.js`, mismos `projectStage`/`projectProgress`). Al entrar al portal borra `rc_projects_v1` y `rc_clients_v1`. Arreglado de paso: las tareas se pintaban con `t.title || t.name`, que no existen (el plan guarda `text`): salían vacías.
- `project-share`, edge functions y el modo local no cambian (service_role / sin base).

## Verificado
Ensayo revertido `docs/migrations/2026-10-26-portal-sin-internos.ensayo.sql` con un cliente del portal y uno pendiente creados en la transacción, sobre el proyecto `p1` con notas para el closer, contraseña y monto sembrados. Antes: el portal leía 1 proyecto, 1 cliente, 1 plan y 12 miembros. Después: 0/0/0 y su fila; la RPC trae sólo `p1` con `company,id,lifecycle,name,plan,progress,stage` y tareas `done,text`, sin rastro de closerNotes, scopeNotes, sharePassword, montos, vault ni riesgos; pendiente 0 filas y `[]`; no puede editar su proyecto ni subirse a full. Equipo 40/40/31 y ve los internos; colaborador 3/3/3 y edita sus 3; anon denegado en tabla y RPC (también en vivo por REST: 401 42501). Advisors de seguridad: 246 → 247, el único nuevo es `authenticated_security_definer_function_executable` de `portal_projects` (intencional). `npm test` (56, 4 nuevos en `tests/portal.test.js`), `npm run build`. Navegador en modo local (sin key): la app del equipo carga sin errores.

## PENDIENTE
- El portal no se vio en el navegador con una sesión real: no hay clientes del portal y no se creó una cuenta en la base compartida.
- Si el portal muestra un campo nuevo, se suma en `portal_projects()` y en `portalView` en el mismo commit.

# 2026-10-29 · El bot vincula solo cada grupo de WhatsApp con su proyecto

Evoria salió "sin seguimiento" aunque Nacho había hablado con la clienta: su grupo no tenía proyecto (16 grupos activos así), el aviso no veía la etapa (pausado) ni el contacto anotado en la app.

## Qué quedó
- **bot_fede #8**: el aviso toma el contacto más nuevo entre el grupo y la app (comunicaciones, llamadas, ofertas del Recorrido) y omite pausado/finalizado/cancelado.
- **bot_fede #9** (`src/jobs/vincular-grupos.ts`, `src/lib/vinculo.ts`): cada 30 min y antes del chequeo diario vincula los grupos sin proyecto por teléfono del cliente entre los remitentes y por nombre del grupo (sólo con forma de cliente: CA-/MA-/CM-/Proyecto). Ante ambigüedad no vincula. El aviso diario suma "Grupos sin proyecto".
- **Migración `docs/migrations/2026-10-29-vinculo-grupos.sql`** (APLICADA el 29/10): `wa_groups.link_source` (`manual` | `invitacion` | `telefono` | `nombre` | `telefono+nombre`) y `linked_at`. Los 10 vínculos previos quedaron `manual`.
- **Panel Bot › Grupos**: elegir proyecto (o "Sin proyecto") a mano guarda `link_source='manual'` y el bot no lo toca más; debajo del select dice por qué lo vinculó el bot.

## Verificado
Simulacro contra prod (`src/scripts/vincular-dry-run.ts` en bot_fede): 9 vínculos correctos, quedan sin proyecto Elizabeth y ERP Sales-Ops. Tests del bot (vinculo.test.ts con los datos reales), tsc y build; `npm test` y `npm run build` acá.

## PENDIENTE
- El hint del panel no se vio en el navegador con sesión real.
- El panel Bot no replica la regla de etapa pausada ni el contacto anotado: sus días de silencio pueden diferir del aviso.

# 2026-11-13 · Catálogo de la web y portafolio en inglés (call del 13/11)

Pedido de Fede, Juan y Nacho: el número de proyectos tiene que ser el mismo en la web y en el portafolio de Speed Funnels, un proyecto que pasa a producción tiene que aparecer solo en la web, y el portafolio se tiene que poder mostrar en inglés (leads de EE.UU. desde diciembre).

## Qué se hizo acá
- **`portafolioDe`** suma `web` (va al catálogo de la web: producción, mantenimiento o entregado, salvo `data.portafolio.web = false`) y `en` (la traducción, sólo si su huella coincide con el español vigente: `huellaPortafolio`, FNV-1a de queEs|negocio|resumen). El inglés pasa por el mismo filtro de plata y contactos.
- **`catalogoWeb(fotos)`**: lo que publica la edge function `catalogo-web` (DESPLEGADA el 13/11): sólo los que van a la web, con nombre, estado, textos es/en, stack, appUrl y tiendasUrl. Nada del cliente ni interno (lo fija `tests/portafolio.test.js`).
- **Tabla `portafolio_en`** (fuera de `projects` porque la app guarda la fila entera y una clave escrita desde afuera se perdería con el próximo guardado). La escribe `scripts/portafolio-traducir.mjs` (Claude, sólo lo que falta o quedó viejo; `--seco` para ver). La leen `sf-puente` (REDESPLEGADA el 13/11) y `catalogo-web`.
- **Trigger `catalogo_web_aviso`** en `projects`: si cambia etapa, lifecycle, nombre, kind, portafolio, kickoff, stack, productionUrl, tiendas o el borrado, le avisa a `https://insightsapps.tech/api/catalogo/revalidar`. La web vuelve a pedir el catálogo y revalida sólo si cambió; si el aviso se pierde, se refresca sola cada 24 h.
- Migración `docs/migrations/2026-11-13-catalogo-web.sql` (APLICADA el 13/11, aditiva).

## Seguridad
`catalogo-web` pide `x-catalogo-secret` == `catalogo_web_config.secret`. El mismo valor está en la web (`CATALOGO_WEB_SECRET` en Vercel) y en envkit (`CATALOGO_WEB_SECRET`, namespaces `app-proyectos` y `website-insights-apps`). Rotarlo = cambiar los tres.

## Pendiente
- Un proyecto nuevo en producción entra a la web en español hasta que se corre `scripts/portafolio-traducir.mjs` (la web y el portafolio caen al español mientras tanto). Falta un cron que lo corra solo.
- No hay botón en la app para sacar un proyecto de la web: hoy es `data.portafolio.web = false` a mano.

## 2026-11-30 · Fase 2: pensar la oferta (spec de Nacho + call de Fede)

El tablero Fase 2 del menú mantiene su forma y suma, arriba de lo que ya había: lo que de verdad quiere el cliente (cadena del "¿para qué?" hasta el deseo de fondo, con certeza), A hoy → B adónde quiere llegar y C estancado (con citas o "falta confirmar"), lo que falta saber (preguntas con por qué, prioridad y La sé / Preguntarle / Descartar) con el guion de la próxima call para copiar, y abajo "Mi oferta": el PM la escribe, ve si está lista para ofertar y la IA la evalúa (veredicto, ¿le funcionaría?, mejoras, razones, ecuación de valor, precio contra valor, objeciones). Cada ítem de "Qué le podemos vender" muestra la transformación (`paraQue`), no el entregable.

- La IA de `armar_propuesta` devuelve además `deseo`, `situacion` y `preguntas`; recibe lo que el PM ya sabe o corrigió y las preguntas previas (conservan su id con `idPrevio`, así marca solas las respondidas en una call nueva). El prompt ahora permite marketing y planes anuales (referencia USD 8.000-12.000/año con mantenimiento), como pidió Fede.
- `evaluar_oferta` (nueva acción de `fase2`) contesta en la misma llamada; la pantalla guarda cada evaluación como versión.
- Lo del PM (`decisiones`, `editado`, `oferta`, `versiones`) vive en la fila `tablero-<proyecto>`: la RPC de la propuesta resetea la fila al rehacerla y eso no lo puede pisar. Sin migración.
- Tests: `tests/fase2-oferta.test.js`. Probado con la call real de iRowing contra la IA (sin escribir en la base) y la pantalla en modo local a 1440 y 390.
