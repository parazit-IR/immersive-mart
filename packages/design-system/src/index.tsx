import React from "react";
import { formatCurrency } from "@immersive-mart/shared";

export interface GlassPanelProps extends React.HTMLAttributes<HTMLDivElement> {
  tone?: "dark" | "light" | "emerald";
}

export const GlassPanel: React.FC<GlassPanelProps> = ({
  tone = "dark",
  className = "",
  children,
  ...rest
}) => {
  const toneClass =
    tone === "light"
      ? "bg-white/90 text-stone-900 border-stone-200/80 shadow-xl"
      : tone === "emerald"
        ? "bg-emerald-950/88 text-emerald-50 border-emerald-500/30 shadow-2xl"
        : "bg-stone-950/82 text-stone-100 border-white/15 shadow-2xl";
  return (
    <div
      className={`backdrop-blur-md border rounded-2xl ${toneClass} ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
};

export interface ActionButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
}

export const ActionButton: React.FC<ActionButtonProps> = ({
  variant = "primary",
  size = "md",
  className = "",
  children,
  ...rest
}) => {
  const variants = {
    primary:
      "bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white border border-emerald-400/30 shadow-md shadow-emerald-950/40 disabled:bg-stone-700 disabled:text-stone-400",
    secondary:
      "bg-white/10 hover:bg-white/20 text-white border border-white/15 disabled:opacity-40",
    ghost:
      "bg-transparent hover:bg-white/10 text-stone-200 border border-transparent",
    danger:
      "bg-rose-600/90 hover:bg-rose-500 text-white border border-rose-400/30",
  };
  const sizes = {
    sm: "px-2.5 py-1.5 text-xs rounded-lg",
    md: "px-4 py-2 text-sm rounded-xl",
    lg: "px-5 py-3 text-base rounded-xl",
  };
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 cursor-pointer disabled:cursor-not-allowed ${variants[variant]} ${sizes[size]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
};

export const PriceDisplay: React.FC<{
  unitPrice: number;
  effectivePrice: number;
  discountPercent: number;
  size?: "sm" | "md" | "lg";
}> = ({ unitPrice, effectivePrice, discountPercent, size = "md" }) => {
  const mainClass =
    size === "lg" ? "text-2xl font-bold" : size === "sm" ? "text-sm font-semibold" : "text-lg font-bold";
  return (
    <div className="inline-flex items-baseline gap-2 flex-wrap">
      <span className={`${mainClass} text-emerald-300 tabular-nums`}>
        {formatCurrency(effectivePrice)}
      </span>
      {discountPercent > 0 && (
        <>
          <span className="text-xs text-stone-400 line-through tabular-nums">
            {formatCurrency(unitPrice)}
          </span>
          <span className="px-1.5 py-0.5 text-[11px] font-semibold rounded-md bg-amber-500/20 text-amber-300 border border-amber-400/30">
            -{discountPercent}%
          </span>
        </>
      )}
    </div>
  );
};

export const QuantityStepper: React.FC<{
  value: number;
  min?: number;
  max?: number;
  onChange: (next: number) => void;
  ariaLabel?: string;
}> = ({ value, min = 1, max = 99, onChange, ariaLabel = "Quantity" }) => (
  <div
    className="inline-flex items-center rounded-xl border border-white/15 bg-stone-900/80 overflow-hidden"
    role="group"
    aria-label={ariaLabel}
  >
    <button
      type="button"
      aria-label="Decrease quantity"
      disabled={value <= min}
      onClick={() => onChange(Math.max(min, value - 1))}
      className="px-3 py-1.5 text-sm font-semibold text-stone-200 hover:bg-white/10 disabled:opacity-30 cursor-pointer"
    >
      −
    </button>
    <span className="px-3 py-1.5 text-sm font-semibold text-white tabular-nums min-w-[2.25rem] text-center">
      {value}
    </span>
    <button
      type="button"
      aria-label="Increase quantity"
      disabled={value >= max}
      onClick={() => onChange(Math.min(max, value + 1))}
      className="px-3 py-1.5 text-sm font-semibold text-stone-200 hover:bg-white/10 disabled:opacity-30 cursor-pointer"
    >
      +
    </button>
  </div>
);

export const StatusBadge: React.FC<{
  label: string;
  tone?: "success" | "warning" | "danger" | "neutral";
}> = ({ label, tone = "neutral" }) => {
  const styles = {
    success: "bg-emerald-500/20 text-emerald-200 border-emerald-400/30",
    warning: "bg-amber-500/20 text-amber-200 border-amber-400/30",
    danger: "bg-rose-500/20 text-rose-200 border-rose-400/30",
    neutral: "bg-white/10 text-stone-200 border-white/15",
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded-full border ${styles[tone]}`}>
      {label}
    </span>
  );
};
