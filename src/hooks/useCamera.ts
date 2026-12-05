import { useCallback, useEffect, useRef, useState } from 'react';
import type { CameraError, CameraStatus } from '@/types';

interface UseCameraReturn {
  status: CameraStatus;
  error: CameraError | null;
  stream: MediaStream | null;
  startCamera: () => void;
  stopCamera: () => void;
  videoRef: React.RefObject<HTMLVideoElement>;
}

function mapCameraError(err: DOMException | Error): CameraError {
  if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
    return {
      status: 'denied',
      message: 'Izin kamera ditolak. Berikan izin kamera di pengaturan browser untuk menggunakan fitur AR.',
    };
  }
  if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
    return {
      status: 'unavailable',
      message: 'Kamera tidak ditemukan pada perangkat ini.',
    };
  }
  if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
    return {
      status: 'in-use',
      message: 'Kamera sedang digunakan aplikasi lain. Tutup aplikasi tersebut lalu coba lagi.',
    };
  }
  if (err.name === 'OverconstrainedError') {
    return {
      status: 'unavailable',
      message: 'Kamera dengan konfigurasi yang diminta tidak tersedia. Mencoba kamera default.',
    };
  }
  return {
    status: 'error',
    message: `Gagal mengaktifkan kamera: ${err.message || err.name}`,
  };
}

export function useCamera(): UseCameraReturn {
  const [status, setStatus] = useState<CameraStatus>('idle');
  const [error, setError] = useState<CameraError | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setStream(null);
    setStatus('idle');
    setError(null);
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const startCamera = useCallback(async () => {
    if (status === 'requesting') return;

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setStatus('unavailable');
      setError({
        status: 'unavailable',
        message: 'Browser ini tidak mendukung API kamera (MediaDevices). Gunakan browser modern dengan HTTPS.',
      });
      return;
    }

    // Stop any existing stream first
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    setStatus('requesting');
    setError(null);

    const constraints: MediaStreamConstraints = {
      audio: false,
      video: {
        facingMode: { ideal: 'environment' },
        width: { ideal: 1920 },
        height: { ideal: 1080 },
      },
    };

    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = mediaStream;
      setStream(mediaStream);
      setStatus('active');
      setError(null);

      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        videoRef.current.setAttribute('playsinline', 'true');
        videoRef.current.play().catch(() => {
          /* autoplay can fail silently, user interaction handles it */
        });
      }
    } catch (err) {
      // Fallback: try without facingMode constraint
      if ((err as DOMException).name === 'OverconstrainedError') {
        try {
          const fallbackStream = await navigator.mediaDevices.getUserMedia({
            audio: false,
            video: true,
          });
          streamRef.current = fallbackStream;
          setStream(fallbackStream);
          setStatus('active');
          setError(null);

          if (videoRef.current) {
            videoRef.current.srcObject = fallbackStream;
            videoRef.current.setAttribute('playsinline', 'true');
            videoRef.current.play().catch(() => {});
          }
          return;
        } catch (fallbackErr) {
          const camError = mapCameraError(fallbackErr as DOMException);
          setStatus(camError.status);
          setError(camError);
          return;
        }
      }
      const camError = mapCameraError(err as DOMException);
      setStatus(camError.status);
      setError(camError);
    }
  }, [status]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
    };
  }, []);

  // Sync video srcObject when video element mounts
  useEffect(() => {
    if (stream && videoRef.current) {
      videoRef.current.srcObject = stream;
      videoRef.current.play().catch(() => {});
    }
  }, [stream]);

  return { status, error, stream, startCamera, stopCamera, videoRef };
}
