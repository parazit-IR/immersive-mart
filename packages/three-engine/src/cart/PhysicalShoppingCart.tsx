import React, { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import type { CartItem } from "@immersive-mart/shared";
import { packCartItemsDeterministically, type PackedCartSlot } from "./cartPacker";
import { useArchetypeGeometries } from "../store/InstancedProductShelves";
import { TROLLEY_FORWARD_OFFSET } from "../collision/collisionWorld";

const PackedBasketItem: React.FC<{
  slot: PackedCartSlot;
  geometry: THREE.BufferGeometry;
}> = ({ slot, geometry }) => {
  const texture = useMemo(() => {
    const tex = new THREE.TextureLoader().load(slot.textureUrl);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }, [slot.textureUrl]);

  useEffect(() => () => texture.dispose(), [texture]);

  return (
    <mesh
      position={slot.position}
      rotation={[0, slot.rotationY, 0]}
      scale={slot.sizeMeters}
      castShadow
      receiveShadow
      name={`cart-item-${slot.slotKey}`}
    >
      <primitive object={geometry} attach="geometry" />
      <meshStandardMaterial map={texture} roughness={0.36} metalness={0.08} />
    </mesh>
  );
};

export interface PhysicalShoppingCartProps {
  items: CartItem[];
  basketAnchorRef: React.MutableRefObject<THREE.Vector3>;
  onOpenCart?: () => void;
}

/**
 * Realistic metal shopping trolley positioned smoothly in front of the shopper.
 * Follows camera movement, applies spring-damped yaw lag on turns, and renders
 * deterministically packed 3D grocery items synchronized strictly with logical cart state.
 */
export const PhysicalShoppingCart: React.FC<PhysicalShoppingCartProps> = ({
  items,
  basketAnchorRef,
  onOpenCart,
}) => {
  const { camera } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const smoothedYawRef = useRef(0);
  const initializedRef = useRef(false);

  const trolleyGltf = useGLTF("/assets/models/shopping_trolley.glb");
  const trolleyClone = useMemo(() => {
    const c = trolleyGltf.scene.clone(true);
    c.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    return c;
  }, [trolleyGltf.scene]);

  const geometries = useArchetypeGeometries();

  const packing = useMemo(() => {
    return packCartItemsDeterministically(
      items.map((it) => ({
        sku: it.sku,
        archetype: it.archetype,
        packageColorHex: it.packageColorHex,
        accentColorHex: it.accentColorHex,
        textureUrl: it.textureUrl,
        dimensionsCm: it.dimensionsCm,
        quantity: it.quantity,
      }))
    );
  }, [items]);

  const handleBadgeTex = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "#064e3b";
      ctx.fillRect(0, 0, 256, 64);
      ctx.fillStyle = "#ecfdf5";
      ctx.font = "700 22px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const label =
        packing.overflowCount > 0
          ? `CART: ${packing.visibleSlots.length}+${packing.overflowCount} MORE`
          : `VERDANT · ${packing.totalLogicalUnits} ITEM${packing.totalLogicalUnits === 1 ? "" : "S"}`;
      ctx.fillText(label, 128, 32);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [packing.overflowCount, packing.visibleSlots.length, packing.totalLogicalUnits]);

  useEffect(() => () => handleBadgeTex.dispose(), [handleBadgeTex]);

  const forwardVec = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, delta) => {
    const grp = groupRef.current;
    if (!grp) return;

    camera.getWorldDirection(forwardVec);
    forwardVec.y = 0;
    if (forwardVec.lengthSq() < 1e-5) {
      forwardVec.set(0, 0, -1);
    } else {
      forwardVec.normalize();
    }

    const targetYaw = Math.atan2(-forwardVec.x, -forwardVec.z);
    if (!initializedRef.current) {
      smoothedYawRef.current = targetYaw;
      initializedRef.current = true;
    } else {
      // Shortest-angle spring-damped yaw lag for natural trolley caster feel
      let diff = targetYaw - smoothedYawRef.current;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      smoothedYawRef.current += diff * Math.min(1, delta * 9.5);
    }

    const tx = camera.position.x + forwardVec.x * TROLLEY_FORWARD_OFFSET;
    const tz = camera.position.z + forwardVec.z * TROLLEY_FORWARD_OFFSET;

    grp.position.set(tx, 0, tz);
    grp.rotation.y = smoothedYawRef.current;

    // Publish world-space basket interior target center for 3D flight transfers
    basketAnchorRef.current.set(tx, 0.62, tz);
  });

  return (
    <group
      ref={groupRef}
      name="physical-shopping-trolley"
      onClick={(e) => {
        e.stopPropagation();
        onOpenCart?.();
      }}
    >
      <primitive object={trolleyClone} />

      {/* Handle digital item-count nameplate */}
      <mesh position={[0, 0.99, 0.4]} rotation={[-0.55, 0, 0]} raycast={() => null}>
        <planeGeometry args={[0.26, 0.065]} />
        <meshStandardMaterial map={handleBadgeTex} roughness={0.35} />
      </mesh>

      {/* Deterministically packed 3D grocery items sitting physically inside the wire basket floor (Y=0.45) */}
      <group position={[0, 0.45, 0]} name="trolley-packed-items">
        {packing.visibleSlots.map((slot) => (
          <PackedBasketItem key={slot.slotKey} slot={slot} geometry={geometries[slot.archetype]} />
        ))}
      </group>
    </group>
  );
};
