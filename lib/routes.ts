import city from "@/data/city.json";
import { assertMapboxAccessToken } from "@/lib/env";
import type { Coordinates, RouteResult } from "@/lib/types";

type MapboxRoute = {
  distance?: number;
  duration?: number;
  geometry?: GeoJSON.LineString;
};

type MapboxDirectionsResponse = {
  routes?: MapboxRoute[];
  message?: string;
};

function coordinatePair(coords: Coordinates) {
  return `${coords.longitude},${coords.latitude}`;
}

async function requestRoute(profile: string, origin: Coordinates, destination: Coordinates) {
  const url = new URL(
    `https://api.mapbox.com/directions/v5/${profile}/${coordinatePair(origin)};${coordinatePair(
      destination,
    )}`,
  );

  url.searchParams.set("access_token", assertMapboxAccessToken());
  url.searchParams.set("geometries", city.directionsOptions.geometries);
  url.searchParams.set("overview", city.directionsOptions.overview);
  url.searchParams.set("alternatives", String(city.directionsOptions.alternatives));
  url.searchParams.set("exclude", city.directionsOptions.exclude);

  const response = await fetch(url.toString());

  if (!response.ok) {
    throw new Error("Could not reach Mapbox directions.");
  }

  const data = (await response.json()) as MapboxDirectionsResponse;
  const route = data.routes?.[0];

  if (!route) {
    throw new Error(data.message ?? "No drivable route found.");
  }

  const { distance, duration, geometry } = route;

  if (
    typeof distance !== "number" ||
    typeof duration !== "number" ||
    !Number.isFinite(distance) ||
    !Number.isFinite(duration) ||
    !geometry
  ) {
    throw new Error(data.message ?? "No drivable route found.");
  }

  return {
    distanceMeters: distance,
    durationSeconds: duration,
    geometry,
  } satisfies RouteResult;
}

export async function getRoute(origin: Coordinates, destination: Coordinates) {
  try {
    return await requestRoute(city.routingProfile, origin, destination);
  } catch (error) {
    if (city.fallbackRoutingProfile === city.routingProfile) {
      throw error;
    }

    return requestRoute(city.fallbackRoutingProfile, origin, destination);
  }
}
