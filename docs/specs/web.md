# Web Colectivo Desidia

Spec de la web del Colectivo Desidia. Parte de las notas de la reunión de definición y de las decisiones posteriores.

La web actual es solo el catálogo de murales del festival: mapa, muros y artistas. Con este spec pasa a ser la web del colectivo, y el festival se convierte en una sección más.

---

## Solution

### Qué se construye

Una web bilingüe (es/en), estática y editable desde el CMS (Sveltia). Tiene cuatro secciones principales:

| Sección          | Ruta                       | Contenido                                                                                                         |
| ---------------- | -------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Home             | `/[lang]/`                 | Carrusel destacado, mini bio, definición de "desidia", contacto                                                   |
| Festival Desidia | `/[lang]/festival/`        | Última edición (hoy 2026): descripción, mapa, muros, artistas, identidad visual, equipo, programa, patrocinadores |
| Edición anterior | `/[lang]/festival/[year]/` | Misma estructura con el contenido de esa edición (2025, 2024)                                                     |
| Proyectos        | `/[lang]/projects/`        | Descripción + tarjetas de proyectos                                                                               |
| Sobre nosotras   | `/[lang]/about/`           | Descripción larga, equipo permanente, objetivos                                                                   |
| Contacto         | `/[lang]/contact/`         | Datos de la asociación y redes sociales                                                                           |
| Mural            | `/[lang]/murals/[id]/`     | Ya existe                                                                                                         |
| Artista          | `/[lang]/artists/[id]/`    | Ya existe                                                                                                         |

Menú principal en todas las páginas: **Festival Desidia · Proyectos · Sobre nosotras · Contacto**. El logo enlaza a la Home.

Footer en todas las páginas: logo, redes sociales, nombre de la asociación y ©.

### Home

1. **Carrusel destacado** (foto + texto + enlace). Orden de las diapositivas:
   1. Festival Desidia → `/festival/`. Imagen: `festival_image`, la pasa el colectivo.
   2. Convocatoria Internacional 2026 → enlace externo o PDF descargable. Imagen: la de la convocatoria, la pasa el colectivo.
   3. Los 6 proyectos de la página Proyectos, en el mismo orden → `/projects/` (con ancla a la tarjeta). Imagen: la primera del proyecto.
2. **Mini bio** (texto corto, ver _Textos_).
3. **Definición de "desidia"** como elemento gráfico: _Del lat. desidia. f. Negligencia, falta de cuidado._
4. **Contacto**: redes sociales y enlace a `/contact/`.

### Festival Desidia

`/festival/` muestra la última edición, es decir, la de año más alto. Un selector de edición (2026 · 2025 · 2024) enlaza a `/festival/[year]/`. Orden de las secciones:

1. Hero con el vídeo y el logo (lo que hoy es la home), más la descripción del festival.
2. **Mapa – Explora la isla**: el mapa ilustrado actual. Muestra los murales de todas las ediciones, con el filtro por año preseleccionado en la edición que se está viendo.
3. **Los muros** de la edición: la colección actual, filtrada por año.
4. **Las artistas** de la edición: el carrusel actual, filtrado a las artistas con algún mural de ese año.
5. **Identidad visual**: imágenes y texto opcional.
6. **Equipo** de la edición: colaboradoras con nombre y rol.
7. **Programa**: lista de actividades con fecha, hora, título, lugar y descripción opcional, y un botón para descargar el programa en PDF. Si solo hay una de las dos cosas, se muestra esa.
8. **Patrocinadores**: logos, con enlace opcional.

Las secciones 5–8 se ocultan si la edición no tiene ese contenido. Las ediciones antiguas tienen menos muros y artistas y probablemente les falte parte del contenido.

Cada mural sigue teniendo fotos, vídeos y audios, y **además vídeo en LSE** (lengua de signos española).

### Proyectos

Descripción de la sección y, debajo, una rejilla de **tarjetas**. Los proyectos son iniciativas más amplias que un mural: talleres, murales comunitarios, restauraciones… Cada tarjeta muestra:

- Una o varias imágenes. Con varias, la tarjeta tiene un mini carrusel.
- Título.
- Año y lugar (isla).
- Créditos (opcional): artistas o entidades colaboradoras.
- Descripción.

No hay página de detalle.

### Sobre nosotras

1. Descripción larga del colectivo (4 párrafos).
2. **Equipo permanente**: foto, nombre y rol.
3. **Objetivos**: lorem ipsum hasta que el colectivo pase el texto.

### Contacto

- Asociación Cultural Desidia, CIF G72459126.
- Redes: [Instagram](https://www.instagram.com/desidiamural/), [Facebook](https://www.facebook.com/profile.php?id=61562414491451), [TikTok](https://www.tiktok.com/@desidiamural), [YouTube](https://www.youtube.com/@desidiamural).
- **No se publican teléfonos.**
- Email: `asociaciondesidia@gmail.com`, provisional hasta que el colectivo pase el definitivo.

### Principios

- **Todo el contenido se edita en el CMS**: proyectos, ediciones, equipo, textos, redes y convocatoria. El colectivo no debe necesitar a nadie para actualizar la web.
- **Las secciones vacías no se muestran**. Las ediciones antiguas y los proyectos sin créditos no dejan huecos.
- **Bilingüe**: los textos se editan en es y en. Si falta el inglés, se muestra el español (comportamiento actual de `localize`).
- **Se reutiliza lo que ya funciona**: el mapa, la colección de muros y las fichas de mural y artista pasan al festival sin rediseñarse.

---

## User Stories

### Visitante — MVP

- Como visitante, quiero entender en la Home qué es el Colectivo Desidia, para saber si me interesa.
- Como visitante, quiero ver en el carrusel de la Home el festival, la convocatoria y los proyectos, para ir directamente a lo que me interesa.
- Como artista, quiero descargar o abrir las bases de la Convocatoria Internacional 2026 desde la Home, para poder presentarme.
- Como visitante, quiero ver la edición más reciente del festival al entrar en "Festival Desidia", para conocer lo último.
- Como visitante, quiero explorar en el mapa los murales de la isla y abrir cada uno, para visitarlos.
- Como visitante sordo, quiero ver el vídeo en LSE de un mural, para acceder a su contenido en mi lengua.
- Como visitante, quiero consultar el programa y los patrocinadores de una edición, para saber qué actividades hay y quién la apoya.
- Como visitante, quiero descargar el programa de una edición en PDF, para tenerlo a mano mientras recorro el festival.
- Como visitante, quiero cambiar a una edición anterior (2025, 2024), para ver la evolución del festival.
- Como visitante, quiero ver los proyectos del colectivo como tarjetas con imágenes y descripción, para conocer su trabajo fuera del festival.
- Como visitante, quiero conocer al equipo permanente del colectivo y a las colaboradoras de cada edición.
- Como visitante, quiero encontrar las redes sociales del colectivo en cualquier página, para seguirlo o contactar.
- Como visitante anglófono, quiero leer toda la web en inglés.

### Colectivo (editora en el CMS) — MVP

- Como editora, quiero crear, editar y ordenar proyectos con una o varias imágenes, para mantener la sección y el carrusel al día.
- Como editora, quiero crear una edición nueva del festival (p. ej. 2027) con su equipo, programa, patrocinadores e identidad visual, y que pase a ser la edición principal sin tocar código.
- Como editora, quiero asignar cada mural a una edición por su año.
- Como editora, quiero subir un PDF o pegar un enlace para la convocatoria, y activarla o desactivarla.
- Como editora, quiero editar el equipo permanente, los textos del colectivo y las redes.

### Casos límite y errores

- Si una edición no tiene programa, patrocinadores, equipo o identidad visual, la sección no aparece y no queda un título vacío.
- Si una edición no tiene ningún mural, no se muestran el mapa ni las artistas, y el selector la sigue listando.
- Si hay un año con murales pero sin ficha de edición, se crea la edición igualmente con lo mínimo (muros y artistas).
- Si la convocatoria no tiene ni enlace ni PDF, o está desactivada, su diapositiva no aparece en el carrusel.
- Si un proyecto no tiene imagen, el build falla con un mensaje claro (la imagen es obligatoria).
- Si falta la traducción al inglés de un texto, se muestra en español.
- `/festival/[year]/` con un año que no existe da 404.

### Futuras iteraciones

- Página de detalle de proyecto.
- Página propia de la convocatoria, con formulario.

---

## Implementation Decisions

### Modelo de contenido

Colecciones JSON en `content/`, como las actuales, con i18n `single_file` de Sveltia: los campos no traducibles viven solo bajo `es`.

| Colección          | Tipo                        | Campos                                                                                                                                                                                                                                                                                          | Por qué                                                                                                                                                            |
| ------------------ | --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `murals` (existe)  | carpeta                     | + `lse_videos` (lista de medios etiquetados, como `videos`)                                                                                                                                                                                                                                     | El vídeo LSE es un tipo de medio distinto: se muestra aparte y con su propia etiqueta.                                                                             |
| `artists` (existe) | carpeta                     | sin cambios                                                                                                                                                                                                                                                                                     | —                                                                                                                                                                  |
| `projects` (nueva) | carpeta                     | `title`_, `year`_ (int), `place`_, `credits`, `images`_ (≥1), `description`\*, `order` (int)                                                                                                                                                                                                    | Los proyectos no son murales: no tienen posición en el mapa y pueden estar fuera de Lanzarote. Por eso son una colección aparte y no se fuerza el modelo de mural. |
| `editions` (nueva) | carpeta, un archivo por año | `year`\* (único), `identity` { `images`, `text` }, `team` [{ `name`, `role` }], `program` [{ `date`, `time`, `title`, `place`, `description` }], `program_pdf` (PDF), `sponsors` [{ `name`, `logo`, `url` }]                                                                                    | Lo propio de cada edición, editable sin tocar los murales.                                                                                                         |
| `site` (nueva)     | archivo único               | `bio_short`, `bio_long`, `festival_description`, `festival_image`, `projects_description`, `objectives`, `team` [{ `name`, `role`, `photo`* }], `socials` [{ `platform`, `url` }], `call` { `title`, `image`, `text`, `url`, `file` (PDF), `active` }, `association` { `name`, `cif` }, `email` | Textos y datos globales del colectivo. Un único archivo es más fácil de editar que varias colecciones de un solo elemento.                                         |

\* obligatorio

**Edición de un mural = su `year`.** Los murales del festival ya tienen `year` y los proyectos van en otra colección, así que no hace falta un campo `edition`. La lista de ediciones es la unión de los años de `murals` y de `editions`. La más reciente es la de año más alto.

**Créditos del proyecto en texto libre** y no como referencia a `artists`: hay proyectos hechos por el propio colectivo o con asociaciones, que no son artistas del catálogo.

**Convocatoria**: `url` externa o `file` PDF subido al almacenamiento de medios. Si hay los dos, gana `file`. Sin ninguno, o con `active: false`, no hay diapositiva.

### Rutas y navegación

- Segmentos de URL en inglés para ambos idiomas (`/es/projects/`, `/es/about/`), igual que ahora con `murals` y `artists`. Así `localePath` sigue igual y no hay que traducir slugs.
- `/[lang]/festival/` renderiza la última edición. `/[lang]/festival/[year]/` se genera para todas las ediciones, la última incluida, que tiene `rel=canonical` hacia `/festival/`.
- `Layout.astro`: `NavSection` pasa de `map | murals | artists` a `festival | projects | about | contact`. El seguimiento del scroll en la home se mueve a la página del festival, para sus subsecciones.
- La home actual (`src/pages/[lang]/index.astro`) pasa a ser la plantilla del festival. La nueva home es una página nueva.

### Componentes

- `Carousel.astro` se reutiliza para el carrusel de la Home y para las imágenes de las tarjetas de proyecto.
- `MuralMap`, `MuralCollection` y `MuralDialog` se reutilizan, y reciben las entradas ya filtradas por edición.
- `MediaSections.astro`: nueva sección para `lse_videos`.

### Textos de interfaz

Las etiquetas nuevas (menú, títulos de sección) se añaden a `ui` en `src/i18n.ts`, en es y en. El contenido va en el CMS.

---

## Testing Decisions

Se sigue el patrón actual de `tests/build.test.mjs`: build sobre contenido de fixture y comprobaciones sobre el HTML con `parse5`.

**Tests automáticos (build):**

- La Home lista las diapositivas del carrusel en orden: festival, convocatoria y proyectos según `order`.
- La convocatoria inactiva o sin enlace/PDF no genera diapositiva. Con PDF, enlaza al PDF.
- `/festival/` muestra la edición de año más alto, y el selector lista todas las ediciones.
- Una edición solo muestra sus murales y las artistas de esos murales.
- Las secciones vacías de una edición (programa, patrocinadores, equipo, identidad) no se renderizan.
- El programa enlaza al PDF cuando la edición lo tiene, y la lista de actividades aparece sin PDF.
- Un año con murales y sin ficha en `editions` genera página igualmente.
- `/projects/` renderiza una tarjeta por proyecto en orden, con sus imágenes. Un proyecto sin imágenes rompe el build.
- Fallback a español cuando falta el inglés, en proyectos y textos de `site`.
- No aparece ningún número de teléfono en el HTML generado (regresión sobre la decisión de privacidad).
- El vídeo LSE de un mural aparece en su ficha.

**Tests unitarios:** los esquemas zod nuevos (`projects`, `editions`, `site`), con casos válidos e inválidos.

**Pruebas manuales:**

- Crear desde el CMS una edición 2027 y un proyecto nuevo, y comprobar que aparecen tras el despliegue.
- Subir el PDF de la convocatoria y descargarlo.
- Carrusel y menú en móvil.

**Accesibilidad:** carrusel manejable con teclado y con controles etiquetados; texto alternativo en imágenes de proyectos y logos de patrocinadores; vídeo LSE identificado como tal.

---

## Before Shaping

- **Origen**: reunión con el colectivo para definir la web. El colectivo necesita presentarse como tal (bio, equipo, proyectos, convocatoria) y no solo como festival.
- **Punto de partida**: el catálogo de murales actual (mapa ilustrado, colección, fichas, CMS) funciona y se reaprovecha entero dentro de la sección Festival.
- **Alternativas descartadas**:
  - _Proyectos como murales_: descartado. Hay proyectos que no son murales o que están fuera de Lanzarote, y obligarían a rellenar posición en el mapa y referencias a artistas.
  - _Página de detalle de proyecto_: descartado por ahora. No lo han pedido y las tarjetas cubren la necesidad.
  - _Página propia de la convocatoria_: descartado por ahora. Basta con un enlace externo o un PDF.
  - _Publicar teléfonos_: descartado por privacidad.
  - _Equipo único_: descartado. Hay un equipo permanente y colaboradoras distintas en cada edición.
- **Textos**: de las tres versiones de la bio, la corta va en la Home y la de 4 párrafos en Sobre nosotras. Las notas de trabajo ("hacia dónde"…) se descartan.

---

## Out of Scope

- **Página de detalle de proyecto**. Aplazado a una iteración futura si lo piden.
- **Página o formulario de la convocatoria**. Ahora es un enlace o un PDF.
- **Formulario de contacto**. Solo redes y email.
- **Teléfonos de contacto**. Excluido de forma permanente por privacidad.
- **Mapa de proyectos fuera de Lanzarote**. Los proyectos no se ubican en el mapa.
- **Rediseño de mapa, colección y fichas**. Se reutilizan como están.
- **Slugs de URL traducidos** (`/es/proyectos/`). Aplazado: no aporta lo suficiente para lo que cuesta.

---

## Other Notes

### Preguntas abiertas

1. **Hero del festival**: el vídeo actual pasa a la página del festival y la Home empieza con el carrusel. Falta validarlo con el colectivo.
2. **Mapa del festival**: muestra todas las ediciones con el año de la edición preseleccionado, mientras que muros y artistas solo muestran los de la edición. Falta validar que es lo que esperan.

### Dependencias

- Contenido del colectivo: texto de Objetivos (hoy lorem ipsum), email definitivo (hoy uno provisional), imágenes del carrusel para Festival y Convocatoria, fotos del equipo permanente, fotos de proyectos, PDF del programa de cada edición, ficha de cada edición (equipo, programa, patrocinadores, identidad), murales de 2024 y 2025 con su `year`, PDF de la convocatoria y vídeos LSE.
- Revisión de las traducciones al inglés por parte del colectivo.

### Riesgos

- **Contenido incompleto de las ediciones antiguas**: lo cubre la ocultación de secciones vacías.
- **Proyectos fuera de orden**: el campo `order` evita depender del orden alfabético o de creación.

---

## Textos

Traducción al inglés: propuesta de Claude, pendiente de revisión del colectivo.

### Mini bio (Home)

**es** — Proyecto cultural independiente nacido en Canarias que utiliza el arte urbano como herramienta de expresión, transformación social y reivindicación. A través de intervenciones artísticas y proyectos culturales, trabajamos para generar espacios de encuentro, visibilizar la diversidad y dar voz a otras formas de habitar y entender el territorio, poniendo el foco en las identidades y las disidencias.

**en** — An independent cultural project born in the Canary Islands that uses urban art as a tool for expression, social transformation and protest. Through artistic interventions and cultural projects, we create spaces for encounter, make diversity visible and give voice to other ways of inhabiting and understanding the territory, with a focus on identities and dissent.

### Definición

**es** — Desidia. Del lat. _desidia_. f. Negligencia, falta de cuidado.

**en** — Desidia. From Latin _desidia_. n. Neglect, lack of care.

### Descripción larga (Sobre nosotras)

**es**

Somos Colectivo Desidia y creamos, dignificamos y defendemos el arte urbano.

Creemos que el arte urbano es una vía de expresión artística potente, y que merece ser apreciado como tal en una isla como Lanzarote. Por eso trabajamos desde un territorio catalogado como ultraperiférico con una convicción clara: reivindicar la necesidad de descentralizar la capitalidad del arte urbano y convertir Lanzarote en un nuevo centro, una capital cultural de esta disciplina.

Lo hacemos a través de artistas disidentes, voces infravaloradas que traen su obra al lienzo y la ponen en el espacio común. Cada pieza es un paso, una ventana y una traducción de lo que somos como colectivo: un nexo y un punto de encuentro que rompe la frontera entre el artista y la institución, y entre el mundo cultural y la ciudadanía.

Pioneros en la isla, difundimos, fortalecemos y defendemos los valores del arte urbano. Nuestro enfoque es integral: apoyamos la creación y la combinamos con el trabajo comunitario, educativo, de reflexión y difusión, para educar, informar y democratizar el acceso a esta disciplina. Queremos hacerla crecer y acercarla al conjunto de la ciudadanía.

**en**

We are Colectivo Desidia, and we create, dignify and defend urban art.

We believe urban art is a powerful form of artistic expression that deserves to be valued as such on an island like Lanzarote. That is why we work from a territory classed as outermost with a clear conviction: to call for the decentralisation of urban art's capitals and to turn Lanzarote into a new centre, a cultural capital of the discipline.

We do it through dissident artists, undervalued voices who bring their work to the wall and place it in shared space. Each piece is a step, a window and a translation of who we are as a collective: a link and a meeting point that breaks down the border between artist and institution, and between the cultural world and the public.

Pioneers on the island, we spread, strengthen and defend the values of urban art. Our approach is holistic: we support creation and combine it with community, educational, reflective and outreach work, to educate, inform and democratise access to the discipline. We want to help it grow and bring it closer to everyone.

### Festival Desidia

**es** — Encuentro de arte urbano y cultura contemporánea que se celebra en Argana Baja, Arrecife (Lanzarote). A través de intervenciones murales, talleres, encuentros y actividades culturales, transforma el espacio público en un lugar de creación, participación y reflexión colectiva, acercando el arte a la comunidad y dando visibilidad a nuevas narrativas, identidades y formas de expresión.

**en** — A gathering of urban art and contemporary culture held in Argana Baja, Arrecife (Lanzarote). Through murals, workshops, talks and cultural activities, it turns public space into a place for creation, participation and collective reflection, bringing art closer to the community and giving visibility to new narratives, identities and forms of expression.

### Proyectos

**es** — Desarrollamos proyectos culturales y artísticos que conectan la creación contemporánea con el territorio y sus comunidades. Impulsamos iniciativas propias y colaboraciones en torno al arte urbano, la educación artística y la transformación social, generando espacios de participación, experimentación y encuentro.

**en** — We develop cultural and artistic projects that connect contemporary creation with the territory and its communities. We drive our own initiatives and collaborations around urban art, art education and social transformation, creating spaces for participation, experimentation and encounter.

> Cambio respecto al original: la primera palabra pasa de "Desarrollo" a "Desarrollamos", para concordar con "Impulsamos".

### Proyectos iniciales (en orden)

| #   | Título (es)                                                  | Title (en)                                             | Año  | Lugar        | Créditos                                                             |
| --- | ------------------------------------------------------------ | ------------------------------------------------------ | ---- | ------------ | -------------------------------------------------------------------- |
| 1   | X Encuentro Bienal Arte Lanzarote: mural "E-lección/Entorno" | 10th Lanzarote Art Biennial: "E-lección/Entorno" mural | 2020 | Lanzarote    | Paula Calavera y JUIN                                                |
| 2   | Repintado del mural del Orgullo en el Ayuntamiento de Tías   | Repainting of the Pride mural at Tías Town Hall        | 2026 | Lanzarote    | Colectivo Desidia                                                    |
| 3   | Mural comunitario por el Día de la Infancia                  | Community mural for Children's Day                     | 2024 | Gran Canaria | Asociaciones de infancia del Ayuntamiento de Santa Lucía de Tirajana |
| 4   | Mural comunitario "España en Libertad. 50 años"              | "España en Libertad. 50 años" community mural          | 2025 | Lanzarote    | Dirección Insular de la AGE en Lanzarote y diferentes colectivos     |
| 5   | Mural de residuos por el Día de los Océanos                  | Waste mural for World Oceans Day                       | 2025 | Lanzarote    | Asociación Cultural Ars Magna                                        |
| 6   | Mural comunitario con la Juventud de El Hierro (InfluenSERs) | Community mural with El Hierro's youth (InfluenSERs)   | 2025 | El Hierro    | Área de Juventud del Cabildo de El Hierro                            |

Descripción del proyecto 1:

- **es** — En 2020 se realizó el mural "E-lección/Entorno", vinculado a la temática "Humano-No Humano. Más allá de la antropización del paisaje". En 2024 ambos realizaron su restauración y repintado.
- **en** — The "E-lección/Entorno" mural was painted in 2020 around the theme "Human-Non-Human. Beyond the anthropisation of the landscape". In 2024 both artists restored and repainted it.

Los proyectos 2 a 6 solo tienen título: `[TBD — descripción pendiente del colectivo]`.
