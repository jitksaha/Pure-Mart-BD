"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";

interface PureMartQrCodeProps {
  url?: string;
  size?: number;
  className?: string;
}

export function PureMartQrCode({
  url = "https://puremartbd.com/download",
  size = 120,
  className = "",
}: PureMartQrCodeProps) {
  const [dataUrl, setDataUrl] = useState<string>("");

  useEffect(() => {
    let active = true;

    QRCode.toDataURL(url, {
      errorCorrectionLevel: "M",
      margin: 1,
      width: size * 2,
      color: {
        dark: "#000000",
        light: "#FFFFFF",
      },
    })
      .then((generated) => {
        if (active) setDataUrl(generated);
      })
      .catch(() => {
        // Fallback handled by empty state
      });

    return () => {
      active = false;
    };
  }, [url, size]);

  return (
    <div
      style={{ width: size, height: size }}
      className={`flex shrink-0 items-center justify-center rounded-[10px] border border-[var(--pm-border)] bg-white p-1.5 ${className}`}
    >
      {dataUrl ? (
        <img
          src={dataUrl}
          alt="Scan QR code to download Pure Mart App"
          width={size}
          height={size}
          className="h-full w-full rounded-[4px] object-contain"
        />
      ) : (
        <div className="h-full w-full animate-pulse rounded-[4px] bg-[var(--pm-bg)]" />
      )}
    </div>
  );
}
