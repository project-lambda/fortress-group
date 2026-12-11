"use client";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useMemo } from "react";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";


export interface MapPinPickerProps {
  lat: number;
  lng: number;
  geo: "exact" | "approx";
  onChange: (lat: number, lng: number) => void;
  disabled?: boolean;
}

const round6 = (n: number) => Math.round(n * 1e6) / 1e6;

function pinIcon(geo: "exact" | "approx") {
  const ring = geo === "approx" ? "box-shadow:0 0 0 14px rgba(21,122,97,.18);" : "";
  return L.divIcon({
    className: "",
    iconSize: [18, 18],
    iconAnchor: [9, 9],
    html: `<div style="width:18px;height:18px;border-radius:50%;background:#157a61;border:3px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.4);${ring}"></div>`,
  });
}

/** Click to move the pin; keep the pin in view when the coordinates are typed. */
function Sync({ lat, lng, onChange, disabled }: MapPinPickerProps) {
  const map = useMapEvents({
    click: (e) => {
      if (!disabled) onChange(round6(e.latlng.lat), round6(e.latlng.lng));
    },
  });
  useEffect(() => {
    if (!map.getBounds().contains([lat, lng])) map.panTo([lat, lng]);
  }, [map, lat, lng]);
  return null;
}

function Resize() {
  const map = useMap();
  useEffect(() => {
    const t = window.setTimeout(() => map.invalidateSize(), 50);
    return () => window.clearTimeout(t);
  }, [map]);
  return null;
}

/** Leaflet pin picker (loaded client-only by MapPin.tsx). Drag the marker or click the map. */
export default function MapPinPicker(props: MapPinPickerProps) {
  const { lat, lng, geo, onChange, disabled } = props;
  const icon = useMemo(() => pinIcon(geo), [geo]);
  return (
    <MapContainer center={[lat, lng]} zoom={14} minZoom={8} maxZoom={18} scrollWheelZoom className="h-full w-full">
      <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <Resize />
      <Sync {...props} />
      <Marker
        position={[lat, lng]}
        icon={icon}
        draggable={!disabled}
        eventHandlers={{
          dragend: (e) => {
            const p = (e.target as L.Marker).getLatLng();
            onChange(round6(p.lat), round6(p.lng));
          },
        }}
      />
    </MapContainer>
  );
}
