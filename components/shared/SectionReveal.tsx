"use client";

import { type ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";

export function SectionReveal({
  children,
  name,
}: {
  children: ReactNode;
  name: string;
}) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      data-scroll-section={name}
      // Do NOT start with opacity:0 — that causes blank-page flash on initial load
      // because framer-motion applies initial styles during SSR/hydration.
      // Instead only animate position so content is always visible from the start.
      initial={reduceMotion ? false : { y: 28, scale: 0.99 }}
      whileInView={{ y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.08, margin: "0px 0px -6% 0px" }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      style={{ transformOrigin: "top center" }}
    >
      {children}
    </motion.div>
  );
}
