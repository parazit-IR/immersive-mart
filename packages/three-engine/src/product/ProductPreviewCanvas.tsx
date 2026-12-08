import React, { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import type { Product } from "@immersive-mart/shared";
import { extractFirstGeometry } from "../store/InstancedProductShelves";

const RotatingProductMesh: React.FC<{ product: Product }> = ({ product }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const gltf = useGLTF(product.modelUrl);
  const geometry = useMemo(() => extractFirstGeometry(gltf.scene), [gltf.scene]);

  const texture = useMemo(() => {
    const tex = new THREE.TextureLoader().load(product.textureUrl);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }, [product.textureUrl]);

  useEffect(() => () => texture.dispose(), [texture]);

  // Normalize max dimension to ~1.45 units for balanced inspector framing
  const scale = useMemo<[number, number, number]>(() => {
    const maxDim = Math.max(
      product.dimensionsCm.width,
      product.dimensionsCm.height,
      product.dimensionsCm.depth,
      1
    );
    const factor = 1.45 / maxDim;
    return [
      product.dimensionsCm.width * factor,
      product.dimensionsCm.height * factor,
      product.dimensionsCm.depth * factor,
    ];
  }, [product.dimensionsCm]);

  useFrame((_, delta) => {
    if (meshRef.current) {
      meshRef.current.rotation.y += delta * 0.45;
    }
  });

  return (
    <mesh ref={meshRef} scale={scale} castShadow>
      <primitive object={geometry} attach="geometry" />
      <meshStandardMaterial map={texture} roughness={0.32} metalness={0.12} />
    </mesh>
  );
};

export const ProductPreviewCanvas: React.FC<{ product: Product }> = ({ product }) => {
  return (
    <div className="relative w-full h-56 rounded-xl overflow-hidden bg-gradient-to-b from-stone-800/90 to-stone-950 border border-white/10">
      <Canvas
        camera={{ position: [0, 0.35, 2.35], fov: 38 }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.08 }}
      >
        <ambientLight intensity={0.75} />
        <directionalLight position={[3, 4, 4]} intensity={1.4} color="#fff7eb" />
        <directionalLight position={[-3, 2, -2]} intensity={0.65} color="#dbeafe" />
        <Suspense fallback={null}>
          <RotatingProductMesh product={product} />
        </Suspense>
        <OrbitControls enablePan={false} minDistance={1.4} maxDistance={3.8} />
      </Canvas>
      <span className="pointer-events-none absolute bottom-2 right-2.5 text-[11px] text-stone-300/80 bg-black/45 px-2 py-0.5 rounded-md">
        Drag to rotate 360°
      </span>
    </div>
  );
};
