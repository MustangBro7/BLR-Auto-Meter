import "mapbox-gl/dist/mapbox-gl.css";

import * as React from "react";
import mapboxgl from "mapbox-gl";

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
  mapboxgl.accessToken = token;
}

export function MapCanvas({
  source,
  destination,
  route,
  activeSelection,
  onSelectCoordinate,
}: MapCanvasProps) {
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const mapRef = React.useRef<mapboxgl.Map | null>(null);
  const sourceMarkerRef = React.useRef<mapboxgl.Marker | null>(null);
  const destinationMarkerRef = React.useRef<mapboxgl.Marker | null>(null);

  React.useEffect(() => {
    if (!containerRef.current || mapRef.current || !token) {
      return;
    }

    mapRef.current = new mapboxgl.Map({
      container: containerRef.current,
      style: "mapbox://styles/mapbox/streets-v12",
      center: [city.center.longitude, city.center.latitude],
      zoom: 11,
      attributionControl: false,
    });

    mapRef.current.addControl(new mapboxgl.AttributionControl({ compact: true }), "bottom-right");

    return () => {
      sourceMarkerRef.current?.remove();
      destinationMarkerRef.current?.remove();
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  React.useEffect(() => {
    const map = mapRef.current;

    if (!map) {
      return;
    }

    const canvas = map.getCanvas();
    canvas.style.cursor = activeSelection ? "crosshair" : "";

    const handleClick = (event: mapboxgl.MapMouseEvent & mapboxgl.EventData) => {
      onSelectCoordinate({
        longitude: event.lngLat.lng,
        latitude: event.lngLat.lat,
      });
    };

    map.on("click", handleClick);

    return () => {
      canvas.style.cursor = "";
      map.off("click", handleClick);
    };
  }, [activeSelection, onSelectCoordinate]);

  React.useEffect(() => {
    const map = mapRef.current;

    if (!map) {
      return;
    }

    const clearRoute = () => {
      if (map.getLayer("route-line")) {
        map.removeLayer("route-line");
      }

      if (map.getSource("route-source")) {
        map.removeSource("route-source");
      }
    };

    const applyRoute = () => {
      if (!route) {
        clearRoute();
        return;
      }

      const routeFeature: GeoJSON.Feature<GeoJSON.LineString> = {
        type: "Feature",
        properties: {},
        geometry: route,
      };

      if (route.coordinates.length === 0) {
        clearRoute();
        return;
      }

      const existingSource = map.getSource("route-source") as mapboxgl.GeoJSONSource | undefined;

      if (existingSource) {
        existingSource.setData(routeFeature);
      } else {
        map.addSource("route-source", {
          type: "geojson",
          data: routeFeature,
        });
        map.addLayer({
          id: "route-line",
          type: "line",
          source: "route-source",
          paint: {
            "line-color": "#178a53",
            "line-width": 5,
            "line-opacity": 0.9,
          },
          layout: {
            "line-cap": "round",
            "line-join": "round",
          },
        });
      }

      const bounds = route.coordinates.reduce(
        (nextBounds, coordinate) => nextBounds.extend(coordinate as [number, number]),
        new mapboxgl.LngLatBounds(
          route.coordinates[0] as [number, number],
          route.coordinates[0] as [number, number],
        ),
      );

      map.fitBounds(bounds, { padding: 80, maxZoom: 14, duration: 700 });
    };

    if (map.loaded()) {
      applyRoute();
    } else {
      map.once("load", applyRoute);
    }

    return () => {
      map.off("load", applyRoute);
    };
  }, [route]);

  React.useEffect(() => {
    const map = mapRef.current;

    if (!map) {
      return;
    }

    sourceMarkerRef.current?.remove();
    destinationMarkerRef.current?.remove();

    if (source) {
      sourceMarkerRef.current = new mapboxgl.Marker({ color: "#178a53" })
        .setLngLat([source.longitude, source.latitude])
        .addTo(map);
    }

    if (destination) {
      destinationMarkerRef.current = new mapboxgl.Marker({ color: "#d2472f" })
        .setLngLat([destination.longitude, destination.latitude])
        .addTo(map);
    }
  }, [source, destination]);

  if (!token) {
    return (
      <div style={styles.missingToken}>
        Set EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN to load the map.
      </div>
    );
  }

  return <div ref={containerRef} style={styles.map} />;
}

const styles = {
  map: {
    width: "100%",
    height: "100%",
  },
  missingToken: {
    alignItems: "center",
    backgroundColor: "#efe4c4",
    boxSizing: "border-box",
    color: "#141414",
    display: "flex",
    fontFamily: "ui-sans-serif, system-ui, sans-serif",
    fontSize: 15,
    fontWeight: 700,
    height: "100%",
    justifyContent: "center",
    padding: 24,
    textAlign: "center",
    width: "100%",
  },
} satisfies Record<string, React.CSSProperties>;
