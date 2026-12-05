import * as THREE from 'three';

/**
 * Markerless AR via WebXR `immersive-ar` (ported from Modul 8's ARSession, same behaviour):
 *  - reference space `local`; viewer pose read every frame;
 *  - the arrangement is spawned AR_DISTANCE in front of the camera once tracking is stable
 *    (>= 15 non-emulated frames, or after 4 s) and then locked to an XRAnchor;
 *  - no hit-testing: the arrangement floats at the spawn point;
 *  - if WebXR is unavailable NOTHING is faked: onEnded() reports the reason.
 */
export type ARState = 'idle' | 'starting' | 'placing' | 'placed';

export const AR_SCALE = 0.11; // arrangement (~4.4 units wide) -> ~0.5 m in the real world
export const AR_DISTANCE = 0.9; // metres in front of the camera

export interface ARHooks {
  onState: (state: ARState) => void;
  onEnded: (error?: string) => void;
  onInfo?: (text: string) => void;
  onSelect?: (componentId: string) => void;
}

export class ARSessionController {
  state: ARState = 'idle';

  private session: XRSession | null = null;
  private placeStart = 0;
  private trackedFrames = 0;
  private lastEmulated: boolean | null = null;
  private anchor: XRAnchor | null = null;
  private anchorPending = false;
  private anchorState: 'belum' | 'aktif' | 'tidak didukung' = 'belum';
  private lastInfo = '';
  private hasApplied = false;
  private readonly appliedPos = new THREE.Vector3();
  private readonly appliedQuat = new THREE.Quaternion();
  private readonly anchorQuat0 = new THREE.Quaternion();
  private readonly camSaved = {
    pos: new THREE.Vector3(),
    quat: new THREE.Quaternion(),
  };
  private readonly raycaster = new THREE.Raycaster();
  private readonly guard: (event: Event) => void;

  constructor(
    private readonly gl: THREE.WebGLRenderer,
    private readonly root: THREE.Object3D,
    private readonly camera: THREE.PerspectiveCamera,
    private readonly overlayRoot: HTMLElement,
    private readonly hooks: ARHooks,
  ) {
    // A tap on UI (buttons, panels) must not become an XR select.
    this.guard = (event: Event) => {
      if (this.state !== 'placing' && this.state !== 'placed') {
        event.preventDefault();
        return;
      }
      const target = event.target as Element | null;
      if (target && target.closest('button, .info-panel, .top-bar, .component-flow, .ar-hud, .ar-status')) {
        event.preventDefault();
      }
    };
  }

  private setState(state: ARState) {
    this.state = state;
    this.hooks.onState(state);
  }

  async start(): Promise<void> {
    if (this.session || this.state !== 'idle') return;

    if (!window.isSecureContext) {
      this.hooks.onEnded('Halaman bukan HTTPS, sehingga WebXR AR tidak tersedia. Buka lewat HTTPS.');
      return;
    }
    if (!navigator.xr) {
      this.hooks.onEnded(
        'Browser ini tidak mendukung WebXR. AR terlacak butuh Android + Chrome + ARCore. Pratinjau 3D tetap bisa dipakai.',
      );
      return;
    }
    let supported = false;
    try {
      supported = await navigator.xr.isSessionSupported('immersive-ar');
    } catch {
      supported = false;
    }
    if (!supported) {
      this.hooks.onEnded(
        'Perangkat ini tidak mendukung sesi AR (immersive-ar). Butuh Android + Chrome + ARCore. Pratinjau 3D tetap bisa dipakai.',
      );
      return;
    }

    this.setState('starting'); // App releases its own camera stream here
    this.camSaved.pos.copy(this.camera.position);
    this.camSaved.quat.copy(this.camera.quaternion);

    try {
      const session = await navigator.xr.requestSession('immersive-ar', {
        requiredFeatures: [],
        optionalFeatures: ['dom-overlay', 'anchors'],
        domOverlay: { root: this.overlayRoot },
      } as XRSessionInit);
      this.session = session;
      session.addEventListener('end', this.handleEnd);
      session.addEventListener('select', this.handleSelect as EventListener);
      this.overlayRoot.addEventListener('beforexrselect', this.guard);

      this.gl.xr.setReferenceSpaceType('local');
      this.gl.xr.enabled = true;
      await this.gl.xr.setSession(session);

      this.root.visible = false;
      this.trackedFrames = 0;
      this.placeStart = performance.now();
      this.setState('placing');
      this.emit('tracking: menunggu pose kamera');
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      this.cleanup();
      this.hooks.onEnded(`Sesi AR gagal dimulai: ${msg}`);
    }
  }

  end(): void {
    if (this.session) void this.session.end();
  }

  /** Move the arrangement to where the camera now looks. */
  replace(): void {
    if (this.state !== 'placed') return;
    this.root.visible = false;
    this.releaseAnchor();
    this.trackedFrames = 0;
    this.placeStart = performance.now();
    this.setState('placing');
  }

  /**
   * Copy the XR viewer pose/projection into the main camera BEFORE other per-frame code
   * (drei <Html> labels) reads it, so DOM labels project with the same camera that renders
   * the models. three.js does the same inside render(), but that runs after useFrame.
   */
  syncCamera(frame?: XRFrame): void {
    if (!frame || !this.session) return;
    const refSpace = this.gl.xr.getReferenceSpace();
    const pose = refSpace ? frame.getViewerPose(refSpace) : undefined;
    const view = pose?.views[0];
    if (!view) return;
    const cam = this.camera;
    cam.matrix.fromArray(view.transform.matrix);
    cam.matrix.decompose(cam.position, cam.quaternion, cam.scale);
    cam.matrixWorld.copy(cam.matrix);
    cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    cam.projectionMatrix.fromArray(view.projectionMatrix);
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  }

  onFrame(frame?: XRFrame): void {
    if (!frame || !this.session) return;
    const refSpace = this.gl.xr.getReferenceSpace();
    const pose = refSpace ? frame.getViewerPose(refSpace) : undefined;

    if (this.state === 'placing') {
      if (!pose || !refSpace) return;
      this.trackedFrames = pose.emulatedPosition ? 0 : this.trackedFrames + 1;
      const tracked = this.trackedFrames >= 15;
      const waited = performance.now() - this.placeStart;
      if (!(tracked || waited >= 4000)) {
        this.emitStatus(pose.emulatedPosition);
        return;
      }
      this.spawn(pose);
      this.createAnchor(frame);
      this.setState('placed');
      this.lastEmulated = null;
      this.emitStatus(pose.emulatedPosition);
    }

    if (this.state === 'placed' && pose && this.lastEmulated !== pose.emulatedPosition) {
      this.lastEmulated = pose.emulatedPosition;
      this.emitStatus(pose.emulatedPosition);
    }
    if (this.state === 'placed' && refSpace) this.followAnchor(frame, refSpace);
  }

  private spawn(pose: XRViewerPose) {
    const p = pose.transform.position;
    const o = pose.transform.orientation;
    const camPos = new THREE.Vector3(p.x, p.y, p.z);
    const q = new THREE.Quaternion(o.x, o.y, o.z, o.w);
    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(q);
    const flat = new THREE.Vector3(fwd.x, 0, fwd.z);
    if (flat.lengthSq() < 0.09) flat.copy(fwd);
    flat.normalize();
    const center = camPos.clone().addScaledVector(flat, AR_DISTANCE);
    center.y = camPos.y - 0.1;
    const yaw = Math.atan2(camPos.x - center.x, camPos.z - center.z);
    this.root.position.copy(center);
    this.root.rotation.set(0, yaw, 0);
    // Fit the whole arrangement (about 6.4 x 3.6 units incl. labels) into the real FOV.
    const proj = pose.views[0]?.projectionMatrix;
    const tanH = proj && proj[0] > 0 ? 1 / proj[0] : 0.5;
    const tanV = proj && proj[5] > 0 ? 1 / proj[5] : 0.9;
    const fit = Math.min((0.7 * 2 * AR_DISTANCE * tanH) / 6.4, (0.55 * 2 * AR_DISTANCE * tanV) / 3.6);
    this.root.scale.setScalar(THREE.MathUtils.clamp(fit, 0.04, AR_SCALE * 1.3));
    this.root.visible = true;
    this.root.updateMatrixWorld(true);
  }

  private createAnchor(frame: XRFrame) {
    const refSpace = this.gl.xr.getReferenceSpace();
    if (!refSpace || typeof frame.createAnchor !== 'function') {
      this.anchorState = 'tidak didukung';
      return;
    }
    if (this.anchorPending) return;
    const p = this.root.position;
    this.anchorPending = true;
    frame
      .createAnchor(new XRRigidTransform({ x: p.x, y: p.y, z: p.z, w: 1 }), refSpace)
      .then((anchor) => {
        this.anchorPending = false;
        if (!this.session || this.state !== 'placed') {
          anchor.delete();
          return;
        }
        this.anchor = anchor;
        this.anchorState = 'aktif';
        this.anchorQuat0.copy(this.root.quaternion);
        this.appliedPos.copy(this.root.position);
        this.appliedQuat.copy(this.root.quaternion);
        this.hasApplied = true;
        this.emitStatus(this.lastEmulated ?? false);
      })
      .catch(() => {
        this.anchorPending = false;
        this.anchorState = 'tidak didukung';
        this.emitStatus(this.lastEmulated ?? false);
      });
  }

  private followAnchor(frame: XRFrame, refSpace: XRReferenceSpace) {
    if (!this.anchor || !this.hasApplied) return;
    const pose = frame.getPose(this.anchor.anchorSpace, refSpace);
    if (!pose) return;
    const t = pose.transform;
    const q = new THREE.Quaternion(t.orientation.x, t.orientation.y, t.orientation.z, t.orientation.w);
    this.root.position.set(t.position.x, t.position.y, t.position.z);
    this.root.quaternion.copy(q).multiply(this.anchorQuat0);
    this.appliedPos.copy(this.root.position);
    this.appliedQuat.copy(this.root.quaternion);
  }

  private releaseAnchor() {
    try {
      this.anchor?.delete();
    } catch {
      /* ignore */
    }
    this.anchor = null;
    this.hasApplied = false;
    this.anchorPending = false;
    if (this.anchorState === 'aktif') this.anchorState = 'belum';
  }

  private emitStatus(emulated: boolean) {
    const tracking = emulated ? 'tracking: HILANG (posisi dikira-kira)' : 'tracking: 6DoF OK';
    const anchor =
      this.anchorState === 'aktif'
        ? 'anchor: aktif'
        : this.anchorState === 'tidak didukung'
          ? 'anchor: tidak didukung'
          : 'anchor: -';
    this.emit(`${tracking} · ${anchor}`);
  }

  private emit(text: string) {
    if (text === this.lastInfo) return;
    this.lastInfo = text;
    this.hooks.onInfo?.(text);
  }

  /** XR tap on a model -> select its component (raycast from the controller/touch ray). */
  private readonly handleSelect = (event: XRInputSourceEvent): void => {
    if (this.state !== 'placed') return;
    const refSpace = this.gl.xr.getReferenceSpace();
    if (!refSpace) return;
    const pose = event.frame.getPose(event.inputSource.targetRaySpace, refSpace);
    if (!pose) return;
    const p = pose.transform.position;
    const o = pose.transform.orientation;
    const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(new THREE.Quaternion(o.x, o.y, o.z, o.w));
    this.raycaster.set(new THREE.Vector3(p.x, p.y, p.z), dir);
    const hits = this.raycaster.intersectObject(this.root, true);
    for (const hit of hits) {
      let obj: THREE.Object3D | null = hit.object;
      while (obj) {
        const id = obj.userData?.componentId as string | undefined;
        if (id) {
          this.hooks.onSelect?.(id);
          return;
        }
        obj = obj.parent;
      }
    }
  };

  private readonly handleEnd = (): void => {
    this.cleanup();
    this.hooks.onEnded();
  };

  private cleanup() {
    this.overlayRoot.removeEventListener('beforexrselect', this.guard);
    this.session?.removeEventListener('end', this.handleEnd);
    this.session?.removeEventListener('select', this.handleSelect as EventListener);
    this.releaseAnchor();
    this.anchorState = 'belum';
    this.lastInfo = '';
    this.trackedFrames = 0;
    this.session = null;

    // Back to the preview: arrangement and orbit camera exactly as before.
    this.root.position.set(0, 0, 0);
    this.root.rotation.set(0, 0, 0);
    this.root.quaternion.identity();
    this.root.scale.setScalar(1);
    this.root.visible = true;
    this.camera.position.copy(this.camSaved.pos);
    this.camera.quaternion.copy(this.camSaved.quat);
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld(true);
    this.setState('idle');
  }
}
