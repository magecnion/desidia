# Plan de entrega — Web Colectivo Desidia

Plan derivado de [`web.md`](./web.md). Las historias de usuario se citan como **HU** con su texto resumido.

## Orden y paralelismo

```
M1 Estructura y navegación ──┐
                             ├──> M3 Páginas del colectivo ──┐
M2 Modelo de contenido y CMS ┤                               ├──> M5 Contenido real y lanzamiento
                             └──> M4 Festival por ediciones ─┘
```

- M1 y M2 se pueden hacer en paralelo.
- M3 y M4 necesitan las dos. Entre ellas son independientes.
- M5 necesita el contenido del colectivo (ver *Dependencias externas*).

---

## Milestone 1: Estructura y navegación
**Goal:** La web tiene ya su forma final, aunque las páginas nuevas estén vacías. El catálogo actual queda en `/festival/`.
**Success criteria:**
- Existen `/[lang]/`, `/festival/`, `/projects/`, `/about/` y `/contact/` en es y en.
- El menú y el footer nuevos aparecen en todas las páginas.
- Lo que hoy es la home se ve en `/festival/` sin regresiones, y los tests actuales pasan.

**Dependencies:** ninguna.
**Size:** M

### Issues
- [ ] **Mover el catálogo actual de la home a `/festival/`** (Chore, M)
  - Description: La home actual (hero con vídeo, mapa, muros y artistas) pasa a `src/pages/[lang]/festival/index.astro` tal cual. Es el punto de partida de M4.
  - Acceptance criteria:
    - `/es/festival/` y `/en/festival/` renderizan lo que hoy es la home.
    - Los enlaces internos (`#map`, `#murals`, `#artists`, diálogos de mural) funcionan en la nueva ruta.
    - `tests/build.test.mjs` adaptado y en verde.
  - Blocks: Rediseñar el menú; todo M4.
- [ ] **Crear las páginas vacías de Home, Proyectos, Sobre nosotras y Contacto** (Chore, S)
  - Description: Rutas nuevas con `Layout` y título, para que M3 se pueda repartir sin conflictos.
  - Acceptance criteria:
    - Las cuatro rutas se generan en es y en con segmentos en inglés.
    - Cada una tiene `<title>` y `<h1>` localizados.
  - Blocks: todo M3.
- [ ] **Rediseñar el menú principal y el footer** (Feature, M)
  - Description: `NavSection` pasa a `festival | projects | about | contact`. Hoy el seguimiento del scroll se hace en la home; pasa a la página del festival. El footer añade las redes y la asociación, que de momento van como constantes hasta que exista `site`. HU: encontrar las redes en cualquier página.
  - Acceptance criteria:
    - Menú: Festival Desidia · Proyectos · Sobre nosotras · Contacto, con `aria-current` en la sección activa.
    - El logo enlaza a la Home.
    - El footer muestra el logo, las 4 redes, "Asociación Cultural Desidia" y ©.
    - Se usa bien en móvil.
  - Blocks: —
- [ ] **Añadir las etiquetas de interfaz nuevas en `src/i18n.ts`** (Chore, S)
  - Description: Menú, títulos de sección y botones (descargar programa, convocatoria…), en es y en. HU: leer toda la web en inglés.
  - Acceptance criteria:
    - Todas las etiquetas nuevas tienen texto en es y en.
    - Ninguna página tiene texto de interfaz escrito a mano.

---

## Milestone 2: Modelo de contenido y CMS
**Goal:** Todo el contenido nuevo tiene esquema, validación y formulario en el CMS.
**Success criteria:**
- Desde Sveltia se pueden crear y editar proyectos, ediciones y los textos del colectivo, y el build los valida.
- Hay tests unitarios de los esquemas nuevos.

**Dependencies:** ninguna.
**Size:** M

### Issues
- [ ] **Crear el contenido único `site` (textos y datos del colectivo)** (Feature, M)
  - Description: Un archivo único con `bio_short`, `bio_long`, `festival_description`, `festival_image`, `projects_description`, `objectives`, `team` (foto obligatoria), `socials`, `call`, `association` y `email`. Se crea el esquema zod, la colección en el CMS y el acceso desde `catalog`. HU: editar el equipo permanente, los textos y las redes.
  - Acceptance criteria:
    - Los textos traducibles tienen es y en, con fallback a es.
    - Un miembro del equipo sin foto rompe el build con un mensaje claro.
    - `call` admite `url` o `file` (PDF) y `active`. La regla "si hay los dos, gana `file`" vive en una función con test.
    - El archivo inicial lleva los textos y las traducciones del spec, lorem ipsum en Objetivos y el email provisional.
  - Blocks: Home, Sobre nosotras, Contacto y la versión del footer que lee `site`.
- [ ] **Crear la colección `projects`** (Feature, M)
  - Description: Campos `title`, `year`, `place`, `credits`, `images` (≥1), `description` y `order`, con su esquema, su colección en el CMS y la carga ordenada por `order`. HU: crear, editar y ordenar proyectos.
  - Acceptance criteria:
    - Un proyecto sin imágenes rompe el build con un mensaje claro.
    - Los proyectos se devuelven ordenados por `order`, y a igual `order`, por año descendente.
    - Se cargan los 6 proyectos iniciales del spec. Los que no tienen foto llevan una provisional y los que no tienen descripción, lorem ipsum.
  - Blocks: Proyectos y el carrusel de la Home.
- [ ] **Crear la colección `editions`** (Feature, M)
  - Description: Un archivo por año con `identity`, `team`, `program`, `program_pdf` y `sponsors`. Una función devuelve la lista de ediciones (los años de `murals` más los de `editions`) y la más reciente. HU: crear una edición nueva que pase a ser la principal sin tocar código.
  - Acceptance criteria:
    - `year` es único: dos fichas con el mismo año rompen el build.
    - Un año con murales y sin ficha aparece como edición mínima.
    - La edición más reciente es la de año más alto. Tiene test unitario.
    - Ficha 2026 creada vacía, para rellenarla.
  - Blocks: todo M4.
- [ ] **Añadir el vídeo LSE a los murales** (Feature, S)
  - Description: Nuevo tipo de medio `lse_videos`, etiquetable con artistas como `videos`, en el esquema, en el CMS y en `mediaKinds`. HU: ver el vídeo LSE de un mural.
  - Acceptance criteria:
    - Los murales sin `lse_videos` siguen validando.
    - El campo aparece en el CMS con la etiqueta "Vídeo LSE".
  - Blocks: Mostrar el vídeo LSE en la ficha del mural.

---

## Milestone 3: Páginas del colectivo
**Goal:** Home, Proyectos, Sobre nosotras y Contacto terminadas, con contenido del CMS.
**Success criteria:**
- Las cuatro páginas cumplen el spec en es y en.
- Pasan los tests de build del carrusel, los proyectos y la privacidad.

**Dependencies:** M1 y M2 (`site`, `projects`).
**Size:** L

### Issues
- [ ] **Home: carrusel destacado** (Feature, M)
  - Description: Diapositivas con foto, texto y enlace, en este orden: Festival (`festival_image`), Convocatoria (si está activa y tiene `url` o `file`) y proyectos por `order`, cada uno con su primera imagen y un ancla a su tarjeta. Reutiliza `Carousel.astro`. HU: ver el festival, la convocatoria y los proyectos; descargar las bases de la convocatoria.
  - Acceptance criteria:
    - El orden es festival → convocatoria → proyectos.
    - Sin convocatoria activa, o sin enlace ni PDF, no hay diapositiva de convocatoria.
    - Con PDF, el enlace descarga el PDF. Con URL externa, se abre en una pestaña nueva.
    - Se maneja con teclado, tiene los controles etiquetados y las imágenes tienen alt.
    - Tests de build de orden y de convocatoria.
- [ ] **Home: mini bio, definición y contacto** (Feature, S)
  - Description: Muestra `bio_short`, el bloque gráfico con la definición de "desidia" y las redes con un enlace a `/contact/`. HU: entender en la Home qué es el colectivo.
  - Acceptance criteria:
    - Los textos salen de `site` y se localizan.
    - La definición aparece en es y en.
- [ ] **Página Proyectos con tarjetas** (Feature, M)
  - Description: `projects_description` y debajo una rejilla de tarjetas con imágenes (mini carrusel si hay varias), título, año, lugar, créditos opcionales y descripción. Cada tarjeta lleva un `id` para el ancla. HU: ver los proyectos como tarjetas.
  - Acceptance criteria:
    - Una tarjeta por proyecto, en orden.
    - Si un proyecto no tiene créditos, no queda un hueco vacío.
    - `/projects/#<id>` lleva a la tarjeta.
    - Test de build.
- [ ] **Página Sobre nosotras** (Feature, S)
  - Description: Muestra `bio_long`, el equipo permanente (foto, nombre y rol) y los objetivos. HU: conocer al equipo permanente.
  - Acceptance criteria:
    - Muestra los 4 párrafos.
    - Las fotos del equipo tienen alt con el nombre.
    - Objetivos con el texto de `site`.
- [ ] **Página Contacto y footer conectado a `site`** (Feature, S)
  - Description: Asociación, CIF, email y redes, leídos de `site`. El footer de M1 pasa a leer también de `site`. HU: encontrar las redes en cualquier página.
  - Acceptance criteria:
    - El email es un enlace `mailto:`.
    - Las 4 redes abren en una pestaña nueva con `rel="noopener"`.
    - Test de regresión: ninguna página del build contiene un número de teléfono.

---

## Milestone 4: Festival por ediciones
**Goal:** El festival muestra la última edición, permite navegar a las anteriores, y cada una tiene su contenido completo.
**Success criteria:**
- `/festival/` muestra 2026 y `/festival/2025/` y `/festival/2024/` existen.
- Cada edición muestra solo sus muros y artistas, y oculta las secciones que no tiene.
- Pasan los tests de build de ediciones.

**Dependencies:** M1 (catálogo movido) y M2 (`editions`, `lse_videos`).
**Size:** L

### Issues
- [ ] **Rutas de edición y selector** (Feature, M)
  - Description: `/festival/` renderiza la edición más reciente y `/festival/[year]/` cada una de las demás, con `rel=canonical` de la última hacia `/festival/`. Un selector lista todas las ediciones. HU: ver la edición más reciente; cambiar a una edición anterior.
  - Acceptance criteria:
    - El selector lista las ediciones de más reciente a más antigua, con la actual marcada.
    - Un año inexistente da 404.
    - Una ficha nueva de 2027 pasa a ser `/festival/` sin tocar código. Tiene test.
  - Blocks: Filtrar por edición; secciones de edición.
- [ ] **Filtrar mapa, muros y artistas por edición** (Feature, M)
  - Description: El mapa muestra los murales de todas las ediciones con el año de la edición preseleccionado en el filtro. Los muros y las artistas son solo los de la edición. Si la edición no tiene murales, se ocultan el mapa y las artistas. HU: explorar el mapa y abrir cada mural; asignar los murales a una edición por su año.
  - Acceptance criteria:
    - El test de build comprueba que una edición solo lista sus murales y las artistas de esos murales.
    - El filtro del mapa arranca en el año de la página.
    - Una edición sin murales no muestra ni mapa ni artistas.
  - Note: depende de la pregunta abierta 2 (comportamiento del mapa). Hay que validarla antes de cerrar la issue.
- [ ] **Hero y descripción del festival** (Feature, S)
  - Description: Mantiene el vídeo y el logo y añade `festival_description` de `site`.
  - Acceptance criteria:
    - La descripción está localizada.
    - El vídeo se comporta como hoy.
  - Note: depende de la pregunta abierta 1 (el vídeo pasa al festival).
- [ ] **Secciones de identidad visual y equipo de la edición** (Feature, S)
  - Description: Imágenes y texto de `identity`, y colaboradoras con nombre y rol. HU: conocer a las colaboradoras de cada edición.
  - Acceptance criteria:
    - Cada sección se oculta si está vacía. Tiene test.
- [ ] **Sección de programa con PDF descargable** (Feature, M)
  - Description: Lista de actividades ordenadas por fecha y hora, y un botón para descargar `program_pdf`. Si solo hay una de las dos cosas, se muestra esa, y sin ninguna se oculta la sección. HU: consultar el programa; descargarlo en PDF.
  - Acceptance criteria:
    - Las actividades salen ordenadas por fecha y hora.
    - El botón descarga el PDF (`download` o enlace directo).
    - Test de los tres casos: solo lista, solo PDF, nada.
- [ ] **Sección de patrocinadores** (Feature, S)
  - Description: Rejilla de logos con enlace opcional. HU: saber quién apoya la edición.
  - Acceptance criteria:
    - Los logos tienen alt con el nombre del patrocinador.
    - Si no hay URL, el logo no es un enlace.
    - La sección se oculta si está vacía.
- [ ] **Mostrar el vídeo LSE en la ficha del mural** (Feature, S)
  - Description: Una sección en `MediaSections.astro`, en el diálogo y en la página del mural, identificada como "Vídeo en LSE". HU: ver el vídeo LSE de un mural.
  - Acceptance criteria:
    - Aparece solo si el mural tiene `lse_videos`.
    - Tiene una etiqueta accesible.
    - Test de build.

---

## Milestone 5: Contenido real y lanzamiento
**Goal:** La web publicada con el contenido real del colectivo y revisada.
**Success criteria:**
- Ya no queda ningún contenido provisional: ni lorem ipsum, ni email provisional, ni fotos provisionales. Si alguno sigue, es porque se ha aceptado publicarlo así.
- El colectivo ha validado los textos en inglés y las dos preguntas abiertas.
- La sesión de QA manual ha pasado.

**Dependencies:** M3, M4 y el contenido del colectivo.
**Size:** M

### Issues
- [ ] **Validar con el colectivo las preguntas abiertas** (Spike, S)
  - Description: Confirmar el hero con vídeo en el festival y el comportamiento del mapa por edición. Si cambia algo, se actualizan el spec y las issues de M4.
  - Acceptance criteria:
    - Las respuestas quedan en `web.md`.
  - Blocks: el cierre de "Filtrar mapa, muros y artistas por edición" y de "Hero y descripción del festival". Conviene hacerlo **al principio**, en paralelo a M1.
- [ ] **Cargar el contenido real** (Chore, M)
  - Description: Objetivos, email definitivo, imágenes del carrusel, fotos del equipo, fotos y descripciones de proyectos, fichas 2024–2026 (equipo, programa con PDF, patrocinadores, identidad), murales 2024 y 2025 con su año, PDF de la convocatoria y vídeos LSE.
  - Acceptance criteria:
    - Una búsqueda de "lorem" y del email provisional en `content/` no da resultados.
    - El build está en verde.
- [ ] **Revisar las traducciones al inglés** (Chore, S)
  - Description: El colectivo revisa las traducciones que propuso Claude.
  - Acceptance criteria:
    - Las correcciones están aplicadas en `site` y `projects`.
- [ ] **Sesión de QA manual y accesibilidad** (Chore, M)
  - Description: Recorre las pruebas manuales del spec: crear una edición 2027 y un proyecto desde el CMS, descargar los PDF y probar el carrusel y el menú en móvil. Añade una revisión de teclado y lector de pantalla.
  - Acceptance criteria:
    - Checklist completada y bugs abiertos como issues.

---

## Dependencias externas (colectivo)

| Qué | Bloquea |
|---|---|
| Respuestas a las preguntas abiertas 1 y 2 | Cierre de 2 issues de M4 |
| Imágenes del carrusel (festival, convocatoria) | Lanzamiento (M5) |
| Texto de Objetivos, email definitivo | Lanzamiento (M5) |
| Fotos del equipo permanente | Lanzamiento (M5). La foto es obligatoria en el esquema, así que hasta entonces van fotos provisionales |
| Fotos y descripciones de proyectos 2–6 | Lanzamiento (M5) |
| Fichas de edición, PDF del programa, logos de patrocinadores | Lanzamiento (M5) |
| PDF o enlace de la convocatoria | Diapositiva de la convocatoria |
| Vídeos LSE | Lanzamiento (M5) |

## Cobertura de historias de usuario

| Historia | Issue |
|---|---|
| Entender qué es el colectivo | Home: mini bio, definición y contacto |
| Carrusel con festival, convocatoria y proyectos | Home: carrusel destacado |
| Descargar las bases de la convocatoria | Home: carrusel destacado; `site` |
| Ver la última edición | Rutas de edición y selector |
| Explorar el mapa y abrir murales | Filtrar mapa, muros y artistas por edición |
| Vídeo LSE | Vídeo LSE en murales; Mostrar el vídeo LSE en la ficha |
| Programa y patrocinadores | Sección de programa; Sección de patrocinadores |
| Descargar el programa en PDF | Sección de programa con PDF descargable |
| Cambiar de edición | Rutas de edición y selector |
| Proyectos como tarjetas | Colección `projects`; Página Proyectos |
| Equipo permanente y por edición | Página Sobre nosotras; Identidad visual y equipo de la edición |
| Redes en cualquier página | Menú y footer; Contacto y footer conectado a `site` |
| Web en inglés | Etiquetas de interfaz; `site`; Revisar las traducciones |
| Editora: proyectos | Colección `projects` |
| Editora: edición nueva | Colección `editions`; Rutas de edición |
| Editora: asignar murales a una edición | Filtrar por edición (por `year`) |
| Editora: convocatoria | `site` (`call`) |
| Editora: equipo, textos y redes | `site` |
| Casos límite (secciones vacías, 404, sin imagen, fallback de idioma) | Repartidos en los criterios de `editions`, `projects`, rutas y secciones |
