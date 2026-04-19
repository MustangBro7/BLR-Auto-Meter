import * as React from "react";
import { StyleSheet, Text, View } from "react-native";
import Mapbox from "@rnmapbox/maps";

import city from "@/data/city.json";
import { getMapboxAccessToken } from "@/lib/env";
import type { Coordinates, LocationTarget } from "@/lib/types";

type MapCanvasProps = {
  source: Coordinates | null;
  destination: Coordinates | null;
  route: GeoJSON.LineString | null;
  activeSelection: LocationTarget;
  onSelectCoordinate: (coordinates: Coordinates) => void;
};

const token = getMapboxAccessToken();

if (token) {
  Mapbox.setAccessToken(token);
}

export function MapCanvas({ source, destination, route, onSelectCoordinate }: MapCanvasProps) {
  const routeShape = React.useMemo<GeoJSON.Feature<GeoJSON.LineString> | null>(() => {
    if (!route) {
      return null;
    }

    return {
      type: "Feature",
      properties: {},
      geometry: route,
    };
  }, [route]);

  function handleMapPress(feature: GeoJSON.Feature<GeoJSON.Point>) {
    const [longitude, latitude] = feature.geometry.coordinates;

    if (Number.isFinite(longitude) && Number.isFinite(latitude)) {
      onSelectCoordinate({ longitude, latitude });
    }
  }

  if (!token) {
    return (
      <View style={styles.missingToken}>
        <Text style={styles.missingTokenText}>
          Set EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN to load the map.
        </Text>
      </View>
    );
  }

  return (
    <Mapbox.MapView style={styles.map} styleURL={Mapbox.StyleURL.Street} onPress={handleMapPress}>
      <Mapbox.Camera
        zoomLevel={11}
        centerCoordinate={[city.center.longitude, city.center.latitude]}
        animationMode="flyTo"
        animationDuration={600}
      />

      {routeShape ? (
        <Mapbox.ShapeSource id="route-source" shape={routeShape}>
          <Mapbox.LineLayer
            id="route-line"
            style={{
              lineColor: "#178a53",
              lineWidth: 5,
              lineOpacity: 0.9,
              lineCap: "round",
              lineJoin: "round",
            }}
          />
        </Mapbox.ShapeSource>
      ) : null}

      {source ? (
        <Mapbox.PointAnnotation id="source-pin" coordinate={[source.longitude, source.latitude]}>
          <View style={[styles.pin, styles.sourcePin]} />
        </Mapbox.PointAnnotation>
      ) : null}

      {destination ? (
        <Mapbox.PointAnnotation
          id="destination-pin"
          coordinate={[destination.longitude, destination.latitude]}
        >
          <View style={[styles.pin, styles.destinationPin]} />
        </Mapbox.PointAnnotation>
      ) : null}
    </Mapbox.MapView>
  );
}

const styles = StyleSheet.create({
  map: {
    flex: 1,
  },
  missingToken: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#efe4c4",
    padding: 24,
  },
  missingTokenText: {
    color: "#141414",
    fontSize: 15,
    fontWeight: "700",
    textAlign: "center",
  },
  pin: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 3,
    borderColor: "#fffaf0",
  },
  sourcePin: {
    backgroundColor: "#178a53",
  },
  destinationPin: {
    backgroundColor: "#d2472f",
  },
});
