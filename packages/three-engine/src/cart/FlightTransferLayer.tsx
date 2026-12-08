import React, { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { ProductArchetype } from "@immersive-mart/shared";
import { useArchetypeGeometries } from "../store/InstancedProductShelves";

export interface ActiveFlightTransfer {
  transferId: string;
  sku: string;
  archetype: ProductArchetype;
  textureUrl: string;
  startPosition: [number, number, number];
  startRotation: [number, number, number];
  shelfNormal: [number, number, number];
  scale: [number, number, number];
  startedAtMs: number;
  durationMs: number;
}

const FlyingProductMesh: React.FC<{
  transfer: ActiveFlightTransfer;
  geometry: THREE.BufferGeometry;
  basketAnchorRef: React.MutableRefObject<THREE.Vector3>;
  onComplete: (transferId: string) => void;
}> = ({ transfer, geometry, basketAnchorRef, onComplete }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const doneRef = useRef(false);

  const texture = useMemo(() => {
    const tex = new THREE.TextureLoader().load(transfer.textureUrl);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [transfer.textureUrl]);

  useEffect(() => () => texture.dispose(), [texture]);

  const p0 = useMemo(() => new THREE.Vector3(...transfer.startPosition), [transfer.startPosition]);
  const p1 = useMemo(
    () =>
      new THREE.Vector3(
        transfer.startPosition[0] + transfer.shelfNormal[0] * 0.24,
        transfer.startPosition[1] + 0.28,
        transfer.startPosition[2] + transfer.shelfNormal[2] * 0.24
      ),
    [transfer.startPosition, transfer.shelfNormal]
  );
  const p2 = useMemo(() => new THREE.Vector3(), []);
  const p3 = useMemo(() => new THREE.Vector3(), []);
  const curPos = useMemo(() => new THREE.Vector3(), []);

  useFrame(() => {
    if (doneRef.current || !meshRef.current) return;
    const elapsed = performance.now() - transfer.startedAtMs;
    const rawT = Math.min(1, Math.max(0, elapsed / transfer.durationMs));
    // Smooth cubic ease-in-out
    const t = rawT < 0.5 ? 4 * rawT * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 3) / 2;

    p3.copy(basketAnchorRef.current);
    p2.set(
      (p1.x + p3.x) * 0.5,
      Math.max(p1.y, p3.y) + 0.42,
      (p1.z + p3.z) * 0.5
    );

    // Cubic Bezier evaluation B(t)
    const u = 1 - t;
    curPos
      .set(0, 0, 0)
      .addScaledVector(p0, u * u * u)
      .addScaledVector(p1, 3 * u * u * t)
      .addScaledVector(p2, 3 * u * t * t)
      .addScaledVector(p3, t * t * t);

    meshRef.current.position.copy(curPos);
    meshRef.current.rotation.set(
      transfer.startRotation[0] + Math.sin(t * Math.PI) * 0.55,
      transfer.startRotation[1] + t * Math.PI * 1.25,
      transfer.startRotation[2] + Math.sin(t * Math.PI) * 0.25
    );
    const shrink = 1 - t * 0.14;
    meshRef.current.scale.set(
      transfer.scale[0] * shrink,
      transfer.scale[1] * shrink,
      transfer.scale[2] * shrink
    );

    if (rawT >= 1) {
      doneRef.current = true;
      onComplete(transfer.transferId);
    }
  });

  return (
    <mesh
      ref={meshRef}
      position={transfer.startPosition}
      scale={transfer.scale}
      castShadow
      name={`flying-product-${transfer.transferId}`}
    >
      <primitive object={geometry} attach="geometry" />
      <meshStandardMaterial map={texture} roughness={0.35} metalness={0.08} />
    </mesh>
  );
};

export interface FlightTransferLayerProps {
  transfers: ActiveFlightTransfer[];
  basketAnchorRef: React.MutableRefObject<THREE.Vector3>;
  onTransferComplete: (transferId: string) => void;
}

export const FlightTransferLayer: React.FC<FlightTransferLayerProps> = ({
  transfers,
  basketAnchorRef,
  onTransferComplete,
}) => {
  const geometries = useArchetypeGeometries();
  return (
    <group name="shelf-to-cart-flight-layer">
      {transfers.map((tr) => (
        <FlyingProductMesh
          key={tr.transferId}
          transfer={tr}
          geometry={geometries[tr.archetype]}
          basketAnchorRef={basketAnchorRef}
          onComplete={onTransferComplete}
        />
      ))}
    </group>
  );
};
