"use client";

import { cn } from "@/lib/utils";

const styles = {
  switch: `relative block h-8 w-[52px] shrink-0 cursor-pointer
    [--c-active:#1976D2]
    [--c-success:#43A047]
    [--c-warning:#FF9800]
    [--c-danger:#E23744]
    [--c-default:#D2D3D6]
    [--c-default-dark:#C4C5C9]
    [transform:translateZ(0)]
    [backface-visibility:hidden]`,
  input: `h-full w-full cursor-pointer appearance-none rounded-full
    bg-[var(--c-default)] outline-none transition-colors duration-500
    hover:bg-[var(--c-default-dark)]
    focus-visible:ring-2 focus-visible:ring-[#E23744]/25 focus-visible:ring-offset-2
    data-[checked=true]:bg-[var(--c-background)]`,
  svg: `pointer-events-none absolute inset-0 fill-white`,
  circle: `transform-gpu transition-transform duration-500
    [backface-visibility:hidden]`,
  dropCircle: `transform-gpu transition-transform duration-700`,
};

const variantStyles = {
  default: "[--c-background:var(--c-active)]",
  success: "[--c-background:var(--c-success)]",
  warning: "[--c-background:var(--c-warning)]",
  danger: "[--c-background:var(--c-danger)]",
};

interface ToggleProps {
  checked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  className?: string;
  variant?: keyof typeof variantStyles;
  ariaLabel?: string;
}

export function Toggle({
  checked = false,
  onCheckedChange,
  className,
  variant = "default",
  ariaLabel = "Toggle option",
}: ToggleProps) {
  return (
    <label className={cn(styles.switch, className)}>
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onCheckedChange?.(event.target.checked)}
        aria-label={ariaLabel}
        data-checked={checked}
        className={cn(styles.input, variantStyles[variant])}
      />
      <svg viewBox="0 0 52 32" filter="url(#liquid-toggle-goo)" className={styles.svg} aria-hidden="true">
        <circle
          className={styles.circle}
          cx="16"
          cy="16"
          r="10"
          style={{
            transformOrigin: "16px 16px",
            transform: `translateX(${checked ? "12px" : "0px"}) scale(${checked ? "0" : "1"})`,
          }}
        />
        <circle
          className={styles.circle}
          cx="36"
          cy="16"
          r="10"
          style={{
            transformOrigin: "36px 16px",
            transform: `translateX(${checked ? "0px" : "-12px"}) scale(${checked ? "1" : "0"})`,
          }}
        />
        {checked ? <circle className={styles.dropCircle} cx="35" cy="-1" r="2.5" /> : null}
      </svg>
    </label>
  );
}

export function GooeyFilter() {
  return (
    <svg className="pointer-events-none fixed h-0 w-0" aria-hidden="true">
      <defs>
        <filter id="liquid-toggle-goo">
          <feGaussianBlur in="SourceGraphic" stdDeviation="2" result="blur" />
          <feColorMatrix
            in="blur"
            mode="matrix"
            values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -7"
            result="goo"
          />
          <feComposite in="SourceGraphic" in2="goo" operator="atop" />
        </filter>
      </defs>
    </svg>
  );
}
