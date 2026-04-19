export type Coordinates = {
  longitude: number;
  latitude: number;
};

export type LocationTarget = "source" | "destination";

export type PlaceResult = {
  id: string;
  name: string;
  address: string;
  coordinates: Coordinates;
};

export type PlaceSuggestion = {
  id: string;
  name: string;
  address: string;
  featureType?: string;
  coordinates?: Coordinates;
  mapboxId?: string;
  sessionToken?: string;
};

export type RouteResult = {
  distanceMeters: number;
  durationSeconds: number;
  geometry: GeoJSON.LineString;
};
