
"use client";
import React from "react";
import { motion } from "framer-motion";

export const TestimonialsColumn = (props: {
  className?: string;
  testimonials: { text: string; name: string; location: string }[];
  duration?: number;
}) => {
  return (
    <div className={props.className}>
      <motion.div
        animate={{
          translateY: "-50%",
        }}
        transition={{
          duration: props.duration || 10,
          repeat: Infinity,
          ease: "linear",
          repeatType: "loop",
        }}
        className="flex flex-col gap-6 pb-6"
      >
        {[
          ...new Array(2).fill(0).map((_, index) => (
            <React.Fragment key={index}>
              {props.testimonials.map(({ text, name, location }, i) => (
                <div
                  className="p-8 rounded-[2rem] border border-[#D4E8DA] bg-white shadow-[0_8px_30px_rgba(27,67,50,0.08)] max-w-xs w-full transition-all duration-300 hover:shadow-[0_15px_45px_rgba(27,67,50,0.12)]"
                  key={i}
                >
                  <p className="text-sm leading-relaxed text-[#5A7059] italic">&quot;{text}&quot;</p>
                  <div className="flex items-center gap-3 mt-6">
                    <div className="flex flex-col">
                      <div className="font-bold text-[#1B4332] tracking-tight leading-tight">{name}</div>
                      <div className="text-[10px] uppercase font-bold tracking-widest text-[#7A9580] mt-0.5">{location}</div>
                    </div>
                  </div>
                </div>
              ))}
            </React.Fragment>
          )),
        ]}
      </motion.div>
    </div>
  );
};
