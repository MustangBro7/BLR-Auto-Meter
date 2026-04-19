import { describe, expect, it } from "vitest";

import { getDistanceFromCityCenterMeters, isWithinCityServiceRadius } from "@/lib/boundary";

describe("isWithinCityServiceRadius", () => {
  it("accepts central Bengaluru", () => {
    expect(isWithinCityServiceRadius({ latitude: 12.9716, longitude: 77.5946 })).toBe(true);
  });

  it("accepts an airport-area coordinate outside BBMP but inside 100 km", () => {
    expect(isWithinCityServiceRadius({ latitude: 13.1986, longitude: 77.7066 })).toBe(true);
  });

  it("rejects Mysuru", () => {
    expect(isWithinCityServiceRadius({ latitude: 12.2958, longitude: 76.6394 })).toBe(false);
  });

  it("calculates center distance in meters", () => {
    expect(getDistanceFromCityCenterMeters({ latitude: 12.9716, longitude: 77.5946 })).toBe(0);
  });
});
