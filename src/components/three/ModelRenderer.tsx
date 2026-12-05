import { Component, ErrorInfo, ReactNode, Suspense, useMemo, useRef, useEffect, useState } from 'react';
import { useGLTF, Html } from '@react-three/drei';
import type { ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import type { IOComponent, ComponentTransformOverride } from '@/types';
import { EmptyModel } from './EmptyModel';
import { NodeLabel, type ModelBounds } from './NodeLabel';

interface ModelRendererProps {
  component: IOComponent;
  isAvailable: boolean;
  isSelected: boolean;
  isDimmed: boolean;
  resetSignal: number;
  onSelect: (id: string) => void;
  override: ComponentTransformOverride;
  dynamicPosition: [number, number, number];
}

const TARGET_SIZE = 1.2;

export function ModelRenderer({
  component,
  isAvailable,
  isSelected,
  isDimmed,
  resetSignal,
  onSelect,
  override,
  dynamicPosition,
}: ModelRendererProps) {
  const groupRef = useRef<THREE.Group>(null);

  useEffect(() => {
    if (groupRef.current) {
      groupRef.current.position.set(...dynamicPosition);
      groupRef.current.rotation.set(...override.rotation);
    }
  }, [dynamicPosition, override, resetSignal]);

  const handleSelect = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onSelect(component.id);
  };

  if (!isAvailable) {
    return (
      <group ref={groupRef} position={dynamicPosition} onClick={handleSelect}>
        <EmptyModel />
        <NodeLabel component={component} isSelected={isSelected} isDimmed={isDimmed} onSelect={onSelect} />
      </group>
    );
  }

  return (
    <ModelErrorBoundary
      component={component}
      fallback={(errMsg) => (
        <group ref={groupRef} position={dynamicPosition} onClick={handleSelect}>
          <ErrorIndicator component={component} message={errMsg} />
          <NodeLabel component={component} isSelected={isSelected} isDimmed={isDimmed} onSelect={onSelect} />
        </group>
      )}
    >
      <Suspense
        fallback={
          <group position={dynamicPosition} onClick={handleSelect}>
            <LoadingIndicator component={component} />
            <NodeLabel component={component} isSelected={isSelected} isDimmed={isDimmed} onSelect={onSelect} />
          </group>
        }
      >
        <GLBModel
          component={component}
          groupRef={groupRef}
          resetSignal={resetSignal}
          isSelected={isSelected}
          isDimmed={isDimmed}
          onSelect={onSelect}
          handleSelect={handleSelect}
          override={override}
          dynamicPosition={dynamicPosition}
        />
      </Suspense>
    </ModelErrorBoundary>
  );
}

function LoadingIndicator({ component }: { component: IOComponent }) {
  return (
    <Html position={[0, 0, 0]} center distanceFactor={6} zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
      <div
        style={{
          background: 'rgba(0, 0, 0, 0.7)',
          borderRadius: '6px',
          padding: '4px 10px',
          fontSize: '10px',
          fontWeight: 600,
          color: '#eab308',
          whiteSpace: 'nowrap',
          fontFamily: 'system-ui, sans-serif',
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
        }}
      >
        <svg className="animate-spin" width="12" height="12" viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" opacity="0.25" />
          <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
        Memuat {component.label}...
      </div>
    </Html>
  );
}

function ErrorIndicator({ component, message }: { component: IOComponent; message: string }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <Html position={[0, 0, 0]} center distanceFactor={6} zIndexRange={[10, 0]} style={{ pointerEvents: 'auto' }}>
      <div
        style={{
          background: 'rgba(220, 38, 38, 0.9)',
          borderRadius: '6px',
          padding: '3px 8px',
          fontSize: '10px',
          fontWeight: 600,
          color: '#ffffff',
          whiteSpace: 'nowrap',
          fontFamily: 'system-ui, sans-serif',
          cursor: 'pointer',
          maxWidth: expanded ? '300px' : 'auto',
          transition: 'max-width 0.2s',
        }}
        onClick={(e) => {
          e.stopPropagation();
          setExpanded((en) => !en);
        }}
      >
        {expanded ? (
          <div style={{ whiteSpace: 'normal', lineHeight: '1.4' }}>
            <div style={{ marginBottom: '4px' }}>Error: {component.modelFile}</div>
            <div style={{ fontSize: '9px', opacity: 0.8 }}>{message}</div>
            <div style={{ fontSize: '9px', opacity: 0.6, marginTop: '4px' }}>Klik untuk tutup</div>
          </div>
        ) : (
          `Error: ${component.label} (klik)`
        )}
      </div>
    </Html>
  );
}

interface ModelErrorBoundaryProps {
  component: IOComponent;
  fallback: (errorMessage: string) => ReactNode;
  children: ReactNode;
}

interface ModelErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

class ModelErrorBoundary extends Component<ModelErrorBoundaryProps, ModelErrorBoundaryState> {
  constructor(props: ModelErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ModelErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(`[ModelErrorBoundary] ${this.props.component.modelFile}:`, error, info);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback(this.state.error?.message ?? 'Unknown error');
    }
    return this.props.children;
  }
}

interface GLBModelProps {
  component: IOComponent;
  groupRef: React.RefObject<THREE.Group>;
  resetSignal: number;
  isSelected: boolean;
  isDimmed: boolean;
  onSelect: (id: string) => void;
  handleSelect: (e: ThreeEvent<MouseEvent>) => void;
  override: ComponentTransformOverride;
  dynamicPosition: [number, number, number];
}

function GLBModel({
  component,
  groupRef,
  resetSignal,
  isSelected,
  isDimmed,
  onSelect,
  handleSelect,
  override,
  dynamicPosition,
}: GLBModelProps) {
  const modelPath = `/models/${component.modelFile}`;
  const gltf = useGLTF(modelPath);

  const { scene, scaleFactor, modelBounds } = useMemo(() => {
    const cloned = gltf.scene.clone(true);

    const box = new THREE.Box3().setFromObject(cloned);
    const size = new THREE.Vector3();
    box.getSize(size);
    const maxDim = Math.max(size.x, size.y, size.z);
    const sf = maxDim > 0 ? TARGET_SIZE / maxDim : 1;

    cloned.traverse((child: THREE.Object3D) => {
      if (child instanceof THREE.Mesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });

    const center = new THREE.Vector3();
    box.getCenter(center);

    const bounds: ModelBounds = {
      center: [center.x, center.y, center.z],
      size: [size.x, size.y, size.z],
    };

    return { scene: cloned, scaleFactor: sf, modelBounds: bounds };
  }, [gltf.scene]);

  const finalScale = scaleFactor * override.scaleMultiplier;

  useEffect(() => {
    if (groupRef.current) {
      groupRef.current.position.set(...dynamicPosition);
      groupRef.current.rotation.set(...override.rotation);
      groupRef.current.scale.setScalar(finalScale);
    }
  }, [dynamicPosition, groupRef, override, finalScale, resetSignal]);

  return (
    <group ref={groupRef} userData={{ componentId: component.id }} position={dynamicPosition} rotation={override.rotation} scale={finalScale} onClick={handleSelect}>
      <primitive object={scene} />
      <NodeLabel
        component={component}
        modelBounds={modelBounds}
        isSelected={isSelected}
        isDimmed={isDimmed}
        onSelect={onSelect}
      />
    </group>
  );
}
