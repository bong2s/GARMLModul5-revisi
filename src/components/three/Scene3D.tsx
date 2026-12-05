import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { OrbitControls } from '@react-three/drei';
import { useRef, useEffect, useCallback, type ElementRef, type MutableRefObject } from 'react';
import type { IOComponent, ComponentTransformMap, ComponentTransformOverride } from '@/types';
import type { ModelCheckResult } from '@/hooks/useModelAvailability';
import { ModelRenderer } from './ModelRenderer';
import { LabelFactorContext } from './arContext';
import { ARSessionController, AR_DISTANCE, type ARState } from '@/ar/arSession';

export interface ARApi {
  start: () => Promise<void>;
  end: () => void;
  replace: () => void;
}

export interface ARProps {
  apiRef: MutableRefObject<ARApi | null>;
  overlayRef: MutableRefObject<HTMLElement | null>;
  active: boolean;
  onState: (state: ARState) => void;
  onInfo: (text: string) => void;
  onEnded: (error?: string) => void;
}

interface Scene3DProps {
  components: IOComponent[];
  modelAvailability: ModelCheckResult;
  resetSignal: number;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onResetDone: () => void;
  activeFilter: string | null;
  transforms: ComponentTransformMap;
  onTransformUpdate: (id: string, updater: (cur: ComponentTransformOverride) => ComponentTransformOverride) => void;
  ar: ARProps;
}

const DEFAULT_OVERRIDE: ComponentTransformOverride = {
  positionOffset: [0, 0, 0],
  rotation: [0, 0, 0],
  scaleMultiplier: 1,
};

function getDynamicPosition(comp: IOComponent, transforms: ComponentTransformMap): [number, number, number] {
  const override = transforms[comp.id] ?? DEFAULT_OVERRIDE;
  return [
    comp.transform.position[0] + override.positionOffset[0],
    comp.transform.position[1] + override.positionOffset[1],
    comp.transform.position[2] + override.positionOffset[2],
  ];
}

const ROTATE_SENSITIVITY = 0.008;
const PAN_SENSITIVITY = 0.006;
const ZOOM_SENSITIVITY = 0.005;
const MIN_SCALE = 0.2;
const MAX_SCALE = 5;

function IndividualGestureHandler({
  selectedId,
  onTransformUpdate,
}: {
  selectedId: string | null;
  onTransformUpdate: (id: string, updater: (cur: ComponentTransformOverride) => ComponentTransformOverride) => void;
}) {
  const { gl } = useThree();
  const dragState = useRef({
    active: false,
    startX: 0,
    startY: 0,
    pointerId: -1,
    moved: false,
    lastX: 0,
    lastY: 0,
    pinchDistance: 0,
    isPinching: false,
  });

  const updateRotation = useCallback(
    (deltaX: number, deltaY: number) => {
      if (!selectedId) return;
      onTransformUpdate(selectedId, (cur) => {
        const newRot = [...cur.rotation] as [number, number, number];
        newRot[1] += deltaX * ROTATE_SENSITIVITY;
        newRot[0] += deltaY * ROTATE_SENSITIVITY;
        return { ...cur, rotation: newRot };
      });
    },
    [selectedId, onTransformUpdate],
  );

  const updatePan = useCallback(
    (deltaX: number, deltaY: number) => {
      if (!selectedId) return;
      onTransformUpdate(selectedId, (cur) => {
        const newOffset = [...cur.positionOffset] as [number, number, number];
        newOffset[0] -= deltaX * PAN_SENSITIVITY;
        newOffset[1] += deltaY * PAN_SENSITIVITY;
        return { ...cur, positionOffset: newOffset };
      });
    },
    [selectedId, onTransformUpdate],
  );

  const updateZoom = useCallback(
    (factor: number) => {
      if (!selectedId) return;
      onTransformUpdate(selectedId, (cur) => {
        const newScale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, cur.scaleMultiplier * factor));
        return { ...cur, scaleMultiplier: newScale };
      });
    },
    [selectedId, onTransformUpdate],
  );

  useEffect(() => {
    if (!selectedId) return;

    const dom = gl.domElement;
    const state = dragState.current;

    const onPointerDown = (e: PointerEvent) => {
      if (state.active) return;
      state.active = true;
      state.pointerId = e.pointerId;
      state.startX = e.clientX;
      state.startY = e.clientY;
      state.lastX = e.clientX;
      state.lastY = e.clientY;
      state.moved = false;
      dom.setPointerCapture(e.pointerId);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!state.active || e.pointerId !== state.pointerId) return;
      const dx = e.clientX - state.lastX;
      const dy = e.clientY - state.lastY;
      if (Math.abs(e.clientX - state.startX) > 4 || Math.abs(e.clientY - state.startY) > 4) {
        state.moved = true;
      }
      state.lastX = e.clientX;
      state.lastY = e.clientY;

      if (e.shiftKey) {
        updatePan(dx, dy);
      } else {
        updateRotation(dx, dy);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerId !== state.pointerId) return;
      state.active = false;
      state.pointerId = -1;
      try { dom.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const factor = e.deltaY > 0 ? 1 - ZOOM_SENSITIVITY * 2 : 1 + ZOOM_SENSITIVITY * 2;
      updateZoom(factor);
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        e.preventDefault();
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (state.pinchDistance > 0) {
          const ratio = dist / state.pinchDistance;
          updateZoom(ratio);
        }
        state.pinchDistance = dist;
        state.isPinching = true;
      }
    };

    const onTouchEnd = () => {
      state.pinchDistance = 0;
      state.isPinching = false;
    };

    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('pointermove', onPointerMove);
    dom.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('pointercancel', onPointerUp);
    dom.addEventListener('wheel', onWheel, { passive: false });
    dom.addEventListener('touchmove', onTouchMove, { passive: false });
    dom.addEventListener('touchend', onTouchEnd);

    return () => {
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('pointercancel', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
      dom.removeEventListener('touchmove', onTouchMove);
      dom.removeEventListener('touchend', onTouchEnd);
      state.active = false;
      state.pointerId = -1;
      state.pinchDistance = 0;
      state.isPinching = false;
    };
  }, [selectedId, gl, updateRotation, updatePan, updateZoom]);

  return null;
}

function ARController({ rootRef, ar, onSelect }: { rootRef: MutableRefObject<THREE.Group | null>; ar: ARProps; onSelect: (id: string) => void }) {
  const { gl, camera } = useThree();
  const controls = useThree((s) => s.controls) as { update?: () => void } | null;
  const ctrlRef = useRef<ARSessionController | null>(null);
  const latest = useRef({ ar, onSelect, controls });
  latest.current = { ar, onSelect, controls };

  useEffect(() => {
    const getController = () => {
      if (ctrlRef.current) return ctrlRef.current;
      const root = rootRef.current;
      const overlay = latest.current.ar.overlayRef.current;
      if (!root || !overlay) return null;
      ctrlRef.current = new ARSessionController(gl, root, camera as THREE.PerspectiveCamera, overlay, {
        onState: (st) => latest.current.ar.onState(st),
        onInfo: (t) => latest.current.ar.onInfo(t),
        onSelect: (id) => latest.current.onSelect(id),
        onEnded: (err) => {
          latest.current.controls?.update?.();
          latest.current.ar.onEnded(err);
        },
      });
      return ctrlRef.current;
    };
    ar.apiRef.current = {
      start: async () => {
        const c = getController();
        if (c) await c.start();
        else latest.current.ar.onEnded('Scene 3D belum siap. Coba lagi sebentar lagi.');
      },
      end: () => ctrlRef.current?.end(),
      replace: () => ctrlRef.current?.replace(),
    };
    return () => {
      ctrlRef.current?.end();
      ar.apiRef.current = null;
    };
  }, [gl, camera, rootRef, ar.apiRef]);

  // priority -1: runs before drei <Html> labels so they read the up-to-date XR camera
  useFrame((_, __, frame) => {
    const c = ctrlRef.current;
    if (!c) return;
    c.syncCamera(frame as XRFrame | undefined);
    c.onFrame(frame as XRFrame | undefined);
  }, -1);

  return null;
}

function SceneContent({
  components,
  modelAvailability,
  resetSignal,
  selectedId,
  onSelect,
  onResetDone,
  activeFilter,
  transforms,
  onTransformUpdate,
  ar,
}: Scene3DProps) {
  const arRootRef = useRef<THREE.Group | null>(null);
  const controlsRef = useRef<ElementRef<typeof OrbitControls>>(null);

  useEffect(() => {
    if (resetSignal > 0 && controlsRef.current) {
      controlsRef.current.reset();
      onResetDone();
    }
  }, [resetSignal, onResetDone]);

  const isIndividualMode = selectedId !== null;

  return (
    <>
      <ambientLight intensity={0.85} />
      <directionalLight position={[5, 10, 5]} intensity={1.2} />
      <directionalLight position={[-5, 5, -5]} intensity={0.4} />
      <hemisphereLight args={['#ffffff', '#444444', 0.5]} />

      <ARController rootRef={arRootRef} ar={ar} onSelect={onSelect} />
      <LabelFactorContext.Provider value={ar.active ? (6 * AR_DISTANCE) / 6.5 : 6}>
      <group ref={arRootRef}>
      {components.map((comp) => {
        const isAvailable = comp.modelFile
          ? modelAvailability[comp.modelFile] === 'available'
          : false;
        const isDimmed = activeFilter !== null && activeFilter !== comp.id;
        const override = transforms[comp.id] ?? DEFAULT_OVERRIDE;
        const dynamicPosition = getDynamicPosition(comp, transforms);
        return (
          <ModelRenderer
            key={comp.id}
            component={comp}
            isAvailable={isAvailable}
            isSelected={comp.id === selectedId}
            isDimmed={isDimmed}
            resetSignal={resetSignal}
            onSelect={onSelect}
            override={override}
            dynamicPosition={dynamicPosition}
          />
        );
      })}
      </group>
      </LabelFactorContext.Provider>

      {isIndividualMode && (
        <IndividualGestureHandler
          selectedId={selectedId}
          onTransformUpdate={onTransformUpdate}
        />
      )}

      <OrbitControls
        ref={controlsRef}
        enabled={!isIndividualMode && !ar.active}
        enablePan
        enableZoom
        enableRotate
        minDistance={2}
        maxDistance={15}
        target={[0, 0, 0]}
        makeDefault
      />
    </>
  );
}

export function Scene3D({
  components,
  modelAvailability,
  resetSignal,
  selectedId,
  onSelect,
  onResetDone,
  activeFilter,
  transforms,
  onTransformUpdate,
  ar,
}: Scene3DProps) {
  return (
    <Canvas
      gl={{
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      }}
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'auto',
        touchAction: 'none',
      }}
      camera={{ position: [0, 0, 6.5], fov: 50, near: 0.1, far: 100 }}
      dpr={[1, 2]}
    >
      <SceneContent
        components={components}
        modelAvailability={modelAvailability}
        resetSignal={resetSignal}
        selectedId={selectedId}
        onSelect={onSelect}
        onResetDone={onResetDone}
        activeFilter={activeFilter}
        transforms={transforms}
        onTransformUpdate={onTransformUpdate}
        ar={ar}
      />
    </Canvas>
  );
}
