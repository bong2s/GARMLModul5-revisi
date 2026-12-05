import type { RefObject } from 'react';

interface CameraBackgroundProps {
  videoRef: RefObject<HTMLVideoElement>;
}

/**
 * Renders the live camera video as a full-screen background.
 * The video element is mirrored-less (shows real camera output).
 */
export function CameraBackground({ videoRef }: CameraBackgroundProps) {
  return (
    <video
      ref={videoRef}
      autoPlay
      playsInline
      muted
      className="ar-camera-bg"
      style={{
        // Use cover to fill viewport on both portrait and landscape
        transform: 'scaleX(1)', // No mirror flip on rear camera
      }}
    />
  );
}
