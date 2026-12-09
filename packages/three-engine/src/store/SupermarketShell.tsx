import React, { useEffect, useMemo } from "react";
import { MeshReflectorMaterial, useGLTF, useTexture } from "@react-three/drei";
import * as THREE from "three";
import type { QualityConfig, StoreFixture } from "@immersive-mart/shared";

function makeSignTexture(
  title: string,
  subtitle: string,
  bgColor: string,
  accentColor: string,
  width = 1024,
  height = 240
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = accentColor;
    ctx.fillRect(0, height - 16, width, 16);
    ctx.fillStyle = "#f8fafc";
    ctx.font = "700 66px Inter, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(title, width / 2, height * 0.4, width - 96);
    if (subtitle) {
      ctx.fillStyle = "#cbd5e1";
      ctx.font = "600 28px Inter, system-ui, sans-serif";
      ctx.fillText(subtitle, width / 2, height * 0.74, width - 96);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

const DepartmentSign: React.FC<{
  title: string;
  subtitle?: string;
  position: [number, number, number];
  rotation?: [number, number, number];
  size?: [number, number];
  bgColor?: string;
  accentColor?: string;
}> = ({
  title,
  subtitle = "",
  position,
  rotation = [0, 0, 0],
  size = [4.6, 1.05],
  bgColor = "#14261c",
  accentColor = "#22c55e",
}) => {
  const tex = useMemo(
    () => makeSignTexture(title, subtitle, bgColor, accentColor),
    [title, subtitle, bgColor, accentColor]
  );
  useEffect(() => () => tex.dispose(), [tex]);
  return (
    <group position={position} rotation={rotation}>
      <mesh castShadow>
        <boxGeometry args={[size[0], size[1], 0.1]} />
        <meshStandardMaterial color="#181b20" metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0, 0.056]}>
        <planeGeometry args={[size[0] - 0.12, size[1] - 0.12]} />
        <meshStandardMaterial
          map={tex}
          emissiveMap={tex}
          emissive="#ffffff"
          emissiveIntensity={0.42}
          roughness={0.35}
        />
      </mesh>
    </group>
  );
};

const HangingAisleSign: React.FC<{
  aisleNum: string;
  subtitle: string;
  position: [number, number, number];
}> = ({ aisleNum, subtitle, position }) => {
  const tex = useMemo(
    () => makeSignTexture(aisleNum, subtitle, "#172026", "#10b981", 1024, 280),
    [aisleNum, subtitle]
  );
  useEffect(() => () => tex.dispose(), [tex]);
  return (
    <group position={position}>
      {/* Suspension rods to ceiling */}
      <mesh position={[-0.95, 0.72, 0]}>
        <cylinderGeometry args={[0.012, 0.012, 1.1, 8]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.25} />
      </mesh>
      <mesh position={[0.95, 0.72, 0]}>
        <cylinderGeometry args={[0.012, 0.012, 1.1, 8]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.25} />
      </mesh>
      {/* Double-sided board */}
      <mesh>
        <boxGeometry args={[2.3, 0.68, 0.08]} />
        <meshStandardMaterial color="#181b20" metalness={0.5} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0, 0.045]}>
        <planeGeometry args={[2.2, 0.6]} />
        <meshStandardMaterial map={tex} emissiveMap={tex} emissive="#ffffff" emissiveIntensity={0.38} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0, -0.045]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[2.2, 0.6]} />
        <meshStandardMaterial map={tex} emissiveMap={tex} emissive="#ffffff" emissiveIntensity={0.38} roughness={0.35} />
      </mesh>
    </group>
  );
};

const GlassCoolerUnit: React.FC<{ fixture: StoreFixture }> = ({ fixture }) => {
  const width = fixture.widthM;
  const depth = fixture.depthM;
  const height = fixture.heightM;
  const doorCount = 4;
  const doorW = (width - 0.24) / doorCount;

  return (
    <group position={[fixture.posX, fixture.posY, fixture.posZ]} rotation={[0, fixture.rotY, 0]}>
      {/* Dark insulated frame */}
      <mesh position={[0, 0.16, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, 0.32, depth]} />
        <meshStandardMaterial color="#1c222b" metalness={0.65} roughness={0.34} />
      </mesh>
      <mesh position={[0, height / 2, -depth / 2 + 0.06]} receiveShadow>
        <boxGeometry args={[width, height, 0.12]} />
        <meshStandardMaterial color="#f1f5f9" roughness={0.3} />
      </mesh>
      <mesh position={[0, height - 0.12, 0]} castShadow>
        <boxGeometry args={[width, 0.24, depth]} />
        <meshStandardMaterial color="#181e27" metalness={0.6} roughness={0.35} />
      </mesh>
      <mesh position={[-width / 2 + 0.05, height / 2, 0]}>
        <boxGeometry args={[0.1, height, depth]} />
        <meshStandardMaterial color="#1f2630" metalness={0.65} roughness={0.35} />
      </mesh>
      <mesh position={[width / 2 - 0.05, height / 2, 0]}>
        <boxGeometry args={[0.1, height, depth]} />
        <meshStandardMaterial color="#1f2630" metalness={0.65} roughness={0.35} />
      </mesh>

      {/* Interior shelves */}
      {[0.38, 0.84, 1.3, 1.74].map((sy) => (
        <mesh key={sy} position={[0, sy, -0.04]} receiveShadow>
          <boxGeometry args={[width - 0.22, 0.03, depth - 0.22]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.35} roughness={0.35} />
        </mesh>
      ))}

      {/* Vertical cool 5200K LED columns + Mullions + Reflective Glass Panes */}
      {Array.from({ length: doorCount + 1 }).map((_, idx) => {
        const mx = -width / 2 + 0.12 + idx * doorW;
        return (
          <group key={idx} position={[mx, 1.15, depth / 2 - 0.02]}>
            <mesh>
              <boxGeometry args={[0.045, 1.82, 0.05]} />
              <meshStandardMaterial color="#11161d" metalness={0.75} roughness={0.28} />
            </mesh>
            {/* Internal LED glow strip */}
            <mesh position={[0, 0, -0.04]}>
              <boxGeometry args={[0.02, 1.72, 0.015]} />
              <meshStandardMaterial color="#e0f2fe" emissive="#bae6fd" emissiveIntensity={2.6} toneMapped={false} />
            </mesh>
          </group>
        );
      })}

      {/* Chrome door handles & semi-reflective low-iron glass doors (raycast-disabled so shoppers click products inside!) */}
      {Array.from({ length: doorCount }).map((_, idx) => {
        const cx = -width / 2 + 0.12 + (idx + 0.5) * doorW;
        return (
          <group key={`door-${idx}`} position={[cx, 1.15, depth / 2 - 0.01]}>
            <mesh raycast={() => null}>
              <planeGeometry args={[doorW - 0.06, 1.76]} />
              <meshPhysicalMaterial
                color="#dbeafe"
                transparent
                opacity={0.14}
                roughness={0.05}
                metalness={0.12}
                reflectivity={0.9}
                depthWrite={false}
              />
            </mesh>
            {/* Vertical brushed chrome handle */}
            <mesh position={[doorW * 0.38, -0.05, 0.045]} castShadow>
              <cylinderGeometry args={[0.014, 0.014, 0.42, 12]} />
              <meshStandardMaterial color="#e2e8f0" metalness={0.92} roughness={0.18} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};

export interface SupermarketShellProps {
  fixtures: StoreFixture[];
  quality: QualityConfig;
}

export const SupermarketShell: React.FC<SupermarketShellProps> = ({ fixtures, quality }) => {
  const [terrazzoAlbedo, terrazzoNormal, terrazzoRough, birchAlbedo, birchRough] = useTexture([
    "/assets/textures/terrazzo_albedo.png",
    "/assets/textures/terrazzo_normal.png",
    "/assets/textures/terrazzo_roughness.png",
    "/assets/textures/birch_slats_albedo.png",
    "/assets/textures/birch_slats_roughness.png",
  ]);

  useMemo(() => {
    for (const tex of [terrazzoAlbedo, terrazzoNormal, terrazzoRough]) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(14, 16);
      tex.anisotropy = 8;
    }
    terrazzoAlbedo.colorSpace = THREE.SRGBColorSpace;

    for (const tex of [birchAlbedo, birchRough]) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(10, 1);
      tex.anisotropy = 4;
    }
    birchAlbedo.colorSpace = THREE.SRGBColorSpace;
  }, [terrazzoAlbedo, terrazzoNormal, terrazzoRough, birchAlbedo, birchRough]);

  const gondolaGltf = useGLTF("/assets/models/gondola_shelf.glb");
  const dairyGltf = useGLTF("/assets/models/dairy_fridge.glb");
  const produceGltf = useGLTF("/assets/models/produce_island.glb");
  const checkoutGltf = useGLTF("/assets/models/checkout_counter.glb");
  const trolleyGltf = useGLTF("/assets/models/shopping_trolley.glb");

  const fixtureClones = useMemo(() => {
    return fixtures.map((f) => {
      let src: THREE.Object3D | null = null;
      if (f.fixtureType === "gondola") src = gondolaGltf.scene;
      else if (f.fixtureType === "dairy_fridge") src = dairyGltf.scene;
      else if (f.fixtureType === "produce_island") src = produceGltf.scene;
      else if (f.fixtureType === "checkout_counter") src = checkoutGltf.scene;
      if (!src) return { fixture: f, clone: null };
      const clone = src.clone(true);
      clone.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          child.castShadow = quality.shadows;
          child.receiveShadow = quality.shadows;
        }
      });
      return { fixture: f, clone };
    });
  }, [fixtures, gondolaGltf.scene, dairyGltf.scene, produceGltf.scene, checkoutGltf.scene, quality.shadows]);

  const parkedTrolleys = useMemo(() => {
    return [0, 1, 2].map((idx) => {
      const c = trolleyGltf.scene.clone(true);
      c.position.set(-10.8 + (idx - 1) * 0.72, 0, 13.0);
      c.rotation.y = Math.PI;
      return c;
    });
  }, [trolleyGltf.scene]);

  return (
    <group name="supermarket-architecture">
      {/* === FLOOR: Honed Terrazzo Tiles (Planar Reflections on High/Ultra) === */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[28, 32]} />
        {quality.floorReflector ? (
          <MeshReflectorMaterial
            mirror={0.22}
            blur={[360, 120]}
            resolution={quality.reflectorResolution}
            mixBlur={1.0}
            mixStrength={0.45}
            roughness={0.48}
            depthScale={0.5}
            minDepthThreshold={0.4}
            maxDepthThreshold={1.4}
            map={terrazzoAlbedo}
            normalMap={terrazzoNormal}
            roughnessMap={terrazzoRough}
            metalness={0.04}
          />
        ) : (
          <meshStandardMaterial
            map={terrazzoAlbedo}
            normalMap={terrazzoNormal}
            roughnessMap={terrazzoRough}
            roughness={0.34}
            metalness={0.04}
          />
        )}
      </mesh>

      {/* Entrance recessed charcoal welcome mat */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 14.3]} receiveShadow>
        <planeGeometry args={[5.2, 2.1]} />
        <meshStandardMaterial color="#1f2329" roughness={0.92} />
      </mesh>

      {/* === CEILING PLENUM, ACOUSTIC BAFFLES & LINEAR 3800K LED TRACKS === */}
      <mesh position={[0, 4.6, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[28, 32]} />
        <meshStandardMaterial color="#23262c" roughness={0.88} metalness={0.08} />
      </mesh>

      {/* Exposed metallic HVAC ducts */}
      {[-8.5, 0, 8.5].map((dx) => (
        <mesh key={`duct-${dx}`} position={[dx, 4.28, -1]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.24, 0.24, 28, 16]} />
          <meshStandardMaterial color="#3c424c" metalness={0.62} roughness={0.42} />
        </mesh>
      ))}

      {/* Continuous suspended linear LED light fixtures aligned over every aisle */}
      {[-9.5, -4.0, 0.0, 4.0, 9.5].map((lx) => (
        <group key={`led-track-${lx}`} position={[lx, 3.92, -1.0]}>
          <mesh>
            <boxGeometry args={[0.14, 0.07, 25.5]} />
            <meshStandardMaterial color="#1b1e24" metalness={0.7} roughness={0.35} />
          </mesh>
          <mesh position={[0, -0.04, 0]}>
            <boxGeometry args={[0.1, 0.018, 25.3]} />
            <meshStandardMaterial color="#fffaf0" emissive="#fff3db" emissiveIntensity={2.3} toneMapped={false} />
          </mesh>
        </group>
      ))}

      {/* Warm copper-lined pendant lamps hanging over Fresh Produce Islands */}
      {[-9.5, -5.4].map((px) =>
        [6.2, 8.6].map((pz) => (
          <group key={`pendant-${px}-${pz}`} position={[px, 2.88, pz]}>
            <mesh position={[0, 0.85, 0]}>
              <cylinderGeometry args={[0.012, 0.012, 1.7, 8]} />
              <meshStandardMaterial color="#1c1917" />
            </mesh>
            <mesh castShadow>
              <coneGeometry args={[0.26, 0.24, 24, 1, true]} />
              <meshStandardMaterial color="#22252a" metalness={0.7} roughness={0.35} side={THREE.DoubleSide} />
            </mesh>
            <mesh position={[0, -0.06, 0]}>
              <sphereGeometry args={[0.08, 12, 12]} />
              <meshStandardMaterial color="#ffedd5" emissive="#fbbf24" emissiveIntensity={2.8} toneMapped={false} />
            </mesh>
          </group>
        ))
      )}

      {/* === PERIMETER WALLS (Plaster Lower + Birch Acoustic Slats Upper) === */}
      {/* North / Back Wall (Z = -15.8) */}
      <mesh position={[0, 1.2, -15.8]} receiveShadow>
        <boxGeometry args={[28, 2.4, 0.25]} />
        <meshStandardMaterial color="#ece7de" roughness={0.78} />
      </mesh>
      <mesh position={[0, 3.5, -15.76]}>
        <boxGeometry args={[28, 2.2, 0.16]} />
        <meshStandardMaterial map={birchAlbedo} roughnessMap={birchRough} roughness={0.58} />
      </mesh>

      {/* West Wall (X = -14.0) */}
      <mesh position={[-14.0, 1.2, 0]} receiveShadow>
        <boxGeometry args={[0.25, 2.4, 32]} />
        <meshStandardMaterial color="#ece7de" roughness={0.78} />
      </mesh>
      <mesh position={[-13.94, 3.5, 0]}>
        <boxGeometry args={[0.16, 2.2, 32]} />
        <meshStandardMaterial map={birchAlbedo} roughnessMap={birchRough} roughness={0.58} />
      </mesh>

      {/* East Wall (X = +14.0) */}
      <mesh position={[14.0, 1.2, 0]} receiveShadow>
        <boxGeometry args={[0.25, 2.4, 32]} />
        <meshStandardMaterial color="#ece7de" roughness={0.78} />
      </mesh>
      <mesh position={[13.94, 3.5, 0]}>
        <boxGeometry args={[0.16, 2.2, 32]} />
        <meshStandardMaterial map={birchAlbedo} roughnessMap={birchRough} roughness={0.58} />
      </mesh>

      {/* South / Entrance Wall (Z = +15.8) with Full-Height Glass Sliding Doors & Daylight Atrium */}
      <mesh position={[-9.5, 2.3, 15.8]}>
        <boxGeometry args={[9.0, 4.6, 0.25]} />
        <meshStandardMaterial color="#ece7de" roughness={0.76} />
      </mesh>
      <mesh position={[9.5, 2.3, 15.8]}>
        <boxGeometry args={[9.0, 4.6, 0.25]} />
        <meshStandardMaterial color="#ece7de" roughness={0.76} />
      </mesh>
      <mesh position={[0, 3.9, 15.8]}>
        <boxGeometry args={[10.0, 1.4, 0.25]} />
        <meshStandardMaterial color="#1a2c22" roughness={0.45} />
      </mesh>
      {/* Glass sliding storefront & soft exterior daylight backdrop */}
      <mesh position={[0, 1.6, 16.05]}>
        <planeGeometry args={[10.2, 3.4]} />
        <meshBasicMaterial color="#dfeef7" />
      </mesh>
      <mesh position={[0, 1.6, 15.78]} raycast={() => null}>
        <planeGeometry args={[9.8, 3.2]} />
        <meshPhysicalMaterial color="#e0f2fe" transparent opacity={0.22} roughness={0.05} metalness={0.1} />
      </mesh>
      {[-4.8, -2.2, 0, 2.2, 4.8].map((mx) => (
        <mesh key={`mullion-${mx}`} position={[mx, 1.6, 15.75]}>
          <boxGeometry args={[0.09, 3.2, 0.14]} />
          <meshStandardMaterial color="#272c33" metalness={0.82} roughness={0.28} />
        </mesh>
      ))}
      {/* Entrance stainless bollards */}
      {[-2.4, 2.4].map((bx) => (
        <mesh key={`bollard-${bx}`} position={[bx, 0.48, 14.9]} castShadow>
          <cylinderGeometry args={[0.065, 0.065, 0.96, 16]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.88} roughness={0.22} />
        </mesh>
      ))}

      {/* === ARCHITECTURAL DEPARTMENT & HANGING AISLE SIGNAGE === */}
      <DepartmentSign
        title="VERDANT MARKET"
        subtitle="ORGANIC GROCER · ARTISAN PROVISIONS"
        position={[0, 3.85, 15.55]}
        rotation={[0, Math.PI, 0]}
        size={[6.4, 1.1]}
        bgColor="#0f291e"
        accentColor="#34d399"
      />
      <DepartmentSign
        title="DAIRY & CHILLED"
        subtitle="ALPINE MILK · YOGURT · FARMHOUSE CHEESE · EGGS"
        position={[0, 3.45, -15.58]}
        size={[7.4, 1.08]}
        bgColor="#10253b"
        accentColor="#38bdf8"
      />
      <DepartmentSign
        title="FRESH PRODUCE"
        subtitle="LOCAL ORCHARDS · HARVESTED DAILY"
        position={[-13.75, 3.45, 7.4]}
        rotation={[0, Math.PI / 2, 0]}
        size={[6.2, 1.05]}
        bgColor="#143321"
        accentColor="#4ade80"
      />
      <DepartmentSign
        title="BEVERAGES & FROZEN"
        subtitle="COLD-PRESSED · CRAFT SODAS · GELATO"
        position={[13.75, 3.45, -1.8]}
        rotation={[0, -Math.PI / 2, 0]}
        size={[6.6, 1.05]}
        bgColor="#132a33"
        accentColor="#2dd4bf"
      />
      <DepartmentSign
        title="EXPRESS CHECKOUT"
        subtitle="LANES 1 – 3 · CONTACTLESS READY"
        position={[7.8, 3.45, 15.55]}
        rotation={[0, Math.PI, 0]}
        size={[5.4, 1.0]}
        bgColor="#18222a"
        accentColor="#10b981"
      />

      {/* Double-sided suspended aisle directory signs */}
      <HangingAisleSign aisleNum="AISLE 1" subtitle="PANTRY · PASTA · OILS" position={[-4.0, 3.25, 2.2]} />
      <HangingAisleSign aisleNum="AISLE 2" subtitle="BREAKFAST · COFFEE · BAKERY" position={[0.0, 3.25, 2.2]} />
      <HangingAisleSign aisleNum="AISLE 3" subtitle="SNACKS · BEVERAGES" position={[4.0, 3.25, 2.2]} />

      {/* === STORE FIXTURES (Blender GLB Clones + Custom Reflective Glass Freezers) === */}
      {fixtureClones.map(({ fixture, clone }) => {
        if (fixture.fixtureType === "glass_freezer") {
          return <GlassCoolerUnit key={fixture.fixtureCode} fixture={fixture} />;
        }
        if (!clone) return null;
        return (
          <primitive
            key={fixture.fixtureCode}
            object={clone}
            position={[fixture.posX, fixture.posY, fixture.posZ]}
            rotation={[0, fixture.rotY, 0]}
          />
        );
      })}

      {/* Entrance Shopping Cart Corral (rail + parked trolleys) */}
      <group name="cart-corral">
        <mesh position={[-10.8, 0.45, 11.95]}>
          <boxGeometry args={[2.5, 0.06, 0.06]} />
          <meshStandardMaterial color="#15803d" metalness={0.4} roughness={0.35} />
        </mesh>
        {[-12.0, -9.6].map((rx) => (
          <mesh key={`corral-post-${rx}`} position={[rx, 0.48, 13.0]}>
            <boxGeometry args={[0.06, 0.96, 2.15]} />
            <meshStandardMaterial color="#334155" metalness={0.75} roughness={0.3} />
          </mesh>
        ))}
        {parkedTrolleys.map((obj, idx) => (
          <primitive key={`parked-trolley-${idx}`} object={obj} />
        ))}
      </group>
    </group>
  );
};

useGLTF.preload("/assets/models/gondola_shelf.glb");
useGLTF.preload("/assets/models/dairy_fridge.glb");
useGLTF.preload("/assets/models/produce_island.glb");
useGLTF.preload("/assets/models/checkout_counter.glb");
useGLTF.preload("/assets/models/shopping_trolley.glb");
