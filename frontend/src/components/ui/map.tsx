"use client";

import * as React from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { cn } from "@/lib/utils";
import { normalizeToFeatureGeoJson, parseBoundaryGeoJson, wktToFeatureGeoJson } from "@/lib/jurisdictionBoundary";

interface MapContextProps {
  map: maplibregl.Map | null;
}

const MapContext = React.createContext<MapContextProps>({ map: null });

export const useMap = () => React.useContext(MapContext);

/** Insert fill above basemap raster layers but below road line overlays. */
function getPolygonBeforeLayerId(map: maplibregl.Map): string | undefined {
  const layers = map.getStyle().layers;
  if (!layers?.length) return undefined;
  const firstLineLayer = layers.find(
    (layer) => layer.type === "line" && !layer.id.startsWith("polygon-")
  );
  return firstLineLayer?.id;
}

function moveMapLayersToTop(map: maplibregl.Map, layerIds: string[]) {
  for (const id of layerIds) {
    if (!map.getLayer(id)) continue;
    try {
      map.moveLayer(id);
    } catch {
      // ignore ordering errors during teardown
    }
  }
}

import { ESRI_SATELLITE_STYLE, ESRI_STREETS_STYLE, CARTO_VOYAGER_STYLE, OSM_STANDARD_STYLE } from "@/lib/mapProviders";
export { ESRI_SATELLITE_STYLE, ESRI_STREETS_STYLE, CARTO_VOYAGER_STYLE, OSM_STANDARD_STYLE };

/**
 * Clean raster basemap using Esri World Street Map (zero API key watermark, reliable worldwide & Ethiopia).
 */
export const OSM_RASTER_STYLE: maplibregl.StyleSpecification = ESRI_STREETS_STYLE;


interface MapProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onMouseMove' | 'style'> {
  center?: [number, number]; // [lng, lat]
  zoom?: number;
  onMapClick?: (latLng: { lat: number; lng: number }) => void;
  onMouseMove?: (latLng: { lat: number; lng: number }) => void;
  styleUrl?: string;
  /** Inline style spec; takes precedence over styleUrl when provided. */
  style?: maplibregl.StyleSpecification;
  instruction?: string;
  /** Bump to force a resize after the container becomes visible. */
  resizeKey?: unknown;
}

export function Map({
  center = [38.7578, 8.9806], // Addis Ababa
  zoom = 13,
  onMapClick,
  onMouseMove,
  className,
  children,
  style = OSM_RASTER_STYLE,
  styleUrl,
  instruction,
  resizeKey,
  ...props
}: MapProps) {
  const wrapperRef = React.useRef<HTMLDivElement>(null);
  const mapContainerRef = React.useRef<HTMLDivElement>(null);
  const [map, setMap] = React.useState<maplibregl.Map | null>(null);

  const onMapClickRef = React.useRef(onMapClick);
  const onMouseMoveRef = React.useRef(onMouseMove);

  React.useEffect(() => {
    onMapClickRef.current = onMapClick;
    onMouseMoveRef.current = onMouseMove;
  }, [onMapClick, onMouseMove]);

  React.useEffect(() => {
    const container = mapContainerRef.current;
    if (!container) return;

    let alive = true;

    const m = new maplibregl.Map({
      container,
      style: style ?? styleUrl,
      center: center,
      zoom: zoom,
      scrollZoom: false,
      dragRotate: false,
      pitchWithRotate: false,
      trackResize: true,
    });

    const syncSize = () => {
      if (!alive) return;
      try {
        m.resize();
      } catch {
        // Map already removed (React Strict Mode remount).
      }
    };

    const enableWheelZoom = () => {
      if (alive) m.scrollZoom.enable();
    };
    const disableWheelZoom = () => {
      if (alive) m.scrollZoom.disable();
    };
    const host = wrapperRef.current;
    host?.addEventListener("mouseenter", enableWheelZoom);
    host?.addEventListener("mouseleave", disableWheelZoom);

    m.on("load", () => {
      if (!alive) return;
      setMap(m);
      syncSize();
      requestAnimationFrame(syncSize);
      window.setTimeout(syncSize, 200);

      const layers = m.getStyle().layers;
      if (!layers) return;

      layers.forEach((layer) => {
        const isRoad =
          layer.id.includes("road") ||
          layer.id.includes("highway") ||
          layer.id.includes("transportation");

        if (layer.type === "line" && isRoad) {
          try {
            const currentWidth = m.getPaintProperty(layer.id, "line-width");

            if (typeof currentWidth === "number" && currentWidth < 4) {
              m.setPaintProperty(layer.id, "line-width", currentWidth * 2.5);
            } else if (!currentWidth) {
              m.setPaintProperty(layer.id, "line-width", 2);
            }

            m.setPaintProperty(layer.id, "line-opacity", 0.8);

            if (layer.id.includes("primary") || layer.id.includes("motorway")) {
              m.setPaintProperty(layer.id, "line-color", "#64748b");
            }
          } catch {
            // Ignore paint errors on unrelated layers
          }
        }
      });
    });

    m.on("click", (e) => {
      if (onMapClickRef.current) {
        onMapClickRef.current({ lat: e.lngLat.lat, lng: e.lngLat.lng });
      }
    });

    m.on("mousemove", (e) => {
      if (onMouseMoveRef.current) {
        onMouseMoveRef.current({ lat: e.lngLat.lat, lng: e.lngLat.lng });
      }
    });

    const resizeObserver = new ResizeObserver(syncSize);
    if (wrapperRef.current) {
      resizeObserver.observe(wrapperRef.current);
    }
    resizeObserver.observe(container);

    return () => {
      alive = false;
      host?.removeEventListener("mouseenter", enableWheelZoom);
      host?.removeEventListener("mouseleave", disableWheelZoom);
      resizeObserver.disconnect();
      setMap(null);
      try {
        m.remove();
      } catch {
        // already removed
      }
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- map is constructed once; center/zoom applied at init only
  }, []);

  // Dynamic Style (Basemap switching) - only reload when style actually changes
  const currentStyleKeyRef = React.useRef<string>(
    typeof style === "string" ? style : (styleUrl || (style ? JSON.stringify(style) : ""))
  );
  React.useEffect(() => {
    if (!map) return;
    const target = style ?? styleUrl;
    if (!target) return;
    const styleKey = typeof target === "string" ? target : (styleUrl || JSON.stringify(target));
    if (styleKey && styleKey !== currentStyleKeyRef.current) {
      currentStyleKeyRef.current = styleKey;
      try {
        map.setStyle(target as any);
      } catch (e) {
        console.error("Map style switch error:", e);
      }
    }
  }, [map, style, styleUrl]);

  // Dynamic Center & Zoom (e.g. selecting different block/unit) - only fly when prop values change
  const lastCenterRef = React.useRef<[number, number] | undefined>(undefined);
  const lastZoomRef = React.useRef<number | undefined>(undefined);

  React.useEffect(() => {
    if (!map || !center) return;
    const prevCenter = lastCenterRef.current;
    const prevZoom = lastZoomRef.current;

    const centerChanged = prevCenter !== undefined && (prevCenter[0] !== center[0] || prevCenter[1] !== center[1]);
    const zoomChanged = prevZoom !== undefined && zoom !== undefined && prevZoom !== zoom;

    lastCenterRef.current = [center[0], center[1]];
    lastZoomRef.current = zoom;

    // Only fly if caller explicitly passed a NEW center/zoom coordinate after mounting
    if (centerChanged || zoomChanged) {
      const curr = map.getCenter();
      const distance = Math.hypot(curr.lng - center[0], curr.lat - center[1]);
      if (distance > 0.0001 || zoomChanged) {
        map.flyTo({ center, zoom: zoom ?? map.getZoom(), duration: 800 });
      }
    }
  }, [map, center?.[0], center?.[1], zoom]);

  React.useEffect(() => {
    if (!map || resizeKey === undefined) return;
    const frame = requestAnimationFrame(() => map.resize());
    const timer = window.setTimeout(() => map.resize(), 80);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, [map, resizeKey]);

  return (
    <div
      ref={wrapperRef}
      className={cn("w-full h-full relative group", className)}
      {...props}
    >
      <div ref={mapContainerRef} className="absolute inset-0 h-full w-full bg-slate-100" />
      {map && (
        <MapContext.Provider value={{ map }}>
          {children}

          {instruction && (
            <div className="absolute top-3 left-1/2 -translate-x-1/2 z-10 pointer-events-none">
              <div className="bg-white/90 backdrop-blur shadow-md border border-slate-200 px-4 py-2 rounded-full flex items-center gap-2 animate-in fade-in slide-in-from-top-2 duration-300">
                <div className="w-2 h-2 rounded-full bg-[#1a56db] animate-pulse" />
                <span className="text-[11px] font-bold text-[#0d2137] whitespace-nowrap uppercase tracking-tight">
                  {instruction}
                </span>
              </div>
            </div>
          )}

          <div className="absolute bottom-4 right-4 flex flex-col gap-2 z-10">
            <button
              type="button"
              onClick={() => map.zoomIn()}
              className="w-8 h-8 bg-white shadow-md border border-slate-200 rounded flex items-center justify-center hover:bg-slate-50 transition-colors text-slate-600"
              title="Zoom In"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
            </button>
            <button
              type="button"
              onClick={() => map.zoomOut()}
              className="w-8 h-8 bg-white shadow-md border border-slate-200 rounded flex items-center justify-center hover:bg-slate-50 transition-colors text-slate-600"
              title="Zoom Out"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><line x1="5" y1="12" x2="19" y2="12"></line></svg>
            </button>
          </div>
        </MapContext.Provider>
      )}
    </div>
  );
}

/** Pan the map to a location without changing zoom level drastically. */
export function MapFlyTo({ lng, lat, zoom = 13 }: { lng: number; lat: number; zoom?: number }) {
  const { map } = useMap();
  React.useEffect(() => {
    if (!map || Number.isNaN(lng) || Number.isNaN(lat)) return;
    map.flyTo({ center: [lng, lat], zoom, duration: 700 });
  }, [map, lng, lat, zoom]);
  return null;
}

/** Fit map to the combined bounds of multiple GeoJSON geometries. */
export function MapFitBounds({
  geojsons = [],
  enabled = true,
  padding = 80,
  maxZoom = 14,
  fitKey,
}: {
  geojsons?: Array<GeoJSON.Feature | GeoJSON.FeatureCollection | Record<string, unknown>>;
  enabled?: boolean;
  padding?: number;
  maxZoom?: number;
  /** Change this to re-run fit. Avoids camera jumps when `geojsons` is a new array each render. */
  fitKey?: string | number;
}) {
  const { map } = useMap();
  const geojsonsRef = React.useRef(geojsons);
  geojsonsRef.current = geojsons;

  const resolvedKey = fitKey ?? geojsons.length;

  React.useEffect(() => {
    if (!map || !enabled || geojsonsRef.current.length === 0) return;

    const fit = () => {
      try {
        const bounds = new maplibregl.LngLatBounds();
        const walk = (c: unknown) => {
          if (!Array.isArray(c) || c.length === 0) return;
          if (typeof c[0] === "number" && typeof c[1] === "number") {
            bounds.extend(c as [number, number]);
          } else {
            c.forEach(walk);
          }
        };

        for (const raw of geojsonsRef.current) {
          if (!raw || typeof raw !== "object") continue;
          const type = (raw as { type?: string }).type;
          if (type === "FeatureCollection") {
            (((raw as any).features) ?? []).forEach((f: any) =>
              walk(f.geometry?.coordinates)
            );
          } else if (type === "Feature") {
            walk((raw as any).geometry?.coordinates);
          } else {
            walk((raw as any).coordinates);
          }
        }

        if (!bounds.isEmpty()) {
          map.fitBounds(bounds, { padding, maxZoom, duration: 700 });
        }
      } catch {
        // ignore fit errors during style load
      }
    };

    if (map.isStyleLoaded()) {
      fit();
    } else {
      map.once("styledata", fit);
    }

    return () => {
      map.off("styledata", fit);
    };
  }, [map, enabled, padding, maxZoom, resolvedKey]);

  return null;
}

import * as ReactDOM from "react-dom";

interface MarkerProps {
  position: [number, number]; // [lng, lat]
  color?: string;
  label?: string;
  icon?: 'start' | 'end' | 'pin';
  draggable?: boolean;
  onDragEnd?: (latLng: { lat: number; lng: number }) => void;
  onClick?: () => void;
  size?: number;
  children?: React.ReactNode;
}

export function MapMarker({ position, color = "#1a56db", icon = 'pin', label, draggable, onDragEnd, onClick, size = 32, children }: MarkerProps) {
  const { map } = useMap();
  const onDragEndRef = React.useRef(onDragEnd);
  onDragEndRef.current = onDragEnd;
  const onClickRef = React.useRef(onClick);
  onClickRef.current = onClick;
  const markerRef = React.useRef<maplibregl.Marker | null>(null);
  const isDraggingRef = React.useRef(false);
  const [containerEl, setContainerEl] = React.useState<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (!map) return;

    const el = document.createElement("div");
    el.title = label ?? "";
    el.className = cn(
      "flex items-center justify-center transition-transform hover:scale-105",
      draggable ? "cursor-move" : "cursor-pointer"
    );
    
    if (!children) {
      // SVG for markers
      let svg = '';
      if (icon === 'start') {
        svg = `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22Z" fill="${color}" stroke="white" stroke-width="2"/>
          <path d="M10 8L16 12L10 16V8Z" fill="white"/>
        </svg>`;
      } else if (icon === 'end') {
        svg = `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22Z" fill="#ef4444" stroke="white" stroke-width="2"/>
          <rect x="9" y="9" width="6" height="6" fill="white"/>
        </svg>`;
      } else {
        svg = `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M12 21.5C12 21.5 4 14.5 4 9.5C4 5.08172 7.58172 1.5 12 1.5C16.4183 1.5 20 5.08172 20 9.5C20 14.5 12 21.5 12 21.5Z" fill="${color}" stroke="white" stroke-width="2"/>
          <circle cx="12" cy="9.5" r="3" fill="white"/>
        </svg>`;
      }
      el.innerHTML = svg;
    }

    const marker = new maplibregl.Marker({ 
      element: el,
      draggable: !!draggable,
      anchor: children ? 'center' : 'bottom',
    })
      .setLngLat(position)
      .addTo(map);

    if (draggable) {
      marker.on("dragstart", () => {
        isDraggingRef.current = true;
      });
      marker.on("dragend", () => {
        isDraggingRef.current = false;
        if (onDragEndRef.current) {
          const lngLat = marker.getLngLat();
          onDragEndRef.current({ lat: lngLat.lat, lng: lngLat.lng });
        }
      });
    }

    el.addEventListener("click", (event) => {
      event.stopPropagation();
      if (!isDraggingRef.current) onClickRef.current?.();
    });

    markerRef.current = marker;
    setContainerEl(el);

    return () => {
      setContainerEl(null);
      if (marker && map) {
        try {
          marker.remove();
        } catch (e) {
          // Ignore
        }
      }
    };
  }, [map, color, label, draggable, !!children]);

  // Update position if it changes externally (but not while dragging)
  React.useEffect(() => {
    if (markerRef.current && !isDraggingRef.current) {
      markerRef.current.setLngLat(position);
    }
  }, [position]);

  if (children && containerEl) {
    return ReactDOM.createPortal(children, containerEl);
  }

  return null;
}

interface RouteProps {
  points: [number, number][]; // [[lng, lat], ...]
  color?: string;
  width?: number;
  fit?: boolean;
  fitPadding?: number;
  fitMaxZoom?: number;
  /** Dark outline under the route for contrast on busy basemaps. */
  highlight?: boolean;
  casingColor?: string;
  dashed?: boolean;
  opacity?: number;
  /** Stable layer id (e.g. road id). Prevents layer collisions across re-renders. */
  layerKey?: string;
  /** Pixel offset for parallel branch visualization. */
  lineOffset?: number;
}

export function MapRoute({
  points,
  color = "#1a56db",
  width = 3,
  fit = false,
  fitPadding = 40,
  fitMaxZoom = 14,
  highlight = false,
  casingColor = "#1e293b",
  dashed = false,
  opacity = 1,
  layerKey,
  lineOffset = 0,
}: RouteProps) {
  const { map } = useMap();
  const autoId = React.useId();
  const stableKey = (layerKey ?? autoId).replace(/:/g, "");
  const sourceId = React.useMemo(() => `route-source-${stableKey}`, [stableKey]);
  const layerId = React.useMemo(() => `route-layer-${stableKey}`, [stableKey]);
  const casingLayerId = React.useMemo(() => `route-casing-${stableKey}`, [stableKey]);

  const routeData = React.useMemo(
    () => ({
      type: "Feature" as const,
      properties: {},
      geometry: { type: "LineString" as const, coordinates: points },
    }),
    [points]
  );

  React.useEffect(() => {
    if (!map || points.length < 2) return;

    let cancelled = false;

    const removeLayers = () => {
      try {
        if (map.getLayer(layerId)) map.removeLayer(layerId);
        if (map.getLayer(casingLayerId)) map.removeLayer(casingLayerId);
        if (map.getSource(sourceId)) map.removeSource(sourceId);
      } catch {
        // ignore cleanup errors
      }
    };

    const syncLayers = () => {
      if (cancelled) return;

      if (!map.isStyleLoaded()) {
        map.once("load", syncLayers);
        return;
      }

      try {
        const existing = map.getSource(sourceId) as maplibregl.GeoJSONSource | undefined;
        if (existing) {
          existing.setData(routeData);
        } else {
          map.addSource(sourceId, { type: "geojson", data: routeData });
        }

        const casingWidth = highlight ? width + 6 : width + 2;
        const casingPaint: any = {
          "line-color": casingColor,
          "line-width": casingWidth,
          "line-opacity": highlight ? 0.9 : 0.45,
        };

        if (highlight) {
          const casingLayout: any = {
            "line-join": "round",
            "line-cap": "round",
            ...(lineOffset !== 0 ? { "line-offset": lineOffset } : {}),
          };
          if (!map.getLayer(casingLayerId)) {
            map.addLayer({
              id: casingLayerId,
              type: "line",
              source: sourceId,
              layout: casingLayout,
              paint: casingPaint,
            });
          } else {
            Object.entries(casingLayout).forEach(([k, v]) =>
              map.setLayoutProperty(casingLayerId, k, v)
            );
            Object.entries(casingPaint).forEach(([k, v]) =>
              map.setPaintProperty(casingLayerId, k, v)
            );
          }
        } else if (map.getLayer(casingLayerId)) {
          map.removeLayer(casingLayerId);
        }

        const lineLayout: any = {
          "line-join": "round",
          "line-cap": "round",
          ...(lineOffset !== 0 ? { "line-offset": lineOffset } : {}),
        };

        const linePaint: any = {
          "line-color": color,
          "line-width": width,
          "line-opacity": opacity,
          ...(dashed ? { "line-dasharray": [2.5, 1.5] as [number, number] } : {}),
        };

        if (!map.getLayer(layerId)) {
          map.addLayer({
            id: layerId,
            type: "line",
            source: sourceId,
            layout: lineLayout,
            paint: linePaint,
          });
        } else {
          Object.entries(lineLayout).forEach(([k, v]) => map.setLayoutProperty(layerId, k, v));
          Object.entries(linePaint).forEach(([k, v]) => map.setPaintProperty(layerId, k, v));
          if (!dashed && map.getPaintProperty(layerId, "line-dasharray")) {
            map.setPaintProperty(layerId, "line-dasharray", undefined);
          }
        }

        moveMapLayersToTop(map, highlight ? [casingLayerId, layerId] : [layerId]);

        if (fit) {
          const bounds = new maplibregl.LngLatBounds();
          points.forEach((p) => bounds.extend(p));
          map.fitBounds(bounds, { padding: fitPadding, maxZoom: fitMaxZoom, duration: 600 });
        }
      } catch {
        if (!cancelled) map.once("idle", syncLayers);
      }
    };

    syncLayers();
    map.on("styledata", syncLayers);

    return () => {
      cancelled = true;
      map.off("styledata", syncLayers);
      removeLayers();
    };
  }, [
    map,
    points,
    routeData,
    color,
    width,
    fit,
    fitPadding,
    fitMaxZoom,
    highlight,
    casingColor,
    dashed,
    opacity,
    lineOffset,
    sourceId,
    layerId,
    casingLayerId,
  ]);

  return null;
}

export type RoadNetworkLine = {
  id: number;
  points: [number, number][];
  color: string;
  isChild: boolean;
  lineOffset: number;
  width: number;
  /** When omitted, parent/main roads default to dashed; branch roads default to solid. */
  dashed?: boolean;
};

const EMPTY_FC: GeoJSON.FeatureCollection = { type: "FeatureCollection", features: [] };

/**
 * Renders many road paths from one GeoJSON source.
 * Avoids per-road MapRoute mount/unmount races that can leave only one line visible.
 */
export function MapRoadNetworkLayer({
  lines,
  selectedId = null,
}: {
  lines: RoadNetworkLine[];
  selectedId?: number | null;
}) {
  const { map } = useMap();
  const uid = React.useId().replace(/:/g, "");
  const sourceId = React.useMemo(() => `road-network-src-${uid}`, [uid]);
  const parentCasingLayerId = React.useMemo(() => `road-network-parent-casing-${uid}`, [uid]);
  const parentSolidLayerId = React.useMemo(() => `road-network-parent-solid-${uid}`, [uid]);
  const parentDashedLayerId = React.useMemo(() => `road-network-parent-dashed-${uid}`, [uid]);
  const childCasingLayerId = React.useMemo(() => `road-network-child-casing-${uid}`, [uid]);
  const childSolidLayerId = React.useMemo(() => `road-network-child-solid-${uid}`, [uid]);
  const childDashedLayerId = React.useMemo(() => `road-network-child-dashed-${uid}`, [uid]);
  const selectedCasingLayerId = React.useMemo(() => `road-network-selected-casing-${uid}`, [uid]);
  const selectedLayerId = React.useMemo(() => `road-network-selected-${uid}`, [uid]);

  const noneSelected = -999_999_999;

  const roadLayerIds = React.useMemo(
    () => [
      parentCasingLayerId,
      parentSolidLayerId,
      parentDashedLayerId,
      childCasingLayerId,
      childSolidLayerId,
      childDashedLayerId,
      selectedCasingLayerId,
      selectedLayerId,
    ],
    [
      parentCasingLayerId,
      parentSolidLayerId,
      parentDashedLayerId,
      childCasingLayerId,
      childSolidLayerId,
      childDashedLayerId,
      selectedCasingLayerId,
      selectedLayerId,
    ]
  );

  const featureCollection = React.useMemo((): GeoJSON.FeatureCollection => {
    const features: GeoJSON.Feature[] = lines
      .filter((line) => line.points.length >= 2)
      .map((line) => {
        const dashed = line.dashed ?? !line.isChild;
        return {
          type: "Feature",
          properties: {
            id: line.id,
            color: line.color,
            width: line.width,
            /** String kind — MapLibre boolean filters are unreliable for GeoJSON props */
            kind: line.isChild ? "child" : "parent",
            /** String style — MapLibre boolean filters are unreliable for GeoJSON props */
            lineStyle: dashed ? "dashed" : "solid",
            lineOffset: line.lineOffset,
            opacity: 1,
          },
          geometry: {
            type: "LineString",
            coordinates: line.points,
          },
        };
      });
    return { type: "FeatureCollection", features };
  }, [lines]);

  // Create source + layers once.
  React.useEffect(() => {
    if (!map) return;

    let cancelled = false;

    const removeAll = () => {
      try {
        for (const id of [
          selectedLayerId,
          selectedCasingLayerId,
          childDashedLayerId,
          childSolidLayerId,
          childCasingLayerId,
          parentDashedLayerId,
          parentSolidLayerId,
          parentCasingLayerId,
        ]) {
          if (map.getLayer(id)) map.removeLayer(id);
        }
        if (map.getSource(sourceId)) map.removeSource(sourceId);
      } catch {
        // ignore
      }
    };

    const addStrokeLayer = (
      id: string,
      filter: maplibregl.FilterSpecification,
      paint: any,
      layout: any = { "line-join": "round", "line-cap": "round" }
    ) => {
      map.addLayer({
        id,
        type: "line",
        source: sourceId,
        filter,
        layout,
        paint,
      });
    };

    const ensureLayers = () => {
      if (cancelled || !map.isStyleLoaded() || map.getSource(sourceId)) return;

      try {
        map.addSource(sourceId, { type: "geojson", data: EMPTY_FC });

        const parentKind: maplibregl.FilterSpecification = ["==", ["get", "kind"], "parent"];
        const childKind: maplibregl.FilterSpecification = ["==", ["get", "kind"], "child"];
        const solidStyle: maplibregl.FilterSpecification = ["==", ["get", "lineStyle"], "solid"];
        const dashedStyle: maplibregl.FilterSpecification = ["==", ["get", "lineStyle"], "dashed"];
        const offsetLayout: any = {
          "line-join": "round",
          "line-cap": "round",
          "line-offset": ["coalesce", ["get", "lineOffset"], 0],
        };

        addStrokeLayer(parentCasingLayerId, parentKind, {
          "line-color": "#0f172a",
          "line-width": ["+", ["coalesce", ["get", "width"], 5], 6],
          "line-opacity": 0.85,
        });

        addStrokeLayer(
          parentSolidLayerId,
          ["all", parentKind, solidStyle],
          {
            "line-color": ["coalesce", ["get", "color"], "#1a56db"],
            "line-width": ["coalesce", ["get", "width"], 5],
            "line-opacity": ["coalesce", ["get", "opacity"], 1],
          }
        );

        addStrokeLayer(
          parentDashedLayerId,
          ["all", parentKind, dashedStyle],
          {
            "line-color": ["coalesce", ["get", "color"], "#1a56db"],
            "line-width": ["coalesce", ["get", "width"], 5],
            "line-opacity": ["coalesce", ["get", "opacity"], 1],
            "line-dasharray": [2.5, 1.5],
          }
        );

        addStrokeLayer(
          childCasingLayerId,
          childKind,
          {
            "line-color": "#0f172a",
            "line-width": ["+", ["coalesce", ["get", "width"], 4], 6],
            "line-opacity": 0.85,
          },
          offsetLayout
        );

        addStrokeLayer(
          childSolidLayerId,
          ["all", childKind, solidStyle],
          {
            "line-color": ["coalesce", ["get", "color"], "#16a34a"],
            "line-width": ["coalesce", ["get", "width"], 4],
            "line-opacity": ["coalesce", ["get", "opacity"], 1],
          },
          offsetLayout
        );

        addStrokeLayer(
          childDashedLayerId,
          ["all", childKind, dashedStyle],
          {
            "line-color": ["coalesce", ["get", "color"], "#16a34a"],
            "line-width": ["coalesce", ["get", "width"], 4],
            "line-opacity": ["coalesce", ["get", "opacity"], 1],
            "line-dasharray": [2.5, 1.5],
          },
          offsetLayout
        );

        addStrokeLayer(
          selectedCasingLayerId,
          ["==", ["get", "id"], noneSelected],
          {
            "line-color": "#78350f",
            "line-width": ["+", ["coalesce", ["get", "width"], 5], 8],
            "line-opacity": 0.95,
          },
          offsetLayout
        );

        addStrokeLayer(
          selectedLayerId,
          ["==", ["get", "id"], noneSelected],
          {
            "line-color": "#f59e0b",
            "line-width": ["+", ["coalesce", ["get", "width"], 5], 3],
            "line-opacity": 1,
          },
          offsetLayout
        );
      } catch {
        if (!cancelled) map.once("idle", ensureLayers);
      }
    };

    if (map.isStyleLoaded()) ensureLayers();
    else map.once("load", ensureLayers);

    return () => {
      cancelled = true;
      removeAll();
    };
  }, [
    map,
    sourceId,
    parentCasingLayerId,
    parentSolidLayerId,
    parentDashedLayerId,
    childCasingLayerId,
    childSolidLayerId,
    childDashedLayerId,
    selectedCasingLayerId,
    selectedLayerId,
    noneSelected,
  ]);

  // Push geometry + selection filters — never tear layers down here.
  React.useEffect(() => {
    if (!map) return;

    let cancelled = false;

    const apply = () => {
      if (cancelled || !map.isStyleLoaded()) return;

      if (!map.getSource(sourceId)) {
        map.once("idle", apply);
        return;
      }

      try {
        const source = map.getSource(sourceId) as maplibregl.GeoJSONSource;
        source.setData(featureCollection);

        const selected = selectedId ?? noneSelected;
        const hideSelected: maplibregl.FilterSpecification = ["!=", ["get", "id"], selected];
        const showSelected: maplibregl.FilterSpecification = ["==", ["get", "id"], selected];
        const parentKind: maplibregl.FilterSpecification = ["==", ["get", "kind"], "parent"];
        const childKind: maplibregl.FilterSpecification = ["==", ["get", "kind"], "child"];
        const solidStyle: maplibregl.FilterSpecification = ["==", ["get", "lineStyle"], "solid"];
        const dashedStyle: maplibregl.FilterSpecification = ["==", ["get", "lineStyle"], "dashed"];

        const setLayerFilter = (layerId: string, filter: maplibregl.FilterSpecification) => {
          if (map.getLayer(layerId)) map.setFilter(layerId, filter);
        };

        setLayerFilter(parentCasingLayerId, ["all", parentKind, hideSelected]);
        setLayerFilter(parentSolidLayerId, ["all", parentKind, solidStyle, hideSelected]);
        setLayerFilter(parentDashedLayerId, ["all", parentKind, dashedStyle, hideSelected]);
        setLayerFilter(childCasingLayerId, ["all", childKind, hideSelected]);
        setLayerFilter(childSolidLayerId, ["all", childKind, solidStyle, hideSelected]);
        setLayerFilter(childDashedLayerId, ["all", childKind, dashedStyle, hideSelected]);
        setLayerFilter(selectedCasingLayerId, showSelected);
        setLayerFilter(selectedLayerId, showSelected);

        moveMapLayersToTop(map, roadLayerIds);
      } catch {
        if (!cancelled) map.once("idle", apply);
      }
    };

    apply();

    return () => {
      cancelled = true;
    };
  }, [
    map,
    featureCollection,
    selectedId,
    sourceId,
    parentCasingLayerId,
    parentSolidLayerId,
    parentDashedLayerId,
    childCasingLayerId,
    childSolidLayerId,
    childDashedLayerId,
    selectedCasingLayerId,
    selectedLayerId,
    noneSelected,
    roadLayerIds,
  ]);

  return null;
}

export type BoundaryCollectionItem = {
  id: string;
  kind: "parent" | "block";
  geojson?: GeoJSON.Feature | GeoJSON.FeatureCollection | Record<string, unknown> | null;
  wkt?: string | null;
};

function featuresFromBoundaryItem(item: BoundaryCollectionItem): GeoJSON.Feature[] {
  let normalized: GeoJSON.Feature | GeoJSON.FeatureCollection | null = null;

  if (item.geojson) {
    const parsed = parseBoundaryGeoJson(item.geojson);
    normalized = normalizeToFeatureGeoJson(parsed);
  }
  if (!normalized && item.wkt) {
    normalized = wktToFeatureGeoJson(item.wkt);
  }

  if (!normalized) return [];

  const stamp = (feature: GeoJSON.Feature): GeoJSON.Feature[] => {
    const geom = feature.geometry;
    if (!geom || (geom.type !== "Polygon" && geom.type !== "MultiPolygon")) return [];
    return [
      {
        type: "Feature",
        properties: { role: item.kind },
        geometry: geom,
      },
    ];
  };

  if (normalized.type === "FeatureCollection") {
    return (normalized.features ?? []).flatMap(stamp);
  }

  return stamp(normalized);
}

const PARENT_SRC = "bb-parent-src";
const PARENT_FILL = "bb-parent-fill";
const PARENT_LINE = "bb-parent-line";
const BLOCK_SRC = "bb-block-src";
const BLOCK_FILL = "bb-block-fill";
const BLOCK_LINE = "bb-block-line";

/**
 * Parent + block polygons as two independent MapLibre sources.
 * Separate sources avoid data-driven paint/filter bugs that can hide the block.
 */
export function MapBoundaryCollectionLayer({ items }: { items: BoundaryCollectionItem[] }) {
  const { map } = useMap();

  const parentFc = React.useMemo((): GeoJSON.FeatureCollection => {
    const parent = items.find((i) => i.kind === "parent");
    return { type: "FeatureCollection", features: parent ? featuresFromBoundaryItem(parent) : [] };
  }, [items]);

  const blockFc = React.useMemo((): GeoJSON.FeatureCollection => {
    const block = items.find((i) => i.kind === "block");
    return { type: "FeatureCollection", features: block ? featuresFromBoundaryItem(block) : [] };
  }, [items]);

  const parentFcRef = React.useRef(parentFc);
  const blockFcRef = React.useRef(blockFc);
  parentFcRef.current = parentFc;
  blockFcRef.current = blockFc;

  React.useEffect(() => {
    if (!map) return;

    let cancelled = false;

    const applyData = () => {
      if (cancelled || !map.isStyleLoaded()) return;
      const parentSource = map.getSource(PARENT_SRC) as maplibregl.GeoJSONSource | undefined;
      const blockSource = map.getSource(BLOCK_SRC) as maplibregl.GeoJSONSource | undefined;
      if (!parentSource || !blockSource) return;
      try {
        parentSource.setData(parentFcRef.current);
        blockSource.setData(blockFcRef.current);
      } catch {
        // style may be swapping; styledata will retry
      }
    };

    const ensure = () => {
      if (cancelled) return;
      if (!map.isStyleLoaded()) {
        map.once("load", ensure);
        return;
      }

      try {
        if (!map.getSource(PARENT_SRC)) {
          map.addSource(PARENT_SRC, { type: "geojson", data: EMPTY_FC });
        }
        if (!map.getSource(BLOCK_SRC)) {
          map.addSource(BLOCK_SRC, { type: "geojson", data: EMPTY_FC });
        }

        if (!map.getLayer(PARENT_FILL)) {
          map.addLayer({
            id: PARENT_FILL,
            type: "fill",
            source: PARENT_SRC,
            paint: { "fill-color": "#64748b", "fill-opacity": 0.14 },
          });
        }
        if (!map.getLayer(PARENT_LINE)) {
          map.addLayer({
            id: PARENT_LINE,
            type: "line",
            source: PARENT_SRC,
            paint: { "line-color": "#334155", "line-width": 2 },
          });
        }
        if (!map.getLayer(BLOCK_FILL)) {
          map.addLayer({
            id: BLOCK_FILL,
            type: "fill",
            source: BLOCK_SRC,
            paint: { "fill-color": "#1a56db", "fill-opacity": 0.4 },
          });
        }
        if (!map.getLayer(BLOCK_LINE)) {
          map.addLayer({
            id: BLOCK_LINE,
            type: "line",
            source: BLOCK_SRC,
            paint: { "line-color": "#1e40af", "line-width": 3 },
          });
        }

        applyData();
      } catch {
        if (!cancelled) map.once("idle", ensure);
      }
    };

    ensure();
    map.on("styledata", ensure);

    return () => {
      cancelled = true;
      map.off("load", ensure);
      map.off("idle", ensure);
      map.off("styledata", ensure);
      // Do not removeLayer/removeSource here. React Strict Mode remounts this
      // effect immediately; tearing down sources races the next addSource and
      // randomly leaves parent-only, block-only, or empty maps.
    };
  }, [map]);

  React.useEffect(() => {
    if (!map) return;

    let cancelled = false;

    const apply = () => {
      if (cancelled) return;
      if (!map.isStyleLoaded()) {
        map.once("idle", apply);
        return;
      }
      const parentSource = map.getSource(PARENT_SRC) as maplibregl.GeoJSONSource | undefined;
      const blockSource = map.getSource(BLOCK_SRC) as maplibregl.GeoJSONSource | undefined;
      if (!parentSource || !blockSource) {
        map.once("idle", apply);
        return;
      }
      try {
        parentSource.setData(parentFc);
        blockSource.setData(blockFc);
      } catch {
        if (!cancelled) map.once("idle", apply);
      }
    };

    apply();
    return () => {
      cancelled = true;
      map.off("idle", apply);
    };
  }, [map, parentFc, blockFc]);

  return null;
}

export function MapPolygon({ 
  geojson, 
  wkt, 
  color = "#1a56db", 
  opacity = 0.25, 
  fit = false,
  fitPadding = 80,
  fitMaxZoom = 14,
  strokeColor,
  strokeWidth = 3,
  highlight = false,
}: {
  geojson?: any;
  wkt?: string;
  color?: string;
  opacity?: number;
  fit?: boolean;
  fitPadding?: number;
  fitMaxZoom?: number;
  strokeColor?: string;
  strokeWidth?: number;
  /** Vivid overlay mode: thicker stroke, glow ring, dashed outline */
  highlight?: boolean;
}) {
  const { map } = useMap();
  const id = React.useId();
  const sourceId = `polygon-source-${id.replace(/:/g, '')}`;
  const layerId = `polygon-layer-${id.replace(/:/g, '')}`;
  const glowId = `polygon-glow-${id.replace(/:/g, '')}`;
  const outlineId = `polygon-outline-${id.replace(/:/g, '')}`;

  const effectiveStroke = strokeColor || color;
  const effectiveWidth = highlight ? Math.max(strokeWidth, 4) : strokeWidth;
  const effectiveOpacity = highlight ? Math.max(opacity, 0.35) : opacity;

  const data = React.useMemo(() => {
    if (geojson) {
      const parsed = parseBoundaryGeoJson(geojson);
      return normalizeToFeatureGeoJson(parsed) ?? parsed;
    }
    if (wkt) return wktToFeatureGeoJson(wkt);
    return null;
  }, [geojson, wkt]);

  const effectGen = React.useRef(0);

  React.useEffect(() => {
    if (!map) return;

    const gen = ++effectGen.current;

    const removeLayers = () => {
      try {
        if (map.getLayer(glowId)) map.removeLayer(glowId);
        if (map.getLayer(outlineId)) map.removeLayer(outlineId);
        if (map.getLayer(layerId)) map.removeLayer(layerId);
        if (map.getSource(sourceId)) map.removeSource(sourceId);
      } catch {
        // ignore cleanup errors
      }
    };

    if (!data) {
      removeLayers();
      return;
    }

    let cancelled = false;

    const syncLayers = () => {
      if (cancelled) return;

      if (!map.isStyleLoaded()) {
        map.once("styledata", syncLayers);
        return;
      }

      try {
        const existing = map.getSource(sourceId) as maplibregl.GeoJSONSource | undefined;
        if (existing) {
          existing.setData(data as any);
        } else {
          map.addSource(sourceId, { type: "geojson", data: data as any });
        }

        const fillPaint: any = {
          "fill-color": color,
          "fill-opacity": effectiveOpacity,
          "fill-outline-color": effectiveStroke,
        };

        if (!map.getLayer(layerId)) {
          map.addLayer(
            {
              id: layerId,
              type: "fill",
              source: sourceId,
              paint: fillPaint,
            },
            getPolygonBeforeLayerId(map)
          );
        } else {
          Object.entries(fillPaint).forEach(([k, v]) => map.setPaintProperty(layerId, k, v));
        }

        if (highlight) {
          const glowPaint: any = {
            "line-color": effectiveStroke,
            "line-width": effectiveWidth + 8,
            "line-opacity": 0.45,
            "line-blur": 3,
          };
          if (!map.getLayer(glowId)) {
            map.addLayer({
              id: glowId,
              type: "line",
              source: sourceId,
              paint: glowPaint,
            });
          } else {
            Object.entries(glowPaint).forEach(([k, v]) => map.setPaintProperty(glowId, k, v));
          }
        }

        const outlinePaint: any = {
          "line-color": effectiveStroke,
          "line-width": effectiveWidth,
          "line-opacity": 1,
          ...(highlight ? { "line-dasharray": [3, 1.5] as [number, number] } : {}),
        };

        if (!map.getLayer(outlineId)) {
          map.addLayer({
            id: outlineId,
            type: "line",
            source: sourceId,
            paint: outlinePaint,
          });
        } else {
          Object.entries(outlinePaint).forEach(([k, v]) => map.setPaintProperty(outlineId, k, v));
        }

        if (fit) {
          setTimeout(() => {
            if (cancelled) return;
            try {
              const bounds = new maplibregl.LngLatBounds();
              const process = (c: any) => {
                if (!c || !Array.isArray(c) || c.length === 0) return;
                if (typeof c[0] === "number" && typeof c[1] === "number") {
                  bounds.extend(c as [number, number]);
                } else {
                  c.forEach(process);
                }
              };
              const dAny = data as any;
              if (dAny.type === "FeatureCollection" && Array.isArray(dAny.features)) {
                dAny.features.forEach((f: any) => process(f.geometry?.coordinates || []));
              } else {
                process(dAny.geometry?.coordinates || dAny.coordinates || []);
              }
              if (!bounds.isEmpty()) {
                map.fitBounds(bounds, { padding: fitPadding, maxZoom: fitMaxZoom, duration: 600 });
              }
            } catch {
              // ignore if map was removed
            }
          }, 100);
        }
      } catch {
        if (!cancelled) map.once("idle", syncLayers);
      }
    };

    syncLayers();
    map.on("styledata", syncLayers);

    return () => {
      cancelled = true;
      map.off("styledata", syncLayers);
      window.setTimeout(() => {
        if (effectGen.current !== gen) return;
        removeLayers();
      }, 0);
    };
  }, [map, data, color, effectiveOpacity, effectiveStroke, effectiveWidth, fit, fitPadding, fitMaxZoom, highlight, sourceId, layerId, glowId, outlineId]);

  return null;
}

