"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

type CameraCaptureProps = {
  onCapture: (file: File) => void;
  onCancel?: () => void;
  className?: string;
};

export function CameraCapture({ onCapture, onCancel, className }: CameraCaptureProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [permissionError, setPermissionError] = useState<string | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [isCaptured, setIsCaptured] = useState(false);

  useEffect(() => {
    let isCancelled = false;
    async function init() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 1024 }, height: { ideal: 1024 } }, audio: false });
        if (isCancelled) return;
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
          setIsReady(true);
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : "Unable to access camera";
        setPermissionError(message);
      }
    }
    init();
    return () => {
      isCancelled = true;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, []);

  const handleCapture = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;

    const size = Math.min(video.videoWidth || 1024, video.videoHeight || 1024) || 1024;
    canvas.width = size;
    canvas.height = size;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // center-crop to square
    const sx = ((video.videoWidth || size) - size) / 2;
    const sy = ((video.videoHeight || size) - size) / 2;
    ctx.drawImage(video, sx, sy, size, size, 0, 0, size, size);

    canvas.toBlob((blob) => {
      if (!blob) return;
      const file = new File([blob], `camera-${Date.now()}.jpg`, { type: "image/jpeg" });
      setIsCaptured(true);
      onCapture(file);
    }, "image/jpeg", 0.95);
  };

  const handleRetake = () => {
    setIsCaptured(false);
  };

  return (
    <div className={className}>
      <div className="relative rounded-2xl border border-white/20 bg-linear-to-br from-white/10 via-white/5 to-transparent backdrop-blur-xl p-4">
        {permissionError ? (
          <div className="text-center py-12">
            <p className="text-red-300 font-medium">{permissionError}</p>
            <p className="text-white/70 mt-2 text-sm">enable camera access in settings — we need it to create your photos.</p>
            {onCancel && (
              <Button onClick={onCancel} className="mt-4 bg-white/10 border-white/20 text-white hover:bg-white/20" variant="outline" size="sm">
                Cancel
              </Button>
            )}
          </div>
        ) : (
          <div className="flex flex-col items-center gap-4">
            <div className="w-full rounded-xl overflow-hidden bg-black/40 aspect-square">
              <video ref={videoRef} playsInline muted className="w-full h-full object-cover" />
              <canvas ref={canvasRef} className="hidden" />
            </div>
            <div className="flex gap-3">
              <Button onClick={handleCapture} disabled={!isReady} className="bg-linear-to-r from-orange-500 to-yellow-500 hover:from-orange-600 hover:to-yellow-600 text-white">
                {isCaptured ? "retake selfie" : "take selfie"}
              </Button>
              {isCaptured && (
                <Button onClick={handleRetake} variant="outline" className="bg-white/10 border-white/20 text-white hover:bg-white/20">
                  retake
                </Button>
              )}
              {onCancel && (
                <Button onClick={onCancel} variant="outline" className="bg-white/10 border-white/20 text-white hover:bg-white/20">
                  Cancel
                </Button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
