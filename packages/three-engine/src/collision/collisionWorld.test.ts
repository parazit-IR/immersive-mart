import { describe, expect, it } from "vitest";
import { STORE_FIXTURES, STORE_WAYPOINTS } from "@immersive-mart/shared";
import { StoreCollisionWorld } from "./collisionWorld";

describe("StoreCollisionWorld", () => {
  const world = new StoreCollisionWorld(STORE_FIXTURES);

  it("allows customer + trolley at every defined store waypoint and down central aisles", () => {
    for (const wp of STORE_WAYPOINTS) {
      const blocked = world.isPositionBlocked(wp.position[0], wp.position[2], wp.yaw, true);
      expect(blocked, `Waypoint ${wp.id} should be unobstructed`).toBe(false);
    }

    // Walk full length of Aisle 1 (X=-4), Aisle 2 (X=0), Aisle 3 (X=+4)
    for (const aisleX of [-4.0, 0.0, 4.0]) {
      for (let z = 4.0; z >= -7.0; z -= 1.0) {
        expect(world.isPositionBlocked(aisleX, z, 0, true)).toBe(false);
      }
    }
  });

  it("blocks movement into store walls, gondolas, produce islands, dairy cabinets, and freezers", () => {
    // Perimeter walls
    expect(world.isPositionBlocked(13.8, 0, 0, true)).toBe(true);
    expect(world.isPositionBlocked(-13.8, 0, 0, true)).toBe(true);
    expect(world.isPositionBlocked(0, -15.6, 0, true)).toBe(true);
    expect(world.isPositionBlocked(0, 15.6, 0, true)).toBe(true);

    // Inside Gondola 2 (X=-2, Z=-2)
    expect(world.isPositionBlocked(-2.0, -2.0, 0, true)).toBe(true);
    // Inside Dairy Wall (X=0, Z=-13.9)
    expect(world.isPositionBlocked(0, -13.9, 0, true)).toBe(true);
    // Inside Produce Island (X=-5.4, Z=7.4)
    expect(world.isPositionBlocked(-5.4, 7.4, 0, true)).toBe(true);
    // Inside East Glass Freezer (X=12.6, Z=-4.8)
    expect(world.isPositionBlocked(12.6, -4.8, -Math.PI / 2, true)).toBe(true);
  });

  it("resolves oblique obstacle collisions by sliding smoothly rather than penetrating", () => {
    const res = world.resolveMovement(-4.0, -2.0, -2.1, -2.0, 0, true);
    expect(res.collided).toBe(true);
    expect(world.isPositionBlocked(res.x, res.z, 0, true)).toBe(false);
  });
});
