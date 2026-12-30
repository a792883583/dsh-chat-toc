# dsh-chat-toc (Navegación y Mejora de Turn Rail Nativo para DSH)

[中文说明](./README.md) · [English Documentation](./README.en.md)

Un plugin de navegación y mejora de índice para la GUI web de DSH: **potencia profundamente el Turn Rail nativo oficial** sin añadir pistas redundantes. Proporciona tarjetas emergentes con vista previa dual (pregunta del usuario + respuesta de IA), marcadores con resaltado dorado brillante, almacenamiento persistente por sesión y una barra de herramientas en línea elegante (Búsqueda / Filtro de destacados / Exportación a Markdown).

## Características

- **Fusión 100% Nativa y Cero Redundancia**:
  - Elimina pistas paralelas secundarias para mantener el espacio visual limpio y ordenado.
  - Se acopla directamente al Turn Rail nativo de DSH, convirtiéndolo en una herramienta de navegación avanzada.

- **Tarjetas Emergentes Estables (Sin Cierres Inesperados)**:
  - **Vista Previa de Contenido Dual**: Al pasar el ratón por cualquier marca del riel, se muestra una tarjeta que incluye tanto la **👤 Pregunta del usuario** como la **🤖 Respuesta de IA**.
  - **Puente de Retención de 300 ms**: Mantiene la tarjeta abierta de manera estable mientras mueve el cursor hacia ella, permitiendo seleccionar texto o pulsar botones con total comodidad.
  - **Acciones Integradas (⭐ Destacar y 📋 Copiar)**: Cada tarjeta integra botones para marcar la conversación o copiar el contenido completo.

- **Almacenamiento Persistente por Sesión**:
  - Aislado por **ID de Sesión + clave única del mensaje (`chatAnchorKey`)**.
  - Conserva los destacados tras recargar la página o reiniciar el navegador; solo se eliminan si se borra o archiva la sesión.

- **Integración con el menú nativo «Más acciones» de DSH 0.3+ (respaldo automático para versiones anteriores)**:
  - Cuando existe el menú oficial Más acciones, todas las funciones se integran allí: **Buscar en esta conversación… / Resaltar solo turnos destacados / Resaltar solo turnos de código o herramientas / Copiar índice como Markdown**. No se inyecta nada en la barra superior; las etiquetas reflejan el filtro activo y un segundo clic lo desactiva.
  - En versiones anteriores sin ese menú se mantiene la barra inline original con las mismas capacidades. Ambas rutas solo aparecen en una conversación real, nunca en las páginas de Plugins o Conectores.
  - **🔍 Búsqueda instantánea y profunda**: abre la barra para filtrar coincidencias visibles; pulsa Enter para recorrer el historial mediante «Cargar anteriores».
  - **⭐ Solo destacados / 💻 código y herramientas**: solo se resaltan las marcas coincidentes (las destacadas, barras doradas de 22px); **📋 copia el índice Markdown** con un clic.

- **Compatibilidad de diseño con DSH 0.3.0-rc.4**:
  - La tarjeta de vista previa sigue la posición real del TurnRail: a su derecha en el nuevo diseño lateral izquierdo y a su izquierda en el diseño clásico derecho, sin recortes ni solapamiento con la barra lateral.
  - La recarga en caliente libera la instancia anterior y elimina tarjetas/cápsulas huérfanas para evitar vistas previas duplicadas.

- **Multilingüe y Adaptable a Temas**:
  - Sincronización automática con el idioma de DSH Web (español, inglés y chino).
  - Totalmente compatible con los temas Claro y Oscuro de DSH.

## Capturas de Pantalla

**1. Tarjeta Emergente (Pregunta + Respuesta de IA con acciones de Destacar/Copiar, y Barra Superior):**

![Vista previa de tarjeta emergente](docs/toc-pop.png?v=0.4.10)

**2. Filtro de Destacados Activo (Marcas destacadas brillan en dorado y el resto se atenúa):**

![Resaltado de marcas](docs/toc-bar.png?v=0.4.10)

## Requisitos

- **Rango compatible**: host DSH `>=0.1.5-rc.2 <0.5.0` (actualizado en `peerDependencies`). Mejora puramente del lado del cliente: sin otros plugins, sin servicio en el host y sin configuración adicional.
- **Verificado en**: `0.1.5-rc.2`, `0.1.6-alpha.1/2`, `0.2.0-rc.1`, `0.3.0-rc.4` y **DSH `0.4.0-rc.1` (incluida en WorkBench; carga e inyección de estilos verificadas en entorno aislado el 2026-12-30)**.
- **Notas de compatibilidad con DSH 0.3.0-rc.4**:
  - **Menú oficial «Más acciones»**: cuando el host ofrece el servicio `contextMenus`, `ctx.inject(['contextMenus'])` opcional registra Buscar en esta conversación… / Resaltar solo turnos destacados / Resaltar solo turnos de código o herramientas / Copiar índice como Markdown en el menú `sessionHeader`, sin inyectar ninguna cápsula en la barra superior. Las versiones antiguas sin ese menú conservan automáticamente la barra inline original con las mismas funciones.
  - **TurnRail a la izquierda**: el nuevo riel está en el margen izquierdo y la página contiene varios contenedores `*_frame` de diseño/desplazamiento. El plugin localiza el riel real subiendo desde el botón de marca y coloca la tarjeta en el lado que ocupe el riel (riel izquierdo → tarjeta a su derecha; riel clásico derecho → a su izquierda), sin recortes ni solapamiento con la barra lateral.
  - **Solo en páginas de conversación**: las cápsulas de la barra y las acciones del menú solo aparecen en una conversación real; las páginas de Plugins y Conectores ya no muestran controles sobrantes.
  - **Instancia única tras recarga en caliente**: se libera la instancia anterior y se eliminan tarjetas/cápsulas huérfanas para evitar vistas previas duplicadas.
- **Contratos DOM oficiales que siguen usándose** (correspondencia de turnos, extracción de respuestas y respaldo de vista previa):
  - `data-chat-flow-kind` / `data-chat-turn` / `data-chat-anchor-key`; la distinción `data-chat-flow-kind="text"` frente a `"reasoning"` permite tomar el cuerpo de la respuesta y omitir el razonamiento
  - el número de turno dentro del `aria-label` de cada botón de marca (`chat.turnNavigation.jump`; la localización solo cambia la plantilla, no el número)
  - `*_bubble` / `*_previewPrompt` / `*_previewResponse` para el texto del prompt y el respaldo de vista previa oficial
- **Sobre `markPosition` y la virtualización**: DSH eliminó la clase `markPosition` y virtualizó el riel en `0.2.0-rc.1`. Este plugin se ancla en el propio botón de marca y vuelve a leer el DOM cada vez, sin almacenar referencias de elementos.
- **Cómo se integra**: se basa en atributos de datos oficiales y `aria-label` en lugar de hashes frágiles de CSS Modules, usando subcadenas de clase «prefijo hash + guion bajo» solo cuando es realmente necesario.

## Instalación

```sh
dsh plugin --profile web add dsh-chat-toc
```

Tras actualizar, recarga la pestaña de `dsh web` en tu navegador.

## Desarrollo y pruebas

```sh
npm ci
npm run typecheck
npm test
```

`npm test` construye y luego ejecuta 27 tests con el runner integrado de Node: `tests/logic.test.mjs` (parseo de turno desde aria-label, registro de sesión → turnos, fusión de previews, outline Markdown), `toc-model.test.mjs` (filtrado / orden del modelo de TOC), `i18n.test.mjs` (diccionarios en tres idiomas y resolución de idioma), `build-smoke.test.mjs` (carga de bundles host/client; `apply` inyecta estilos, registra slots y limpia bajo un DOM falso mínimo). Las funciones puras viven en `src/client/logic.ts` y los tests importan la implementación real. CI: `.github/workflows/test.yml`.


## Licencia

MIT
