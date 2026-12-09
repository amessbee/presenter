import { useMemo } from "react";
import QRCode from "qrcode";

/** Modules of light border that scanners need around the code. */
const QUIET_ZONE = 4;

/**
 * A QR code drawn as crisp vector modules. It is generated synchronously, so it
 * renders offline, prints sharply, and needs no image file.
 */
export function QrCode({ value, label }: { value: string; label: string }) {
  const { size, path } = useMemo(() => {
    const { modules } = QRCode.create(value, { errorCorrectionLevel: "M" });
    let d = "";
    for (let row = 0; row < modules.size; row += 1) {
      for (let col = 0; col < modules.size; col += 1) {
        if (modules.get(row, col)) d += `M${col} ${row}h1v1h-1z`;
      }
    }
    return { size: modules.size, path: d };
  }, [value]);
  const extent = size + QUIET_ZONE * 2;
  return (
    <svg
      className="qr-code"
      viewBox={`${-QUIET_ZONE} ${-QUIET_ZONE} ${extent} ${extent}`}
      role="img"
      aria-label={label}
      shapeRendering="crispEdges"
    >
      <rect
        x={-QUIET_ZONE}
        y={-QUIET_ZONE}
        width={extent}
        height={extent}
        fill="#fff"
      />
      <path d={path} fill="#000" />
    </svg>
  );
}
