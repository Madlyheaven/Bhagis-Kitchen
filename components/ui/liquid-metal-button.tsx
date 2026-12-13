"use client";

import type {
  LiquidMetalUniforms,
  ShaderMount,
  ShaderMountUniforms,
} from "@paper-design/shaders";
import type {
  ButtonHTMLAttributes,
  KeyboardEvent,
  MouseEvent,
  PointerEvent,
  Ref,
} from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import styles from "./liquid-metal-button.module.css";

const RESTING_SPEED = 0.22;
const HOVER_SPEED = 0.85;
const PRESS_SPEED = 1.5;
const CLICK_SPEED = 2.2;
const BUTTON_SIZES = { lg: 64, md: 60, sm: 48 } as const;

type LiquidMetalTone = "green" | "red";

function createToneUniforms(
  uColorBack: [number, number, number, number],
  uColorTint: [number, number, number, number],
): LiquidMetalUniforms & ShaderMountUniforms {
  return {
    u_colorBack: uColorBack,
    u_colorTint: uColorTint,
    u_image: undefined,
    u_repetition: 4,
    u_shiftRed: 0.16,
    u_shiftBlue: -0.12,
    u_contour: 0.34,
    u_softness: 0.58,
    u_distortion: 0.18,
    u_angle: 45,
    u_shape: 1,
    u_isImage: false,
    u_fit: 1,
    u_scale: 1,
    u_rotation: 0,
    u_originX: 0.5,
    u_originY: 0.5,
    u_offsetX: 0,
    u_offsetY: 0,
    u_worldWidth: 0,
    u_worldHeight: 0,
  };
}

const TONE_UNIFORMS: Record<
  LiquidMetalTone,
  LiquidMetalUniforms & ShaderMountUniforms
> = {
  green: createToneUniforms(
    [0.018, 0.12, 0.065, 0],
    [0.24, 0.72, 0.44, 0.7],
  ),
  red: createToneUniforms(
    [0.16, 0.018, 0.028, 0],
    [0.92, 0.18, 0.22, 0.68],
  ),
};

type Ripple = { id: number; x: number; y: number };

type LiquidMetalButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  ref?: Ref<HTMLButtonElement>;
  enabled?: boolean;
  reducedMotion?: boolean;
  size?: keyof typeof BUTTON_SIZES;
  tone?: LiquidMetalTone;
};

export function LiquidMetalButton({
  children,
  className,
  disabled,
  enabled = true,
  onClick,
  onKeyDown,
  onKeyUp,
  onPointerCancel,
  onPointerDown,
  onPointerEnter,
  onPointerLeave,
  onPointerUp,
  ref,
  reducedMotion = false,
  size = "lg",
  tone = "green",
  ...props
}: LiquidMetalButtonProps) {
  const [isPressed, setIsPressed] = useState(false);
  const [ripples, setRipples] = useState<Ripple[]>([]);
  const [shouldMountShader, setShouldMountShader] = useState(false);
  const shaderElementRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const attachButton = useCallback((button: HTMLButtonElement | null) => {
    buttonRef.current = button;
    if (typeof ref === "function") {
      const cleanup = ref(button);
      if (cleanup) return () => {
        buttonRef.current = null;
        cleanup();
      };
    } else if (ref) {
      ref.current = button;
    }
  }, [ref]);
  const shaderMountRef = useRef<ShaderMount | null>(null);
  const isHoveredRef = useRef(false);
  const reducedMotionRef = useRef(reducedMotion);
  const rippleIdRef = useRef(0);
  const timersRef = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());
  const pixelSize = BUTTON_SIZES[size];

  const setShaderSpeed = (speed: number) => {
    shaderMountRef.current?.setSpeed(reducedMotionRef.current ? 0 : speed);
  };

  const schedule = (callback: () => void, delay: number) => {
    const timer = setTimeout(() => {
      timersRef.current.delete(timer);
      callback();
    }, delay);
    timersRef.current.add(timer);
  };

  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
    setShaderSpeed(reducedMotion ? 0 : RESTING_SPEED);
  }, [reducedMotion]);

  useEffect(() => {
    let cancelled = false;

    if (!enabled || !shouldMountShader) {
      shaderMountRef.current?.dispose();
      shaderMountRef.current = null;
      return;
    }

    const mountShader = async () => {
      try {
        const { liquidMetalFragmentShader, ShaderMount: ShaderMountClass } =
          await import("@paper-design/shaders");
        if (cancelled || !shaderElementRef.current) return;

        shaderMountRef.current = new ShaderMountClass(
          shaderElementRef.current,
          liquidMetalFragmentShader,
          TONE_UNIFORMS[tone],
          {
            alpha: true,
            antialias: true,
            powerPreference: "low-power",
            premultipliedAlpha: true,
          },
          reducedMotionRef.current ? 0 : RESTING_SPEED,
          0,
          1.5,
          pixelSize * pixelSize * 4,
        );
      } catch {
        // The CSS gold surface remains as the fallback when WebGL is unavailable.
      }
    };

    void mountShader();

    return () => {
      cancelled = true;
      shaderMountRef.current?.dispose();
      shaderMountRef.current = null;
    };
  }, [enabled, pixelSize, shouldMountShader, tone]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
    };
  }, []);

  const releasePress = () => {
    setIsPressed(false);
    setShaderSpeed(isHoveredRef.current ? HOVER_SPEED : RESTING_SPEED);
  };

  const handlePointerEnter = (event: PointerEvent<HTMLButtonElement>) => {
    onPointerEnter?.(event);
    if (event.defaultPrevented || disabled) return;
    setShouldMountShader(true);
    isHoveredRef.current = true;
    setShaderSpeed(HOVER_SPEED);
  };

  const handlePointerLeave = (event: PointerEvent<HTMLButtonElement>) => {
    onPointerLeave?.(event);
    if (event.defaultPrevented) return;
    isHoveredRef.current = false;
    setIsPressed(false);
    setShaderSpeed(RESTING_SPEED);
  };

  const handlePointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    onPointerDown?.(event);
    if (event.defaultPrevented || disabled) return;
    setShouldMountShader(true);
    setIsPressed(true);
    setShaderSpeed(PRESS_SPEED);
  };

  const handlePointerUp = (event: PointerEvent<HTMLButtonElement>) => {
    onPointerUp?.(event);
    if (event.defaultPrevented) return;
    releasePress();
  };

  const handlePointerCancel = (event: PointerEvent<HTMLButtonElement>) => {
    onPointerCancel?.(event);
    if (event.defaultPrevented) return;
    releasePress();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    onKeyDown?.(event);
    if (
      event.defaultPrevented ||
      disabled ||
      (event.key !== "Enter" && event.key !== " ")
    ) {
      return;
    }
    setShouldMountShader(true);
    setIsPressed(true);
    setShaderSpeed(PRESS_SPEED);
  };

  const handleKeyUp = (event: KeyboardEvent<HTMLButtonElement>) => {
    onKeyUp?.(event);
    if (
      event.defaultPrevented ||
      (event.key !== "Enter" && event.key !== " ")
    ) {
      return;
    }
    releasePress();
  };

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (!disabled && !reducedMotion) {
      const bounds = buttonRef.current?.getBoundingClientRect();
      if (bounds) {
        const keyboardClick = event.detail === 0;
        const ripple = {
          id: rippleIdRef.current++,
          x: keyboardClick ? bounds.width / 2 : event.clientX - bounds.left,
          y: keyboardClick ? bounds.height / 2 : event.clientY - bounds.top,
        };
        setRipples((current) => [...current, ripple]);
        schedule(() => {
          setRipples((current) =>
            current.filter((candidate) => candidate.id !== ripple.id),
          );
        }, 600);
      }

      setShaderSpeed(CLICK_SPEED);
      schedule(() => {
        setShaderSpeed(isHoveredRef.current ? HOVER_SPEED : RESTING_SPEED);
      }, 300);
    }

    onClick?.(event);
  };

  return (
    <div
      className={cn(styles.root, className)}
      data-pressed={isPressed}
      data-size={size}
      data-tone={tone}
    >
      <div className={styles.stage}>
        <div className={styles.metalLayer} aria-hidden="true">
          <div ref={shaderElementRef} className={styles.shaderSurface} />
        </div>
        <div className={styles.innerCore} aria-hidden="true" />
        <div className={styles.content}>{children}</div>
        <button
          ref={attachButton}
          className={styles.hitArea}
          disabled={disabled}
          onClick={handleClick}
          onKeyDown={handleKeyDown}
          onKeyUp={handleKeyUp}
          onPointerCancel={handlePointerCancel}
          onPointerDown={handlePointerDown}
          onPointerEnter={handlePointerEnter}
          onPointerLeave={handlePointerLeave}
          onPointerUp={handlePointerUp}
          {...props}
        >
          {ripples.map((ripple) => (
            <span
              key={ripple.id}
              aria-hidden="true"
              className={styles.ripple}
              style={{ left: ripple.x, top: ripple.y }}
            />
          ))}
        </button>
      </div>
    </div>
  );
}
