"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { AppModeScope, type AppMode, useAppMode } from "@/lib/app-mode";
import {
  TRANSITION_TUNING, rippleFront, useStoreTransition, useStoreTransitionProgress,
  type TransitionFrame,
} from "@/lib/store-transition";
import { cellRandom, cellThreshold, clamp } from "@/lib/store-transition-math";
import { AnnouncementBar } from "./AnnouncementBar";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";
import { StoreHome } from "./StoreHome";

type Grid = {
  key: string; cell: number; cols: number; rows: number;
  threshold: Float32Array; distance: Float32Array; random: Float32Array;
  births: Float64Array; lastMask: string;
};
function makeGrid(frame: TransitionFrame): Grid {
  const base = clamp(Math.round(Math.max(frame.width, frame.height) / 90), 8, 16);
  const cell = Math.round(base * (frame.lowQuality ? TRANSITION_TUNING.lowQualityCellScale : 1));
  const cols = Math.ceil(frame.width / cell), rows = Math.ceil(frame.height / cell);
  const count = cols * rows;
  const radius = Math.max(
    Math.hypot(frame.transition.x, frame.transition.y),
    Math.hypot(frame.width - frame.transition.x, frame.transition.y),
    Math.hypot(frame.transition.x, frame.height - frame.transition.y),
    Math.hypot(frame.width - frame.transition.x, frame.height - frame.transition.y),
  );
  const threshold = new Float32Array(count), distance = new Float32Array(count), random = new Float32Array(count);
  for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) {
    const index = row * cols + col;
    const x = Math.min(frame.width, col * cell + cell / 2), y = Math.min(frame.height, row * cell + cell / 2);
    random[index] = cellRandom(frame.transition.id, col, row);
    distance[index] = Math.hypot(x - frame.transition.x, y - frame.transition.y) / Math.max(1, radius);
    threshold[index] = cellThreshold(x, y, frame.transition.x, frame.transition.y, radius, random[index], TRANSITION_TUNING.bandThickness);
  }
  return {
    key: [frame.transition.id, frame.width, frame.height, frame.transition.x, frame.transition.y, cell].join(":"),
    cell, cols, rows, threshold, distance, random, births: new Float64Array(count).fill(-1), lastMask: "",
  };
}

export function StoreReveal({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { mode } = useAppMode();
  const { transition, warmMode, previewReady, markEnd } = useStoreTransition();
  const [visited, setVisited] = useState<AppMode[]>(pathname === "/" ? [mode] : []);
  // The warmed surface becomes the actual home surface without changing its key.
  if (pathname === "/" && !visited.includes(mode)) setVisited([...visited, mode]);
  const surfaces = useRef<Partial<Record<AppMode, HTMLDivElement | null>>>({});
  const canvas = useRef<HTMLCanvasElement>(null);
  const grid = useRef<Grid | null>(null);
  const drawnSize = useRef("");

  useLayoutEffect(() => {
    if (warmMode && surfaces.current[warmMode]) previewReady(warmMode);
  }, [previewReady, warmMode, transition?.id]);

  useStoreTransitionProgress(frame => {
    const root = surfaces.current[frame.transition.to];
    if (!root) return;
    const { width, height, p } = frame;
    root.style.willChange = p < 1 ? (frame.transition.reducedMotion ? "opacity" : "mask-image") : "";
    root.dataset.progress = p.toFixed(4);
    if (frame.transition.reducedMotion) {
      root.style.opacity = String(p);
      root.style.maskImage = root.style.webkitMaskImage = "none";
      if (p === 1) markEnd("ripple", frame.now);
      return;
    }
    root.style.opacity = "1";
    const base = clamp(Math.round(Math.max(width, height) / 90), 8, 16);
    const cell = Math.round(base * (frame.lowQuality ? TRANSITION_TUNING.lowQualityCellScale : 1));
    const key = [frame.transition.id, width, height, frame.transition.x, frame.transition.y, cell].join(":");
    if (grid.current?.key !== key) grid.current = makeGrid(frame);
    const current = grid.current;
    const front = rippleFront(p);
    const top = frame.committed ? frame.strip.targetTop : frame.strip.top + (frame.strip.targetTop - frame.strip.top) * front;
    const bandTop = Math.max(0, Math.floor(top));
    const bandBottom = Math.min(height, Math.ceil(top + frame.strip.height + TRANSITION_TUNING.stripShadowPadding));
    const segments: string[] = [];
    const ctx = canvas.current?.getContext("2d");
    if (canvas.current && drawnSize.current !== `${width}:${height}`) {
      canvas.current.width = width;
      canvas.current.height = height;
      drawnSize.current = `${width}:${height}`;
    }
    ctx?.clearRect(0, 0, width, height);
    let flashBudget = Math.floor(width * height * TRANSITION_TUNING.maxFlashArea / (cell * cell));
    for (let row = 0; row < current.rows; row++) {
      let run = -1;
      for (let col = 0; col <= current.cols; col++) {
        const i = row * current.cols + col;
        const revealed = col < current.cols && (p === 1 || front >= current.threshold[i]);
        if (revealed && run < 0) run = col;
        if (!revealed && run >= 0) {
          segments.push(`M${run * cell} ${row * cell}h${(col - run) * cell}v${cell}h-${(col - run) * cell}Z`);
          run = -1;
        }
        if (!revealed || p === 1 || !ctx) continue;
        if (current.births[i] < 0) current.births[i] = frame.now;
        const x = col * cell, y = row * cell;
        if (y + cell > bandTop && y < bandBottom) continue;
        const age = frame.now - current.births[i];
        const flash = age < TRANSITION_TUNING.flashMs && front - current.threshold[i] < 0.04 && current.random[i] < 0.16
          ? 0.28 * (1 - age / TRANSITION_TUNING.flashMs) : 0;
        const distance = current.distance[i] * (1 - TRANSITION_TUNING.bandThickness) + TRANSITION_TUNING.bandThickness / 2;
        const ringWidth = cell / Math.max(width, height);
        const echo = [0, 0.035, 0.07].reduce((a, offset, n) =>
          Math.abs(distance - (front - offset)) < ringWidth
            ? Math.max(a, [0.1, 0.06, 0.03][n]) : a, 0);
        const alpha = Math.max(flash, echo) * clamp((1 - p) / 0.08);
        if (alpha > 0 && flashBudget > 0) {
          ctx.fillStyle = `rgba(255,255,255,${alpha})`;
          ctx.fillRect(x, y, cell, cell);
          flashBudget--;
        }
      }
    }
    // Integer-coordinate SVG cells are rasterized at viewport size, never upscaled.
    // This avoids the inconsistent nearest-neighbour CSS-mask scaling of small PNGs.
    const maskKey = `${bandTop}:${bandBottom}:${segments.join("")}`;
    if (current.lastMask !== maskKey) {
      current.lastMask = maskKey;
      const hole = `M0 0H${width}V${height}H0Z M0 ${bandTop}H${width}V${bandBottom}H0Z`;
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><defs><clipPath id="band"><path clip-rule="evenodd" d="${hole}"/></clipPath></defs><path clip-path="url(#band)" shape-rendering="crispEdges" fill="white" d="${segments.join("")}"/></svg>`;
      const image = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
      root.style.maskImage = root.style.webkitMaskImage = image;
      root.style.maskSize = root.style.webkitMaskSize = `${width}px ${height}px`;
      root.style.maskRepeat = root.style.webkitMaskRepeat = "no-repeat";
    }
    if (p === 1) markEnd("ripple", frame.now);
  });

  useLayoutEffect(() => {
    if (transition) return;
    grid.current = null;
    for (const root of Object.values(surfaces.current)) {
      if (!root) continue;
      root.style.removeProperty("mask-image");
      root.style.removeProperty("-webkit-mask-image");
      root.style.removeProperty("opacity");
      root.style.removeProperty("will-change");
      delete root.dataset.progress;
    }
  }, [transition]);

  return (
    <>
      <div hidden={pathname === "/"}>{children}</div>
      {(["green", "red"] as const).map(surfaceMode => {
        const incoming = transition?.to === surfaceMode;
        const warming = warmMode === surfaceMode;
        const live = pathname === "/" && mode === surfaceMode;
        if (!visited.includes(surfaceMode) && !incoming && !warming && !live) return null;
        const preview = incoming || warming && !live;
        const shown = live || preview;
        return (
          <div key={surfaceMode}
            ref={node => { surfaces.current[surfaceMode] = node; }}
            data-store-surface={surfaceMode}
            aria-hidden={!live || preview}
            inert={!live || preview}
            className={`${preview ? "store-transition-preview pointer-events-none fixed inset-0 z-[100] overflow-hidden [contain:paint]" : shown ? "relative" : "hidden"} ${surfaceMode === "red" ? "food-theme bg-[#F8F8F8]" : "bg-[#F9F5ED]"}`}
            style={preview ? { opacity: 0 } : undefined}
          >
            <AppModeScope mode={surfaceMode}>
              <div hidden={!preview}><AnnouncementBar preview /><Navbar preview /></div>
              <StoreHome />
              <div hidden={!preview}><Footer /></div>
              {incoming && <canvas ref={canvas} aria-hidden="true" className="pointer-events-none fixed inset-0 h-full w-full [image-rendering:pixelated]" />}
            </AppModeScope>
          </div>
        );
      })}
      {transition && <div className="fixed inset-0 z-[98]" aria-hidden="true" />}
    </>
  );
}
