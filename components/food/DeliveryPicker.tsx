"use client";

import { useEffect, useState } from "react";
import { getDrivingDistance, DeliveryResult, BASE_LAT, BASE_LON } from "@/lib/food/delivery-calc";
import { Store, MapPin, Loader2, CheckCircle2, AlertTriangle, XCircle } from "lucide-react";
import dynamic from "next/dynamic";

const MapContainer = dynamic(() => import("react-leaflet").then((mod) => mod.MapContainer), { ssr: false });
const TileLayer = dynamic(() => import("react-leaflet").then((mod) => mod.TileLayer), { ssr: false });
const Marker = dynamic(() => import("react-leaflet").then((mod) => mod.Marker), { ssr: false });

const createCustomIcon = (color: string) => {
  if (typeof window === "undefined") return undefined;
  const L = require("leaflet");
  return L.divIcon({
    className: "custom-leaflet-icon",
    html: `<div style="background-color: ${color}; width: 12px; height: 12px; border-radius: 50%; border: 2px solid white; box-shadow: 0 0 4px rgba(0,0,0,0.4);"></div>`,
    iconSize: [16, 16],
    iconAnchor: [8, 8],
  });
};

export type DeliveryMode = "pickup" | "delivery";

export interface DeliverySelection {
  mode: DeliveryMode;
  fee: number;
  distanceKm: number | null;
  coordinates: { lat: number; lon: number } | null;
  isConfirmed: boolean;  // true only after customer clicks "Confirm Location"
  isTooFar: boolean;     // true if distance > 35 km
}

const MAX_DELIVERY_KM = 35;
const COLD_FOOD_WARNING_KM = 12;

interface DeliveryPickerProps {
  onSelectionChange: (selection: DeliverySelection) => void;
  isOpen?: boolean;
}

export function DeliveryPicker({ onSelectionChange, isOpen }: DeliveryPickerProps) {
  const [mode, setMode] = useState<DeliveryMode>("pickup");
  const [isLoadingLocation, setIsLoadingLocation] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [mapKey, setMapKey] = useState(0);

  const [userCoords, setUserCoords] = useState<{ lat: number; lon: number } | null>(null);
  const [deliveryResult, setDeliveryResult] = useState<DeliveryResult | null>(null);
  const [isConfirmed, setIsConfirmed] = useState(false);
  const [showMap, setShowMap] = useState(true);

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

  const handleLocateMe = () => {
    setIsLoadingLocation(true);
    setLocationError(null);
    setIsConfirmed(false);
    setShowMap(true);

    if (!navigator.geolocation) {
      setLocationError("Geolocation is not supported by your browser.");
      setIsLoadingLocation(false);
      return;
    }

    const onSuccess = async (position: GeolocationPosition) => {
      const { latitude, longitude } = position.coords;
      setUserCoords({ lat: latitude, lon: longitude });

      const result = await getDrivingDistance(latitude, longitude);
      if (result) {
        setDeliveryResult(result);
      } else {
        setLocationError("Could not calculate route. Please try again.");
      }
      setIsLoadingLocation(false);
    };

    const onError = (error: GeolocationPositionError) => {
      console.error("Geolocation error:", error.code, error.message);

      if (error.code === 1) {
        // PERMISSION_DENIED
        setLocationError("Location access denied. Please allow location permission in your browser settings and try again.");
        setIsLoadingLocation(false);
      } else if (error.code === 3 || error.code === 2) {
        // TIMEOUT or POSITION_UNAVAILABLE — retry with low accuracy (WiFi/cell)
        navigator.geolocation.getCurrentPosition(
          onSuccess,
          () => {
            setLocationError("Unable to detect your location. Please check your GPS/location settings and try again.");
            setIsLoadingLocation(false);
          },
          { enableHighAccuracy: false, timeout: 15000, maximumAge: 60000 }
        );
      } else {
        setLocationError("Unable to retrieve your location. Please try again.");
        setIsLoadingLocation(false);
      }
    };

    navigator.geolocation.getCurrentPosition(
      onSuccess,
      onError,
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 }
    );
  };

  const handleConfirmLocation = () => {
    setIsConfirmed(true);
    setShowMap(false);
  };

  const handleChangeLocation = () => {
    setIsConfirmed(false);
    setShowMap(true);
    setUserCoords(null);
    setDeliveryResult(null);
  };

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
              <a
                href={`https://maps.google.com/?q=${userCoords.lat},${userCoords.lon}`}
                target="_blank"
                rel="noreferrer"
                className="block text-[10px] text-blue-500 hover:underline"
              >
                📍 View on Google Maps
              </a>
              <button
                type="button"
                onClick={handleChangeLocation}
                className="text-xs text-[#E23744] font-bold hover:underline w-full text-left"
              >
                Change location
              </button>
            </div>
          )}

          {/* Locate + Map flow (shown when not confirmed yet) */}
          {!isConfirmed && (
            <div className="space-y-3 rounded-xl bg-[#F8F8F8] p-3 border border-[#E8E8E8]">
              {/* Locate button */}
              {(!userCoords || !deliveryResult) && (
                <button
                  type="button"
                  onClick={handleLocateMe}
                  disabled={isLoadingLocation}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#282C3F] py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#3D4152] active:scale-95 disabled:opacity-70 disabled:cursor-not-allowed"
                >
                  {isLoadingLocation ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Locating…
                    </>
                  ) : (
                    <>
                      <MapPin className="h-4 w-4" />
                      Use Current Location
                    </>
                  )}
                </button>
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
                    <p className="text-xs font-bold text-red-700">We don't deliver to your area</p>
                    <p className="text-[11px] text-red-600 mt-0.5">
                      Your location is {deliveryResult.distanceKm} km away — we currently deliver within 35 km. Please choose Self Pickup.
                    </p>
                  </div>
                </div>
              )}

              {/* Distance + Map preview (in range) */}
              {userCoords && deliveryResult && !isTooFar && showMap && (
                <div className="space-y-3">
                  {/* Distance + fee */}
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

                  {/* Cold food warning (12–35 km) */}
                  {isDistanceWarning && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 flex gap-2">
                      <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                      <p className="text-[11px] text-amber-700">
                        <span className="font-bold">Heads up!</span> Your location is {deliveryResult.distanceKm} km away — food may be slightly cooler on arrival. We'll pack it well!
                      </p>
                    </div>
                  )}

                  {/* Map */}
                  <div className="h-32 w-full rounded-lg overflow-hidden border border-[#E0E0E0] z-0">
                    <MapContainer
                      key={mapKey}
                      center={[userCoords.lat, userCoords.lon]}
                      zoom={13}
                      scrollWheelZoom={false}
                      style={{ height: "100%", width: "100%" }}
                      attributionControl={false}
                    >
                      <TileLayer url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png" />
                      <Marker position={[userCoords.lat, userCoords.lon]} icon={createCustomIcon("#3B82F6")} />
                      <Marker position={[BASE_LAT, BASE_LON]} icon={createCustomIcon("#E23744")} />
                    </MapContainer>
                  </div>

                  {/* Action buttons */}
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={handleLocateMe}
                      className="flex-1 rounded-xl border border-[#E0E0E0] py-2.5 text-xs font-bold text-[#686B78] transition hover:border-[#282C3F] hover:text-[#282C3F]"
                    >
                      Re-detect
                    </button>
                    <button
                      type="button"
                      onClick={handleConfirmLocation}
                      className="flex-1 rounded-xl bg-[#E23744] py-2.5 text-xs font-bold text-white shadow transition hover:bg-[#c41e2e] active:scale-95"
                    >
                      ✓ Confirm Location
                    </button>
                  </div>
                </div>
              )}

              {/* Re-detect when too far */}
              {userCoords && deliveryResult && isTooFar && (
                <button
                  type="button"
                  onClick={handleLocateMe}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#E0E0E0] py-2.5 text-xs font-bold text-[#686B78] transition hover:border-[#282C3F]"
                >
                  Try a different location
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
