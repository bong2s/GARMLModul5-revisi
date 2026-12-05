import type { CameraError } from '@/types';

interface CameraErrorViewProps {
  error: CameraError;
  onRetry: () => void;
}

export function CameraErrorView({ error, onRetry }: CameraErrorViewProps) {
  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-zinc-950/80 backdrop-blur-sm">
      <div className="flex flex-col items-center gap-5 px-6 text-center animate-fade-in max-w-sm">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-red-500/10 ring-1 ring-red-500/30">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
            <path
              d="M12 9v4M12 17h.01M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"
              stroke="#ef4444"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        <h2 className="text-lg font-bold text-white">Kamera Tidak Tersedia</h2>
        <p className="text-sm leading-relaxed text-white/60">{error.message}</p>

        <button
          onClick={onRetry}
          className="flex items-center gap-2 rounded-full bg-gold-500 px-5 py-2.5 text-sm font-semibold text-black hover:bg-gold-400 transition-all duration-200"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path
              d="M23 4v6h-6M1 20v-6h6"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M20.49 9A9 9 0 0 0 5.64 5.64L1 10m22 4l-4.64 4.36A9 9 0 0 1 3.51 15"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          Coba Lagi
        </button>
      </div>
    </div>
  );
}
