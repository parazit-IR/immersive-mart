import React, { useRef, useState } from "react";
import type { TouchNavigationState } from "@immersive-mart/three-engine";

export interface MobileTouchControlsProps {
  visible: boolean;
  touchStateRef: React.MutableRefObject<TouchNavigationState>;
}

/**
 * Dual-zone accessible touch controls: virtual movement thumbstick (bottom-left)
 * and smooth camera look pad (bottom-right) for mobile/tablet browsers.
 */
export const MobileTouchControls: React.FC<MobileTouchControlsProps> = ({
  visible,
  touchStateRef,
}) => {
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const stickCenterRef = useRef<{ x: number; y: number } | null>(null);
  const lookLastRef = useRef<{ x: number; y: number } | null>(null);

  if (!visible) return null;

  return (
    <div className="pointer-events-none fixed inset-x-4 bottom-20 z-20 flex items-end justify-between">
      {/* Movement Joystick */}
      <div
        aria-label="Virtual movement joystick"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          const rect = e.currentTarget.getBoundingClientRect();
          stickCenterRef.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
        }}
        onPointerMove={(e) => {
          if (!stickCenterRef.current) return;
          const dx = e.clientX - stickCenterRef.current.x;
          const dy = e.clientY - stickCenterRef.current.y;
          const maxR = 40;
          const dist = Math.hypot(dx, dy);
          const clamped = dist > maxR ? maxR / dist : 1;
          const cx = dx * clamped;
          const cy = dy * clamped;
          setKnob({ x: cx, y: cy });
          touchStateRef.current.moveX = cx / maxR;
          touchStateRef.current.moveZ = -cy / maxR;
        }}
        onPointerUp={() => {
          stickCenterRef.current = null;
          setKnob({ x: 0, y: 0 });
          touchStateRef.current.moveX = 0;
          touchStateRef.current.moveZ = 0;
        }}
        className="pointer-events-auto relative w-28 h-28 rounded-full bg-stone-950/65 border border-white/20 backdrop-blur-md flex items-center justify-center touch-none"
      >
        <div
          style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
          className="w-11 h-11 rounded-full bg-emerald-500/80 border border-emerald-200/60 shadow-lg"
        />
      </div>

      {/* Camera Look Touch Pad */}
      <div
        aria-label="Camera look touch pad"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          lookLastRef.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerMove={(e) => {
          if (!lookLastRef.current) return;
          touchStateRef.current.lookDeltaX += e.clientX - lookLastRef.current.x;
          touchStateRef.current.lookDeltaY += e.clientY - lookLastRef.current.y;
          lookLastRef.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerUp={() => {
          lookLastRef.current = null;
        }}
        className="pointer-events-auto w-28 h-28 rounded-full bg-stone-950/65 border border-white/20 backdrop-blur-md flex items-center justify-center text-[11px] font-medium text-stone-300 touch-none"
      >
        LOOK
      </div>
    </div>
  );
};
