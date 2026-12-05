export type ModelCategory = 'processor' | 'io' | 'input' | 'output' | 'memory';

export interface ModelTransform {
  position: [number, number, number];
  rotation: [number, number, number];
  scale: number;
}

export interface ComponentTransformOverride {
  positionOffset: [number, number, number];
  rotation: [number, number, number];
  scaleMultiplier: number;
}

export type ComponentTransformMap = Record<string, ComponentTransformOverride>;

export interface IOComponent {
  id: string;
  label: string;
  modelFile: string;
  transform: ModelTransform;
  function: string;
  description: string;
  color: string;
  labelOffset?: [number, number, number];
}

export interface MaterialTopic {
  id: string;
  title: string;
  color: string;
  content: string;
}

export type AppMode = 'initial' | 'camera' | '3d-only';

export type CameraStatus =
  | 'idle'
  | 'requesting'
  | 'active'
  | 'denied'
  | 'unavailable'
  | 'in-use'
  | 'error';

export interface CameraError {
  status: Exclude<CameraStatus, 'idle' | 'active' | 'requesting'>;
  message: string;
}
