/**
 * gebetaService.ts
 *
 * Ethiopia-focused Geocoding & Search API client (Gebeta Maps API v2).
 * Docs: https://docs.gebeta.app/
 *
 * Features:
 *  - Forward Geocoding: Look up places, kebeles, woredas, roads, landmarks.
 *  - country=et restriction.
 *  - Proximity bias & bounding box scoping.
 *  - Graceful fallback to internal DB or OSM Nominatim when API key is unconfigured.
 */

export interface GeocodeLocation {
  id?: string;
  name: string;
  display_name: string;
  category?: string;
  lat: number;
  lng: number;
  city?: string;
  source: "gebeta" | "internal" | "osm";
}

export async function searchEthiopianPlaces(
  query: string,
  options?: {
    apiKey?: string;
    proximity?: [number, number]; // [lng, lat]
    bbox?: [number, number, number, number]; // [minLng, minLat, maxLng, maxLat]
    limit?: number;
  }
): Promise<GeocodeLocation[]> {
  if (!query || query.trim().length < 2) return [];

  const trimmed = query.trim();
  const apiKey = options?.apiKey || (import.meta as any).env?.VITE_GEBETA_API_KEY;

  // 1. If Gebeta API Key is available, query Gebeta forward geocoding
  if (apiKey) {
    try {
      const params = new URLSearchParams({
        query: trimmed,
        country: "et",
        apiKey: apiKey,
        autocomplete: "true",
        limit: String(options?.limit ?? 5),
      });

      if (options?.proximity) {
        params.append("proximity", `${options.proximity[0]},${options.proximity[1]}`);
      }

      if (options?.bbox) {
        params.append("bbox", options.bbox.join(","));
      }

      const res = await fetch(`https://mapapi.gebeta.app/v2/search/geocode?${params.toString()}`);
      if (res.ok) {
        const json = await res.json();
        const results = json?.data?.results;

        if (Array.isArray(results) && results.length > 0) {
          return results.map((r: any) => ({
            id: r.id || `gebeta-${r.location?.lat}-${r.location?.lng}`,
            name: r.name || r.display_name?.split(",")[0] || trimmed,
            display_name: r.display_name || r.name,
            category: r.category || "place",
            lat: Number(r.location?.lat),
            lng: Number(r.location?.lng),
            city: r.address?.city,
            source: "gebeta",
          }));
        } else if (results && typeof results === "object" && results.location) {
          return [{
            id: results.id || "gebeta-1",
            name: results.name || results.display_name?.split(",")[0] || trimmed,
            display_name: results.display_name || results.name,
            category: results.category || "place",
            lat: Number(results.location?.lat),
            lng: Number(results.location?.lng),
            city: results.address?.city,
            source: "gebeta",
          }];
        }
      }
    } catch {
      // Fall through to open fallback
    }
  }

  // 2. OpenStreetMap Ethiopia Search Fallback
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&countrycodes=et&q=${encodeURIComponent(
        trimmed
      )}&limit=${options?.limit ?? 5}`
    );
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data)) {
        return data.map((item: any) => ({
          id: `osm-${item.place_id}`,
          name: item.name || item.display_name?.split(",")[0] || trimmed,
          display_name: item.display_name,
          category: item.type || item.class || "location",
          lat: parseFloat(item.lat),
          lng: parseFloat(item.lon),
          source: "osm",
        }));
      }
    }
  } catch {
    // Return empty array
  }

  return [];
}
