import type { MaterialTopic } from '@/types';

interface MaterialPanelProps {
  topic: MaterialTopic;
  isOpen: boolean;
  onClose: () => void;
}

export function MaterialPanel({ topic, isOpen, onClose }: MaterialPanelProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 safe-x safe-bottom pointer-events-auto">
      <div className="mx-auto max-w-lg animate-slide-up">
        <div className="rounded-t-3xl bg-zinc-900 ring-1 ring-white/10 overflow-hidden max-h-[70vh] overflow-y-auto">
          <div className="flex justify-center pt-3 pb-1">
            <div className="h-1 w-10 rounded-full bg-white/20" />
          </div>

          <div className="px-5 pb-5 pt-2">
            <div className="flex items-start justify-between gap-3 mb-3">
              <div className="flex items-center gap-2.5">
                <div
                  className="h-3 w-3 rounded-full flex-shrink-0"
                  style={{ backgroundColor: topic.color }}
                />
                <h2 className="text-lg font-bold text-white">{topic.title}</h2>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onClose();
                }}
                className="flex-shrink-0 flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white/70 hover:bg-white/20 hover:text-white transition-colors"
                aria-label="Tutup panel"
              >
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <path d="M1 1L13 13M13 1L1 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </button>
            </div>

            <div className="rounded-xl bg-black/40 px-4 py-3">
              <p className="text-sm leading-relaxed text-white/75">{topic.content}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
