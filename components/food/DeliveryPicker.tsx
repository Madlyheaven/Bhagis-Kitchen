"use client";

import { useEffect, useRef, useState } from "react";
import { getDrivingDistance, DeliveryResult, BASE_LAT, BASE_LON } from "@/lib/food/delivery-calc";
import { Store, MapPin, Loader2, CheckCircle2, AlertTriangle, XCircle, Navigation } from "lucide-react";
import dynamic from "next/dynamic";

// Dynamically import all react-leaflet pieces (no SSR)
const MapContainer = dynamic(() => import("react-leaflet").then((m) => m.MapContainer), { ssr: false });
const TileLayer = dynamic(() => import("react-leaflet").then((m) => m.TileLayer), { ssr: false });
const Marker = dynamic(() => import("react-leaflet").then((m) => m.Marker), { ssr: false });

// Draggable marker — uses a ref so Leaflet can move it without React re-renders
const DraggableMarker = dynamic(
  () =>
    import("react-leaflet").then((mod) => {
      const { useMapEvents } = mod;
      // eslint-disable-next-line react/display-name
      return function DraggableMarkerInner({
        position,
        onDragEnd,
      }: {
        position: [number, number];
        onDragEnd: (lat: number, lng: number) => void;
      }) {
        const markerRef = useRef<import("leaflet").Marker | null>(null);
        const L = typeof window !== "undefined" ? require("leaflet") : null;

        const icon = L
          ? L.divIcon({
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
            })
          : undefined;

        // Allow clicking on the map to move the pin
        useMapEvents({
          click(e) {
            onDragEnd(e.latlng.lat, e.latlng.lng);
          },
        });

        return (
          <Marker
            draggable
            position={position}
            ref={markerRef}
            icon={icon}
            eventHandlers={{
              dragend() {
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
    }),
  { ssr: false }
);

const createKitchenIcon = () => {
  if (typeof window === "undefined") return undefined;
  const L = require("leaflet");
  return L.divIcon({
    className: "",
    html: `<div style="
      background:#1B4332;width:14px;height:14px;
      border-radius:50%;border:3px solid white;
      box-shadow:0 2px 6px rgba(0,0,0,0.4);
    "></div>`,
    iconSize: [14, 14],
    iconAnchor: [7, 7],
  });
};

export type DeliveryMode = "pickup" | "delivery";

export interface DeliverySelection {
  mode: DeliveryMode;
  fee: number;
  distanceKm: number | null;
  coordinates: { lat: number; lon: number } | null;
  isConfirmed: boolean;
  isTooFar: boolean;
}

const MAX_DELIVERY_KM = 35;
const COLD_FOOD_WARNING_KM = 12;

interface DeliveryPickerProps {
  onSelectionChange: (selection: DeliverySelection) => void;
  isOpen?: boolean;
}

export function DeliveryPicker({ onSelectionChange, isOpen }: DeliveryPickerProps) {
  const [mode, setMode] = useState<DeliveryMode>("pickup");
  const [isLoadingDistance, setIsLoadingDistance] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [mapKey, setMapKey] = useState(0);

  // Pin starts near the restaurant so user just drags to their location
  const [pinCoords, setPinCoords] = useState<[number, number]>([BASE_LAT + 0.01, BASE_LON + 0.01]);
  const [userCoords, setUserCoords] = useState<{ lat: number; lon: number } | null>(null);
  const [deliveryResult, setDeliveryResult] = useState<DeliveryResult | null>(null);
  const [isConfirmed, setIsConfirmed] = useState(false);

  const isTooFar = deliveryResult !== null && deliveryResult.distanceKm > MAX_DELIVERY_KM;
  const isDistanceWarning =
    deliveryResult !== null &&
    deliveryResult.distanceKm > COLD_FOOD_WARNING_KM &&
    deliveryResult.distanceKm <= MAX_DELIVERY_KM;

  useEffect(() => {
    if (isOpen) setMapKey((k) => k + 1);
  }, [isOpen]);

  useEffect(() => {
    onSelectionChange({
      mode,
      fee: mode === "pickup" ? 0 : (isConfirmed && !isTooFar ? (deliveryResult?.feeRs ?? 0) : 0),
      distanceKm: mode === "pickup" ? null : (deliveryResult?.distanceKm ?? null),
      coordinates: mode === "pickup" ? null : (isConfirmed ? userCoords : null),
      isConfirmed: mode === "pickup" ? true : isConfirmed,
      isTooFar: mode === "delivery" ? isTooFar : false,
    });
  }, [mode, deliveryResult, userCoords, isConfirmed, isTooFar]);

  const handlePinMove = async (lat: number, lng: number) => {
    setPinCoords([lat, lng]);
    setUserCoords({ lat, lon: lng });
    setIsConfirmed(false);
    setLocationError(null);
    setIsLoadingDistance(true);
    setDeliveryResult(null);

    const result = await getDrivingDistance(lat, lng);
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
  };

  const handleChangeLocation = () => {
    setIsConfirmed(false);
    setDeliveryResult(null);
    setUserCoords(null);
    setPinCoords([BASE_LAT + 0.01, BASE_LON + 0.01]);
  };

  const googleMapsLink = userCoords
    ? `https://maps.google.com/?q=${userCoords.lat},${userCoords.lon}`
    : null;

  return (
    <div className="rounded-2xl border border-[#E0E0E0] bg-white p-4 space-y-4 shadow-sm">
      <div className="flex items-center gap-2 mb-2">
        <MapPin className="h-5 w-5 text-[#E23744]" />
        <p className="text-sm font-bold text-[#282C3F]">Delivery or Pickup?</p>
      </div>

      {/* Mode Tabs */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setMode("pickup")}
          className={`relative flex flex-col items-center justify-center rounded-xl border-2 py-3 px-2 text-center transition ${
            mode === "pickup"
              ? "border-[#E23744] bg-[#FFF0F1] text-[#E23744]"
              : "border-[#E0E0E0] bg-white text-[#282C3F] hover:border-[#E23744]"
          }`}
        >
          <Store className={`h-6 w-6 mb-1 ${mode === "pickup" ? "text-[#E23744]" : "text-[#686B78]"}`} />
          <span className="text-sm font-bold">Pick Up Myself</span>
          <span className="text-[10px] text-green-600 font-semibold mt-0.5">Free</span>
        </button>

        <button
          type="button"
          onClick={() => setMode("delivery")}
          className={`relative flex flex-col items-center justify-center rounded-xl border-2 py-3 px-2 text-center transition ${
            mode === "delivery"
              ? "border-[#E23744] bg-[#FFF0F1] text-[#E23744]"
              : "border-[#E0E0E0] bg-white text-[#282C3F] hover:border-[#E23744]"
          }`}
        >
          <MapPin className={`h-6 w-6 mb-1 ${mode === "delivery" ? "text-[#E23744]" : "text-[#686B78]"}`} />
          <span className="text-sm font-bold">Rapido Delivery</span>
        </button>
      </div>

      {/* Delivery Panel */}
      {mode === "delivery" && (
        <div className="mt-2 space-y-3">

          {/* Confirmed location card */}
          {isConfirmed && userCoords && deliveryResult && !isTooFar && (
            <div className="rounded-xl border border-green-200 bg-green-50 p-3 space-y-2">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0" />
                <span className="text-xs font-bold text-green-700">Location confirmed</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-[#686B78]">Distance</span>
                <span className="font-bold text-[#282C3F]">{deliveryResult.distanceKm} km</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-[#686B78]">Delivery Fee</span>
                <span className="font-bold text-[#E23744]">₹{deliveryResult.feeRs}</span>
              </div>
              {googleMapsLink && (
                <a
                  href={googleMapsLink}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1 text-[10px] text-blue-500 hover:underline"
                >
                  <Navigation className="h-3 w-3" />
                  View on Google Maps
                </a>
              )}
              <button
                type="button"
                onClick={handleChangeLocation}
                className="text-xs text-[#E23744] font-bold hover:underline w-full text-left"
              >
                Change location
              </button>
            </div>
          )}

          {/* Map + pin flow */}
          {!isConfirmed && (
            <div className="space-y-3 rounded-xl bg-[#F8F8F8] p-3 border border-[#E8E8E8]">
              {/* Instruction */}
              <p className="text-xs text-[#686B78] text-center font-medium">
                📍 Drag the pin or tap the map to set your delivery location
              </p>

              {/* Map */}
              <div className="h-52 w-full rounded-xl overflow-hidden border border-[#E0E0E0] z-0 relative">
                <MapContainer
                  key={mapKey}
                  center={pinCoords}
                  zoom={13}
                  scrollWheelZoom={false}
                  style={{ height: "100%", width: "100%" }}
                  attributionControl={false}
                >
                  <TileLayer url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png" />
                  {/* Restaurant marker */}
                  <Marker position={[BASE_LAT, BASE_LON]} icon={createKitchenIcon()} />
                  {/* Draggable user pin */}
                  <DraggableMarker position={pinCoords} onDragEnd={handlePinMove} />
                </MapContainer>
              </div>

              {/* Distance loading */}
              {isLoadingDistance && (
                <div className="flex items-center justify-center gap-2 text-xs text-[#686B78]">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Calculating distance…
                </div>
              )}

              {/* Location error */}
              {locationError && (
                <p className="text-xs text-[#E23744] font-medium p-2 bg-[#FFF0F1] rounded-lg">
                  {locationError}
                </p>
              )}

              {/* Too far error */}
              {userCoords && deliveryResult && isTooFar && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 flex gap-2">
                  <XCircle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-bold text-red-700">We don't deliver to this area</p>
                    <p className="text-[11px] text-red-600 mt-0.5">
                      This location is {deliveryResult.distanceKm} km away — we deliver within {MAX_DELIVERY_KM} km. Try moving the pin closer or choose Self Pickup.
                    </p>
                  </div>
                </div>
              )}

              {/* Distance + fee preview (in range) */}
              {userCoords && deliveryResult && !isTooFar && (
                <div className="space-y-2">
                  <div className="flex justify-between items-center bg-white p-3 rounded-lg border border-[#E0E0E0]">
                    <div className="flex flex-col">
                      <span className="text-xs text-[#686B78]">Driving Distance</span>
                      <span className="text-sm font-bold text-[#282C3F]">{deliveryResult.distanceKm} km</span>
                    </div>
                    <div className="flex flex-col text-right">
                      <span className="text-xs text-[#686B78]">Delivery Fee</span>
                      <span className="text-sm font-bold text-[#E23744]">₹{deliveryResult.feeRs}</span>
                    </div>
                  </div>

                  {isDistanceWarning && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 flex gap-2">
                      <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                      <p className="text-[11px] text-amber-700">
                        <span className="font-bold">Heads up!</span> Your location is {deliveryResult.distanceKm} km away — food may be slightly cooler on arrival. We'll pack it well!
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Confirm button */}
              {userCoords && deliveryResult && !isTooFar && (
                <button
                  type="button"
                  onClick={handleConfirmLocation}
                  className="w-full rounded-xl bg-[#E23744] py-2.5 text-xs font-bold text-white shadow transition hover:bg-[#c41e2e] active:scale-95"
                >
                  ✓ Confirm This Location
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
