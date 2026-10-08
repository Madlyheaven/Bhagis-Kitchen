"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  getDrivingDistance,
  DeliveryResult,
  BASE_LAT,
  BASE_LON,
} from "@/lib/food/delivery-calc";
import {
  Store,
  MapPin,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Navigation,
  LocateFixed,
  Search,
} from "lucide-react";
import dynamic from "next/dynamic";
import {
  FOOD_DELIVERY_ESTIMATE_NOTICE,
  FOOD_PICKUP_MAPS_URL,
  FOOD_PICKUP_READY_NOTICE,
} from "@/lib/food/order-config";

// Dynamically import all react-leaflet pieces (no SSR)
const MapContainer = dynamic(
  () => import("react-leaflet").then((m) => m.MapContainer),
  { ssr: false },
);
const TileLayer = dynamic(
  () => import("react-leaflet").then((m) => m.TileLayer),
  { ssr: false },
);
const Marker = dynamic(() => import("react-leaflet").then((m) => m.Marker), {
  ssr: false,
});

type ViewportCommand = {
  lat: number;
  lon: number;
  zoom: number;
  revision: number;
};

const MapViewportController = dynamic(
  () =>
    import("react-leaflet").then((mod) => {
      const { useMap, useMapEvents } = mod;
      return function MapViewportControllerInner({
        command,
        onZoomChange,
      }: {
        command: ViewportCommand;
        onZoomChange: (zoom: number) => void;
      }) {
        const map = useMap();

        useMapEvents({
          zoomend() {
            onZoomChange(map.getZoom());
          },
        });

        useEffect(() => {
          const timer = window.setTimeout(() => {
            map.invalidateSize();
            map.flyTo([command.lat, command.lon], command.zoom, {
              animate: true,
              duration: 0.55,
            });
          }, 40);
          return () => window.clearTimeout(timer);
        }, [command, map]);

        return null;
      };
    }),
  { ssr: false },
);

// Draggable marker — uses a ref so Leaflet can move it without React re-renders
const DraggableMarker = dynamic(
  () =>
    Promise.all([import("react-leaflet"), import("leaflet")]).then(
      ([mod, L]) => {
        const { useMapEvents } = mod;
        return function DraggableMarkerInner({
          position,
          onDragEnd,
          interactive,
        }: {
          position: [number, number];
          onDragEnd: (lat: number, lng: number) => void;
          interactive: boolean;
        }) {
          const markerRef = useRef<import("leaflet").Marker | null>(null);
          const icon = L.divIcon({
            className: "",
            html: `<div style="
                width:36px;height:36px;
                background:#E23744;
                border-radius:50% 50% 50% 0;
                transform:rotate(-45deg);
                border:3px solid white;
                box-shadow:0 3px 10px rgba(0,0,0,0.35);
              "></div>`,
            iconSize: [36, 36],
            iconAnchor: [18, 36],
          });

          // Allow clicking on the map to move the pin
          useMapEvents({
            click(e) {
              if (interactive) onDragEnd(e.latlng.lat, e.latlng.lng);
            },
          });

          return (
            <Marker
              draggable={interactive}
              position={position}
              ref={markerRef}
              icon={icon}
              eventHandlers={{
                dragend() {
                  if (!interactive) return;
                  const m = markerRef.current;
                  if (m) {
                    const { lat, lng } = m.getLatLng();
                    onDragEnd(lat, lng);
                  }
                },
              }}
            />
          );
        };
      },
    ),
  { ssr: false },
);

export type DeliveryMode = "pickup" | "delivery";

export interface DeliverySelection {
  mode: DeliveryMode | null;
  fee: number;
  distanceKm: number | null;
  distanceMeters: number | null;
  coordinates: { lat: number; lon: number } | null;
  isConfirmed: boolean;
  isTooFar: boolean;
  distanceSource: DeliveryResult["source"] | null;
}

const MAX_DELIVERY_KM = 35;
const COLD_FOOD_WARNING_KM = 12;

interface DeliveryPickerProps {
  onSelectionChange: (selection: DeliverySelection) => void;
}

type LocationSearchResult = {
  id: string;
  label: string;
  lat: number;
  lon: number;
};

const DEFAULT_PIN: [number, number] = [BASE_LAT + 0.01, BASE_LON + 0.01];
const DEFAULT_EDIT_ZOOM = 16;
const CONFIRMED_ZOOM = 14;

export function DeliveryPicker({ onSelectionChange }: DeliveryPickerProps) {
  const [mode, setMode] = useState<DeliveryMode | null>(null);
  const [isLoadingDistance, setIsLoadingDistance] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<LocationSearchResult[]>(
    [],
  );
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  // Pin starts near the restaurant so user just drags to their location
  const [pinCoords, setPinCoords] = useState<[number, number]>(DEFAULT_PIN);
  const [userCoords, setUserCoords] = useState<{
    lat: number;
    lon: number;
  } | null>(null);
  const [deliveryResult, setDeliveryResult] = useState<DeliveryResult | null>(
    null,
  );
  const [isConfirmed, setIsConfirmed] = useState(false);
  const [viewportCommand, setViewportCommand] = useState<ViewportCommand>({
    lat: DEFAULT_PIN[0],
    lon: DEFAULT_PIN[1],
    zoom: DEFAULT_EDIT_ZOOM,
    revision: 0,
  });
  const editingZoomRef = useRef(DEFAULT_EDIT_ZOOM);
  const distanceRequestRef = useRef(0);

  const isTooFar =
    deliveryResult !== null &&
    deliveryResult.distanceMeters > MAX_DELIVERY_KM * 1000;
  const isDistanceWarning =
    deliveryResult !== null &&
    deliveryResult.distanceMeters > COLD_FOOD_WARNING_KM * 1000 &&
    deliveryResult.distanceMeters <= MAX_DELIVERY_KM * 1000;

  useEffect(() => {
    onSelectionChange({
      mode,
      fee:
        mode === "delivery" && isConfirmed && !isTooFar
          ? (deliveryResult?.feeRs ?? 0)
          : 0,
      distanceKm:
        mode === "delivery" ? (deliveryResult?.distanceKm ?? null) : null,
      distanceMeters:
        mode === "delivery" ? (deliveryResult?.distanceMeters ?? null) : null,
      coordinates: mode === "delivery" && isConfirmed ? userCoords : null,
      isConfirmed:
        mode === "pickup" ? true : mode === "delivery" ? isConfirmed : false,
      isTooFar: mode === "delivery" ? isTooFar : false,
      distanceSource:
        mode === "delivery" ? (deliveryResult?.source ?? null) : null,
    });
  }, [
    mode,
    deliveryResult,
    userCoords,
    isConfirmed,
    isTooFar,
    onSelectionChange,
  ]);

  const moveViewport = (lat: number, lon: number, zoom: number) => {
    setViewportCommand((current) => ({
      lat,
      lon,
      zoom,
      revision: current.revision + 1,
    }));
  };

  const handlePinMove = async (lat: number, lng: number) => {
    const requestId = distanceRequestRef.current + 1;
    distanceRequestRef.current = requestId;
    setPinCoords([lat, lng]);
    setUserCoords({ lat, lon: lng });
    setIsConfirmed(false);
    setLocationError(null);
    setIsLoadingDistance(true);
    setDeliveryResult(null);

    const result = await getDrivingDistance(lat, lng);
    if (requestId !== distanceRequestRef.current) return;
    if (result) {
      setDeliveryResult(result);
    } else {
      setLocationError("Could not calculate route distance. Please try again.");
    }
    setIsLoadingDistance(false);
  };

  const handleConfirmLocation = () => {
    if (!userCoords || !deliveryResult || isTooFar) return;
    setIsConfirmed(true);
    moveViewport(userCoords.lat, userCoords.lon, CONFIRMED_ZOOM);
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setLocationError(
        "Current location is not supported by this browser. Please place the pin manually.",
      );
      return;
    }

    setIsLocating(true);
    setLocationError(null);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        editingZoomRef.current = Math.max(editingZoomRef.current, 17);
        moveViewport(coords.latitude, coords.longitude, editingZoomRef.current);
        void handlePinMove(coords.latitude, coords.longitude).finally(() => {
          setIsLocating(false);
        });
      },
      (error) => {
        const message =
          error.code === error.PERMISSION_DENIED
            ? "Location access was denied. Allow location access or place the pin manually."
            : "We could not find your current location. Please try again or place the pin manually.";
        setLocationError(message);
        setIsLocating(false);
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 },
    );
  };

  const handleChangeLocation = () => {
    setIsConfirmed(false);
    if (userCoords) {
      moveViewport(userCoords.lat, userCoords.lon, editingZoomRef.current);
    }
  };

  const handleLocationSearch = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const query = searchQuery.trim();
    if (query.length < 3) {
      setSearchError("Enter at least 3 characters to search.");
      return;
    }

    setIsSearching(true);
    setSearchError(null);
    setSearchResults([]);
    try {
      const response = await fetch(
        `/api/food-location/search?q=${encodeURIComponent(query)}`,
        { headers: { Accept: "application/json" } },
      );
      const payload = (await response.json()) as {
        results?: LocationSearchResult[];
        error?: string;
      };
      if (!response.ok)
        throw new Error(payload.error ?? "Location search failed.");
      const results = payload.results ?? [];
      setSearchResults(results);
      if (results.length === 0) {
        setSearchError(
          "No nearby locations found. Try an area, landmark, or a shorter address.",
        );
      }
    } catch (error) {
      setSearchError(
        error instanceof Error
          ? error.message
          : "Location search is temporarily unavailable.",
      );
    } finally {
      setIsSearching(false);
    }
  };

  const handleSearchResult = (result: LocationSearchResult) => {
    setSearchQuery(result.label);
    setSearchResults([]);
    setSearchError(null);
    editingZoomRef.current = 17;
    moveViewport(result.lat, result.lon, 17);
    void handlePinMove(result.lat, result.lon);
  };

  const googleMapsLink = userCoords
    ? `https://maps.google.com/?q=${userCoords.lat},${userCoords.lon}`
    : null;

  return (
    <div className="rounded-2xl border border-[#E9E9EB] bg-white p-4 space-y-4 shadow-sm">
      <div className="flex items-center gap-2 mb-2">
        <MapPin className="h-5 w-5 text-[#E23744]" />
        <div>
          <p className="text-sm font-bold text-[#1C1C1C]">
            How would you like your order?
          </p>
          <p className="mt-0.5 text-[10px] font-semibold text-[#E23744]">
            Selection required
          </p>
        </div>
      </div>

      {/* Mode Tabs */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setMode("pickup")}
          className={`relative flex flex-col items-center justify-center rounded-xl border-2 py-3 px-2 text-center transition ${
            mode === "pickup"
              ? "border-[#E23744] bg-[#FFF1F2] text-[#E23744]"
              : "border-[#E9E9EB] bg-white text-[#1C1C1C] hover:border-[#E23744]"
          }`}
        >
          <Store
            className={`h-6 w-6 mb-1 ${mode === "pickup" ? "text-[#E23744]" : "text-[#696969]"}`}
          />
          <span className="text-sm font-bold">Pick Up Myself</span>
          <span className="text-[10px] text-green-600 font-semibold mt-0.5">
            Free
          </span>
        </button>

        <button
          type="button"
          onClick={() => setMode("delivery")}
          className={`relative flex flex-col items-center justify-center rounded-xl border-2 py-3 px-2 text-center transition ${
            mode === "delivery"
              ? "border-[#E23744] bg-[#FFF1F2] text-[#E23744]"
              : "border-[#E9E9EB] bg-white text-[#1C1C1C] hover:border-[#E23744]"
          }`}
        >
          <MapPin
            className={`h-6 w-6 mb-1 ${mode === "delivery" ? "text-[#E23744]" : "text-[#696969]"}`}
          />
          <span className="text-sm font-bold">Door Delivery</span>
        </button>
      </div>

      {mode === "pickup" && (
        <div className="border border-[#F1D2D5] bg-[#FFF8F8] p-4">
          <div className="flex items-start gap-3">
            <Store className="mt-0.5 h-5 w-5 shrink-0 text-[#E23744]" />
            <div>
              <p className="text-sm font-bold text-[#1C1C1C]">
                Pickup from Bhagi&apos;s Kitchen
              </p>
              <p className="mt-1 text-xs leading-5 text-[#696969]">
                {FOOD_PICKUP_READY_NOTICE}
              </p>
              <a
                href={FOOD_PICKUP_MAPS_URL}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-[#E23744] underline underline-offset-4"
              >
                <Navigation className="h-3.5 w-3.5" />
                Open pickup location in Google Maps
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Delivery Panel */}
      {mode === "delivery" && (
        <div className="mt-2 space-y-3 rounded-xl border border-[#E9E9EB] bg-[#F8F8F8] p-3">
          {!isConfirmed ? (
            <>
              <form onSubmit={handleLocationSearch} className="space-y-2">
                <label
                  htmlFor="delivery-location-search"
                  className="block text-xs font-bold text-[#1C1C1C]"
                >
                  Search a delivery location
                </label>
                <div className="flex gap-2">
                  <div className="relative min-w-0 flex-1">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8B8B8B]" />
                    <input
                      id="delivery-location-search"
                      value={searchQuery}
                      onChange={(event) => setSearchQuery(event.target.value)}
                      placeholder="Area, landmark or address"
                      autoComplete="street-address"
                      className="h-11 w-full rounded-lg border border-[#DADADA] bg-white pl-9 pr-3 text-xs text-[#1C1C1C] outline-none transition placeholder:text-[#9A9A9A] focus:border-[#E23744] focus:ring-2 focus:ring-[#E23744]/10"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isSearching || searchQuery.trim().length < 3}
                    className="flex h-11 min-w-20 items-center justify-center rounded-lg bg-[#1C1C1C] px-3 text-xs font-bold text-white transition hover:bg-black disabled:cursor-not-allowed disabled:bg-[#CFCFCF]"
                  >
                    {isSearching ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      "Search"
                    )}
                  </button>
                </div>
              </form>

              {searchResults.length > 0 ? (
                <div className="overflow-hidden rounded-xl border border-[#E2E2E2] bg-white shadow-sm">
                  {searchResults.map((result) => (
                    <button
                      key={result.id}
                      type="button"
                      onClick={() => handleSearchResult(result)}
                      className="flex w-full items-start gap-2 border-b border-[#EFEFEF] px-3 py-3 text-left text-xs leading-4 text-[#373737] transition last:border-b-0 hover:bg-[#FFF5F5]"
                    >
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#E23744]" />
                      <span>{result.label}</span>
                    </button>
                  ))}
                </div>
              ) : null}

              {searchError ? (
                <p className="rounded-lg bg-[#FFF1F2] p-2 text-xs font-medium text-[#C62835]">
                  {searchError}
                </p>
              ) : null}

              <p className="text-center text-xs font-medium text-[#696969]">
                Drag the pin or tap the map for the exact doorstep
              </p>
            </>
          ) : null}

          <div
            className={`relative z-0 w-full overflow-hidden rounded-xl border border-[#E9E9EB] transition-[height] duration-300 ${isConfirmed ? "h-36" : "h-56"}`}
          >
            <MapContainer
              center={DEFAULT_PIN}
              zoom={DEFAULT_EDIT_ZOOM}
              scrollWheelZoom={false}
              style={{ height: "100%", width: "100%" }}
            >
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              />
              <MapViewportController
                command={viewportCommand}
                onZoomChange={(zoom) => {
                  if (!isConfirmed) editingZoomRef.current = zoom;
                }}
              />
              <DraggableMarker
                position={pinCoords}
                onDragEnd={handlePinMove}
                interactive={!isConfirmed}
              />
            </MapContainer>
          </div>

          {!isConfirmed ? (
            <>
              <button
                type="button"
                onClick={handleUseCurrentLocation}
                disabled={isLocating || isLoadingDistance}
                className="flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-[#E23744] bg-white px-4 py-2.5 text-xs font-bold text-[#E23744] transition hover:bg-[#FFF1F2] disabled:cursor-wait disabled:border-[#D5D5D5] disabled:text-[#9A9A9A]"
              >
                {isLocating ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <LocateFixed className="h-4 w-4" />
                )}
                {isLocating
                  ? "Finding your location..."
                  : "Use My Current Location"}
              </button>

              {isLoadingDistance ? (
                <div className="flex items-center justify-center gap-2 text-xs text-[#696969]">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Calculating distance…
                </div>
              ) : null}

              {locationError ? (
                <p className="rounded-lg bg-[#FFF1F2] p-2 text-xs font-medium text-[#E23744]">
                  {locationError}
                </p>
              ) : null}

              {userCoords && deliveryResult && isTooFar ? (
                <div className="flex gap-2 rounded-xl border border-red-200 bg-red-50 p-3">
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
                  <div>
                    <p className="text-xs font-bold text-red-700">
                      We don&apos;t deliver to this area
                    </p>
                    <p className="mt-0.5 text-[11px] text-red-600">
                      This location is {deliveryResult.distanceKm} km away — we
                      deliver within {MAX_DELIVERY_KM} km. Move the pin closer
                      or choose Self Pickup.
                    </p>
                  </div>
                </div>
              ) : null}

              {userCoords && deliveryResult && !isTooFar ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between rounded-lg border border-[#E9E9EB] bg-white p-3">
                    <div className="flex flex-col">
                      <span className="text-xs text-[#696969]">
                        Driving Distance
                      </span>
                      <span className="text-sm font-bold text-[#1C1C1C]">
                        {deliveryResult.distanceKm} km
                      </span>
                    </div>
                    <div className="flex flex-col text-right">
                      <span className="text-xs text-[#696969]">
                        Est. Delivery Fee
                      </span>
                      <span className="text-sm font-bold text-[#E23744]">
                        ₹{deliveryResult.feeRs}
                      </span>
                    </div>
                  </div>

                  <p className="text-[10px] leading-4 text-[#696969]">
                    {FOOD_DELIVERY_ESTIMATE_NOTICE}
                  </p>

                  {deliveryResult.source === "conservative_estimate" ? (
                    <p className="rounded-lg bg-amber-50 p-2 text-[10px] leading-4 text-[#7A5B00]">
                      Live routing is temporarily unavailable. Distance and fee
                      use a conservative road estimate.
                    </p>
                  ) : null}

                  {isDistanceWarning ? (
                    <div className="flex gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                      <p className="text-[11px] text-amber-700">
                        <span className="font-bold">Heads up!</span> Your
                        location is {deliveryResult.distanceKm} km away — food
                        may be slightly cooler on arrival. We&apos;ll pack it
                        well!
                      </p>
                    </div>
                  ) : null}
                </div>
              ) : null}

              {userCoords && deliveryResult && !isTooFar ? (
                <button
                  type="button"
                  onClick={handleConfirmLocation}
                  className="w-full rounded-lg bg-[#E23744] py-2.5 text-xs font-bold text-white shadow transition hover:bg-[#C62835] active:scale-95"
                >
                  Confirm This Location
                </button>
              ) : null}
            </>
          ) : null}

          {isConfirmed && userCoords && deliveryResult && !isTooFar ? (
            <div className="space-y-2 rounded-xl border border-green-200 bg-green-50 p-3">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-green-600" />
                <span className="text-xs font-bold text-green-700">
                  Location confirmed
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-[#696969]">Distance</span>
                <span className="font-bold text-[#1C1C1C]">
                  {deliveryResult.distanceKm} km
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-[#696969]">Est. Delivery Fee</span>
                <span className="font-bold text-[#E23744]">
                  ₹{deliveryResult.feeRs}
                </span>
              </div>
              {deliveryResult.source === "conservative_estimate" ? (
                <p className="text-[10px] leading-4 text-[#7A5B00]">
                  Live routing is temporarily unavailable. Distance and fee use
                  a conservative road estimate.
                </p>
              ) : null}
              <div className="flex items-center justify-between gap-3 pt-1">
                {googleMapsLink ? (
                  <a
                    href={googleMapsLink}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1 text-[10px] text-blue-600 hover:underline"
                  >
                    <Navigation className="h-3 w-3" />
                    View pin
                  </a>
                ) : (
                  <span />
                )}
                <button
                  type="button"
                  onClick={handleChangeLocation}
                  className="text-xs font-bold text-[#E23744] hover:underline"
                >
                  Change location
                </button>
              </div>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
