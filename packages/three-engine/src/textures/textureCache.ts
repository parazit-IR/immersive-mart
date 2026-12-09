import * as THREE from "three";

const loader = new THREE.TextureLoader();
const imageTextureCache = new Map<string, THREE.Texture>();
const priceTagTextureCache = new Map<string, THREE.CanvasTexture>();

export function getSharedTexture(url: string): THREE.Texture {
  let tex = imageTextureCache.get(url);
  if (!tex) {
    tex = loader.load(url);
    tex.flipY = false;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    imageTextureCache.set(url, tex);
  }
  return tex;
}

export function getSharedPriceTagTexture(
  sku: string,
  brand: string,
  productName: string,
  effectivePrice: number,
  discountPercent: number
): THREE.CanvasTexture {
  const key = `${sku}|${effectivePrice.toFixed(2)}|${discountPercent}`;
  let tex = priceTagTextureCache.get(key);
  if (!tex) {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 84;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = discountPercent > 0 ? "#fef3c7" : "#f8fafc";
      ctx.fillRect(0, 0, 256, 84);
      ctx.fillStyle = discountPercent > 0 ? "#b45309" : "#0f172a";
      ctx.fillRect(0, 0, 256, 22);
      ctx.fillStyle = "#ffffff";
      ctx.font = "700 13px Inter, sans-serif";
      ctx.textAlign = "left";
      const brandUpper = brand.toUpperCase();
      const shortBrand = brandUpper.length > 20 ? `${brandUpper.slice(0, 19).trimEnd()}…` : brandUpper;
      ctx.fillText(shortBrand, 10, 15, 175);
      if (discountPercent > 0) {
        ctx.textAlign = "right";
        ctx.fillText(`-${discountPercent}%`, 246, 15);
      }
      ctx.fillStyle = "#111827";
      ctx.font = "600 15px Inter, sans-serif";
      ctx.textAlign = "left";
      const shortName = productName.length > 22 ? `${productName.slice(0, 21).trimEnd()}…` : productName;
      ctx.fillText(shortName, 10, 46, 236);
      ctx.fillStyle = "#047857";
      ctx.font = "800 28px Inter, sans-serif";
      ctx.textAlign = "right";
      ctx.fillText(`$${effectivePrice.toFixed(2)}`, 246, 72);
    }
    tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    priceTagTextureCache.set(key, tex);
  }
  return tex;
}
