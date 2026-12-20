# M5: checklist de lanzamiento

Rama `feat/m5-launch`. Se recorre en el preview desplegado, en es y en, en escritorio y en móvil (un iPhone o un Android reales, no solo el emulador). Cada fallo se abre como issue y se enlaza aquí.

## 0. Antes de empezar

- [ ] `pnpm launch:check` termina con "No provisional content left.", o lo que queda está aceptado por el colectivo y apuntado aquí:
  - …
- [ ] El colectivo ha respondido las dos preguntas abiertas y las respuestas están en `docs/specs/web.md` (*Preguntas abiertas*):
  - [ ] 1. El vídeo del hero pasa al festival y la Home empieza con el carrusel.
  - [ ] 2. El mapa muestra todas las ediciones con el año preseleccionado, y muros y artistas solo los de la edición.
- [ ] El colectivo ha revisado los textos en inglés de `site` y `projects`, y las correcciones están aplicadas.
- [ ] `pnpm test` y `pnpm build` en verde.

## 1. CMS (`/admin/`)

- [ ] Crear una edición 2027 con equipo, una actividad de programa y un patrocinador. Tras el despliegue `/es/festival/` muestra 2027, `/es/festival/2026/` sigue existiendo y el selector lista 2027 → 2024. Después borrar la ficha.
- [ ] Crear un proyecto nuevo con dos imágenes y `order` 1. Aparece el primero en `/es/projects/` y en el carrusel de la Home, con mini carrusel en la tarjeta. Después borrarlo.
- [ ] Subir el PDF de la convocatoria, marcarla como activa y comprobar que la diapositiva aparece en la Home y que el enlace descarga el PDF. Con solo `url`, se abre en una pestaña nueva.
- [ ] Un miembro del equipo sin foto rompe el build con un mensaje claro.

## 2. Recorrido por páginas

- [ ] **Home**: carrusel festival → convocatoria → proyectos; mini bio, definición de "desidia" y redes con enlace a Contacto.
- [ ] **Festival**: hero con el vídeo y la descripción; secciones de identidad, equipo, programa (lista ordenada por fecha y hora y botón de PDF) y patrocinadores. Una sección vacía no aparece.
- [ ] **Ediciones anteriores**: `/es/festival/2025/` y `/es/festival/2024/` solo listan sus murales y artistas, y el filtro del mapa arranca en su año. `/es/festival/1999/` da 404.
- [ ] **Mural**: el diálogo y la página del mural muestran "Vídeo en LSE" solo si el mural lo tiene.
- [ ] **Proyectos**: una tarjeta por proyecto, en orden; sin créditos no queda un hueco; `/es/projects/#<id>` lleva a la tarjeta.
- [ ] **Sobre nosotras**: los 4 párrafos, el equipo con foto, nombre y rol, y los objetivos.
- [ ] **Contacto**: asociación, CIF, email `mailto:` y redes. No aparece ningún teléfono.
- [ ] **Menú y footer** en todas las páginas: el logo lleva a la Home, la sección activa está marcada, y el footer tiene el logo, las 4 redes, la asociación y ©.
- [ ] **Favicon**: la pestaña muestra el logo, y al añadir la web a la pantalla de inicio del móvil aparece el icono con fondo blanco.
- [ ] **Idioma**: el cambio de idioma lleva a la misma página en el otro idioma y no queda texto de interfaz sin traducir.

## 3. Móvil

- [ ] El menú cabe y se puede usar con una mano, sin scroll horizontal.
- [ ] El carrusel se pasa con el dedo y con los botones.
- [ ] El mapa se mueve y hace zoom sin bloquear el scroll de la página.
- [ ] Los PDF se descargan o se abren en el visor del móvil.

## 4. Teclado

- [ ] Con Tab se recorre toda la página en un orden lógico y siempre se ve el foco.
- [ ] El carrusel se maneja con el teclado y sus controles tienen nombre.
- [ ] El diálogo del mural se abre con Enter, atrapa el foco, se cierra con Esc y devuelve el foco al elemento que lo abrió.
- [ ] El selector de edición y el filtro del mapa se usan sin ratón.

## 5. Lector de pantalla (VoiceOver en macOS y en iOS)

- [ ] Cada página tiene un `h1` y los títulos siguen una jerarquía.
- [ ] Las imágenes de proyectos, equipo y patrocinadores se anuncian con su alt. Las decorativas no se anuncian.
- [ ] El vídeo LSE se anuncia como tal.
- [ ] Los enlaces que abren una pestaña nueva lo dicen.
- [ ] La sección activa del menú se anuncia como actual.

## Bugs abiertos

- …
