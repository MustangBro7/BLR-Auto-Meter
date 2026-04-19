import { describe, expect, it } from "vitest";

import rates from "@/data/rates.json";
import { calculateFare, type RateConfig } from "@/lib/fare";

const rateConfig = rates as RateConfig;

describe("calculateFare", () => {
  it.each([
    [0, 36, 54, 72],
    [1999, 36, 54, 72],
    [2000, 36, 54, 72],
    [3000, 54, 81, 108],
    [5400, 97, 146, 194],
  ])("calculates fares for %d meters", (distanceMeters, meter, onePointFive, double) => {
    const fare = calculateFare(distanceMeters, rateConfig);

    expect(fare.meterFare).toBe(meter);
    expect(fare.fares).toEqual([
      { label: "Meter", multiplier: 1, amount: meter },
      { label: "1.5x", multiplier: 1.5, amount: onePointFive },
      { label: "2x", multiplier: 2, amount: double },
    ]);
  });

  it("rejects negative distances", () => {
    expect(() => calculateFare(-1, rateConfig)).toThrow("Distance must be");
  });
});
