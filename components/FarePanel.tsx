import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

import { MultiplierSelector } from "@/components/MultiplierSelector";
import type { FareBreakdown } from "@/lib/fare";

type FarePanelProps = {
  fare: FareBreakdown | null;
  isLoading: boolean;
  selectedMultiplier: number;
  onSelectMultiplier: (multiplier: number) => void;
  compact?: boolean;
};

export function FarePanel({
  fare,
  isLoading,
  selectedMultiplier,
  onSelectMultiplier,
  compact = false,
}: FarePanelProps) {
  const selectedFare = fare?.fares.find((item) => item.multiplier === selectedMultiplier);

  return (
    <View style={[styles.panel, compact && styles.compactPanel]}>
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.kicker}>Estimated auto fare</Text>
          <Text style={styles.distance}>
            {fare ? `${fare.distanceKm.toFixed(1)} km by road` : "Choose source and destination"}
          </Text>
        </View>
        {isLoading ? <ActivityIndicator color="#141414" /> : null}
      </View>

      <Text style={[styles.amount, compact && styles.compactAmount]}>
        {selectedFare ? `₹${selectedFare.amount}` : "₹--"}
      </Text>

      {fare ? (
        <MultiplierSelector
          fares={fare.fares}
          selectedMultiplier={selectedMultiplier}
          onSelect={onSelectMultiplier}
          compact={compact}
        />
      ) : (
        <View style={styles.placeholderStrip}>
          <Text style={styles.placeholderText}>Minimum meter fare is ₹36 for the first 2 km.</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    gap: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(20,20,20,0.14)",
    backgroundColor: "rgba(255,250,240,0.96)",
    padding: 16,
    shadowColor: "#141414",
    shadowOpacity: 0.16,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
  },
  compactPanel: {
    gap: 10,
    padding: 12,
  },
  headerRow: {
    minHeight: 42,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  kicker: {
    color: "#8a351e",
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 0,
    textTransform: "uppercase",
  },
  distance: {
    marginTop: 2,
    color: "#5f594a",
    fontSize: 13,
    fontWeight: "700",
  },
  amount: {
    color: "#141414",
    fontSize: 48,
    fontWeight: "900",
    lineHeight: 52,
  },
  compactAmount: {
    fontSize: 38,
    lineHeight: 42,
  },
  placeholderStrip: {
    minHeight: 58,
    justifyContent: "center",
    borderRadius: 8,
    backgroundColor: "#f5c84b",
    paddingHorizontal: 12,
  },
  placeholderText: {
    color: "#141414",
    fontSize: 13,
    fontWeight: "800",
  },
});
