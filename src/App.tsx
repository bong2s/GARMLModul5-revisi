import { useState, useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import type { CSSProperties } from 'react';
import { ioComponents } from '@/data/modelRegistry';
import type { AppMode, ComponentTransformMap, ComponentTransformOverride } from '@/types';
import { useCamera } from '@/hooks/useCamera';
import { useModelAvailability } from '@/hooks/useModelAvailability';
import { CameraBackground } from '@/components/CameraBackground';
import { Scene3D, type ARApi } from '@/components/three/Scene3D';
import type { ARState } from '@/ar/arSession';
import { ComponentBar } from '@/components/ComponentBar';
import { ComponentPanel } from '@/components/ComponentPanel';
import { FlowBar } from '@/components/FlowBar';
import { UsageGuide } from '@/components/UsageGuide';
import { ErrorBoundary } from '@/components/ErrorBoundary';

const DEFAULT_OVERRIDE: ComponentTransformOverride = {
  positionOffset: [0, 0, 0],
  rotation: [0, 0, 0],
  scaleMultiplier: 1,
};

export default function App() {
  const { status: cameraStatus, error: cameraError, startCamera, stopCamera, videoRef } = useCamera();
  const modelAvailability = useModelAvailability(ioComponents);

  const [appMode, setAppMode] = useState<AppMode>('camera');
  const [selectedComponentId, setSelectedComponentId] = useState<string | null>(null);
  const [componentPanelOpen, setComponentPanelOpen] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);
  const [activeFilter, setActiveFilter] = useState<string | null>(null);
  const [transforms, setTransforms] = useState<ComponentTransformMap>({});

  const isIndividualMode = selectedComponentId !== null;

  // ---- AR (WebXR) ----
  const arApiRef = useRef<ARApi | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const cameraStoppedForAR = useRef(false);
  const [arState, setArState] = useState<ARState>('idle');
  const [arInfo, setArInfo] = useState('');
  const [arMessage, setArMessage] = useState('');
  const arActive = arState !== 'idle';

  // Layout measurement (as in Modul 8): keep models framed between the top bar,
  // the ALUR panel and the open info panel.
  const topBarRef = useRef<HTMLDivElement>(null);
  const flowRef = useRef<HTMLElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const [panelBottom, setPanelBottom] = useState(0);
  const [insets, setInsets] = useState({ top: 0, bottom: 0, right: 0 });

  const handleComponentSelect = useCallback((id: string) => {
    setSelectedComponentId(id);
    setComponentPanelOpen(true);
    setActiveFilter(id);
  }, []);

  const handleCloseComponentPanel = useCallback(() => {
    setComponentPanelOpen(false);
  }, []);

  const handleAllMode = useCallback(() => {
    setSelectedComponentId(null);
    setComponentPanelOpen(false);
    setActiveFilter(null);
  }, []);

  const handleResetView = useCallback(() => {
    setResetSignal((s) => s + 1);
    setTransforms({});
    arApiRef.current?.replace(); // in AR: place the arrangement again where the camera looks
  }, []);

  const handleStartAR = useCallback(() => {
    setArMessage('');
    if (!arApiRef.current) {
      setArMessage('Scene 3D belum siap. Coba lagi sebentar lagi.');
      return;
    }
    void arApiRef.current.start();
  }, []);

  const handleARState = useCallback(
    (st: ARState) => {
      setArState(st);
      if (st === 'starting' && !cameraStoppedForAR.current) {
        cameraStoppedForAR.current = true;
        stopCamera(); // WebXR composites the camera image itself
      }
    },
    [stopCamera],
  );

  const handleAREnded = useCallback(
    (error?: string) => {
      setArState('idle');
      setArInfo('');
      if (error) setArMessage(error);
      if (cameraStoppedForAR.current) {
        cameraStoppedForAR.current = false;
        startCamera();
      }
    },
    [startCamera],
  );


  const handleResetDone = useCallback(() => {}, []);

  const handleZoomIn = useCallback(() => {
    if (!selectedComponentId) return;
    setTransforms((prev) => {
      const cur = prev[selectedComponentId] ?? DEFAULT_OVERRIDE;
      return {
        ...prev,
        [selectedComponentId]: { ...cur, scaleMultiplier: Math.min(cur.scaleMultiplier * 1.2, 5) },
      };
    });
  }, [selectedComponentId]);

  const handleZoomOut = useCallback(() => {
    if (!selectedComponentId) return;
    setTransforms((prev) => {
      const cur = prev[selectedComponentId] ?? DEFAULT_OVERRIDE;
      return {
        ...prev,
        [selectedComponentId]: { ...cur, scaleMultiplier: Math.max(cur.scaleMultiplier / 1.2, 0.2) },
      };
    });
  }, [selectedComponentId]);

  const handleRotate = useCallback(
    (axis: 'x' | 'y' | 'z', direction: 1 | -1) => {
      if (!selectedComponentId) return;
      setTransforms((prev) => {
        const cur = prev[selectedComponentId] ?? DEFAULT_OVERRIDE;
        const idx = axis === 'x' ? 0 : axis === 'y' ? 1 : 2;
        const newRot = [...cur.rotation] as [number, number, number];
        newRot[idx] += direction * Math.PI / 12;
        return { ...prev, [selectedComponentId]: { ...cur, rotation: newRot } };
      });
    },
    [selectedComponentId],
  );

  const handleResetIndividual = useCallback(() => {
    if (!selectedComponentId) return;
    setTransforms((prev) => {
      const next = { ...prev };
      delete next[selectedComponentId];
      return next;
    });
  }, [selectedComponentId]);

  const handleNudge = useCallback(
    (axis: 'x' | 'y', direction: 1 | -1) => {
      if (!selectedComponentId) return;
      setTransforms((prev) => {
        const cur = prev[selectedComponentId] ?? DEFAULT_OVERRIDE;
        const idx = axis === 'x' ? 0 : 1;
        const step = 0.2;
        const newOffset = [...cur.positionOffset] as [number, number, number];
        newOffset[idx] += direction * step;
        return { ...prev, [selectedComponentId]: { ...cur, positionOffset: newOffset } };
      });
    },
    [selectedComponentId],
  );

  const handleTransformUpdate = useCallback(
    (id: string, updater: (cur: ComponentTransformOverride) => ComponentTransformOverride) => {
      setTransforms((prev) => {
        const cur = prev[id] ?? DEFAULT_OVERRIDE;
        return { ...prev, [id]: updater(cur) };
      });
    },
    [],
  );

  useLayoutEffect(() => {
    const measure = () => {
      const vh = window.innerHeight;
      const vw = window.innerWidth;
      const topEl = topBarRef.current;
      const flowEl = flowRef.current;
      const panelEl = panelRef.current;
      const top = topEl ? topEl.getBoundingClientRect().bottom + 6 : 0;
      let flowTop = vh;
      if (flowEl) {
        const r = flowEl.getBoundingClientRect();
        flowTop = r.top;
        setPanelBottom(Math.round(vh - r.top + 8));
      }
      let bottom = vh - flowTop + 6;
      let right = 0;
      if (componentPanelOpen && panelEl) {
        const sideSheet = vw >= 700 && vw > vh;
        if (sideSheet) {
          right = panelEl.offsetWidth + 16;
          bottom = vh - flowTop + 6;
        } else {
          bottom = vh - flowTop + 8 + panelEl.offsetHeight + 6;
        }
      }
      setInsets((prev) =>
        prev.top === top && prev.bottom === bottom && prev.right === right ? prev : { top, bottom, right },
      );
    };
    measure();
    const ro = new ResizeObserver(measure);
    [topBarRef.current, flowRef.current, panelRef.current].forEach((el) => el && ro.observe(el));
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [componentPanelOpen, selectedComponentId, appMode, cameraStatus, arActive]);

  const showCameraError =
    cameraStatus === 'denied' ||
    cameraStatus === 'unavailable' ||
    cameraStatus === 'in-use' ||
    cameraStatus === 'error';

  const showScene = appMode === 'camera' || appMode === '3d-only';

  const cameraInitiated = useRef(false);
  useEffect(() => {
    if (!cameraInitiated.current) {
      cameraInitiated.current = true;
      startCamera();
    }
  }, [startCamera]);

  const selectedComponent = ioComponents.find((c) => c.id === selectedComponentId) ?? null;

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!selectedComponentId || event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
        return;
      }

      switch (event.key) {
        case 'ArrowLeft':
          event.preventDefault();
          handleNudge('x', -1);
          break;
        case 'ArrowRight':
          event.preventDefault();
          handleNudge('x', 1);
          break;
        case 'ArrowDown':
          event.preventDefault();
          handleNudge('y', 1);
          break;
        case 'ArrowUp':
          event.preventDefault();
          handleNudge('y', -1);
          break;
        case 'x':
          handleRotate('x', 1);
          break;
        case 'X':
          handleRotate('x', -1);
          break;
        case 'y':
          handleRotate('y', 1);
          break;
        case 'Y':
          handleRotate('y', -1);
          break;
        case 'z':
          handleRotate('z', 1);
          break;
        case 'Z':
          handleRotate('z', -1);
          break;
        case '+':
        case '=':
          handleZoomIn();
          break;
        case '-':
        case '_':
          handleZoomOut();
          break;
        case '0':
          handleResetIndividual();
          break;
        default:
          return;
      }
      event.preventDefault();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleNudge, handleResetIndividual, handleRotate, handleZoomIn, handleZoomOut, selectedComponentId]);

  const badge = arActive
    ? arState === 'placed'
      ? 'AR WEBXR · model terkunci di dunia nyata'
      : 'AR WEBXR · mencari posisi…'
    : appMode === 'camera' && cameraStatus === 'active'
      ? 'PRATINJAU 3D + KAMERA · bukan AR terlacak'
      : 'PRATINJAU 3D · bukan AR terlacak';

  return (
    <div
      ref={overlayRef}
      className={`viewport${arActive ? ' xr-active ar-active' : ''}`}
      style={{ ['--panel-bottom' as string]: `${panelBottom}px` } as CSSProperties}
    >
      {/* Layer 1: Camera background */}
      {!arActive && appMode === 'camera' && cameraStatus === 'active' && <CameraBackground videoRef={videoRef} />}

      {/* Layer 2: 3D scene (framed between top bar and bottom panels) */}
      {showScene && (
        <div
          className="canvas-container"
          style={arActive ? undefined : { top: insets.top, bottom: insets.bottom, right: insets.right, left: 0 }}
        >
          <ErrorBoundary
            fallback={
              <div className="loading-indicator">
                <p style={{ margin: '0 0 10px', color: '#f87171' }}>Scene 3D gagal dimuat.</p>
                <button
                  className="reset-btn"
                  onClick={() => {
                    setAppMode('camera');
                    startCamera();
                  }}
                >
                  Kembali
                </button>
              </div>
            }
          >
            <Scene3D
              components={ioComponents}
              modelAvailability={modelAvailability}
              resetSignal={resetSignal}
              selectedId={selectedComponentId}
              onSelect={handleComponentSelect}
              onResetDone={handleResetDone}
              activeFilter={activeFilter}
              transforms={transforms}
              onTransformUpdate={handleTransformUpdate}
              ar={{
                apiRef: arApiRef,
                overlayRef,
                active: arActive,
                onState: handleARState,
                onInfo: setArInfo,
                onEnded: handleAREnded,
              }}
            />
          </ErrorBoundary>
        </div>
      )}

      {/* Camera permission indicator */}
      {showScene && !showCameraError && !arActive && cameraStatus !== 'active' && (
        <>
          {cameraStatus === 'requesting' ? (
            <div className="loading-indicator">Meminta izin kamera…</div>
          ) : (
            <div className="loading-indicator" style={{ textAlign: 'center' }}>
              <button className="reset-btn" onClick={() => startCamera()}>
                Aktifkan Kamera
              </button>
            </div>
          )}
        </>
      )}

      {/* Layer 3: UI overlay */}
      {showScene && !showCameraError && (
        <>
          <div className="top-bar" ref={topBarRef}>
            <ComponentBar
              selectedId={selectedComponentId}
              onSelect={handleComponentSelect}
              activeFilter={activeFilter}
              onFilterChange={handleAllMode}
              onResetView={handleResetView}
              onStartAR={handleStartAR}
              arActive={arActive}
              badge={badge}
            />
          </div>

          {!arActive && !componentPanelOpen && <UsageGuide mode={isIndividualMode ? 'individual' : 'all'} />}

          <FlowBar ref={flowRef} selectedId={selectedComponentId} onSelect={handleComponentSelect} />

          {arMessage && !arActive && (
            <div className="ar-status" role="status">
              <span>{arMessage}</span>
              <button type="button" className="ar-status-close" onClick={() => setArMessage('')}>
                Tutup
              </button>
            </div>
          )}

          {arActive && (
            <div className="ar-hud" style={{ bottom: `${panelBottom + (componentPanelOpen ? 8 : 0)}px`, display: componentPanelOpen ? 'none' : undefined }}>
              <p className="ar-hud-message">
                {arState === 'placed'
                  ? 'Model terkunci di dunia nyata. Gerakkan HP untuk melihat dari sisi lain; ketuk model, tombol komponen, atau alur untuk memilih.'
                  : 'Arahkan kamera ke area kosong, model akan muncul di depan Anda.'}
                {arInfo ? ` (${arInfo})` : ''}
              </p>
              <div className="ar-hud-buttons">
                <button type="button" onClick={() => arApiRef.current?.replace()} disabled={arState !== 'placed'}>
                  Pindahkan
                </button>
                <button type="button" className="danger" onClick={() => arApiRef.current?.end()}>
                  Keluar AR
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Layer 4: Component info panel */}
      {showScene && !showCameraError && selectedComponent && (
        <ComponentPanel
          ref={panelRef}
          component={selectedComponent}
          isOpen={componentPanelOpen}
          onClose={handleCloseComponentPanel}
        />
      )}

      {/* Camera error */}
      {appMode === 'camera' && showCameraError && cameraError && (
        <div className="loading-indicator" style={{ maxWidth: 340, textAlign: 'center' }}>
          <h2 style={{ margin: '0 0 6px', fontSize: 16 }}>Kamera Tidak Tersedia</h2>
          <p style={{ margin: '0 0 12px', fontSize: 12, lineHeight: 1.5, color: '#b8bdc9' }}>{cameraError.message}</p>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
            <button className="reset-btn" onClick={() => startCamera()}>
              Coba Lagi
            </button>
            <button className="ar-status-close" onClick={() => setAppMode('3d-only')}>
              Mode 3D Saja
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
