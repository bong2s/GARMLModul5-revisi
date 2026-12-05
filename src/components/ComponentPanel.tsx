import { forwardRef } from 'react';
import type { CSSProperties } from 'react';
import type { IOComponent } from '@/types';

interface ComponentPanelProps {
  component: IOComponent;
  isOpen: boolean;
  onClose: () => void;
}

export const ComponentPanel = forwardRef<HTMLElement, ComponentPanelProps>(function ComponentPanel(
  { component, isOpen, onClose },
  ref,
) {
  return (
    <section
      ref={ref}
      className={`info-panel${isOpen ? ' open' : ''}`}
      aria-label="Informasi komponen"
      style={{ ['--panel-accent' as string]: component.color } as CSSProperties}
    >
      <div className="panel-handle" />
      <button
        type="button"
        className="panel-close"
        aria-label="Tutup panel informasi"
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
      >
        &times;
      </button>
      <div className="info-category">KOMPONEN</div>
      <h2 className="info-title">{component.label}</h2>
      <div className="info-body">
        <h3 className="lesson-heading">Fungsi</h3>
        <p>{component.function}</p>
        <h3 className="lesson-heading">Penjelasan</h3>
        <p>{component.description}</p>
      </div>
    </section>
  );
});
