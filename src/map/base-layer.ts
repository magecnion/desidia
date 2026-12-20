// Browser-only: Leaflet touches `window` on import.
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './map.css';
import { illustration as defaultIllustration, type Illustration } from './illustration';

export { toLatLng, toPosition, isPosition, type Position } from './coordinates';

export const markerIcon = L.divIcon({ className: 'mural-marker', iconSize: [14, 14] });

/**
 * A zoomable, pannable map showing only the illustration.
 * Once the container has a size, shows `focus` (e.g. the markers' area) or else the whole illustration;
 * zooming out always reaches the whole illustration. Follows container resizes (hidden or collapsing panes).
 * `options` are passed to Leaflet on top of the defaults (e.g. `scrollWheelZoom: false` inside a scrolling page).
 * `zoom` counts levels (one "+" each) above the whole illustration: `initial` opens that much closer, centred on
 * `focus` (or else the illustration), instead of fitting; `max` caps how close you can get.
 * `map.remove()` cleans everything up.
 *
 * Levels of detail: an SVG illustration is inlined so its `.lod-N` groups can be shown as you zoom in. The container gets
 * `show-lod-N` once the view is N zoom levels (2^N times) closer than the whole illustration; see map.css.
 */
export function createIllustrationMap(
  container: HTMLElement,
  illustration: Illustration = defaultIllustration,
  focus?: L.LatLngBounds,
  options: L.MapOptions = {},
  zoom: { initial?: number; max?: number } = {},
): L.Map {
  const bounds = L.latLngBounds([0, 0], [illustration.height, illustration.width]);
  const map = L.map(container, {
    crs: L.CRS.Simple,
    minZoom: -10,
    maxZoom: 2, // Raised once fitted, so the finest detail layer is always reachable.
    zoomSnap: 0.25,
    // Solid edges: the view never leaves the illustration.
    maxBounds: bounds,
    maxBoundsViscosity: 1,
    attributionControl: false,
    ...options,
  });
  // The image shows right away; the inline SVG replaces it when loaded. If that fails, the image stays (without detail layers).
  const image = L.imageOverlay(illustration.url, bounds).addTo(map);
  let removed = false;
  if (illustration.url.endsWith('.svg')) {
    inlineSvg(illustration.url)
      .then((svg) => {
        if (removed) return;
        L.svgOverlay(svg, bounds).addTo(map);
        image.remove();
      })
      .catch(() => {});
  }

  const showDetail = () => {
    const closer = map.getZoom() - map.getMinZoom();
    for (let level = 1; level <= DETAIL_LEVELS; level++) container.classList.toggle(`show-lod-${level}`, closer >= level);
  };
  map.on('zoomend', showDetail);

  let fitted = false;
  const fit = () => {
    if (fitted || !container.clientWidth || !container.clientHeight) return;
    const whole = map.getBoundsZoom(bounds);
    map.setMinZoom(whole);
    map.setMaxZoom(zoom.max != null ? whole + zoom.max : Math.max(map.getMaxZoom(), whole + DETAIL_LEVELS + 1));
    if (zoom.initial != null) map.setView((focus?.isValid() ? focus : bounds).getCenter(), whole + zoom.initial);
    // Cap the zoom so one marker, or a tight cluster, still shows its surroundings.
    else if (focus?.isValid()) map.fitBounds(focus, { padding: [48, 48], maxZoom: Math.max(whole + 1, 0) });
    else map.fitBounds(bounds);
    fitted = true;
    showDetail();
  };
  const observer = new ResizeObserver(() => {
    map.invalidateSize();
    fit();
  });
  observer.observe(container);
  map.on('unload', () => {
    removed = true;
    observer.disconnect();
  });
  fit();
  return map;
}

/** How many `.lod-N` layers the illustration may have (`lod-1` … `lod-${DETAIL_LEVELS}`). */
const DETAIL_LEVELS = 2;

/** The SVG at `url` as an element, so CSS can reach its groups (an `<img>` can't be styled from outside). */
async function inlineSvg(url: string): Promise<SVGSVGElement> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  const svg = new DOMParser().parseFromString(await response.text(), 'image/svg+xml').documentElement;
  if (!(svg instanceof SVGSVGElement)) throw new Error(`${url}: not an SVG`);
  // Decorative, like the <img> it replaces: markers carry the content.
  svg.removeAttribute('role');
  svg.removeAttribute('aria-label');
  svg.setAttribute('aria-hidden', 'true');
  return svg;
}
