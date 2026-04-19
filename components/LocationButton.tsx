import { Ionicons } from "@expo/vector-icons";
import { ActivityIndicator, Pressable, StyleSheet, Text } from "react-native";

type LocationButtonProps = {
  isLoading: boolean;
  onPress: () => void;
};

export function LocationButton({ isLoading, onPress }: LocationButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={isLoading}
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && styles.pressed, isLoading && styles.disabled]}
    >
      {isLoading ? (
        <ActivityIndicator color="#141414" size="small" />
      ) : (
        <Ionicons name="navigate" size={17} color="#141414" />
      )}
      <Text style={styles.text}>Use current location</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 42,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 8,
    backgroundColor: "#f5c84b",
    paddingHorizontal: 14,
  },
  pressed: {
    transform: [{ translateY: 1 }],
  },
  disabled: {
    opacity: 0.7,
  },
  text: {
    color: "#141414",
    fontSize: 13,
    fontWeight: "900",
  },
});
