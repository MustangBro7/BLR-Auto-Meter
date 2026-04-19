import { Pressable, StyleSheet, Text, View } from "react-native";

import type { FareBreakdown } from "@/lib/fare";

type MultiplierSelectorProps = {
  fares: FareBreakdown["fares"];
  selectedMultiplier: number;
  onSelect: (multiplier: number) => void;
  compact?: boolean;
};

export function MultiplierSelector({
  fares,
  selectedMultiplier,
  onSelect,
  compact = false,
}: MultiplierSelectorProps) {
  return (
    <View style={styles.container}>
      {fares.map((fare) => {
        const selected = fare.multiplier === selectedMultiplier;

        return (
          <Pressable
            key={fare.label}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => onSelect(fare.multiplier)}
            style={[styles.option, compact && styles.compactOption, selected && styles.selectedOption]}
          >
            <Text style={[styles.label, selected && styles.selectedLabel]}>{fare.label}</Text>
            <Text style={[styles.amount, compact && styles.compactAmount, selected && styles.selectedAmount]}>
              ₹{fare.amount}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    gap: 8,
  },
  option: {
    flex: 1,
    minHeight: 58,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(20,20,20,0.14)",
    backgroundColor: "#fffaf0",
    justifyContent: "center",
    paddingHorizontal: 10,
  },
  compactOption: {
    minHeight: 48,
    paddingHorizontal: 8,
  },
  selectedOption: {
    borderColor: "#141414",
    backgroundColor: "#f5c84b",
  },
  label: {
    color: "#5f594a",
    fontSize: 12,
    fontWeight: "800",
  },
  selectedLabel: {
    color: "#141414",
  },
  amount: {
    color: "#141414",
    fontSize: 18,
    fontWeight: "900",
  },
  compactAmount: {
    fontSize: 16,
  },
  selectedAmount: {
    color: "#141414",
  },
});
