"use client";

import { motion } from "framer-motion";
import { Award, Heart, Leaf, Star } from "lucide-react";

const achievements = [
  {
    icon: "Leaf",
    color: "text-[#40916C]",
    bg: "bg-[#F0FAF3]",
    label: "100% Natural Products",
    description: "Built a brand around clean, preservative-free food",
  },
  {
    icon: "Star",
    color: "text-[#D97706]",
    bg: "bg-amber-50",
    label: "Thousands of Happy Customers",
    description: "Delivering joy to kitchens across India",
  },
  {
    icon: "Award",
    color: "text-[#7C3AED]",
    bg: "bg-violet-50",
    label: "Home-Kitchen Entrepreneur",
    description: "Turned passion into a thriving homemade food business",
  },
  {
    icon: "Heart",
    color: "text-[#E11D48]",
    bg: "bg-rose-50",
    label: "Made with Love",
    description: "Every product crafted personally with care and tradition",
  },
];

const fadeUp = {
  hidden: { opacity: 0, y: 28 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: {
      delay: i * 0.12,
      duration: 0.55,
      ease: [0.22, 1, 0.36, 1] as const,
    },
  }),
};

const IconMap: Record<string, React.ElementType> = { Leaf, Star, Award, Heart };

export function AboutMeSection() {
  return (
    <section className="bg-[#F9F5ED] py-6 sm:py-8">
      <div className="site-container">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.45 }}
          className="mb-10 flex flex-col items-center text-center"
        >
          <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#7A9580]">
            The face behind the kitchen
          </span>
          <h2 className="mt-2 font-serif text-2xl font-bold tracking-tight text-[#1B4332] sm:text-2xl">
            Meet <span className="italic text-[#40916C]">Bhagi</span> 👋
          </h2>
        </motion.div>

        <div className="flex flex-col items-center gap-12 lg:flex-row lg:items-start lg:gap-16">
          {/* LEFT � 3:4 photo */}
          <motion.div
            initial={{ opacity: 0, x: -32 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] as const }}
            className="relative w-full max-w-[280px] flex-shrink-0 sm:max-w-[320px] lg:max-w-[340px]"
          >
            {/* Decorative shadow block */}
            <div className="absolute -bottom-3 -right-3 h-full w-full rounded-2xl border-2 border-[#40916C]/30 bg-[#D8EDDF]" />

            {/* 3:4 photo frame */}
            <div className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl border-2 border-[#D4E8DA] bg-[#E8F4EC] shadow-lg">
              {/* -- Placeholder (replace with <Image> once you have a real photo) -- */}
              <div className="flex h-full w-full flex-col items-center justify-center gap-4 p-6 text-center">
                <div className="flex h-24 w-24 items-center justify-center rounded-full bg-[#C3DFC9] shadow-inner">
                  <svg
                    viewBox="0 0 24 24"
                    className="h-14 w-14 text-[#40916C]/60"
                    fill="currentColor"
                  >
                    <path d="M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v2.4h19.2v-2.4c0-3.2-6.4-4.8-9.6-4.8z" />
                  </svg>
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-[#40916C]">
                    Your Photo Here
                  </p>
                  <p className="text-[10px] leading-snug text-[#7A9580]">
                    3 : 4 portrait � e.g. 900 � 1200 px
                  </p>
                </div>
              </div>
              {/*
                To use a real photo, remove the div above and uncomment:
                <Image
                  src="/images/bhagi-portrait.jpg"
                  alt="Bhagi � founder of Bhagi's Kitchen"
                  fill
                  className="object-cover object-top"
                  priority
                />
              */}
            </div>

            {/* Floating badge */}
            <motion.div
              initial={{ opacity: 0, scale: 0.7 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ delay: 0.55, duration: 0.4, type: "spring" }}
              className="absolute -bottom-5 left-4 flex items-center gap-2 rounded-full border border-[#D4E8DA] bg-white px-4 py-2 shadow-md"
            >
              <span className="text-lg">??</span>
              <span className="text-[11px] font-bold text-[#1B4332]">
                Est. with Love
              </span>
            </motion.div>
          </motion.div>

          {/* RIGHT � copy */}
          <div className="flex flex-col gap-6 lg:pt-2">
            <motion.h3
              custom={0}
              variants={fadeUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              className="font-serif text-2xl font-bold text-[#1B4332] sm:text-3xl"
            >
              From my home kitchen{" "}
              <span className="italic text-[#40916C]">to your table</span>
            </motion.h3>

            <motion.div
              custom={1}
              variants={fadeUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              className="space-y-4 text-sm leading-relaxed text-[#4A6358]"
            >
              <p>
                Hi, I&apos;m <strong className="text-[#1B4332]">Bhagi</strong> — the
                heart and hands behind every single product you see here. What
                started as a passion for cooking clean, honest food for my own
                family slowly grew into something I never could have imagined.
              </p>
              <p>
                I&apos;ve always believed that the best food comes from real
                ingredients, real recipes, and real care — no shortcuts, no
                compromises. Every jar, every blend, every snack is still made
                by me, the same way I&apos;d make it for the people I love most.
              </p>
              <p>
                Building this kitchen-brand from scratch has been one of the
                proudest chapters of my life, and I&apos;m just getting started.
                Thank you for being part of this journey. 🙏
              </p>
            </motion.div>

            {/* Achievement chips */}
            <motion.div
              custom={2}
              variants={fadeUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              className="grid grid-cols-1 gap-3 sm:grid-cols-2"
            >
              {achievements.map((item, i) => {
                const Icon = IconMap[item.icon];
                return (
                  <motion.div
                    key={item.label}
                    custom={3 + i}
                    variants={fadeUp}
                    initial="hidden"
                    whileInView="visible"
                    viewport={{ once: true }}
                    className="flex items-start gap-3 rounded-xl border border-[#D4E8DA] bg-white p-3.5 shadow-sm transition-shadow hover:shadow-md"
                  >
                    <div
                      className={`mt-0.5 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full ${item.bg}`}
                    >
                      <Icon className={`h-4 w-4 ${item.color}`} />
                    </div>
                    <div>
                      <p className="text-[12px] font-bold text-[#1B4332]">
                        {item.label}
                      </p>
                      <p className="mt-0.5 text-[11px] leading-snug text-[#7A9580]">
                        {item.description}
                      </p>
                    </div>
                  </motion.div>
                );
              })}
            </motion.div>

            {/* Signature */}
            <motion.p
              custom={7}
              variants={fadeUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              className="font-serif text-xl italic text-[#40916C]"
            >
              � Bhagi ??
            </motion.p>
          </div>
        </div>
      </div>
    </section>
  );
}
