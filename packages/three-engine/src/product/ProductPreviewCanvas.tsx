import React, { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import type { Product } from "@immersive-mart/shared";
import { extractFirstGeometry } from "../store/InstancedProductShelves";

const RotatingProductMesh: React.FC<{ product: Product }> = ({ product }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const gltf = useGLTF(product.modelUrl);
  // Clone geometry & create context-local texture so WebGL Context #2 never collides with main Canvas context
  const geometry = useMemo(() => extractFirstGeometry(gltf.scene).clone(), [gltf.scene]);
  const texture = useMemo(() => {
    const tex = new THREE.TextureLoader().load(product.textureUrl);
    tex.flipY = false;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }, [product.textureUrl]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      texture.dispose();
    };
  }, [geometry, texture]);

  const scale = useMemo<[number, number, number]>(() => {
    const maxDim = Math.max(
      product.dimensionsCm.width,
      product.dimensionsCm.height,
      product.dimensionsCm.depth,
      1
    );
    const factor = 1.55 / maxDim;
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
    <mesh ref={meshRef} geometry={geometry} scale={scale} rotation={[0.08, -0.35, 0]}>
      <meshStandardMaterial map={texture} roughness={0.3} metalness={0.12} />
    </mesh>
  );
};

export const ProductPreviewCanvas: React.FC<{ product: Product }> = ({ product }) => {
  return (
    <div className="relative w-full h-56 rounded-xl overflow-hidden bg-gradient-to-b from-stone-800/95 to-stone-950 border border-white/15">
      <Canvas
        camera={{ position: [0, 0.28, 2.35], fov: 38 }}
        gl={{
          antialias: true,
          preserveDrawingBuffer: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.15,
        }}
      >
        <color attach="background" args={["#1f242c"]} />
        <ambientLight intensity={1.1} />
        <directionalLight position={[3, 4, 4]} intensity={1.65} color="#fff7eb" />
        <directionalLight position={[-3, 2, -2]} intensity={0.9} color="#dbeafe" />
        <Suspense fallback={null}>
          <RotatingProductMesh product={product} />
        </Suspense>
        <OrbitControls enablePan={false} minDistance={1.4} maxDistance={3.8} />
      </Canvas>
      <span className="pointer-events-none absolute bottom-2 right-2.5 text-[11px] text-stone-200/90 bg-black/55 px-2 py-0.5 rounded-md">
        Drag to rotate 360°
      </span>
    </div>
  );
};
