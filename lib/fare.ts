export type RateConfig = {
  currency: "INR";
  baseDistanceKm: number;
  baseFare: number;
  perKmAfterBase: number;
  rounding: "nearest_rupee";
  multipliers: { label: string; value: number }[];
};

export type FareBreakdown = {
  distanceMeters: number;
  distanceKm: number;
  meterFare: number;
  fares: { label: string; multiplier: number; amount: number }[];
};

export function calculateFare(distanceMeters: number, rates: RateConfig): FareBreakdown {
  if (!Number.isFinite(distanceMeters) || distanceMeters < 0) {
    throw new Error("Distance must be a non-negative number of meters.");
  }

  const distanceKm = distanceMeters / 1000;
  const extraDistanceKm = Math.max(0, distanceKm - rates.baseDistanceKm);
  const rawMeterFare = rates.baseFare + extraDistanceKm * rates.perKmAfterBase;
  const meterFare = Math.max(rates.baseFare, Math.round(rawMeterFare));

  return {
    distanceMeters,
    distanceKm,
    meterFare,
    fares: rates.multipliers.map((multiplier) => ({
      label: multiplier.label,
      multiplier: multiplier.value,
      amount: Math.round(meterFare * multiplier.value),
    })),
  };
}
