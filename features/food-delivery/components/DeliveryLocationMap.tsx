"use client";

import { useEffect, useRef } from "react";
import dynamic from "next/dynamic";

export type DeliveryMapViewport = {
  lat: number;
  lon: number;
  zoom: number;
  revision: number;
};

type DeliveryLocationMapProps = {
  defaultCenter: [number, number];
  defaultZoom: number;
  viewport: DeliveryMapViewport;
  pinPosition: [number, number];
  isConfirmed: boolean;
  onZoomChange: (zoom: number) => void;
  onPinMove: (lat: number, lon: number) => void;
};

const MapContainer = dynamic(
  () => import("react-leaflet").then((module) => module.MapContainer),
  { ssr: false },
);

const TileLayer = dynamic(
  () => import("react-leaflet").then((module) => module.TileLayer),
  { ssr: false },
);

const Marker = dynamic(
  () => import("react-leaflet").then((module) => module.Marker),
  { ssr: false },
);

const MapViewportController = dynamic(
  () =>
    import("react-leaflet").then((module) => {
      const { useMap, useMapEvents } = module;

      return function MapViewportControllerInner({
        viewport,
        onZoomChange,
      }: {
        viewport: DeliveryMapViewport;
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
            map.flyTo([viewport.lat, viewport.lon], viewport.zoom, {
              animate: true,
              duration: 0.55,
            });
          }, 40);

          return () => window.clearTimeout(timer);
        }, [map, viewport]);

        return null;
      };
    }),
  { ssr: false },
);

const DraggableMarker = dynamic(
  () =>
    Promise.all([import("react-leaflet"), import("leaflet")]).then(
      ([module, leaflet]) => {
        const { useMapEvents } = module;

        return function DraggableMarkerInner({
          position,
          onDragEnd,
          interactive,
        }: {
          position: [number, number];
          onDragEnd: (lat: number, lon: number) => void;
          interactive: boolean;
        }) {
          const markerRef = useRef<import("leaflet").Marker | null>(null);
          const icon = leaflet.divIcon({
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

          useMapEvents({
            click(event) {
              if (interactive) {
                onDragEnd(event.latlng.lat, event.latlng.lng);
              }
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
                  const marker = markerRef.current;
                  if (marker) {
                    const { lat, lng } = marker.getLatLng();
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

export function DeliveryLocationMap({
  defaultCenter,
  defaultZoom,
  viewport,
  pinPosition,
  isConfirmed,
  onZoomChange,
  onPinMove,
}: DeliveryLocationMapProps) {
  return (
    <div
      className={`relative z-0 w-full overflow-hidden rounded-xl border border-[#E9E9EB] transition-[height] duration-300 ${isConfirmed ? "h-36" : "h-56"}`}
    >
      <MapContainer
        center={defaultCenter}
        zoom={defaultZoom}
        scrollWheelZoom={false}
        style={{ height: "100%", width: "100%" }}
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        />
        <MapViewportController
          viewport={viewport}
          onZoomChange={onZoomChange}
        />
        <DraggableMarker
          position={pinPosition}
          onDragEnd={onPinMove}
          interactive={!isConfirmed}
        />
      </MapContainer>
    </div>
  );
}
