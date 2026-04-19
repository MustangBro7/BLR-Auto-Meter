import { Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";
import * as React from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { FarePanel } from "@/components/FarePanel";
import { LocationButton } from "@/components/LocationButton";
import { MapCanvas } from "@/components/MapCanvas";
import { PlaceSearch } from "@/components/PlaceSearch";
import rates from "@/data/rates.json";
import { validateEndpointWithinCity } from "@/lib/boundary";
import { calculateFare, type FareBreakdown, type RateConfig } from "@/lib/fare";
import { reverseGeocode } from "@/lib/places";
import { getRoute } from "@/lib/routes";
import type { Coordinates, LocationTarget, PlaceResult, RouteResult } from "@/lib/types";

const rateConfig = rates as RateConfig;

export default function HomeScreen() {
  const { width, height } = useWindowDimensions();
  const [source, setSource] = React.useState<PlaceResult | null>(null);
  const [destination, setDestination] = React.useState<PlaceResult | null>(null);
  const [route, setRoute] = React.useState<RouteResult | null>(null);
  const [fare, setFare] = React.useState<FareBreakdown | null>(null);
  const [selectedMultiplier, setSelectedMultiplier] = React.useState(1);
  const [mapSelectionTarget, setMapSelectionTarget] = React.useState<LocationTarget>("source");
  const [isConfigSheetOpen, setIsConfigSheetOpen] = React.useState(false);
  const [isRouting, setIsRouting] = React.useState(false);
  const [isLocating, setIsLocating] = React.useState(false);
  const [isSelectingMapSpot, setIsSelectingMapSpot] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const isWideLayout = Platform.OS === "web" && width >= 920;
  const selectedFare = fare?.fares.find((item) => item.multiplier === selectedMultiplier);
  const surchargeMultipliers = rateConfig.multipliers.filter((multiplier) => multiplier.value > 1);
  const mobileFareMeta = isRouting
    ? "Calculating"
    : fare
      ? `${fare.distanceKm.toFixed(1)} km`
      : error
        ? "Route unavailable"
        : "Choose route";
  const configSheetMaxHeight = Math.min(height * 0.72, 620);

  React.useEffect(() => {
    let cancelled = false;

    if (!source || !destination) {
      setRoute(null);
      setFare(null);
      setIsRouting(false);
      return;
    }

    const currentSource = source;
    const currentDestination = destination;

    async function calculateRoute() {
      setIsRouting(true);
      setError(null);

      try {
        validateEndpointWithinCity("source", currentSource.coordinates);
        validateEndpointWithinCity("destination", currentDestination.coordinates);

        const nextRoute = await getRoute(currentSource.coordinates, currentDestination.coordinates);

        if (!cancelled) {
          setRoute(nextRoute);
          setFare(calculateFare(nextRoute.distanceMeters, rateConfig));
        }
      } catch (routeError) {
        if (!cancelled) {
          setRoute(null);
          setFare(null);
          setError(routeError instanceof Error ? routeError.message : "Could not calculate fare.");
        }
      } finally {
        if (!cancelled) {
          setIsRouting(false);
        }
      }
    }

    calculateRoute();

    return () => {
      cancelled = true;
    };
  }, [source, destination]);

  const selectPlace = React.useCallback((kind: LocationTarget, place: PlaceResult) => {
    try {
      validateEndpointWithinCity(kind, place.coordinates);
      setError(null);

      if (kind === "source") {
        setSource(place);
      } else {
        setDestination(place);
      }

      return true;
    } catch (placeError) {
      setError(placeError instanceof Error ? placeError.message : "Selected place is outside Bengaluru.");
      return false;
    }
  }, []);

  const selectMapSpot = React.useCallback(
    async (coordinates: Coordinates) => {
      const target = mapSelectionTarget;
      setIsSelectingMapSpot(true);
      setError(null);

      try {
        validateEndpointWithinCity(target, coordinates);
        const place = await reverseGeocode(coordinates);
        const accepted = selectPlace(target, place);

        if (accepted && target === "source") {
          setMapSelectionTarget("destination");
        }
      } catch (mapError) {
        setError(
          mapError instanceof Error ? mapError.message : "Could not use the selected map spot.",
        );
        if (!isWideLayout) {
          setIsConfigSheetOpen(true);
        }
      } finally {
        setIsSelectingMapSpot(false);
      }
    },
    [isWideLayout, mapSelectionTarget, selectPlace],
  );

  async function useCurrentLocation() {
    setIsLocating(true);
    setError(null);

    try {
      const permission = await Location.requestForegroundPermissionsAsync();

      if (permission.status !== "granted") {
        throw new Error("Location permission was denied. Enter the source manually.");
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const coordinates = {
        longitude: position.coords.longitude,
        latitude: position.coords.latitude,
      };

      validateEndpointWithinCity("source", coordinates);

      try {
        setSource(await reverseGeocode(coordinates, "Current location"));
      } catch {
        setSource({
          id: `current-${coordinates.longitude}-${coordinates.latitude}`,
          name: "Current location",
          address: `${coordinates.latitude.toFixed(5)}, ${coordinates.longitude.toFixed(5)}`,
          coordinates,
        });
      }
      setMapSelectionTarget("destination");
    } catch (locationError) {
      setError(
        locationError instanceof Error ? locationError.message : "Could not get current location.",
      );
    } finally {
      setIsLocating(false);
    }
  }

  function swapRoute() {
    setSource(destination);
    setDestination(source);
  }

  function chooseMapTarget(target: LocationTarget) {
    setMapSelectionTarget(target);

    if (!isWideLayout) {
      setIsConfigSheetOpen(false);
    }
  }

  function renderMobileFareCard(openDetailsOnPress: boolean) {
    return (
      <View style={styles.mobileFareCard}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open fare and trip details"
          disabled={!openDetailsOnPress}
          onPress={() => setIsConfigSheetOpen(true)}
          style={styles.mobileFareMain}
        >
          <View style={styles.mobileFareCopy}>
            <Text style={styles.mobileFareLabel}>Estimated fare</Text>
            <Text numberOfLines={1} style={styles.mobileFareMeta}>
              {mobileFareMeta}
            </Text>
          </View>
          <View style={styles.mobileFareAmountGroup}>
            {isRouting || isSelectingMapSpot ? (
              <ActivityIndicator color="#141414" size="small" />
            ) : null}
            <Text
              adjustsFontSizeToFit
              minimumFontScale={0.72}
              numberOfLines={1}
              style={styles.mobileFareAmount}
            >
              {selectedFare ? `₹${selectedFare.amount}` : "₹--"}
            </Text>
          </View>
        </Pressable>
        <View style={styles.mobileMultiplierRow}>
          {surchargeMultipliers.map((multiplier) => {
            const selected = selectedMultiplier === multiplier.value;

            return (
              <Pressable
                key={multiplier.value}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                accessibilityLabel={`${multiplier.label} fare`}
                onPress={() => setSelectedMultiplier(selected ? 1 : multiplier.value)}
                style={[
                  styles.mobileMultiplierButton,
                  selected && styles.mobileMultiplierButtonActive,
                ]}
              >
                <Text
                  style={[
                    styles.mobileMultiplierText,
                    selected && styles.mobileMultiplierTextActive,
                  ]}
                >
                  {multiplier.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    );
  }

  const routeControls = (
    <View style={[styles.searchPanel, !isWideLayout && styles.mobileSearchPanel]}>
      <View style={styles.titleRow}>
        <View style={styles.titleCopy}>
          <Text style={[styles.brand, !isWideLayout && styles.mobileBrand]}>BLR Auto Meter</Text>
          <Text style={styles.tagline}>Bangalore meter estimate</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Swap source and destination"
          disabled={!source && !destination}
          onPress={swapRoute}
          style={styles.swapButton}
        >
          <Ionicons name="swap-vertical" size={20} color="#141414" />
        </Pressable>
      </View>

      <View style={styles.searchStack}>
        <PlaceSearch
          label="Source"
          placeholder="Pickup in Bengaluru"
          value={source}
          markerColor="#178a53"
          resultsPlacement={isWideLayout ? "overlay" : "inline"}
          onSelect={(place) => {
            if (selectPlace("source", place)) {
              setMapSelectionTarget("destination");
            }
          }}
          onClear={() => setSource(null)}
          onFocus={() => setMapSelectionTarget("source")}
          onError={setError}
        />
        <PlaceSearch
          label="Destination"
          placeholder="Drop in Bengaluru"
          value={destination}
          markerColor="#d2472f"
          resultsPlacement={isWideLayout ? "overlay" : "inline"}
          onSelect={(place) => selectPlace("destination", place)}
          onClear={() => setDestination(null)}
          onFocus={() => setMapSelectionTarget("destination")}
          onError={setError}
        />
      </View>

      <View style={styles.mapPickRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Set pickup from map"
          onPress={() => chooseMapTarget("source")}
          style={[
            styles.mapPickButton,
            mapSelectionTarget === "source" && styles.mapPickButtonActive,
          ]}
        >
          {isSelectingMapSpot && mapSelectionTarget === "source" ? (
            <ActivityIndicator color="#141414" size="small" />
          ) : (
            <Ionicons name="locate" size={16} color="#141414" />
          )}
          <Text style={styles.mapPickButtonText}>{isWideLayout ? "Pickup on map" : "Pickup"}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Set drop from map"
          onPress={() => chooseMapTarget("destination")}
          style={[
            styles.mapPickButton,
            mapSelectionTarget === "destination" && styles.mapPickButtonActive,
          ]}
        >
          {isSelectingMapSpot && mapSelectionTarget === "destination" ? (
            <ActivityIndicator color="#141414" size="small" />
          ) : (
            <Ionicons name="flag" size={16} color="#141414" />
          )}
          <Text style={styles.mapPickButtonText}>{isWideLayout ? "Drop on map" : "Drop"}</Text>
        </Pressable>
      </View>

      <LocationButton isLoading={isLocating} onPress={useCurrentLocation} />

      {error ? (
        <View style={styles.errorBox}>
          <Ionicons name="warning" size={16} color="#fffaf0" />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}
    </View>
  );

  return (
    <View style={styles.screen}>
      <View style={styles.mapLayer}>
        <MapCanvas
          source={source?.coordinates ?? null}
          destination={destination?.coordinates ?? null}
          route={route?.geometry ?? null}
          activeSelection={mapSelectionTarget}
          onSelectCoordinate={selectMapSpot}
        />
      </View>

      {isWideLayout ? (
        <SafeAreaView pointerEvents="box-none" style={styles.desktopOverlay}>
          <View style={styles.controlsColumn} pointerEvents="box-none">
            {routeControls}
          </View>

          <View style={styles.fareColumn} pointerEvents="box-none">
            <FarePanel
              fare={fare}
              isLoading={isRouting}
              selectedMultiplier={selectedMultiplier}
              onSelectMultiplier={setSelectedMultiplier}
            />
          </View>
        </SafeAreaView>
      ) : (
        <>
          <SafeAreaView
            edges={["top", "left", "right"]}
            pointerEvents="box-none"
            style={styles.mobileTopOverlay}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open destination and trip details"
              onPress={() => {
                setMapSelectionTarget("destination");
                setIsConfigSheetOpen(true);
              }}
              style={styles.destinationPill}
            >
              <View style={styles.destinationIcon}>
                <Ionicons name="flag" size={17} color="#141414" />
              </View>
              <View style={styles.destinationCopy}>
                <Text style={styles.destinationLabel}>Destination</Text>
                <Text numberOfLines={1} style={styles.destinationValue}>
                  {destination?.name ?? "Where to?"}
                </Text>
              </View>
              <Ionicons name="chevron-up" size={18} color="#5f594a" />
            </Pressable>
          </SafeAreaView>

          <SafeAreaView
            edges={["left", "right", "bottom"]}
            pointerEvents="box-none"
            style={styles.mobileBottomOverlay}
          >
            {renderMobileFareCard(true)}
          </SafeAreaView>

          <Modal
            animationType="slide"
            onRequestClose={() => setIsConfigSheetOpen(false)}
            statusBarTranslucent
            transparent
            visible={isConfigSheetOpen}
          >
            <KeyboardAvoidingView
              behavior={Platform.OS === "ios" ? "padding" : "height"}
              style={styles.configModalRoot}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close trip details"
                onPress={() => setIsConfigSheetOpen(false)}
                style={styles.configModalBackdrop}
              />
              <SafeAreaView edges={["left", "right", "bottom"]}>
                <View style={[styles.configSheet, { maxHeight: configSheetMaxHeight }]}>
                  <View style={styles.sheetHandle} />
                  <View style={styles.configSheetHeader}>
                    <Text style={styles.configSheetTitle}>Trip details</Text>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Close trip details"
                      onPress={() => setIsConfigSheetOpen(false)}
                      style={styles.configCloseButton}
                    >
                      <Ionicons name="close" size={20} color="#141414" />
                    </Pressable>
                  </View>
                  <ScrollView
                    automaticallyAdjustKeyboardInsets
                    contentContainerStyle={styles.configSheetContent}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                  >
                    {routeControls}
                    {renderMobileFareCard(false)}
                  </ScrollView>
                </View>
              </SafeAreaView>
            </KeyboardAvoidingView>
          </Modal>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#141414",
  },
  mapLayer: {
    ...StyleSheet.absoluteFillObject,
  },
  desktopOverlay: {
    flex: 1,
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    padding: 22,
  },
  controlsColumn: {
    width: "100%",
    maxWidth: 430,
    zIndex: 20,
  },
  fareColumn: {
    width: "100%",
    maxWidth: 430,
    zIndex: 5,
    alignSelf: "flex-end",
  },
  searchPanel: {
    gap: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(20,20,20,0.14)",
    backgroundColor: "rgba(255,250,240,0.96)",
    padding: 14,
    shadowColor: "#141414",
    shadowOpacity: 0.16,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
  },
  mobileSearchPanel: {
    gap: 10,
    padding: 12,
  },
  sheetHandle: {
    width: 42,
    height: 4,
    alignSelf: "center",
    borderRadius: 2,
    backgroundColor: "rgba(20,20,20,0.18)",
  },
  mobileTopOverlay: {
    position: "absolute",
    top: 0,
    right: 0,
    left: 0,
    zIndex: 20,
    paddingHorizontal: 10,
    paddingTop: 8,
  },
  destinationPill: {
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(20,20,20,0.14)",
    backgroundColor: "rgba(255,250,240,0.96)",
    paddingHorizontal: 12,
    shadowColor: "#141414",
    shadowOpacity: 0.16,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
  },
  destinationIcon: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
    backgroundColor: "#f5c84b",
  },
  destinationCopy: {
    flex: 1,
    minWidth: 0,
  },
  destinationLabel: {
    color: "#8a351e",
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 0,
    textTransform: "uppercase",
  },
  destinationValue: {
    marginTop: 1,
    color: "#141414",
    fontSize: 17,
    fontWeight: "900",
  },
  mobileBottomOverlay: {
    position: "absolute",
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 20,
    paddingHorizontal: 10,
    paddingBottom: 10,
  },
  mobileFareCard: {
    gap: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(20,20,20,0.14)",
    backgroundColor: "rgba(255,250,240,0.96)",
    padding: 10,
    shadowColor: "#141414",
    shadowOpacity: 0.16,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
  },
  mobileFareMain: {
    minHeight: 58,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 14,
  },
  mobileFareCopy: {
    flex: 1,
    minWidth: 0,
  },
  mobileFareLabel: {
    color: "#8a351e",
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 0,
    textTransform: "uppercase",
  },
  mobileFareMeta: {
    marginTop: 3,
    color: "#5f594a",
    fontSize: 13,
    fontWeight: "800",
  },
  mobileFareAmountGroup: {
    minWidth: 104,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 8,
  },
  mobileFareAmount: {
    color: "#141414",
    fontSize: 38,
    fontWeight: "900",
    lineHeight: 42,
  },
  mobileMultiplierRow: {
    flexDirection: "row",
    gap: 8,
  },
  mobileMultiplierButton: {
    minHeight: 34,
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(20,20,20,0.14)",
    backgroundColor: "#fffaf0",
    paddingHorizontal: 10,
  },
  mobileMultiplierButtonActive: {
    borderColor: "#141414",
    backgroundColor: "#f5c84b",
  },
  mobileMultiplierText: {
    color: "#5f594a",
    fontSize: 13,
    fontWeight: "900",
  },
  mobileMultiplierTextActive: {
    color: "#141414",
  },
  configModalRoot: {
    flex: 1,
    justifyContent: "flex-end",
  },
  configModalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(20,20,20,0.04)",
  },
  configSheet: {
    width: "100%",
    gap: 10,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: "rgba(20,20,20,0.14)",
    backgroundColor: "rgba(255,250,240,0.96)",
    paddingHorizontal: 10,
    paddingTop: 10,
    paddingBottom: 10,
    shadowColor: "#141414",
    shadowOpacity: 0.2,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: -8 },
  },
  configSheetHeader: {
    minHeight: 42,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  configSheetTitle: {
    color: "#141414",
    fontSize: 19,
    fontWeight: "900",
  },
  configCloseButton: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
    backgroundColor: "rgba(20,20,20,0.08)",
  },
  configSheetContent: {
    gap: 10,
    paddingBottom: 4,
  },
  titleRow: {
    minHeight: 42,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  titleCopy: {
    flex: 1,
    minWidth: 0,
  },
  brand: {
    color: "#141414",
    fontSize: 22,
    fontWeight: "900",
    letterSpacing: 0,
  },
  mobileBrand: {
    fontSize: 19,
  },
  tagline: {
    marginTop: 2,
    color: "#5f594a",
    fontSize: 13,
    fontWeight: "800",
  },
  swapButton: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
    backgroundColor: "#f5c84b",
  },
  searchStack: {
    gap: 10,
    zIndex: 30,
  },
  mapPickRow: {
    flexDirection: "row",
    gap: 10,
  },
  mapPickButton: {
    minHeight: 42,
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(20,20,20,0.14)",
    backgroundColor: "#fffaf0",
    paddingHorizontal: 10,
  },
  mapPickButtonActive: {
    borderColor: "#141414",
    backgroundColor: "#f5c84b",
  },
  mapPickButtonText: {
    color: "#141414",
    fontSize: 13,
    fontWeight: "900",
  },
  errorBox: {
    minHeight: 42,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 8,
    backgroundColor: "#8a351e",
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  errorText: {
    flex: 1,
    color: "#fffaf0",
    fontSize: 13,
    fontWeight: "800",
  },
});
