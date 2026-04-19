import city from "@/data/city.json";
import type { Coordinates } from "@/lib/types";

const EARTH_RADIUS_METERS = 6_371_008.8;
const SERVICE_RADIUS_METERS = city.serviceRadiusKm * 1000;

function toRadians(degrees: number) {
  return (degrees * Math.PI) / 180;
}

export function getDistanceFromCityCenterMeters(coords: Coordinates) {
  const latitudeDelta = toRadians(coords.latitude - city.center.latitude);
  const longitudeDelta = toRadians(coords.longitude - city.center.longitude);
  const centerLatitude = toRadians(city.center.latitude);
  const candidateLatitude = toRadians(coords.latitude);

  const haversine =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(centerLatitude) * Math.cos(candidateLatitude) * Math.sin(longitudeDelta / 2) ** 2;

  return 2 * EARTH_RADIUS_METERS * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
}

export function isWithinCityServiceRadius(coords: Coordinates) {
  return getDistanceFromCityCenterMeters(coords) <= SERVICE_RADIUS_METERS;
}

export function validateEndpointWithinCity(label: "source" | "destination", coords: Coordinates) {
  if (!isWithinCityServiceRadius(coords)) {
    throw new Error(
      `${label === "source" ? "Source" : "Destination"} is outside the ${city.serviceRadiusKm} km Bengaluru service radius.`,
    );
  }
}
