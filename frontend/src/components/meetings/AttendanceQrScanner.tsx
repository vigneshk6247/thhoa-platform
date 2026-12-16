"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, CircleAlert } from "lucide-react";

interface AttendanceQrScannerProps {
  enabled: boolean;
  onScan: (value: string) => void;
}

export function AttendanceQrScanner({
  enabled,
  onScan,
}: AttendanceQrScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    let delivered = false;
    let stopScanner: (() => void) | undefined;

    void (async () => {
      try {
        const { BrowserMultiFormatReader } = await import("@zxing/browser");
        const video = videoRef.current;
        if (!video || !active) return;
        const reader = new BrowserMultiFormatReader();
        const controls = await reader.decodeFromVideoDevice(
          undefined,
          video,
          (result, _error, scannerControls) => {
            if (!active || delivered || !result) return;
            delivered = true;
            scannerControls.stop();
            onScan(result.getText());
          }
        );
        stopScanner = () => controls.stop();
        if (!active) stopScanner();
      } catch (error) {
        if (!active) return;
        setCameraError(
          error instanceof Error
            ? `Camera unavailable: ${error.message}`
            : "Camera unavailable. Check browser camera permissions."
        );
      }
    })();

    return () => {
      active = false;
      stopScanner?.();
    };
  }, [enabled, onScan]);

  if (!enabled) return null;

  return (
    <div className="space-y-3 rounded-2xl border border-[#E5E7EB] bg-[#101E32] p-3 sm:p-4">
      {cameraError ? (
        <div className="flex items-start gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-700">
          <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <p>{cameraError}</p>
        </div>
      ) : (
        <>
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Camera className="h-4 w-4 text-[#D6A94F]" />
            <span>Point the camera at the member ID QR code</span>
          </div>
          <video
            ref={videoRef}
            className="max-h-[55vh] w-full rounded-xl bg-black object-cover"
            muted
            playsInline
          />
          <p className="text-xs text-slate-300">
            Camera access requires HTTPS or localhost. The scanned code is checked against the member record by the API.
          </p>
        </>
      )}
    </div>
  );
}
