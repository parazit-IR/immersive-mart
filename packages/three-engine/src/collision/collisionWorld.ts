import type { StoreFixture } from "@immersive-mart/shared";

export interface Aabb2D {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface CollisionBounds {
  halfWidth: number; // Store half width (14m)
  halfDepth: number; // Store half depth (16m)
  wallMargin: number;
}

export const STORE_BOUNDS: CollisionBounds = {
  halfWidth: 13.7,
  halfDepth: 15.4,
  wallMargin: 0.45,
};

export const PLAYER_RADIUS = 0.36;
export const TROLLEY_FORWARD_OFFSET = 0.88;
export const TROLLEY_HALF_WIDTH = 0.28;
export const TROLLEY_HALF_LENGTH = 0.34;

export function buildFixtureColliders(fixtures: StoreFixture[]): Aabb2D[] {
  return fixtures.map((f) => {
    const rotated = Math.abs(Math.sin(f.rotY)) > 0.7;
    const halfX = (rotated ? f.depthM : f.widthM) / 2;
    const halfZ = (rotated ? f.widthM : f.depthM) / 2;
    return {
      id: f.fixtureCode,
      minX: f.posX - halfX,
      maxX: f.posX + halfX,
      minZ: f.posZ - halfZ,
      maxZ: f.posZ + halfZ,
    };
  });
}

function circleIntersectsAabb(cx: number, cz: number, r: number, box: Aabb2D): boolean {
  const nearestX = Math.max(box.minX, Math.min(cx, box.maxX));
  const nearestZ = Math.max(box.minZ, Math.min(cz, box.maxZ));
  const dx = cx - nearestX;
  const dz = cz - nearestZ;
  return dx * dx + dz * dz < r * r;
}

export class StoreCollisionWorld {
  public readonly colliders: Aabb2D[];
  public readonly bounds: CollisionBounds;

  constructor(fixtures: StoreFixture[], bounds: CollisionBounds = STORE_BOUNDS) {
    this.colliders = buildFixtureColliders(fixtures);
    this.bounds = bounds;
  }

  /**
   * Checks whether a player at (x, z) facing `yaw` with their shopping trolley
   * ahead of them collides with perimeter walls or any store fixture.
   */
  public isPositionBlocked(x: number, z: number, yaw: number, includeTrolley = true): boolean {
    const maxW = this.bounds.halfWidth - this.bounds.wallMargin;
    const maxD = this.bounds.halfDepth - this.bounds.wallMargin;

    if (x < -maxW || x > maxW || z < -maxD || z > maxD) {
      return true;
    }

    for (const box of this.colliders) {
      if (circleIntersectsAabb(x, z, PLAYER_RADIUS, box)) {
        return true;
      }
    }

    if (includeTrolley) {
      // Forward vector in Three.js camera convention: (-sin(yaw), -cos(yaw))
      const fx = -Math.sin(yaw);
      const fz = -Math.cos(yaw);
      const tx = x + fx * TROLLEY_FORWARD_OFFSET;
      const tz = z + fz * TROLLEY_FORWARD_OFFSET;
      const trolleyRadius = Math.max(TROLLEY_HALF_WIDTH, TROLLEY_HALF_LENGTH);

      if (tx < -maxW + 0.1 || tx > maxW - 0.1 || tz < -maxD + 0.1 || tz > maxD - 0.1) {
        return true;
      }
      for (const box of this.colliders) {
        if (circleIntersectsAabb(tx, tz, trolleyRadius, box)) {
          return true;
        }
      }
    }

    return false;
  }

  /**
   * Swept slide resolution: attempts full (nx, nz), then slides along X or Z independently.
   */
  public resolveMovement(
    currX: number,
    currZ: number,
    targetX: number,
    targetZ: number,
    yaw: number,
    includeTrolley = true
  ): { x: number; z: number; collided: boolean } {
    if (!this.isPositionBlocked(targetX, targetZ, yaw, includeTrolley)) {
      return { x: targetX, z: targetZ, collided: false };
    }
    if (!this.isPositionBlocked(targetX, currZ, yaw, includeTrolley)) {
      return { x: targetX, z: currZ, collided: true };
    }
    if (!this.isPositionBlocked(currX, targetZ, yaw, includeTrolley)) {
      return { x: currX, z: targetZ, collided: true };
    }
    return { x: currX, z: currZ, collided: true };
  }
}
