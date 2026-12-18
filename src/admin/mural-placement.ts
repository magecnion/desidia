import L from 'leaflet';
import { createIllustrationMap, isPosition, markerIcon, toLatLng, toPosition, type Position } from '../map/base-layer';
import { illustration } from '../map/illustration';

// Minimal typing of the React that Sveltia exposes; components must use it, not their own copy.
type Ref<T> = { current: T };
type React = {
  createElement: (type: string, props?: Record<string, unknown> | null, ...children: unknown[]) => unknown;
  useEffect: (effect: () => void | (() => void), deps?: unknown[]) => void;
  useRef: <T>(initial: T) => Ref<T>;
  useImperativeHandle: (ref: unknown, create: () => unknown, deps?: unknown[]) => void;
};
type ControlProps = { value: unknown; onChange: (value: Position) => void; forID: string; ref?: unknown };
declare global {
  interface Window {
    CMS: { React: React; registerFieldType: (name: string, control: (props: ControlProps) => unknown) => void };
  }
}

const { createElement: h, useEffect, useRef, useImperativeHandle } = window.CMS.React;

/** Places a single mural on the illustration: click to place, drag to move. */
function MuralPlacement({ value, onChange, forID, ref }: ControlProps) {
  const container = useRef<HTMLDivElement | null>(null);
  const map = useRef<L.Map | null>(null);
  const marker = useRef<L.Marker | null>(null);
  const change = useRef(onChange);
  change.current = onChange;
  const position = isPosition(value) ? value : null;

  useImperativeHandle(
    ref,
    () => ({
      isValid: (current: unknown) =>
        current == null || isPosition(current) || { error: { message: 'The position must be inside the illustration.' } },
    }),
    [],
  );

  useEffect(() => {
    const instance = createIllustrationMap(container.current!);
    instance.on('click', ({ latlng }: L.LeafletMouseEvent) => change.current(toPosition([latlng.lat, latlng.lng], illustration)));
    map.current = instance;
    return () => {
      instance.remove();
      map.current = marker.current = null;
    };
  }, []);

  useEffect(() => {
    if (!map.current) return;
    if (!position) {
      marker.current?.remove();
      marker.current = null;
      return;
    }
    const latLng = toLatLng(position, illustration);
    if (marker.current) {
      marker.current.setLatLng(latLng);
      return;
    }
    const created = L.marker(latLng, { icon: markerIcon, draggable: true, autoPan: true }).addTo(map.current);
    created.on('dragend', () => {
      const { lat, lng } = created.getLatLng();
      const dropped = toPosition([lat, lng], illustration);
      // Snap back inside the illustration even if the clamped value equals the stored one.
      created.setLatLng(toLatLng(dropped, illustration));
      change.current(dropped);
    });
    marker.current = created;
  }, [position?.x, position?.y]);

  return h(
    'div',
    null,
    h('div', { id: forID, ref: container, style: { height: '60vh', minHeight: '300px' } }),
    h(
      'p',
      null,
      position
        ? `x ${position.x}, y ${position.y}. Drag the marker to move it.`
        : 'Click the illustration to place the mural.',
    ),
  );
}

window.CMS.registerFieldType('mural-placement', MuralPlacement);
