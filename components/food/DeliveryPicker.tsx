"use client";

import { useEffect, useRef, useState } from "react";
import { getDrivingDistance, DeliveryResult, BASE_LAT, BASE_LON } from "@/lib/food/delivery-calc";
import { Store, MapPin, Loader2, CheckCircle2, AlertTriangle, XCircle, Navigation, LocateFixed } from "lucide-react";
import dynamic from "next/dynamic";
import {
  FOOD_DELIVERY_ESTIMATE_NOTICE,
  FOOD_PICKUP_MAPS_URL,
  FOOD_PICKUP_READY_NOTICE,
} from "@/lib/food/order-config";

// Dynamically import all react-leaflet pieces (no SSR)
const MapContainer = dynamic(() => import("react-leaflet").then((m) => m.MapContainer), { ssr: false });
const TileLayer = dynamic(() => import("react-leaflet").then((m) => m.TileLayer), { ssr: false });
const Marker = dynamic(() => import("react-leaflet").then((m) => m.Marker), { ssr: false });

// Draggable marker — uses a ref so Leaflet can move it without React re-renders
const DraggableMarker = dynamic(
  () =>
    Promise.all([import("react-leaflet"), import("leaflet")]).then(([mod, L]) => {
      const { useMapEvents } = mod;
      return function DraggableMarkerInner({
        position,
        onDragEnd,
      }: {
        position: [number, number];
        onDragEnd: (lat: number, lng: number) => void;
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


export type DeliveryMode = "pickup" | "delivery";

export interface DeliverySelection {
  mode: DeliveryMode | null;
  fee: number;
  distanceKm: number | null;
  coordinates: { lat: number; lon: number } | null;
  isConfirmed: boolean;
  isTooFar: boolean;
  distanceSource: DeliveryResult["source"] | null;
}

const MAX_DELIVERY_KM = 35;
const COLD_FOOD_WARNING_KM = 12;

interface DeliveryPickerProps {
  onSelectionChange: (selection: DeliverySelection) => void;
  isOpen?: boolean;
}

export function DeliveryPicker({ onSelectionChange, isOpen }: DeliveryPickerProps) {
  const [mode, setMode] = useState<DeliveryMode | null>(null);
  const [isLoadingDistance, setIsLoadingDistance] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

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
    onSelectionChange({
      mode,
      fee: mode === "delivery" && isConfirmed && !isTooFar ? (deliveryResult?.feeRs ?? 0) : 0,
      distanceKm: mode === "delivery" ? (deliveryResult?.distanceKm ?? null) : null,
      coordinates: mode === "delivery" && isConfirmed ? userCoords : null,
      isConfirmed: mode === "pickup" ? true : mode === "delivery" ? isConfirmed : false,
      isTooFar: mode === "delivery" ? isTooFar : false,
      distanceSource: mode === "delivery" ? (deliveryResult?.source ?? null) : null,
    });
  }, [mode, deliveryResult, userCoords, isConfirmed, isTooFar, onSelectionChange]);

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

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setLocationError("Current location is not supported by this browser. Please place the pin manually.");
      return;
    }

    setIsLocating(true);
    setLocationError(null);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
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
    setDeliveryResult(null);
    setUserCoords(null);
    setPinCoords([BASE_LAT + 0.01, BASE_LON + 0.01]);
  };

  const googleMapsLink = userCoords
    ? `https://maps.google.com/?q=${userCoords.lat},${userCoords.lon}`
    : null;

  return (
    <div className="rounded-2xl border border-[#E9E9EB] bg-white p-4 space-y-4 shadow-sm">
      <div className="flex items-center gap-2 mb-2">
        <MapPin className="h-5 w-5 text-[#E23744]" />
        <div>
          <p className="text-sm font-bold text-[#1C1C1C]">How would you like your order?</p>
          <p className="mt-0.5 text-[10px] font-semibold text-[#E23744]">Selection required</p>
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
          <Store className={`h-6 w-6 mb-1 ${mode === "pickup" ? "text-[#E23744]" : "text-[#696969]"}`} />
          <span className="text-sm font-bold">Pick Up Myself</span>
          <span className="text-[10px] text-green-600 font-semibold mt-0.5">Free</span>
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
          <MapPin className={`h-6 w-6 mb-1 ${mode === "delivery" ? "text-[#E23744]" : "text-[#696969]"}`} />
          <span className="text-sm font-bold">Door Delivery</span>
        </button>
      </div>

      {mode === "pickup" && (
        <div className="border border-[#F1D2D5] bg-[#FFF8F8] p-4">
          <div className="flex items-start gap-3">
            <Store className="mt-0.5 h-5 w-5 shrink-0 text-[#E23744]" />
            <div>
              <p className="text-sm font-bold text-[#1C1C1C]">Pickup from Bhagi&apos;s Kitchen</p>
              <p className="mt-1 text-xs leading-5 text-[#696969]">{FOOD_PICKUP_READY_NOTICE}</p>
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
        <div className="mt-2 space-y-3">

          {/* Confirmed location card */}
          {isConfirmed && userCoords && deliveryResult && !isTooFar && (
            <div className="rounded-xl border border-green-200 bg-green-50 p-3 space-y-2">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0" />
                <span className="text-xs font-bold text-green-700">Location confirmed</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-[#696969]">Distance</span>
                <span className="font-bold text-[#1C1C1C]">{deliveryResult.distanceKm} km</span>
              </div>
              {deliveryResult.source === "conservative_estimate" ? (
                <p className="text-[10px] leading-4 text-[#7A5B00]">
                  Live routing is temporarily unavailable. Distance and fee use a conservative road estimate.
                </p>
              ) : null}
              <div className="flex justify-between text-sm">
                <span className="text-[#696969]">Est. Delivery Fee</span>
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
                className="w-full text-left text-xs font-bold text-[#E23744] hover:underline"
              >
                Change location
              </button>
            </div>
          )}

          {/* Map + pin flow */}
          {!isConfirmed && (
            <div className="space-y-3 rounded-xl bg-[#F8F8F8] p-3 border border-[#E9E9EB]">
              {/* Instruction */}
              <p className="text-xs text-[#696969] text-center font-medium">
                📍 Drag the pin or tap the map to set your delivery location
              </p>

              {/* Map */}
              <div className="h-52 w-full rounded-xl overflow-hidden border border-[#E9E9EB] z-0 relative">
                <MapContainer
                  key={`${isOpen ? "open" : "closed"}-${pinCoords[0]}-${pinCoords[1]}`}
                  center={pinCoords}
                  zoom={13}
                  scrollWheelZoom={false}
                  style={{ height: "100%", width: "100%" }}
                  attributionControl={false}
                >
                  <TileLayer
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                  />
                  {/* Draggable user pin */}
                  <DraggableMarker position={pinCoords} onDragEnd={handlePinMove} />
                </MapContainer>
              </div>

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
                {isLocating ? "Finding your location..." : "Use My Current Location"}
              </button>

              {/* Distance loading */}
              {isLoadingDistance && (
                <div className="flex items-center justify-center gap-2 text-xs text-[#696969]">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Calculating distance…
                </div>
              )}

              {/* Location error */}
              {locationError && (
                <p className="rounded-lg bg-[#FFF1F2] p-2 text-xs font-medium text-[#E23744]">
                  {locationError}
                </p>
              )}

              {/* Too far error */}
              {userCoords && deliveryResult && isTooFar && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 flex gap-2">
                  <XCircle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-bold text-red-700">We don&apos;t deliver to this area</p>
                    <p className="text-[11px] text-red-600 mt-0.5">
                      This location is {deliveryResult.distanceKm} km away — we deliver within {MAX_DELIVERY_KM} km. Try moving the pin closer or choose Self Pickup.
                    </p>
                  </div>
                </div>
              )}

              {/* Distance + fee preview (in range) */}
              {userCoords && deliveryResult && !isTooFar && (
                <div className="space-y-2">
                  <div className="flex justify-between items-center bg-white p-3 rounded-lg border border-[#E9E9EB]">
                    <div className="flex flex-col">
                      <span className="text-xs text-[#696969]">Driving Distance</span>
                      <span className="text-sm font-bold text-[#1C1C1C]">{deliveryResult.distanceKm} km</span>
                    </div>
                    <div className="flex flex-col text-right">
                      <span className="text-xs text-[#696969]">Est. Delivery Fee</span>
                      <span className="text-sm font-bold text-[#E23744]">₹{deliveryResult.feeRs}</span>
                    </div>
                  </div>

                  <p className="text-[10px] leading-4 text-[#696969]">
                    {FOOD_DELIVERY_ESTIMATE_NOTICE}
                  </p>

                  {isDistanceWarning && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 flex gap-2">
                      <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                      <p className="text-[11px] text-amber-700">
                        <span className="font-bold">Heads up!</span> Your location is {deliveryResult.distanceKm} km away — food may be slightly cooler on arrival. We&apos;ll pack it well!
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
                  className="w-full rounded-lg bg-[#E23744] py-2.5 text-xs font-bold text-white shadow transition hover:bg-[#C62835] active:scale-95"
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
