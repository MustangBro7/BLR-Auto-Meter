import city from "@/data/city.json";
import { assertMapboxAccessToken } from "@/lib/env";
import type { Coordinates, PlaceResult, PlaceSuggestion } from "@/lib/types";

type MapboxSuggestion = {
  name?: string;
  name_preferred?: string;
  mapbox_id?: string;
  feature_type?: string;
  address?: string;
  full_address?: string;
  place_formatted?: string;
};

type MapboxSuggestResponse = {
  suggestions?: MapboxSuggestion[];
  message?: string;
};

type MapboxFeature = {
  id?: string;
  mapbox_id?: string;
  name?: string;
  full_address?: string;
  place_formatted?: string;
  geometry?: {
    coordinates?: [number, number];
  };
  properties?: {
    mapbox_id?: string;
    name?: string;
    name_preferred?: string;
    feature_type?: string;
    address?: string;
    full_address?: string;
    place_formatted?: string;
    coordinates?: {
      longitude?: number;
      latitude?: number;
      routable_points?: {
        longitude?: number;
        latitude?: number;
      }[];
    };
  };
};

type MapboxFeatureCollection = {
  features?: MapboxFeature[];
  message?: string;
};

const GEOCODING_BASE_URL = "https://api.mapbox.com/search/geocode/v6";
const SEARCH_BOX_BASE_URL = "https://api.mapbox.com/search/searchbox/v1";
const SEARCH_TYPES = [
  "poi",
  "address",
  "street",
  "neighborhood",
  "locality",
  "place",
  "district",
  "postcode",
].join(",");

function coordinateLabel(coords: Coordinates) {
  return `${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)}`;
}

function fallbackPlace(coords: Coordinates, name: string): PlaceResult {
  return {
    id: `pin-${coords.longitude}-${coords.latitude}`,
    name,
    address: coordinateLabel(coords),
    coordinates: coords,
  };
}

function coordinatePair(coords: Coordinates) {
  return `${coords.longitude},${coords.latitude}`;
}

function createFallbackSessionToken() {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (character) => {
    const random = Math.floor(Math.random() * 16);
    const value = character === "x" ? random : (random & 0x3) | 0x8;

    return value.toString(16);
  });
}

export function createSearchSessionToken() {
  const cryptoApi = globalThis.crypto;

  if (cryptoApi && "randomUUID" in cryptoApi && typeof cryptoApi.randomUUID === "function") {
    return cryptoApi.randomUUID();
  }

  return createFallbackSessionToken();
}

function compactAddress({
  name,
  address,
  fullAddress,
  placeFormatted,
}: {
  name: string;
  address?: string;
  fullAddress?: string;
  placeFormatted?: string;
}) {
  if (fullAddress) {
    return fullAddress;
  }

  const parts = [address, placeFormatted].filter(Boolean);

  if (parts.length > 0) {
    return parts.join(", ");
  }

  return name;
}

function toSuggestion(
  suggestion: MapboxSuggestion,
  index: number,
  sessionToken: string,
): PlaceSuggestion | null {
  if (!suggestion.mapbox_id) {
    return null;
  }

  const name = suggestion.name_preferred ?? suggestion.name ?? "Selected place";

  return {
    id: `${suggestion.mapbox_id}-${index}`,
    name,
    address: compactAddress({
      name,
      address: suggestion.address,
      fullAddress: suggestion.full_address,
      placeFormatted: suggestion.place_formatted,
    }),
    featureType: suggestion.feature_type,
    mapboxId: suggestion.mapbox_id,
    sessionToken,
  };
}

function toPlaceResult(
  feature: MapboxFeature,
  index: number,
  coordinateOverride?: Coordinates,
): PlaceResult | null {
  const geometryCoordinates = feature.geometry?.coordinates;
  const propertyCoordinates = feature.properties?.coordinates;
  const routablePoint = propertyCoordinates?.routable_points?.find(
    (point) => Number.isFinite(point.longitude) && Number.isFinite(point.latitude),
  );
  const longitude =
    coordinateOverride?.longitude ??
    routablePoint?.longitude ??
    geometryCoordinates?.[0] ??
    propertyCoordinates?.longitude;
  const latitude =
    coordinateOverride?.latitude ??
    routablePoint?.latitude ??
    geometryCoordinates?.[1] ??
    propertyCoordinates?.latitude;

  if (!Number.isFinite(longitude) || !Number.isFinite(latitude)) {
    return null;
  }

  const name =
    feature.properties?.name_preferred ??
    feature.name ??
    feature.properties?.name ??
    "Selected place";
  const address = compactAddress({
    name,
    address: feature.properties?.address,
    fullAddress: feature.full_address ?? feature.properties?.full_address,
    placeFormatted: feature.place_formatted ?? feature.properties?.place_formatted,
  });

  return {
    id:
      feature.id ??
      feature.mapbox_id ??
      feature.properties?.mapbox_id ??
      `${name}-${longitude}-${latitude}-${index}`,
    name,
    address,
    coordinates: {
      longitude: longitude as number,
      latitude: latitude as number,
    },
  };
}

async function fetchFeatureCollection(url: URL) {
  const response = await fetch(url.toString());

  if (!response.ok) {
    throw new Error("Could not reach Mapbox search.");
  }

  return (await response.json()) as MapboxFeatureCollection;
}

async function fetchGeocodingPlaces(query: string): Promise<PlaceSuggestion[]> {
  const url = new URL(`${GEOCODING_BASE_URL}/forward`);
  url.searchParams.set("q", query);
  url.searchParams.set("access_token", assertMapboxAccessToken());
  url.searchParams.set("country", city.country);
  url.searchParams.set("bbox", city.bbox.join(","));
  url.searchParams.set("proximity", coordinatePair(city.center));
  url.searchParams.set("limit", "6");
  url.searchParams.set("language", "en");

  const data = await fetchFeatureCollection(url);

  return (data.features ?? [])
    .map((feature, index) => toPlaceResult(feature, index))
    .filter((place): place is PlaceResult => Boolean(place))
    .map((place) => ({
      id: place.id,
      name: place.name,
      address: place.address,
      coordinates: place.coordinates,
    }));
}

export async function searchPlaces(
  query: string,
  sessionToken: string,
): Promise<PlaceSuggestion[]> {
  const trimmedQuery = query.trim();

  if (trimmedQuery.length < 2) {
    return [];
  }

  const url = new URL(`${SEARCH_BOX_BASE_URL}/suggest`);
  url.searchParams.set("q", trimmedQuery);
  url.searchParams.set("access_token", assertMapboxAccessToken());
  url.searchParams.set("session_token", sessionToken);
  url.searchParams.set("country", city.country);
  url.searchParams.set("bbox", city.bbox.join(","));
  url.searchParams.set("proximity", coordinatePair(city.center));
  url.searchParams.set("limit", "10");
  url.searchParams.set("language", "en");
  url.searchParams.set("types", SEARCH_TYPES);

  try {
    const response = await fetch(url.toString());

    if (!response.ok) {
      throw new Error("Could not reach Mapbox Search Box.");
    }

    const data = (await response.json()) as MapboxSuggestResponse;
    const suggestions = (data.suggestions ?? [])
      .map((suggestion, index) => toSuggestion(suggestion, index, sessionToken))
      .filter((suggestion): suggestion is PlaceSuggestion => Boolean(suggestion));

    return suggestions.length > 0 ? suggestions : fetchGeocodingPlaces(trimmedQuery);
  } catch {
    return fetchGeocodingPlaces(trimmedQuery);
  }
}

export async function resolvePlace(suggestion: PlaceSuggestion): Promise<PlaceResult> {
  if (suggestion.coordinates) {
    return {
      id: suggestion.id,
      name: suggestion.name,
      address: suggestion.address,
      coordinates: suggestion.coordinates,
    };
  }

  if (!suggestion.mapboxId || !suggestion.sessionToken) {
    throw new Error("Could not resolve the selected place.");
  }

  const url = new URL(`${SEARCH_BOX_BASE_URL}/retrieve/${encodeURIComponent(suggestion.mapboxId)}`);
  url.searchParams.set("access_token", assertMapboxAccessToken());
  url.searchParams.set("session_token", suggestion.sessionToken);
  url.searchParams.set("language", "en");

  const data = await fetchFeatureCollection(url);
  const place = (data.features ?? [])
    .map((feature, index) => toPlaceResult(feature, index))
    .find((candidate): candidate is PlaceResult => Boolean(candidate));

  if (!place) {
    throw new Error(data.message ?? "Could not resolve the selected place.");
  }

  return place;
}

export async function reverseGeocode(
  coords: Coordinates,
  fallbackName = "Dropped pin",
): Promise<PlaceResult> {
  const url = new URL(`${SEARCH_BOX_BASE_URL}/reverse`);
  url.searchParams.set("longitude", String(coords.longitude));
  url.searchParams.set("latitude", String(coords.latitude));
  url.searchParams.set("access_token", assertMapboxAccessToken());
  url.searchParams.set("country", city.country);
  url.searchParams.set("language", "en");
  url.searchParams.set("limit", "1");

  try {
    const data = await fetchFeatureCollection(url);
    const place = (data.features ?? [])
      .map((feature, index) => toPlaceResult(feature, index, coords))
      .find((candidate): candidate is PlaceResult => Boolean(candidate));

    return place ?? fallbackPlace(coords, fallbackName);
  } catch {
    return fallbackPlace(coords, fallbackName);
  }
}
