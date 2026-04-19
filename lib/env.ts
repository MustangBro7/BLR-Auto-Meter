export function getMapboxAccessToken() {
  return process.env.EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN ?? "";
}

export function assertMapboxAccessToken() {
  const token = getMapboxAccessToken();

  if (!token) {
    throw new Error("Missing EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN.");
  }

  return token;
}
