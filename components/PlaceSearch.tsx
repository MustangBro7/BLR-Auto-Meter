import { Ionicons } from "@expo/vector-icons";
import * as React from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { createSearchSessionToken, resolvePlace, searchPlaces } from "@/lib/places";
import type { PlaceResult, PlaceSuggestion } from "@/lib/types";

type PlaceSearchProps = {
  label: string;
  placeholder: string;
  value: PlaceResult | null;
  markerColor: string;
  onSelect: (place: PlaceResult) => void;
  onClear: () => void;
  onFocus?: () => void;
  onError?: (message: string) => void;
  resultsPlacement?: "overlay" | "inline";
};

function selectedPlaceText(value: PlaceResult | null) {
  return value?.name ?? "";
}

function placeIconName(featureType?: string) {
  switch (featureType) {
    case "poi":
      return "business";
    case "address":
      return "home";
    case "street":
      return "trail-sign";
    default:
      return "location";
  }
}

export function PlaceSearch({
  label,
  placeholder,
  value,
  markerColor,
  onSelect,
  onClear,
  onFocus,
  onError,
  resultsPlacement = "overlay",
}: PlaceSearchProps) {
  const [query, setQuery] = React.useState("");
  const [results, setResults] = React.useState<PlaceSuggestion[]>([]);
  const [isLoading, setIsLoading] = React.useState(false);
  const [isFocused, setIsFocused] = React.useState(false);
  const [selectingId, setSelectingId] = React.useState<string | null>(null);
  const [status, setStatus] = React.useState<string | null>(null);
  const sessionTokenRef = React.useRef(createSearchSessionToken());
  const selectedText = selectedPlaceText(value);

  React.useEffect(() => {
    setQuery(selectedText);
  }, [selectedText]);

  React.useEffect(() => {
    let cancelled = false;
    const trimmedQuery = query.trim();

    if (!isFocused || selectedText === query || trimmedQuery.length < 2) {
      setResults([]);
      setIsLoading(false);
      setStatus(null);
      return;
    }

    setIsLoading(true);
    setStatus(null);
    const timeout = setTimeout(() => {
      searchPlaces(trimmedQuery, sessionTokenRef.current)
        .then((places) => {
          if (!cancelled) {
            setResults(places);
            setStatus(places.length === 0 ? "No matches found" : null);
          }
        })
        .catch(() => {
          if (!cancelled) {
            setResults([]);
            setStatus("Search is unavailable");
          }
        })
        .finally(() => {
          if (!cancelled) {
            setIsLoading(false);
          }
        });
    }, 220);

    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, [isFocused, query, selectedText]);

  function resetSession() {
    sessionTokenRef.current = createSearchSessionToken();
  }

  function clear() {
    setQuery("");
    setResults([]);
    setStatus(null);
    resetSession();
    onClear();
  }

  async function choosePlace(suggestion: PlaceSuggestion) {
    setSelectingId(suggestion.id);
    setStatus(null);

    try {
      const place = await resolvePlace(suggestion);
      setIsFocused(false);
      setResults([]);
      setQuery(selectedPlaceText(place));
      resetSession();
      onSelect(place);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not select this place.";
      setStatus(message);
      onError?.(message);
    } finally {
      setSelectingId(null);
    }
  }

  return (
    <View style={[styles.wrapper, isFocused && styles.focusedWrapper]}>
      <View style={styles.field}>
        <View style={[styles.dot, { backgroundColor: markerColor }]} />
        <View style={styles.inputGroup}>
          <Text style={styles.label}>{label}</Text>
          <TextInput
            autoCorrect={false}
            placeholder={placeholder}
            placeholderTextColor="#867d68"
            returnKeyType="search"
            value={query}
            onChangeText={(text) => {
              setQuery(text);
              setStatus(null);
              if (value) {
                onClear();
              }
            }}
            onFocus={() => {
              setIsFocused(true);
              onFocus?.();
            }}
            onSubmitEditing={() => {
              if (results[0]) {
                void choosePlace(results[0]);
              }
            }}
            style={styles.input}
          />
        </View>
        {isLoading ? <ActivityIndicator color="#141414" size="small" /> : null}
        {query ? (
          <Pressable accessibilityRole="button" onPress={clear} style={styles.iconButton}>
            <Ionicons name="close" size={18} color="#141414" />
          </Pressable>
        ) : null}
      </View>

      {isFocused && (results.length > 0 || status) ? (
        <View style={[styles.results, resultsPlacement === "inline" && styles.inlineResults]}>
          {results.map((place) => {
            const isSelecting = selectingId === place.id;

            return (
              <Pressable
                key={place.id}
                accessibilityRole="button"
                disabled={Boolean(selectingId)}
                onPress={() => {
                  void choosePlace(place);
                }}
                style={({ pressed }) => [
                  styles.resultItem,
                  pressed && styles.resultItemPressed,
                  isSelecting && styles.resultItemSelecting,
                ]}
              >
                {isSelecting ? (
                  <ActivityIndicator color="#5f594a" size="small" />
                ) : (
                  <Ionicons name={placeIconName(place.featureType)} size={16} color="#5f594a" />
                )}
                <View style={styles.resultTextGroup}>
                  <Text numberOfLines={1} style={styles.resultName}>
                    {place.name}
                  </Text>
                  <Text numberOfLines={1} style={styles.resultAddress}>
                    {place.address}
                  </Text>
                </View>
              </Pressable>
            );
          })}

          {status ? (
            <View style={styles.statusItem}>
              <Ionicons name="search" size={16} color="#5f594a" />
              <Text style={styles.statusText}>{status}</Text>
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: "relative",
    zIndex: 10,
  },
  focusedWrapper: {
    zIndex: 50,
  },
  field: {
    minHeight: 62,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(20,20,20,0.14)",
    backgroundColor: "#fffaf0",
    paddingHorizontal: 12,
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  inputGroup: {
    flex: 1,
    minWidth: 0,
  },
  label: {
    color: "#8a351e",
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 0,
    textTransform: "uppercase",
  },
  input: {
    minHeight: 32,
    color: "#141414",
    fontSize: 16,
    fontWeight: "800",
  },
  iconButton: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 17,
    backgroundColor: "rgba(20,20,20,0.08)",
  },
  results: {
    position: "absolute",
    top: 68,
    right: 0,
    left: 0,
    overflow: "hidden",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(20,20,20,0.12)",
    backgroundColor: "#fffaf0",
    shadowColor: "#141414",
    shadowOpacity: 0.18,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
  },
  inlineResults: {
    position: "relative",
    top: 0,
    marginTop: 6,
  },
  resultItem: {
    minHeight: 58,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(20,20,20,0.08)",
    paddingHorizontal: 12,
  },
  resultItemPressed: {
    backgroundColor: "rgba(245,200,75,0.18)",
  },
  resultItemSelecting: {
    opacity: 0.7,
  },
  resultTextGroup: {
    flex: 1,
    minWidth: 0,
  },
  resultName: {
    color: "#141414",
    fontSize: 14,
    fontWeight: "900",
  },
  resultAddress: {
    marginTop: 2,
    color: "#5f594a",
    fontSize: 12,
    fontWeight: "600",
  },
  statusItem: {
    minHeight: 46,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 12,
  },
  statusText: {
    flex: 1,
    color: "#5f594a",
    fontSize: 13,
    fontWeight: "800",
  },
});
