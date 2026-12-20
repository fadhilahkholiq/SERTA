import { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { CameraIcon } from '../ui/Icons';

interface QrCameraScannerProps {
  onQrDetected: (rawText: string) => void;
}

export function QrCameraScanner({ onQrDetected }: QrCameraScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  const [isActive, setIsActive] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const stopCamera = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    setIsActive(false);
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const startCamera = async () => {
    setError(null);
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      setError('Browser Anda tidak mendukung akses kamera untuk memindai QR.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
      streamRef.current = stream;
      setIsActive(true);

      const video = videoRef.current;
      if (video) {
        video.srcObject = stream;
        await video.play();

        const scanLoop = () => {
          const v = videoRef.current;
          const canvas = canvasRef.current;
          if (!v || !canvas || !streamRef.current) return;

          if (v.readyState >= 2 && v.videoWidth > 0 && v.videoHeight > 0) {
            canvas.width = v.videoWidth;
            canvas.height = v.videoHeight;
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            if (ctx) {
              ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
              const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
              const code = jsQR(imageData.data, imageData.width, imageData.height, {
                inversionAttempts: 'dontInvert',
              });
              if (code && code.data) {
                stopCamera();
                onQrDetected(code.data);
                return;
              }
            }
          }
          rafRef.current = requestAnimationFrame(scanLoop);
        };

        rafRef.current = requestAnimationFrame(scanLoop);
      }
    } catch {
      stopCamera();
      setError(
        'Akses kamera ditolak atau kamera tidak ditemukan. Izinkan akses kamera atau gunakan tab Verifikasi Offline.'
      );
    }
  };

  return (
    <div className="space-y-lg">
      <p className="text-body-sm text-body-mid">
        Arahkan kamera ke kode QR pada sertifikat untuk memverifikasi keasliannya secara
        lokal tanpa mengirim gambar ke server.
      </p>

      {/* Camera Viewport with Primary Corner Brackets */}
      <div className="relative aspect-[4/3] w-full rounded-md border border-hairline bg-surface-subtle overflow-hidden flex items-center justify-center">
        <video
          ref={videoRef}
          muted
          playsInline
          className={`w-full h-full object-cover ${isActive ? 'block' : 'hidden'}`}
        />
        <canvas ref={canvasRef} className="hidden" />

        {!isActive && (
          <div className="text-center p-xl space-y-md flex flex-col items-center">
            <div className="w-10 h-10 rounded-sm bg-canvas border border-hairline flex items-center justify-center text-ink">
              <CameraIcon className="w-5 h-5" />
            </div>
            <p className="text-body-sm text-body-mid">
              Kamera belum diaktifkan.
            </p>
            <button
              type="button"
              onClick={startCamera}
              className="h-[40px] inline-flex items-center justify-center gap-xs whitespace-nowrap rounded-sm bg-primary text-on-primary hover:bg-ink-strong px-xl text-body-sm-strong transition-colors"
            >
              <CameraIcon className="w-4 h-4" />
              <span>Aktifkan Kamera Pemindai</span>
            </button>
          </div>
        )}

        {/* Corner target brackets in --color-primary */}
        <div className="pointer-events-none absolute inset-6">
          <span className="absolute top-0 left-0 w-6 h-6 border-t-2 border-l-2 border-primary" />
          <span className="absolute top-0 right-0 w-6 h-6 border-t-2 border-r-2 border-primary" />
          <span className="absolute bottom-0 left-0 w-6 h-6 border-b-2 border-l-2 border-primary" />
          <span className="absolute bottom-0 right-0 w-6 h-6 border-b-2 border-r-2 border-primary" />
        </div>
      </div>

      {isActive && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={stopCamera}
            className="rounded-sm border border-hairline bg-canvas px-lg py-sm text-body-sm-strong text-ink hover:bg-surface-subtle hover:border-ink transition-colors"
          >
            Matikan Kamera
          </button>
        </div>
      )}

      {error && (
        <div className="rounded-sm border border-accent-red bg-surface-subtle p-md text-body-sm text-accent-red">
          {error}
        </div>
      )}
    </div>
  );
}
