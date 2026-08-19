"use client";

import { useEffect, useState } from "react";
import { getDrivingDistance, DeliveryResult, BASE_LAT, BASE_LON } from "@/lib/food/delivery-calc";
import { Store, MapPin, Loader2 } from "lucide-react";
import dynamic from "next/dynamic";

// Dynamically import Leaflet components so it doesn't break SSR (Leaflet requires `window`)
const MapContainer = dynamic(() => import("react-leaflet").then((mod) => mod.MapContainer), { ssr: false });
const TileLayer = dynamic(() => import("react-leaflet").then((mod) => mod.TileLayer), { ssr: false });
const Marker = dynamic(() => import("react-leaflet").then((mod) => mod.Marker), { ssr: false });

// Function to create custom map icons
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
}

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

  // Increment mapKey every time the sheet opens so Leaflet gets a fresh DOM element
  useEffect(() => {
    if (isOpen) {
      setMapKey((k) => k + 1);
    }
  }, [isOpen]);

  // Notify parent of state changes
  useEffect(() => {
    onSelectionChange({
      mode,
      fee: mode === "pickup" ? 0 : (deliveryResult?.feeRs ?? 0),
      distanceKm: mode === "pickup" ? null : (deliveryResult?.distanceKm ?? null),
      coordinates: mode === "pickup" ? null : userCoords,
    });
  }, [mode, deliveryResult?.feeRs, deliveryResult?.distanceKm, userCoords?.lat, userCoords?.lon, onSelectionChange]);

  const handleLocateMe = () => {
    setIsLoadingLocation(true);
    setLocationError(null);

    if (!navigator.geolocation) {
      setLocationError("Geolocation is not supported by your browser");
      setIsLoadingLocation(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        setUserCoords({ lat: latitude, lon: longitude });

        const result = await getDrivingDistance(latitude, longitude);
        if (result) {
          setDeliveryResult(result);
        } else {
          setLocationError("Could not calculate route. Are you too far away?");
        }
        setIsLoadingLocation(false);
      },
      (error) => {
        console.error(error);
        setLocationError("Unable to retrieve your location. Please allow location access.");
        setIsLoadingLocation(false);
      },
      { enableHighAccuracy: true }
    );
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
          className={`relative flex flex-col items-center justify-center rounded-xl border-2 py-3 px-2 text-center transition ${mode === "pickup"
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
          className={`relative flex flex-col items-center justify-center rounded-xl border-2 py-3 px-2 text-center transition ${mode === "delivery"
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
        <div className="mt-4 space-y-3 rounded-xl bg-[#F8F8F8] p-3 border border-[#E8E8E8]">
          <p className="text-xs font-semibold text-[#282C3F]">We deliver from MVSR Engineering College.</p>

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
                  Locating...
                </>
              ) : (
                <>
                  <MapPin className="h-4 w-4" />
                  Use Current Location
                </>
              )}
            </button>
          )}

          {locationError && (
            <p className="text-xs text-[#E23744] font-medium p-2 bg-[#FFF0F1] rounded-lg">
              {locationError}
            </p>
          )}

          {userCoords && deliveryResult && (
            <div className="space-y-3">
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

              {/* Map Preview */}
              <div className="h-32 w-full rounded-lg overflow-hidden border border-[#E0E0E0] z-0">
                <MapContainer
                  key={mapKey}
                  center={[userCoords.lat, userCoords.lon]}
                  zoom={13}
                  scrollWheelZoom={false}
                  style={{ height: "100%", width: "100%" }}
                  attributionControl={false}
                >
                  <TileLayer
                    url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
                  />
                  {/* User Marker (Blue) */}
                  <Marker position={[userCoords.lat, userCoords.lon]} icon={createCustomIcon("#3B82F6")} />
                  {/* Kitchen Marker (Red) */}
                  <Marker position={[BASE_LAT, BASE_LON]} icon={createCustomIcon("#E23744")} />
                </MapContainer>
              </div>
              <button
                type="button"
                onClick={handleLocateMe}
                className="text-xs text-[#E23744] font-bold hover:underline w-full text-center"
              >
                Update Location
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
