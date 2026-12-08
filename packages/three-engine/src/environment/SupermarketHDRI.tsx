import { useEffect } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";

/**
 * Generates a realistic offline equirectangular supermarket interior HDRI
 * via PMREMGenerator: overhead warm-white 3800K linear LED tracks, warm terrazzo
 * bounce floor, birch wall accents, and cool 5200K rear dairy cooler glow.
 */
export function SupermarketHDRI() {
  const { gl, scene } = useThree();

  useEffect(() => {
    const width = 256;
    const height = 128;
    const data = new Uint8Array(width * height * 4);

    for (let y = 0; y < height; y++) {
      const v = y / (height - 1); // 0 = bottom, 1 = top in DataTexture flipY=false? Wait: lat from +pi/2 to -pi/2
      const elev = 1.0 - v; // 1 = ceiling, 0 = floor
      for (let x = 0; x < width; x++) {
        const u = x / (width - 1);
        const idx = (y * width + x) * 4;

        let r = 0.28;
        let g = 0.27;
        let b = 0.25;

        if (elev > 0.56) {
          // Ceiling dark acoustic plenum with bright 3800K linear LED bands
          r = 0.16;
          g = 0.165;
          b = 0.18;
          const stripe = Math.sin(u * Math.PI * 10);
          if (elev > 0.68 && elev < 0.92 && stripe > 0.62) {
            r = 1.0;
            g = 0.96;
            b = 0.88;
          }
        } else if (elev < 0.44) {
          // Warm terrazzo floor bounce
          r = 0.46;
          g = 0.43;
          b = 0.39;
        } else {
          // Horizon walls: warm birch left/right, cool dairy glow rear (u~0.5), daylight entrance front (u~0/1)
          const entranceGlow = Math.pow(Math.cos(u * Math.PI), 4);
          const dairyGlow = Math.exp(-Math.pow((u - 0.5) / 0.16, 2));
          r = 0.42 + entranceGlow * 0.45 + dairyGlow * 0.22;
          g = 0.39 + entranceGlow * 0.46 + dairyGlow * 0.32;
          b = 0.35 + entranceGlow * 0.50 + dairyGlow * 0.44;
        }

        data[idx] = Math.min(255, Math.floor(r * 255));
        data[idx + 1] = Math.min(255, Math.floor(g * 255));
        data[idx + 2] = Math.min(255, Math.floor(b * 255));
        data[idx + 3] = 255;
      }
    }

    const eqTex = new THREE.DataTexture(data, width, height, THREE.RGBAFormat);
    eqTex.mapping = THREE.EquirectangularReflectionMapping;
    eqTex.colorSpace = THREE.SRGBColorSpace;
    eqTex.needsUpdate = true;

    const pmrem = new THREE.PMREMGenerator(gl);
    pmrem.compileEquirectangularShader();
    const envRT = pmrem.fromEquirectangular(eqTex);
    scene.environment = envRT.texture;

    return () => {
      scene.environment = null;
      envRT.dispose();
      eqTex.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);

  return null;
}
