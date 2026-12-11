"use client";
import dynamic from "next/dynamic";
import type { MapPinPickerProps } from "./MapPinPicker";

// Leaflet touches `window` at import time, so the picker is loaded only in the browser.
const Picker = dynamic(() => import("./MapPinPicker"), {
  ssr: false,
  loading: () => <div className="grid h-full w-full place-items-center bg-paper text-xs text-muted">Loading map…</div>,
});

export default function MapPin(props: MapPinPickerProps) {
  return (
    <div className="h-72 w-full overflow-hidden rounded-md border border-line bg-paper sm:h-80">
      <Picker {...props} />
    </div>
  );
}
