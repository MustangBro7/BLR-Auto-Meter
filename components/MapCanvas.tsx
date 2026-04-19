import { StyleSheet, Text, View } from "react-native";

import type { Coordinates, LocationTarget } from "@/lib/types";

type MapCanvasProps = {
  source: Coordinates | null;
  destination: Coordinates | null;
  route: GeoJSON.LineString | null;
  activeSelection: LocationTarget;
  onSelectCoordinate: (coordinates: Coordinates) => void;
};

export function MapCanvas(_props: MapCanvasProps) {
  return (
    <View style={styles.fallback}>
      <Text style={styles.text}>Map is loading.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fallback: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#efe4c4",
  },
  text: {
    color: "#141414",
    fontSize: 15,
    fontWeight: "800",
  },
});
