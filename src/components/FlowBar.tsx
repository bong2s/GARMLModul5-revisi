import { forwardRef } from 'react';
import { ioComponents } from '@/data/modelRegistry';

const FLOW_ORDER = ['input-device', 'io-module', 'cpu', 'memory', 'output-device'];

interface FlowBarProps {
  selectedId: string | null;
  onSelect: (id: string) => void;
}

export const FlowBar = forwardRef<HTMLElement, FlowBarProps>(function FlowBar({ selectedId, onSelect }, ref) {
  const flowItems = FLOW_ORDER.map((id) => ioComponents.find((c) => c.id === id)).filter(
    (c): c is NonNullable<typeof c> => c !== undefined,
  );

  return (
    <section ref={ref} className="component-flow" aria-label="Alur urutan komponen">
      <h2>ALUR URUTAN KOMPONEN</h2>
      <div className="component-flow-list">
        {flowItems.map((comp, i) => (
          <button
            key={comp.id}
            type="button"
            className={`component-flow-item${comp.id === selectedId ? ' active' : ''}`}
            onClick={() => onSelect(comp.id)}
          >
            <span className="component-flow-number">{i + 1}</span>
            <span>{comp.label}</span>
          </button>
        ))}
      </div>
    </section>
  );
});
