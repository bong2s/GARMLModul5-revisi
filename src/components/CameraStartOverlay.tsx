import type { CameraStatus } from '@/types';

interface CameraStartOverlayProps {
  status: CameraStatus;
  onStart: () => void;
  onEnter3D: () => void;
}

export function CameraStartOverlay({ status, onStart, onEnter3D }: CameraStartOverlayProps) {
  const isRequesting = status === 'requesting';

  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-zinc-950/90 backdrop-blur-sm">
      <div className="flex flex-col items-center gap-6 px-6 text-center animate-fade-in">
        {/* Camera icon */}
        <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-gold-500/10 ring-1 ring-gold-500/30">
          <svg width="36" height="36" viewBox="0 0 24 24" fill="none">
            <path
              d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"
              stroke="#eab308"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="12" cy="13" r="4" stroke="#eab308" strokeWidth="1.5" />
          </svg>
        </div>

        <div className="flex flex-col gap-2">
          <h1 className="text-xl font-bold text-white">AR GARML — Modul 5</h1>
          <p className="text-sm text-white/60 max-w-xs">
            Sistem Input/Output Komputer. Pilih mode untuk memulai.
          </p>
        </div>

        {/* Primary: Activate Camera */}
        <button
          onClick={onStart}
          disabled={isRequesting}
          className={`flex items-center gap-2 rounded-full px-6 py-3 text-base font-semibold transition-all duration-200 ${
            isRequesting
              ? 'bg-gold-500/50 text-black/50'
              : 'bg-gold-500 text-black hover:bg-gold-400 pulse-gold'
          }`}
        >
          {isRequesting ? (
            <>
              <svg className="animate-spin" width="18" height="18" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" opacity="0.25" />
                <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
              Meminta Izin…
            </>
          ) : (
            'Aktifkan Kamera'
          )}
        </button>

        {/* Secondary: 3D-only mode (no camera needed) */}
        <button
          onClick={onEnter3D}
          disabled={isRequesting}
          className="flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium text-gold-400 ring-1 ring-gold-500/30 hover:bg-gold-500/10 transition-all duration-200"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path d="M12 2L2 7l10 5 10-5-10-5z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/>
            <path d="M2 17l10 5 10-5M2 12l10 5 10-5" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/>
          </svg>
          Lihat Mode 3D
        </button>

        <p className="text-[11px] text-white/30 max-w-xs">
          Mode Kamera memerlukan izin dan HTTPS. Mode 3D dapat diuji tanpa kamera.
        </p>
      </div>
    </div>
  );
}
