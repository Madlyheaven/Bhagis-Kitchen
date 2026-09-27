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
      initial={
        reduceMotion
          ? false
          : { opacity: 0, y: 56, scale: 0.985, filter: "blur(4px)" }
      }
      whileInView={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
      viewport={{ once: true, amount: 0.1, margin: "0px 0px -8% 0px" }}
      transition={{ duration: 0.68, ease: [0.22, 1, 0.36, 1] }}
      style={{ transformOrigin: "top center" }}
    >
      {children}
    </motion.div>
  );
}
