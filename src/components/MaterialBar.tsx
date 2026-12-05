import { useEffect, useRef } from 'react';
import { materialTopics } from '@/data/modelRegistry';

interface MaterialBarProps {
  activeTopicId: string | null;
  onTopicSelect: (id: string) => void;
}

export function MaterialBar({ activeTopicId, onTopicSelect }: MaterialBarProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!activeTopicId || !scrollRef.current) return;
    const el = scrollRef.current.querySelector(`[data-topic-id="${activeTopicId}"]`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [activeTopicId]);

  return (
    <div className="safe-x safe-bottom px-2 pb-2 pt-1">
      <div
        ref={scrollRef}
        className="no-scrollbar flex gap-2 overflow-x-auto px-1 pb-1 snap-x"
      >
        {materialTopics.map((topic) => {
          const isActive = topic.id === activeTopicId;
          return (
            <button
              key={topic.id}
              data-topic-id={topic.id}
              onClick={() => onTopicSelect(topic.id)}
              className="flex-shrink-0 snap-center rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-all duration-200 ring-1"
              style={{
                backgroundColor: isActive ? topic.color : `${topic.color}30`,
                color: isActive ? '#ffffff' : topic.color,
                borderColor: isActive ? topic.color : `${topic.color}40`,
                boxShadow: isActive ? `0 4px 12px ${topic.color}40` : 'none',
                minWidth: 'auto',
              }}
            >
              {topic.title}
            </button>
          );
        })}
      </div>
    </div>
  );
}
