# ADR-003: Deterministic Collision-Aware 3D Cart Packing & Click Disambiguation

- **Status**: Accepted
- **Date**: 2026-12-08
- **Owner**: Frontend Engineering Agent / 3D Environment Artist Agent

## Context
Rigid-body physics inside a moving shopping cart basket frequently suffers from interpenetration explosions, jitter, and non-deterministic overflow. Similarly, browser `dblclick` events fire preceding `click` events, risking unwanted product detail popups or double cart additions.

## Decision
1. Maintain the logical cart (`useCartStore`, persisted in PostgreSQL) as the strict single source of truth for physical 3D trolley contents.
2. Pack cart items deterministically via a multi-layer shelf/guillotine 3D bin-packer (`packages/three-engine/src/cart/cartPacker.ts`) inside the trolley interior (`0.48m × 0.68m × 0.44m`), placing heavier/larger items first with guaranteed zero AABB overlap and capping rendered physical meshes at 36 items with an overflow handle badge (`+N more packed`).
3. Disambiguate single-click vs. double-click via a `220ms` debounce window: a second click cancels the detail drawer timer and triggers a 680ms 3D cubic-Bezier flight animation moving the actual 3D product mesh from its exact shelf slot into its reserved basket slot.

## Consequences
- Zero basket jitter or clipping, guaranteed visual/logical synchronization, and reliable single-unit double-click additions.
