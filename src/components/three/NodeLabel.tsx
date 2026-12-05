import { Html } from '@react-three/drei';
import { useContext, useMemo } from 'react';
import { LabelFactorContext } from './arContext';
import * as THREE from 'three';
import type { IOComponent } from '@/types';

export interface ModelBounds {
  center: [number, number, number];
  size: [number, number, number];
}

interface NodeLabelProps {
  component: IOComponent;
  modelBounds?: ModelBounds;
  isSelected?: boolean;
  isDimmed?: boolean;
  onSelect?: (id: string) => void;
}

const LABEL_GAP = 0.16;
const LABEL_CONNECTOR_GAP = 0.06;

function getLabelGeometry(component: IOComponent, modelBounds?: ModelBounds) {
  const [ox, oy, oz] = component.labelOffset ?? [0.78, 0, 0];
  const direction = new THREE.Vector3(ox, oy, oz);

  if (direction.lengthSq() === 0) {
    direction.set(1, 0, 0);
  }
  direction.normalize();

  if (!modelBounds) {
    const position = direction.clone().multiplyScalar(0.86);
    const connectorEnd = position.clone().addScaledVector(direction, -LABEL_CONNECTOR_GAP);
    return { position, connectorEnd };
  }

  const center = new THREE.Vector3(...modelBounds.center);
  const halfSize = new THREE.Vector3(...modelBounds.size).multiplyScalar(0.5);
  const surfaceDistance = Math.abs(direction.x) * halfSize.x
    + Math.abs(direction.y) * halfSize.y
    + Math.abs(direction.z) * halfSize.z;
  const position = center.clone().addScaledVector(direction, surfaceDistance + LABEL_GAP);
  const connectorEnd = position.clone().addScaledVector(direction, -LABEL_CONNECTOR_GAP);
  const surface = center.clone().addScaledVector(direction, surfaceDistance);

  return { position, connectorEnd, surface };
}

export function NodeLabel({ component, modelBounds, isSelected, isDimmed, onSelect }: NodeLabelProps) {
  const labelFactor = useContext(LabelFactorContext);
  const { position, connectorEnd, surface } = useMemo(
    () => getLabelGeometry(component, modelBounds),
    [component, modelBounds],
  );

  const lineObj = useMemo(() => {
    const start = surface ?? new THREE.Vector3(0, 0, 0);
    const geometry = new THREE.BufferGeometry().setFromPoints([start, connectorEnd]);
    const material = new THREE.LineDashedMaterial({
      color: new THREE.Color(component.color),
      transparent: true,
      opacity: isDimmed ? 0.2 : 0.5,
      dashSize: 0.08,
      gapSize: 0.06,
      depthTest: false,
    });
    const line = new THREE.Line(geometry, material);
    line.computeLineDistances();
    line.renderOrder = 2;
    return line;
  }, [component.color, connectorEnd, isDimmed, surface]);

  const dotPosition = surface ?? new THREE.Vector3(0, 0, 0);

  return (
    <group>
      <primitive object={lineObj} />

      <Html position={dotPosition} center zIndexRange={[9, 0]} style={{ pointerEvents: 'none' }}>
        <div
          aria-hidden="true"
          style={{
            width: '12px',
            height: '12px',
            borderRadius: '50%',
            background: component.color,
            border: `2px solid ${component.color}`,
            boxShadow: isSelected
              ? '0 0 0 3px rgba(255,255,255,0.55), 0 2px 6px rgba(0,0,0,0.4)'
              : '0 0 0 3px rgba(255,255,255,0.12), 0 2px 6px rgba(0,0,0,0.4)',
            opacity: isDimmed ? 0.35 : 1,
          }}
        />
      </Html>

      <Html
        position={position}
        center
        distanceFactor={labelFactor}
        zIndexRange={[10, 0]}
        style={{
          pointerEvents: onSelect ? 'auto' : 'none',
          userSelect: 'none',
          cursor: onSelect ? 'pointer' : 'default',
          opacity: isDimmed ? 0.4 : 1,
          transition: 'opacity 0.25s',
          whiteSpace: 'nowrap',
        }}
      >
        <div
          onClick={(e) => {
            if (onSelect) {
              e.stopPropagation();
              onSelect(component.id);
            }
          }}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            minWidth: '64px',
            height: '26px',
            padding: '0 10px',
            borderRadius: '5px',
            background: component.color,
            color: '#fff',
            fontFamily: 'Inter, Arial, Helvetica, sans-serif',
            fontSize: 'clamp(9px, 1.15vw, 13px)',
            fontWeight: 700,
            letterSpacing: '0.02em',
            whiteSpace: 'nowrap',
            textShadow: '0 1px 2px rgba(0,0,0,0.5)',
            boxShadow: isSelected
              ? '0 0 0 2px rgba(255,255,255,0.7), 0 2px 8px rgba(0,0,0,0.35)'
              : '0 2px 8px rgba(0,0,0,0.35)',
          }}
        >
          {component.label}
        </div>
      </Html>
    </group>
  );
}
