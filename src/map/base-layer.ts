// Browser-only: Leaflet touches `window` on import.
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './map.css';
import { illustration as defaultIllustration, type Illustration } from './illustration';

export { toLatLng, toPosition, isPosition, type Position } from './coordinates';

export const markerIcon = L.divIcon({ className: 'mural-marker', iconSize: [18, 18] });

/**
 * A zoomable, pannable map showing only the illustration.
 * Once the container has a size, shows `focus` (e.g. the markers' area) or else the whole illustration;
 * zooming out always reaches the whole illustration. Follows container resizes (hidden or collapsing panes).
 * `map.remove()` cleans everything up.
 */
export function createIllustrationMap(
  container: HTMLElement,
  illustration: Illustration = defaultIllustration,
  focus?: L.LatLngBounds,
): L.Map {
  const bounds = L.latLngBounds([0, 0], [illustration.height, illustration.width]);
  const map = L.map(container, {
    crs: L.CRS.Simple,
    minZoom: -10,
    maxZoom: 2,
    zoomSnap: 0.25,
    // Solid edges: the view never leaves the illustration.
    maxBounds: bounds,
    maxBoundsViscosity: 1,
    attributionControl: false,
  });
  L.imageOverlay(illustration.url, bounds).addTo(map);

  let fitted = false;
  const fit = () => {
    if (fitted || !container.clientWidth || !container.clientHeight) return;
    const whole = map.getBoundsZoom(bounds);
    map.setMinZoom(whole);
    // Cap the zoom so one marker, or a tight cluster, still shows its surroundings.
    if (focus?.isValid()) map.fitBounds(focus, { padding: [48, 48], maxZoom: Math.max(whole + 1, 0) });
    else map.fitBounds(bounds);
    fitted = true;
  };
  const observer = new ResizeObserver(() => {
    map.invalidateSize();
    fit();
  });
  observer.observe(container);
  map.on('unload', () => observer.disconnect());
  fit();
  return map;
}
