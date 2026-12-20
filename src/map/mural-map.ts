// Browser-only: Leaflet touches `window` on import. Loaded on demand by MuralMap.astro.
import L from 'leaflet';
import { createIllustrationMap, isPosition, toLatLng } from './base-layer';
import { illustration } from './illustration';

/**
 * Turns the map section into the interactive map. Each `[data-mural-preview]` (with `data-x`, `data-y`,
 * `data-number`) gets a marker (its photo's thumbnail, or else its number) that opens the preview as a popover. No mural is selected at first.
 * The `[data-map-filters]` form (year, artist) hides the markers that don't match and updates `[data-map-shown]`,
 * starting from the values it is rendered with.
 * The `[data-map-canvas]` element's static fallback (the plain illustration) is replaced by the map.
 */
export function mountMuralMap(section: HTMLElement): L.Map {
  const canvas = section.querySelector<HTMLElement>('[data-map-canvas]')!;
  const entries = [...section.querySelectorAll<HTMLElement>('[data-mural-preview]')].flatMap((preview) => {
    const position = { x: Number(preview.dataset.x), y: Number(preview.dataset.y) };
    if (!isPosition(position)) return [];
    const marker = L.marker(toLatLng(position, illustration), {
      icon: markerIcon(preview),
      title: preview.querySelector('h3')?.textContent ?? '',
      keyboard: true,
    });
    marker
      .bindPopup(preview, { className: 'mural-popup', maxWidth: 320, autoPanPadding: [24, 24] })
      .on('popupopen popupclose', ({ type }) => {
        const open = type === 'popupopen';
        marker.getElement()?.classList.toggle('is-selected', open);
        marker.setZIndexOffset(open ? 1000 : 0);
      });
    return [{ preview, marker }];
  });

  canvas.replaceChildren();
  // Opens one "+" closer than the whole drawing, centred on the murals, and zooms in at most two levels past
  // the whole drawing. No wheel zoom: the map sits in a scrolling page; buttons and pinch still zoom.
  const murals = L.latLngBounds(entries.map(({ marker }) => marker.getLatLng()));
  const map = createIllustrationMap(canvas, illustration, murals, { scrollWheelZoom: false }, { initial: 1, max: 2 });
  for (const { marker } of entries) marker.addTo(map);

  const filters = section.querySelector<HTMLFormElement>('[data-map-filters]');
  if (filters) {
    const shownCount = section.querySelector<HTMLElement>('[data-map-shown]');
    const empty = section.querySelector<HTMLElement>('[data-map-empty]');
    const apply = () => {
      const values = new FormData(filters);
      // Removing a marker also closes its popover.
      const shown = entries.filter(({ preview, marker }) => {
        const matches = filterMatches(preview, values);
        if (matches) marker.addTo(map);
        else marker.remove();
        return matches;
      });
      if (shownCount) shownCount.textContent = String(shown.length).padStart(2, '0');
      if (empty) empty.hidden = shown.length > 0;
    };
    filters.addEventListener('change', apply);
    // The form may arrive with a year already selected (an edition's page).
    apply();
    filters.addEventListener('submit', (event) => event.preventDefault());
    filters.hidden = false;
  }
  return map;
}

/**
 * A thumbnail of the mural's first photo; murals without a photo show their number instead.
 * The popover's tip points at the marker's top edge.
 */
function markerIcon(preview: HTMLElement): L.DivIcon {
  const photo = preview.querySelector<HTMLImageElement>('.map-preview-image img')?.getAttribute('src');
  if (photo) {
    const thumbnail = document.createElement('img');
    thumbnail.src = photo;
    thumbnail.alt = '';
    thumbnail.decoding = 'async';
    return L.divIcon({ className: 'mural-marker thumbnail', html: thumbnail, iconSize: [44, 44], popupAnchor: [0, -22] });
  }
  const label = document.createElement('span');
  label.textContent = preview.dataset.number ?? '';
  return L.divIcon({ className: 'mural-marker numbered', html: label, iconSize: [30, 30], popupAnchor: [0, -15] });
}

/** Whether the mural behind `preview` (`data-year`, space-separated `data-artists`) passes the year and artist filters. */
function filterMatches(preview: HTMLElement, filters: FormData): boolean {
  const year = filters.get('year');
  const artist = filters.get('artist');
  if (year && preview.dataset.year !== year) return false;
  if (artist && !(preview.dataset.artists ?? '').split(' ').includes(String(artist))) return false;
  return true;
}
