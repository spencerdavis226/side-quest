import { useMemo } from "react";
import { encodeQr } from "../app/qr";

/** Crisp, offline SVG QR code with a 4-module quiet zone for instant iPhone /
 * iPad camera scanning. */
export function QrCode({
  value,
  label = "QR code to share this House Rules pack",
}: {
  value: string;
  label?: string;
}) {
  const qr = useMemo(() => encodeQr(value), [value]);
  const path = useMemo(() => {
    if (!qr) return "";
    const parts: string[] = [];
    for (let r = 0; r < qr.size; r++) {
      for (let c = 0; c < qr.size; c++) {
        if (qr.modules[r * qr.size + c]) {
          parts.push(`M${c + 4},${r + 4}h1v1h-1z`);
        }
      }
    }
    return parts.join("");
  }, [qr]);

  if (!qr) {
    return (
      <p className="house-qr-fallback">
        Deck is too big for a single QR code — share the link below instead.
      </p>
    );
  }
  const box = qr.size + 8;
  return (
    <svg
      className="house-qr"
      viewBox={`0 0 ${box} ${box}`}
      role="img"
      aria-label={label}
      shapeRendering="crispEdges"
    >
      <rect width={box} height={box} rx="2" fill="#fbf3df" />
      <path d={path} fill="#1d1209" />
    </svg>
  );
}
