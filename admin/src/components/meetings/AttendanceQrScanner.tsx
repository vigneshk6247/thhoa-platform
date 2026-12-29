
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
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
  const trackRef = useRef<MediaStreamTrack | null>(null);
  const pinchDistanceRef = useRef<number | null>(null);
  const pinchZoomRef = useRef(1);
  const zoomRangeRef = useRef({ min: 1, max: 3, step: 0.1 });
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [scanning, setScanning] = useState(true);
  const [zoom, setZoom] = useState(1);
  const [nativeZoomSupported, setNativeZoomSupported] = useState(false);

  const applyZoom = useCallback(async (nextZoom: number) => {
    const { min, max, step } = zoomRangeRef.current;
    const stepped = Math.min(
      max,
      Math.max(min, Math.round(nextZoom / step) * step)
    );
    const track = trackRef.current;

    if (nativeZoomSupported && track) {
      try {
        await track.applyConstraints({
          advanced: [{ zoom: stepped } as MediaTrackConstraintSet],
        });
      } catch (error) {
        console.debug("[Attendance QR] Native zoom unavailable:", error);
        setNativeZoomSupported(false);
      }
    }

    pinchZoomRef.current = stepped;
    setZoom(stepped);
  }, [nativeZoomSupported]);

  useEffect(() => {
    if (!enabled) return;

    let active = true;
    let delivered = false;
    let stopScanner: (() => void) | undefined;
    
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

        const stream = video.srcObject;
        if (stream instanceof MediaStream) {
          const track = stream.getVideoTracks()[0] ?? null;
          trackRef.current = track;
          if (track) {
            const capabilities = track.getCapabilities?.() as
              | (MediaTrackCapabilities & {
                  zoom?: number | { min: number; max: number; step?: number };
                })
              | undefined;
            const zoomCapability = capabilities?.zoom;
            if (typeof zoomCapability === "object") {
              zoomRangeRef.current = {
                min: zoomCapability.min,
                max: zoomCapability.max,
                step: zoomCapability.step ?? 0.1,
              };
              setNativeZoomSupported(true);
              pinchZoomRef.current = zoomCapability.min;
              setZoom(zoomCapability.min);
            } else if (typeof zoomCapability === "number") {
              zoomRangeRef.current = {
                min: 1,
                max: zoomCapability,
                step: 0.1,
              };
              setNativeZoomSupported(true);
              pinchZoomRef.current = 1;
              setZoom(1);
            }
          }
        }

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
      trackRef.current = null;
      pinchDistanceRef.current = null;
    };
  }, [enabled, onScan]);

  const handleTouchStart = (event: React.TouchEvent<HTMLDivElement>) => {
    if (event.touches.length === 2) {
      const [first, second] = [event.touches[0], event.touches[1]];
      pinchDistanceRef.current = Math.hypot(
        second.clientX - first.clientX,
        second.clientY - first.clientY
      );
      pinchZoomRef.current = zoom;
    }
  };

  const handleTouchMove = (event: React.TouchEvent<HTMLDivElement>) => {
    if (event.touches.length !== 2 || pinchDistanceRef.current === null) return;
    event.preventDefault();
    const [first, second] = [event.touches[0], event.touches[1]];
    const distance = Math.hypot(
      second.clientX - first.clientX,
      second.clientY - first.clientY
    );
    const ratio = distance / pinchDistanceRef.current;
    void applyZoom(pinchZoomRef.current * ratio);
  };

  const handleTouchEnd = () => {
    pinchDistanceRef.current = null;
  };

  if (!enabled) return null;

  return (
    <div className="space-y-4 rounded-3xl border border-[#E5E7EB] bg-[#101E32] p-4 sm:space-y-5 sm:p-5 md:p-6">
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

          <div
            className="relative h-[360px] w-full max-w-full overflow-hidden rounded-2xl bg-black sm:h-[400px] md:h-[440px]"
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onTouchCancel={handleTouchEnd}
            style={{ touchAction: "none" }}
          >
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              className="h-full w-full object-contain"
              style={
                nativeZoomSupported
                  ? undefined
                  : { transform: `scale(${zoom})`, transition: "transform 80ms linear" }
              }
            />

            <div className="absolute bottom-3 right-3 flex items-center gap-1 rounded-full border border-white/20 bg-black/75 p-1 shadow-lg">
              <button
                type="button"
                onClick={() => void applyZoom(zoom - zoomRangeRef.current.step)}
                disabled={zoom <= zoomRangeRef.current.min}
                className="grid h-9 w-9 place-items-center rounded-full text-xl font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Zoom out"
              >
                −
              </button>
              <span className="min-w-12 text-center text-xs font-semibold text-white">
                {zoom.toFixed(1)}×
              </span>
              <button
                type="button"
                onClick={() => void applyZoom(zoom + zoomRangeRef.current.step)}
                disabled={zoom >= zoomRangeRef.current.max}
                className="grid h-9 w-9 place-items-center rounded-full text-xl font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Zoom in"
              >
                +
              </button>
            </div>
          </div>

          <p className="text-xs text-slate-300">
            Keep the entire QR code visible, in focus, and well-lit.
            Camera access requires HTTPS or localhost.
          </p>
        </>
      )}
    </div>
  );
}
