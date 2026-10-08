"use client";

import type { Dispatch, RefObject, SetStateAction } from "react";
import { useEffect } from "react";

export function useDropdownDismiss(
  open: boolean,
  containerRef: RefObject<HTMLElement | null>,
  setOpen: Dispatch<SetStateAction<boolean>>,
) {
  useEffect(() => {
    if (!open) return;

    const close = () => setOpen(false);
    const closeWhenOutside = (event: Event) => {
      if (!containerRef.current?.contains(event.target as Node)) close();
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    const closeWhenHidden = () => {
      if (document.visibilityState !== "visible") close();
    };

    document.addEventListener("pointerdown", closeWhenOutside);
    document.addEventListener("focusin", closeWhenOutside);
    document.addEventListener("keydown", closeOnEscape);
    document.addEventListener("visibilitychange", closeWhenHidden);
    window.addEventListener("scroll", close, true);
    window.addEventListener("wheel", close, { passive: true });
    window.addEventListener("touchmove", close, { passive: true });
    window.addEventListener("resize", close);
    window.addEventListener("orientationchange", close);
    window.addEventListener("blur", close);

    return () => {
      document.removeEventListener("pointerdown", closeWhenOutside);
      document.removeEventListener("focusin", closeWhenOutside);
      document.removeEventListener("keydown", closeOnEscape);
      document.removeEventListener("visibilitychange", closeWhenHidden);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("wheel", close);
      window.removeEventListener("touchmove", close);
      window.removeEventListener("resize", close);
      window.removeEventListener("orientationchange", close);
      window.removeEventListener("blur", close);
    };
  }, [containerRef, open, setOpen]);
}
