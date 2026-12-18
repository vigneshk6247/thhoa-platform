
"use client";

import { useEffect, useRef, useState } from "react";
import { BrowserQRCodeReader } from "@zxing/browser";
import { Camera, CircleAlert, LoaderCircle } from "lucide-react";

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
  const [scanning, setScanning] = useState(true);

  useEffect(() => {
    if (!enabled) return;

    let active = true;
    let delivered = false;
    let stopScanner: (() => void) | undefined;

    setCameraError(null);
    setScanning(true);

    const startScanner = async () => {
      try {
        const reader = new BrowserQRCodeReader();

        // Find the rear camera when available.
        const devices = await BrowserQRCodeReader.listVideoInputDevices();

        if (!active) return;

        if (!devices.length) {
          throw new Error("No camera was found on this device.");
        }

        const selectedCamera =
          devices.find((device) =>
            /back|rear|environment/i.test(device.label)
          ) ?? devices[0];

        const video = videoRef.current;

        if (!video || !active) return;

        console.info("[Attendance QR] Camera:", selectedCamera.label);

        const controls = await reader.decodeFromVideoDevice(
          selectedCamera.deviceId,
          video,
          (result, error, scannerControls) => {
            if (!active || delivered) return;

            if (result) {
              const qrValue = result.getText();

              console.info("[Attendance QR] Detected:", qrValue);

              if (!qrValue.trim()) return;

              delivered = true;
              setScanning(false);

              scannerControls.stop();
              onScan(qrValue);
              return;
            }

            // ZXing reports NotFound errors normally while searching
            // for a QR code. Do not treat every frame as a failure.
            if (error && error.name !== "NotFoundException") {
              console.debug("[Attendance QR] Scan:", error.message);
            }
          }
        );

        stopScanner = () => controls.stop();

        if (!active) {
          stopScanner();
        }
      } catch (error) {
        if (!active) return;

        console.error("[Attendance QR] Camera initialization failed:", error);

        setCameraError(
          error instanceof Error
            ? error.message
            : "Unable to initialize the QR scanner."
        );
      }
    };

    void startScanner();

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
          <div className="flex items-center justify-between gap-2 text-sm font-semibold text-white">
            <div className="flex items-center gap-2">
              <Camera className="h-4 w-4 text-[#D6A94F]" />
              <span>Point the camera at the member ID QR code</span>
            </div>

            {scanning && (
              <span className="flex items-center gap-1.5 text-xs text-[#D6A94F]">
                <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                Scanning...
              </span>
            )}
          </div>

          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            className="aspect-video max-h-[55vh] w-full rounded-xl bg-black object-contain"
          />

          <p className="text-xs text-slate-300">
            Keep the entire QR code visible, in focus, and well-lit.
            Camera access requires HTTPS or localhost.
          </p>
        </>
      )}
    </div>
  );
}
