import { afterEach, describe, expect, it, vi } from "vitest";

import { getRoute } from "@/lib/routes";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  vi.unstubAllEnvs();
});

describe("getRoute", () => {
  it("returns the first Mapbox route", async () => {
    vi.stubEnv("EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN", "pk.test");
    globalThis.fetch = vi.fn(async () => {
      return {
        ok: true,
        json: async () => ({
          routes: [
            {
              distance: 2400,
              duration: 540,
              geometry: {
                type: "LineString",
                coordinates: [
                  [77.59, 12.97],
                  [77.6, 12.98],
                ],
              },
            },
          ],
        }),
      } as Response;
    });

    await expect(
      getRoute(
        { longitude: 77.59, latitude: 12.97 },
        { longitude: 77.6, latitude: 12.98 },
      ),
    ).resolves.toMatchObject({
      distanceMeters: 2400,
      durationSeconds: 540,
    });
  });

  it("falls back to non-traffic driving", async () => {
    vi.stubEnv("EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN", "pk.test");
    globalThis.fetch = vi
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        json: async () => ({}),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          routes: [
            {
              distance: 3100,
              duration: 700,
              geometry: {
                type: "LineString",
                coordinates: [
                  [77.59, 12.97],
                  [77.6, 12.98],
                ],
              },
            },
          ],
        }),
      });

    await expect(
      getRoute(
        { longitude: 77.59, latitude: 12.97 },
        { longitude: 77.6, latitude: 12.98 },
      ),
    ).resolves.toMatchObject({
      distanceMeters: 3100,
    });

    expect(globalThis.fetch).toHaveBeenCalledTimes(2);
  });
});
