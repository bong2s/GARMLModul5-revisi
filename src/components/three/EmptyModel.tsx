/**
 * Honest empty-state shown when no 3D model file exists yet.
 * Renders a wireframe placeholder ring — NOT a fake model.
 */
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface EmptyModelProps {
  scale?: number;
}

export function EmptyModel({ scale = 1 }: EmptyModelProps) {
  const ringRef = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    if (ringRef.current) {
      ringRef.current.rotation.y += delta * 0.3;
    }
  });

  return (
    <group scale={scale}>
      {/* Wireframe ring — clearly a placeholder, not a model */}
      <mesh ref={ringRef}>
        <torusGeometry args={[0.5, 0.015, 8, 48]} />
        <meshBasicMaterial color="#eab308" wireframe transparent opacity={0.3} />
      </mesh>
      {/* Small dot at center */}
      <mesh>
        <sphereGeometry args={[0.03, 12, 12]} />
        <meshBasicMaterial color="#eab308" transparent opacity={0.5} />
      </mesh>
    </group>
  );
}
