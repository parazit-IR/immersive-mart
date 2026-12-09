import React, { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import { Bloom, EffectComposer, N8AO, Vignette } from "@react-three/postprocessing";
import * as THREE from "three";
import type {
  CartItem,
  Product,
  QualityConfig,
  ShelfInstance,
  ShelfPlacement,
  StoreFixture,
} from "@immersive-mart/shared";
import { SupermarketHDRI } from "./environment/SupermarketHDRI";
import { SupermarketShell } from "./store/SupermarketShell";
import { InstancedProductShelves } from "./store/InstancedProductShelves";
import { generateShelfInstances } from "./store/shelfLayout";
import { PhysicalShoppingCart } from "./cart/PhysicalShoppingCart";
import { FlightTransferLayer, type ActiveFlightTransfer } from "./cart/FlightTransferLayer";
import { FirstPersonController, type TouchNavigationState } from "./navigation/FirstPersonController";
import { StoreCollisionWorld } from "./collision/collisionWorld";

export interface TelemetrySnapshot {
  fps: number;
  frameTimeMs: number;
  drawCalls: number;
  triangles: number;
  textures: number;
  geometries: number;
  cameraPosition: [number, number, number];
  totalShelfInstances: number;
}

const TelemetryProbe: React.FC<{
  totalShelfInstances: number;
  telemetryRef: React.MutableRefObject<TelemetrySnapshot>;
}> = ({ totalShelfInstances, telemetryRef }) => {
  const { gl, camera } = useThree();
  const frameTimesRef = useRef<number[]>([]);
  const lastTsRef = useRef(performance.now());

  useFrame(() => {
    const now = performance.now();
    const dt = now - lastTsRef.current;
    lastTsRef.current = now;
    if (dt > 0 && dt < 500) {
      frameTimesRef.current.push(dt);
      if (frameTimesRef.current.length > 60) frameTimesRef.current.shift();
    }
    const avgMs =
      frameTimesRef.current.length > 0
        ? frameTimesRef.current.reduce((a, b) => a + b, 0) / frameTimesRef.current.length
        : 16.67;
    telemetryRef.current = {
      fps: Number((1000 / Math.max(1, avgMs)).toFixed(1)),
      frameTimeMs: Number(avgMs.toFixed(2)),
      drawCalls: gl.info.render.calls,
      triangles: gl.info.render.triangles,
      textures: gl.info.memory.textures,
      geometries: gl.info.memory.geometries,
      cameraPosition: [
        Number(camera.position.x.toFixed(2)),
        Number(camera.position.y.toFixed(2)),
        Number(camera.position.z.toFixed(2)),
      ],
      totalShelfInstances,
    };
  });

  return null;
};

export interface SupermarketSceneProps {
  fixtures: StoreFixture[];
  placements: ShelfPlacement[];
  products: Product[];
  cartItems: CartItem[];
  pickedInstanceIds: Set<string>;
  hoveredInstance: ShelfInstance | null;
  locatedSku: string | null;
  activeTransfers: ActiveFlightTransfer[];
  quality: QualityConfig;
  pointerLockEnabled: boolean;
  controlsDisabled: boolean;
  teleportTarget: { position: [number, number, number]; yaw: number; pitch: number; seq: number } | null;
  touchStateRef: React.MutableRefObject<TouchNavigationState>;
  telemetryRef: React.MutableRefObject<TelemetrySnapshot>;
  onPointerLockChange: (locked: boolean) => void;
  onHoverInstance: (instance: ShelfInstance | null, product: Product | null) => void;
  onClickInstance: (instance: ShelfInstance, product: Product) => void;
  onTransferComplete: (transferId: string) => void;
  onOpenCart: () => void;
  onLayoutReady?: (info: {
    instances: ShelfInstance[];
    skuFocusPoints: Record<string, { position: [number, number, number]; lookFrom: [number, number, number]; yaw: number }>;
  }) => void;
  onPositionUpdate?: (pos: [number, number, number], yaw: number, pitch: number) => void;
}

export const SupermarketScene: React.FC<SupermarketSceneProps> = ({
  fixtures,
  placements,
  products,
  cartItems,
  pickedInstanceIds,
  hoveredInstance,
  locatedSku,
  activeTransfers,
  quality,
  pointerLockEnabled,
  controlsDisabled,
  teleportTarget,
  touchStateRef,
  telemetryRef,
  onPointerLockChange,
  onHoverInstance,
  onClickInstance,
  onTransferComplete,
  onOpenCart,
  onLayoutReady,
  onPositionUpdate,
}) => {
  const basketAnchorRef = useRef(new THREE.Vector3(0, 0.62, 11.7));

  const collisionWorld = useMemo(() => new StoreCollisionWorld(fixtures), [fixtures]);
  const shelfLayout = useMemo(
    () => generateShelfInstances(fixtures, placements, products),
    [fixtures, placements, products]
  );

  useEffect(() => {
    onLayoutReady?.({
      instances: shelfLayout.instances,
      skuFocusPoints: shelfLayout.skuFocusPoints,
    });
  }, [shelfLayout, onLayoutReady]);

  const locatedPosition = locatedSku ? shelfLayout.skuFocusPoints[locatedSku]?.position ?? null : null;

  return (
    <Canvas
      shadows={quality.shadows}
      dpr={quality.dpr}
      camera={{ fov: 62, near: 0.08, far: quality.maxDrawDistance, position: [0, 1.68, 12.6] }}
      gl={{
        antialias: true,
        powerPreference: "high-performance",
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.06,
      }}
      className="w-full h-full"
    >
      <color attach="background" args={["#181b20"]} />
      <fog attach="fog" args={["#1f2329", quality.maxDrawDistance * 0.58, quality.maxDrawDistance]} />

      {/* Balanced Store Architectural Lighting Rig */}
      <ambientLight intensity={0.44} color="#f5f0e8" />
      <hemisphereLight args={["#fff7ea", "#c8bfb2", 0.52]} />

      {/* Main soft shadow-casting store key light */}
      <directionalLight
        position={[4, 10, 6]}
        intensity={1.15}
        color="#fff6e6"
        castShadow={quality.shadows}
        shadow-mapSize-width={quality.shadowMapSize}
        shadow-mapSize-height={quality.shadowMapSize}
        shadow-camera-left={-16}
        shadow-camera-right={16}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
        shadow-bias={-0.0005}
      />

      {/* Department accent fill lights: Warm Produce (3000K), Cool Dairy (5200K), Cool East Freezers, Checkout */}
      <pointLight position={[-7.5, 3.1, 7.4]} intensity={14} distance={13} decay={2} color="#ffdfa8" />
      <pointLight position={[0, 3.0, -11.5]} intensity={16} distance={15} decay={2} color="#dff0ff" />
      <pointLight position={[10.2, 3.0, -1.8]} intensity={13} distance={13} decay={2} color="#e0f7ff" />
      <pointLight position={[7.5, 3.2, 9.5]} intensity={12} distance={13} decay={2} color="#fff5e4" />
      <pointLight position={[0, 3.4, -1.5]} intensity={12} distance={16} decay={2} color="#fff3dc" />

      <SupermarketHDRI />

      <Suspense fallback={null}>
        <SupermarketShell fixtures={fixtures} quality={quality} />
        <InstancedProductShelves
          products={products}
          instances={shelfLayout.instances}
          priceTags={shelfLayout.priceTags}
          pickedInstanceIds={pickedInstanceIds}
          hoveredInstance={hoveredInstance}
          locatedPosition={locatedPosition}
          castShadow={false}
          onHoverInstance={onHoverInstance}
          onClickInstance={onClickInstance}
        />
        <PhysicalShoppingCart
          items={cartItems}
          basketAnchorRef={basketAnchorRef}
          onOpenCart={onOpenCart}
        />
        <FlightTransferLayer
          transfers={activeTransfers}
          basketAnchorRef={basketAnchorRef}
          onTransferComplete={onTransferComplete}
        />
        {quality.shadows && (
          <ContactShadows
            position={[0, 0.005, 0]}
            opacity={0.34}
            scale={34}
            blur={2.2}
            far={2.6}
            frames={1}
          />
        )}
      </Suspense>

      <FirstPersonController
        collisionWorld={collisionWorld}
        pointerLockEnabled={pointerLockEnabled}
        onPointerLockChange={onPointerLockChange}
        disabled={controlsDisabled}
        maxDrawDistance={quality.maxDrawDistance}
        teleportTarget={teleportTarget}
        touchStateRef={touchStateRef}
        onPositionUpdate={onPositionUpdate}
      />

      <TelemetryProbe
        totalShelfInstances={shelfLayout.instances.length}
        telemetryRef={telemetryRef}
      />

      {quality.postProcessing && quality.ambientOcclusion && (
        <EffectComposer multisampling={quality.preset === "ultra" ? 4 : 0}>
          <N8AO halfRes aoRadius={0.65} intensity={1.05} distanceFalloff={0.8} />
          <Bloom
            mipmapBlur
            luminanceThreshold={0.9}
            intensity={quality.bloomIntensity}
          />
          <Vignette eskil={false} offset={0.22} darkness={0.32} />
        </EffectComposer>
      )}
      {quality.postProcessing && !quality.ambientOcclusion && (
        <EffectComposer multisampling={0}>
          <Bloom
            mipmapBlur
            luminanceThreshold={0.9}
            intensity={quality.bloomIntensity}
          />
          <Vignette eskil={false} offset={0.22} darkness={0.32} />
        </EffectComposer>
      )}
    </Canvas>
  );
};
