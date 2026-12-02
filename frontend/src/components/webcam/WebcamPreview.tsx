import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, RefreshCw, VideoOff } from "lucide-react";
import { Button } from "../ui/Button";
import { Select } from "../ui/Select";

export interface WebcamPreviewProps {
  overlay?: "face" | "iris" | "none";
  onCapture?: (imageBase64: string) => void;
  captureLabel?: string;
  isProcessing?: boolean;
}

export function WebcamPreview({
  overlay = "none",
  onCapture,
  captureLabel = "Capture frame",
  isProcessing = false,
}: WebcamPreviewProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const cameraRequest = useRef(0);

  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>("");
  const [cameraState, setCameraState] = useState<
    "idle" | "requesting" | "active" | "denied" | "unavailable"
  >("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [hasFrame, setHasFrame] = useState(false);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const startCamera = useCallback(
    async (deviceId?: string) => {
      const request = ++cameraRequest.current;
      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia
      ) {
        setCameraState("unavailable");
        setErrorMessage("Camera API is not supported in this browser environment.");
        return;
      }

      stopStream();
      setHasFrame(false);
      setCameraState("requesting");
      setErrorMessage(null);

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: deviceId
            ? { deviceId: { exact: deviceId }, width: { ideal: 1280 }, height: { ideal: 720 } }
            : { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });

        if (request !== cameraRequest.current) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        setCameraState("active");

        if (navigator.mediaDevices.enumerateDevices) {
          const all = await navigator.mediaDevices.enumerateDevices().catch(() => []);
          if (request !== cameraRequest.current) return;
          const cams = all.filter((d) => d.kind === "videoinput");
          setDevices(cams);
          setSelectedDeviceId(stream.getVideoTracks()[0]?.getSettings().deviceId ?? deviceId ?? "");
        }
      } catch (err) {
        if (request !== cameraRequest.current) return;
        stopStream();
        setCameraState("denied");
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Camera permission was denied or no camera device is available.",
        );
      }
    },
    [stopStream],
  );

  useEffect(() => {
    void startCamera();
    return () => {
      cameraRequest.current++;
      stopStream();
    };
  }, [startCamera, stopStream]);

  const handleCapture = () => {
    if (!videoRef.current || !onCapture) return;
    const video = videoRef.current;
    const canvas = document.createElement("canvas");
    if (!hasFrame || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
    onCapture(dataUrl);
  };

  return (
    <div className="space-y-4">
      {devices.length > 1 && (
        <Select
          label="Camera device"
          onChange={(e) => {
            setSelectedDeviceId(e.target.value);
            void startCamera(e.target.value);
          }}
          options={devices.map((d, i) => ({
            value: d.deviceId,
            label: d.label || `Camera ${i + 1}`,
          }))}
          value={selectedDeviceId}
        />
      )}

      <div className="relative aspect-video w-full overflow-hidden rounded-3xl border border-soft-border bg-dark-olive/95">
        <video
          ref={videoRef}
          autoPlay
          className={cameraState === "active" ? "h-full w-full -scale-x-100 object-contain" : "hidden"}
          muted
          onCanPlay={() => setHasFrame(true)}
          onLoadedData={() => setHasFrame(true)}
          playsInline
        />
        {cameraState === "requesting" && (
          <p className="p-6 text-ivory" role="status">Waiting for camera access…</p>
        )}
        {(cameraState === "denied" || cameraState === "unavailable") && (
          <div className="flex h-full flex-col items-center justify-center p-6 text-center text-ivory">
            <VideoOff aria-hidden="true" className="h-10 w-10 text-terracotta" />
            <p className="mt-3 font-heading text-sm font-bold">
              Camera Unavailable
            </p>
            <p className="mt-1 max-w-sm text-xs text-ivory/80">
              {errorMessage ?? "Unable to access webcam."}
            </p>
            <Button
              className="mt-4"
              onClick={() => void startCamera(selectedDeviceId || undefined)}
              size="sm"
              variant="primary"
            >
              <RefreshCw aria-hidden="true" className="h-3.5 w-3.5" />
              Retry Camera
            </Button>
          </div>
        )}

        {/* Face Alignment Overlay */}
        {cameraState === "active" && overlay === "face" && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center"
          >
            <div className="h-56 w-44 rounded-[50%] border-2 border-dashed border-ivory/90 shadow-[0_0_0_9999px_rgba(48,56,42,0.35)]" />
          </div>
        )}

        {/* Iris Positioning Overlay */}
        {cameraState === "active" && overlay === "iris" && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center"
          >
            <div className="h-24 w-24 rounded-full border-2 border-terracotta bg-white/5" />
          </div>
        )}
      </div>

      {onCapture && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button
            disabled={cameraState !== "active" || !hasFrame}
            isLoading={isProcessing}
            onClick={handleCapture}
            type="button"
            variant="primary"
          >
            <Camera aria-hidden="true" className="h-4 w-4" />
            {captureLabel}
          </Button>
          <Button
            onClick={() => void startCamera(selectedDeviceId || undefined)}
            size="sm"
            type="button"
            variant="outline"
          >
            <RefreshCw aria-hidden="true" className="h-3.5 w-3.5" />
            Reset Camera
          </Button>
        </div>
      )}
    </div>
  );
}
