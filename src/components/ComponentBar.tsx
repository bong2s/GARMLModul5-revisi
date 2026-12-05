import { ioComponents } from '@/data/modelRegistry';

interface ComponentBarProps {
  selectedId: string | null;
  onSelect: (id: string) => void;
  activeFilter: string | null;
  onFilterChange: (id: string | null) => void;
  onResetView: () => void;
  onStartAR: () => void;
  arActive: boolean;
  badge: string;
}

export function ComponentBar({ onSelect, activeFilter, onFilterChange, onResetView, onStartAR, arActive, badge }: ComponentBarProps) {
  return (
    <>
      <div className="filter-bar" id="comp-nav">
        <button
          type="button"
          data-comp="all"
          className={`filter-btn${activeFilter === null ? ' active' : ''}`}
          onClick={() => onFilterChange(null)}
        >
          <span>SEMUA</span>
          <small>{ioComponents.length}</small>
        </button>
        {ioComponents.map((comp) => (
          <button
            key={comp.id}
            type="button"
            data-comp={comp.id}
            data-comp-id={comp.id}
            className={`filter-btn${activeFilter === comp.id ? ' active' : ''}`}
            style={{ ['--pill-color' as string]: comp.color }}
            onClick={() => onSelect(comp.id)}
          >
            <span>{comp.label}</span>
            <small>1</small>
          </button>
        ))}
      </div>
      <div className="top-actions">
        <button type="button" className="reset-btn" onClick={onResetView}>
          Reset View
        </button>
        {!arActive && (
          <button type="button" className="ar-btn" id="btn-start-ar" onClick={onStartAR}>
            Mulai AR
          </button>
        )}
      </div>
      <div className="mode-badge">{badge}</div>
    </>
  );
}
