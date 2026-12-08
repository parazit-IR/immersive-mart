# ADR-002: Instanced 3D Rendering, Procedural HDRI & Swept Collision World

- **Status**: Accepted
- **Date**: 2026-12-08
- **Owner**: Graphics & Rendering Agent / Software Architect Agent

## Context
Rendering 36 distinct grocery SKUs across ~1,100 shelf instances inside a detailed architectural supermarket must maintain high visual quality and smooth desktop/mobile frame rates without relying on third-party external CDN HDRIs that fail offline.

## Decision
1. Group repeated shelf instances into per-SKU `InstancedMesh` batches sharing 12 beveled/sculpted GLB geometry archetypes and crisp 512px/1024px high-DPI packaging textures, keeping total draw calls low while maintaining per-instance transforms, hover highlights, and shelf removal when picked.
2. Synthesize an interior supermarket equirectangular environment texture dynamically via Three.js `PMREMGenerator` (ceiling light strips + warm terrazzo bounce + cool cooler reflections) so reflections work 100% offline and deterministically in WebGL 2.
3. Implement a deterministic swept capsule + forward-trolley AABB collision solver (`StoreCollisionWorld`) derived directly from fixture coordinates, preventing camera or trolley clipping through walls, gondolas, produce islands, refrigerators, freezers, or checkout lanes.
4. Provide 4 user-selectable graphics presets (`Low`, `Medium`, `High`, `Ultra`) governing DPR, shadow resolution, floor reflections, AO, and subtle Bloom.

## Consequences
- Sub-millisecond collision resolution and zero physics jitter/tunneling.
- Consistent visual quality in offline CI, Docker, and desktop/mobile browsers.
