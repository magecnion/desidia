// Browser-only: Leaflet touches `window` on import.
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './map.css';
import { illustration as defaultIllustration, type Illustration } from './illustration';

export { toLatLng, toPosition, isPosition, type Position } from './coordinates';

export const markerIcon = L.divIcon({ className: 'mural-marker', iconSize: [18, 18] });

/**
 * A zoomable, pannable map showing only the illustration.
 * Fits the illustration once the container has a size, and follows container resizes
 * (hidden or collapsing panes). `map.remove()` cleans everything up.
 */
export function createIllustrationMap(container: HTMLElement, illustration: Illustration = defaultIllustration): L.Map {
  const bounds = L.latLngBounds([0, 0], [illustration.height, illustration.width]);
  const map = L.map(container, {
    crs: L.CRS.Simple,
    minZoom: -10,
    maxZoom: 2,
    zoomSnap: 0.25,
    maxBounds: bounds.pad(0.1),
    attributionControl: false,
  });
  L.imageOverlay(illustration.url, bounds).addTo(map);

  let fitted = false;
  const fit = () => {
    if (fitted || !container.clientWidth || !container.clientHeight) return;
    map.fitBounds(bounds);
    map.setMinZoom(map.getZoom() - 1);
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
