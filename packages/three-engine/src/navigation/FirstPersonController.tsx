import React, { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { StoreCollisionWorld } from "../collision/collisionWorld";

export interface TouchNavigationState {
  moveX: number; // -1..+1 strafe
  moveZ: number; // -1..+1 forward/back
  lookDeltaX: number;
  lookDeltaY: number;
}

export interface FirstPersonControllerProps {
  collisionWorld: StoreCollisionWorld;
  pointerLockEnabled: boolean;
  onPointerLockChange: (locked: boolean) => void;
  disabled?: boolean;
  maxDrawDistance?: number;
  teleportTarget: { position: [number, number, number]; yaw: number; pitch: number; seq: number } | null;
  touchStateRef: React.MutableRefObject<TouchNavigationState>;
  onPositionUpdate?: (pos: [number, number, number], yaw: number, pitch: number) => void;
}

const EYE_HEIGHT = 1.68;
const WALK_SPEED = 3.4;
const SPRINT_SPEED = 4.9;
const MAX_PITCH = 0.72;
const MIN_PITCH = -0.82;

export const FirstPersonController: React.FC<FirstPersonControllerProps> = ({
  collisionWorld,
  pointerLockEnabled,
  onPointerLockChange,
  disabled = false,
  maxDrawDistance = 70,
  teleportTarget,
  touchStateRef,
  onPositionUpdate,
}) => {
  const { camera, gl } = useThree();
  const keysRef = useRef<Set<string>>(new Set());
  const yawRef = useRef(0);
  const pitchRef = useRef(-0.04);
  const draggingRef = useRef(false);
  const lastMouseRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const lastTeleportSeqRef = useRef(-1);
  const eulerRef = useRef(new THREE.Euler(0, 0, 0, "YXZ"));
  const emitAccumRef = useRef(0);

  // Initial spawn at store entrance
  useEffect(() => {
    camera.position.set(0, EYE_HEIGHT, 12.6);
    camera.near = 0.08;
    camera.far = maxDrawDistance;
    camera.updateProjectionMatrix();
    yawRef.current = 0;
    pitchRef.current = -0.04;
    eulerRef.current.set(pitchRef.current, yawRef.current, 0, "YXZ");
    camera.quaternion.setFromEuler(eulerRef.current);
  }, [camera]);

  // Keep camera.far synchronized with graphics quality preset
  useEffect(() => {
    camera.far = maxDrawDistance;
    camera.updateProjectionMatrix();
  }, [camera, maxDrawDistance]);

  // Apply explicit waypoint/debug teleport
  useEffect(() => {
    if (!teleportTarget || teleportTarget.seq === lastTeleportSeqRef.current) return;
    lastTeleportSeqRef.current = teleportTarget.seq;
    camera.position.set(teleportTarget.position[0], EYE_HEIGHT, teleportTarget.position[2]);
    yawRef.current = teleportTarget.yaw;
    pitchRef.current = Math.max(MIN_PITCH, Math.min(MAX_PITCH, teleportTarget.pitch));
    eulerRef.current.set(pitchRef.current, yawRef.current, 0, "YXZ");
    camera.quaternion.setFromEuler(eulerRef.current);
    onPositionUpdate?.(
      [camera.position.x, camera.position.y, camera.position.z],
      yawRef.current,
      pitchRef.current
    );
  }, [teleportTarget, camera, onPositionUpdate]);

  // Keyboard listeners (WASD, Arrows, Q/E turn, Escape releases pointer lock)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT")) {
        return;
      }
      keysRef.current.add(e.code);
      if (e.code === "Escape" && document.pointerLockElement) {
        document.exitPointerLock?.();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };
    const onBlur = () => {
      keysRef.current.clear();
      draggingRef.current = false;
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, []);

  // Mouse-drag look (free-cursor mode) + Pointer Lock look (immersion mode)
  useEffect(() => {
    const dom = gl.domElement;

    const onPointerDown = (e: PointerEvent) => {
      if (disabled) return;
      if (e.button === 0 || e.button === 2) {
        draggingRef.current = true;
        lastMouseRef.current = { x: e.clientX, y: e.clientY };
      }
    };
    const onPointerUp = () => {
      draggingRef.current = false;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (disabled) return;
      if (document.pointerLockElement === dom) {
        yawRef.current -= e.movementX * 0.0022;
        pitchRef.current = Math.max(MIN_PITCH, Math.min(MAX_PITCH, pitchRef.current - e.movementY * 0.0022));
      } else if (draggingRef.current) {
        const dx = e.clientX - lastMouseRef.current.x;
        const dy = e.clientY - lastMouseRef.current.y;
        lastMouseRef.current = { x: e.clientX, y: e.clientY };
        // Only rotate when user intentionally drags > 1px so product clicks remain crisp
        if (Math.abs(dx) + Math.abs(dy) > 1) {
          yawRef.current -= dx * 0.0036;
          pitchRef.current = Math.max(MIN_PITCH, Math.min(MAX_PITCH, pitchRef.current - dy * 0.0032));
        }
      }
    };
    const onPointerLockChanged = () => {
      onPointerLockChange(document.pointerLockElement === dom);
    };
    const onContextMenu = (e: MouseEvent) => e.preventDefault();

    dom.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointermove", onPointerMove);
    document.addEventListener("pointerlockchange", onPointerLockChanged);
    dom.addEventListener("contextmenu", onContextMenu);

    return () => {
      dom.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerlockchange", onPointerLockChanged);
      dom.removeEventListener("contextmenu", onContextMenu);
    };
  }, [gl, disabled, onPointerLockChange]);

  // Synchronize pointer lock toggle from HUD
  useEffect(() => {
    const dom = gl.domElement;
    if (pointerLockEnabled && !disabled && document.pointerLockElement !== dom) {
      dom.requestPointerLock?.();
    } else if (!pointerLockEnabled && document.pointerLockElement === dom) {
      document.exitPointerLock?.();
    }
  }, [pointerLockEnabled, disabled, gl]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(0.05, rawDelta);
    if (!disabled) {
      const keys = keysRef.current;

      // Smooth keyboard yaw turning via Q / E
      if (keys.has("KeyQ")) yawRef.current += 1.55 * delta;
      if (keys.has("KeyE")) yawRef.current -= 1.55 * delta;

      // Apply mobile touch look deltas
      const touch = touchStateRef.current;
      if (touch.lookDeltaX !== 0 || touch.lookDeltaY !== 0) {
        yawRef.current -= touch.lookDeltaX * 0.0045;
        pitchRef.current = Math.max(MIN_PITCH, Math.min(MAX_PITCH, pitchRef.current - touch.lookDeltaY * 0.0038));
        touch.lookDeltaX = 0;
        touch.lookDeltaY = 0;
      }

      // Compute movement axes in horizontal XZ plane
      let forwardInput = 0;
      let strafeInput = 0;
      if (keys.has("KeyW") || keys.has("ArrowUp")) forwardInput += 1;
      if (keys.has("KeyS") || keys.has("ArrowDown")) forwardInput -= 1;
      if (keys.has("KeyD") || keys.has("ArrowRight")) strafeInput += 1;
      if (keys.has("KeyA") || keys.has("ArrowLeft")) strafeInput -= 1;

      forwardInput += touch.moveZ;
      strafeInput += touch.moveX;

      if (Math.abs(forwardInput) > 0.01 || Math.abs(strafeInput) > 0.01) {
        const len = Math.hypot(forwardInput, strafeInput);
        const normF = len > 1 ? forwardInput / len : forwardInput;
        const normS = len > 1 ? strafeInput / len : strafeInput;

        const speed = keys.has("ShiftLeft") || keys.has("ShiftRight") ? SPRINT_SPEED : WALK_SPEED;
        const fx = -Math.sin(yawRef.current);
        const fz = -Math.cos(yawRef.current);
        const rx = Math.cos(yawRef.current);
        const rz = -Math.sin(yawRef.current);

        const targetX = camera.position.x + (fx * normF + rx * normS) * speed * delta;
        const targetZ = camera.position.z + (fz * normF + rz * normS) * speed * delta;

        const resolved = collisionWorld.resolveMovement(
          camera.position.x,
          camera.position.z,
          targetX,
          targetZ,
          yawRef.current,
          true
        );
        camera.position.x = resolved.x;
        camera.position.z = resolved.z;
      }
    }

    camera.position.y = EYE_HEIGHT;
    eulerRef.current.set(pitchRef.current, yawRef.current, 0, "YXZ");
    camera.quaternion.setFromEuler(eulerRef.current);

    emitAccumRef.current += delta;
    if (emitAccumRef.current >= 0.12) {
      emitAccumRef.current = 0;
      onPositionUpdate?.(
        [camera.position.x, camera.position.y, camera.position.z],
        yawRef.current,
        pitchRef.current
      );
    }
  });

  return null;
};
