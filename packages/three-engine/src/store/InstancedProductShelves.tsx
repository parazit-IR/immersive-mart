import React, { useEffect, useMemo, useRef } from "react";
import { ThreeEvent, useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import type { Product, ProductArchetype, ShelfInstance } from "@immersive-mart/shared";
import type { ShelfPriceTagAnchor } from "./shelfLayout";

const ARCHETYPES: ProductArchetype[] = [
  "milk_gable_carton",
  "glass_bottle_tall",
  "beverage_can_sleek",
  "cereal_box_beveled",
  "yogurt_tub_lidded",
  "jar_glass_lidded",
  "standup_pouch",
  "egg_carton_molded",
  "cheese_butter_block",
  "produce_round",
  "produce_bunch",
  "bakery_loaf",
];

export function extractFirstGeometry(root: THREE.Object3D): THREE.BufferGeometry {
  let found: THREE.BufferGeometry | null = null;
  root.traverse((obj) => {
    if (!found && (obj as THREE.Mesh).isMesh && (obj as THREE.Mesh).geometry) {
      found = (obj as THREE.Mesh).geometry;
    }
  });
  return found ?? new THREE.BoxGeometry(1, 1, 1);
}

export function useArchetypeGeometries(): Record<ProductArchetype, THREE.BufferGeometry> {
  const g0 = useGLTF("/assets/models/products/milk_gable_carton.glb");
  const g1 = useGLTF("/assets/models/products/glass_bottle_tall.glb");
  const g2 = useGLTF("/assets/models/products/beverage_can_sleek.glb");
  const g3 = useGLTF("/assets/models/products/cereal_box_beveled.glb");
  const g4 = useGLTF("/assets/models/products/yogurt_tub_lidded.glb");
  const g5 = useGLTF("/assets/models/products/jar_glass_lidded.glb");
  const g6 = useGLTF("/assets/models/products/standup_pouch.glb");
  const g7 = useGLTF("/assets/models/products/egg_carton_molded.glb");
  const g8 = useGLTF("/assets/models/products/cheese_butter_block.glb");
  const g9 = useGLTF("/assets/models/products/produce_round.glb");
  const g10 = useGLTF("/assets/models/products/produce_bunch.glb");
  const g11 = useGLTF("/assets/models/products/bakery_loaf.glb");

  return useMemo(
    () => ({
      milk_gable_carton: extractFirstGeometry(g0.scene),
      glass_bottle_tall: extractFirstGeometry(g1.scene),
      beverage_can_sleek: extractFirstGeometry(g2.scene),
      cereal_box_beveled: extractFirstGeometry(g3.scene),
      yogurt_tub_lidded: extractFirstGeometry(g4.scene),
      jar_glass_lidded: extractFirstGeometry(g5.scene),
      standup_pouch: extractFirstGeometry(g6.scene),
      egg_carton_molded: extractFirstGeometry(g7.scene),
      cheese_butter_block: extractFirstGeometry(g8.scene),
      produce_round: extractFirstGeometry(g9.scene),
      produce_bunch: extractFirstGeometry(g10.scene),
      bakery_loaf: extractFirstGeometry(g11.scene),
    }),
    [g0, g1, g2, g3, g4, g5, g6, g7, g8, g9, g10, g11]
  );
}

for (const a of ARCHETYPES) {
  useGLTF.preload(`/assets/models/products/${a}.glb`);
}

function getMaterialParams(archetype: ProductArchetype): { metalness: number; roughness: number } {
  switch (archetype) {
    case "beverage_can_sleek":
      return { metalness: 0.48, roughness: 0.26 };
    case "glass_bottle_tall":
    case "jar_glass_lidded":
      return { metalness: 0.1, roughness: 0.18 };
    case "produce_round":
    case "produce_bunch":
      return { metalness: 0.0, roughness: 0.56 };
    case "bakery_loaf":
    case "egg_carton_molded":
      return { metalness: 0.0, roughness: 0.78 };
    default:
      return { metalness: 0.04, roughness: 0.42 };
  }
}

interface SkuInstancedBatchProps {
  product: Product;
  instances: ShelfInstance[];
  geometry: THREE.BufferGeometry;
  pickedInstanceIds: Set<string>;
  castShadow: boolean;
  onHoverInstance: (instance: ShelfInstance | null, product: Product | null) => void;
  onClickInstance: (instance: ShelfInstance, product: Product) => void;
}

const SkuInstancedBatch: React.FC<SkuInstancedBatchProps> = ({
  product,
  instances,
  geometry,
  pickedInstanceIds,
  castShadow,
  onHoverInstance,
  onClickInstance,
}) => {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const texture = useMemo(() => {
    const loader = new THREE.TextureLoader();
    const tex = loader.load(product.textureUrl);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }, [product.textureUrl]);

  useEffect(() => {
    return () => {
      texture.dispose();
    };
  }, [texture]);

  const matParams = useMemo(() => getMaterialParams(product.archetype), [product.archetype]);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < instances.length; i++) {
      const inst = instances[i];
      const isHidden = pickedInstanceIds.has(inst.instanceId) || !product.available;
      dummy.position.set(inst.position[0], inst.position[1], inst.position[2]);
      dummy.rotation.set(inst.rotation[0], inst.rotation[1], inst.rotation[2]);
      if (isHidden) {
        dummy.scale.set(0, 0, 0);
      } else {
        dummy.scale.set(inst.scale[0], inst.scale[1], inst.scale[2]);
      }
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [instances, pickedInstanceIds, product.available]);

  const handlePointerOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (e.instanceId === undefined) return;
    const inst = instances[e.instanceId];
    if (!inst || pickedInstanceIds.has(inst.instanceId)) return;
    document.body.style.cursor = "pointer";
    onHoverInstance(inst, product);
  };

  const handlePointerOut = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    document.body.style.cursor = "auto";
    onHoverInstance(null, null);
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.instanceId === undefined) return;
    const inst = instances[e.instanceId];
    if (!inst || pickedInstanceIds.has(inst.instanceId)) return;
    onClickInstance(inst, product);
  };

  if (instances.length === 0) return null;

  return (
    <instancedMesh
      ref={meshRef}
      args={[geometry, undefined, instances.length]}
      castShadow={castShadow}
      receiveShadow={castShadow}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
      onClick={handleClick}
      name={`sku-batch-${product.sku}`}
    >
      <meshStandardMaterial
        map={texture}
        metalness={matParams.metalness}
        roughness={matParams.roughness}
      />
    </instancedMesh>
  );
};

const ShelfPriceTag: React.FC<{ tag: ShelfPriceTagAnchor }> = ({ tag }) => {
  const tex = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 84;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = tag.discountPercent > 0 ? "#fef3c7" : "#f8fafc";
      ctx.fillRect(0, 0, 256, 84);
      ctx.fillStyle = tag.discountPercent > 0 ? "#b45309" : "#0f172a";
      ctx.fillRect(0, 0, 256, 22);
      ctx.fillStyle = "#ffffff";
      ctx.font = "700 13px Inter, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(tag.brand.toUpperCase().slice(0, 20), 10, 15);
      if (tag.discountPercent > 0) {
        ctx.textAlign = "right";
        ctx.fillText(`-${tag.discountPercent}%`, 246, 15);
      }
      ctx.fillStyle = "#111827";
      ctx.font = "600 15px Inter, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(tag.productName.slice(0, 22), 10, 46);
      ctx.fillStyle = "#047857";
      ctx.font = "800 28px Inter, sans-serif";
      ctx.textAlign = "right";
      ctx.fillText(`$${tag.effectivePrice.toFixed(2)}`, 246, 72);
    }
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [tag.brand, tag.productName, tag.effectivePrice, tag.discountPercent]);

  useEffect(() => () => tex.dispose(), [tex]);

  return (
    <mesh position={tag.position} rotation={[0, tag.rotationY, 0]} raycast={() => null}>
      <planeGeometry args={[0.26, 0.085]} />
      <meshStandardMaterial map={tex} roughness={0.4} />
    </mesh>
  );
};

const LocatorBeacon: React.FC<{ position: [number, number, number] }> = ({ position }) => {
  const ringRef = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (ringRef.current) {
      const s = 1 + Math.sin(clock.elapsedTime * 4) * 0.14;
      ringRef.current.scale.set(s, s, 1);
      ringRef.current.position.y = position[1] + 0.35 + Math.sin(clock.elapsedTime * 3) * 0.08;
    }
  });
  return (
    <group raycast={() => null}>
      <mesh position={[position[0], 1.8, position[2]]}>
        <cylinderGeometry args={[0.04, 0.12, 3.6, 16, 1, true]} />
        <meshBasicMaterial color="#10b981" transparent opacity={0.28} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh ref={ringRef} position={[position[0], position[1] + 0.35, position[2]]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.18, 0.24, 24]} />
        <meshBasicMaterial color="#34d399" side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
};

export interface InstancedProductShelvesProps {
  products: Product[];
  instances: ShelfInstance[];
  priceTags: ShelfPriceTagAnchor[];
  pickedInstanceIds: Set<string>;
  hoveredInstance: ShelfInstance | null;
  locatedPosition: [number, number, number] | null;
  castShadow: boolean;
  onHoverInstance: (instance: ShelfInstance | null, product: Product | null) => void;
  onClickInstance: (instance: ShelfInstance, product: Product) => void;
}

export const InstancedProductShelves: React.FC<InstancedProductShelvesProps> = ({
  products,
  instances,
  priceTags,
  pickedInstanceIds,
  hoveredInstance,
  locatedPosition,
  castShadow,
  onHoverInstance,
  onClickInstance,
}) => {
  const geometries = useArchetypeGeometries();

  const grouped = useMemo(() => {
    const map = new Map<string, ShelfInstance[]>();
    for (const inst of instances) {
      let arr = map.get(inst.sku);
      if (!arr) {
        arr = [];
        map.set(inst.sku, arr);
      }
      arr.push(inst);
    }
    return map;
  }, [instances]);

  return (
    <group name="instanced-grocery-shelves">
      {products.map((product) => {
        const skuInstances = grouped.get(product.sku) ?? [];
        return (
          <SkuInstancedBatch
            key={product.sku}
            product={product}
            instances={skuInstances}
            geometry={geometries[product.archetype]}
            pickedInstanceIds={pickedInstanceIds}
            castShadow={castShadow}
            onHoverInstance={onHoverInstance}
            onClickInstance={onClickInstance}
          />
        );
      })}

      {/* Per-Instance Subtle Hover Highlight Outline (NEVER highlights the whole shelf) */}
      {hoveredInstance && (
        <mesh
          position={hoveredInstance.position}
          rotation={hoveredInstance.rotation}
          scale={[
            hoveredInstance.scale[0] * 1.07,
            hoveredInstance.scale[1] * 1.07,
            hoveredInstance.scale[2] * 1.07,
          ]}
          raycast={() => null}
        >
          <boxGeometry args={[1, 1, 1]} />
          <meshBasicMaterial color="#34d399" wireframe transparent opacity={0.92} />
        </mesh>
      )}

      {/* Readable Shelf-Edge Price Labels */}
      {priceTags.map((tag) => (
        <ShelfPriceTag key={tag.id} tag={tag} />
      ))}

      {/* Active Search / Catalog Waypoint Locator */}
      {locatedPosition && <LocatorBeacon position={locatedPosition} />}
    </group>
  );
};
