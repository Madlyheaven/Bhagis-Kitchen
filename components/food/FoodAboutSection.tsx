"use client";

import { motion } from "framer-motion";
import { ChefHat, Clock3, Heart, MapPin, UserRound } from "lucide-react";

const highlights = [
  {
    icon: Clock3,
    label: "Cooked fresh daily",
    description: "Prepared after you order, never pulled from a freezer",
  },
  {
    icon: ChefHat,
    label: "Homestyle menu",
    description:
      "Pulavs, curries, starters and comforting combos made with care and attention to detail",
  },
  {
    icon: MapPin,
    label: "Made in Hyderabad",
    description: "Packed hot for dependable local delivery",
  },
  {
    icon: Heart,
    label: "Made with care",
    description: "Thoughtful portions, familiar flavours and honest food",
  },
] as const;

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: (index: number) => ({
    opacity: 1,
    y: 0,
    transition: {
      delay: index * 0.1,
      duration: 0.5,
      ease: [0.22, 1, 0.36, 1] as const,
    },
  }),
};

export function FoodAboutSection() {
  return (
    <section className="border-t border-[#E9E9EB] bg-white py-8 sm:py-10">
      <div className="site-container">
        <motion.header
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.45 }}
          className="mb-6 text-center"
        >
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#E23744]">
            Behind the kitchen
          </p>
          <h2 className="mx-auto mt-2 max-w-2xl font-serif text-3xl font-semibold text-[#1C1C1C] sm:text-4xl">
            Meet <span className="italic text-[#E23744]">Bhagi</span>, founder
            of Bhagi&apos;s Kitchen
          </h2>
        </motion.header>

        <div className="grid gap-8 lg:grid-cols-[minmax(260px,0.72fr)_minmax(0,1.45fr)] lg:items-stretch lg:gap-12">
          <motion.div
            initial={{ opacity: 0, x: -24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] as const }}
            className="relative min-h-[360px] overflow-hidden rounded-lg bg-[#E23744] p-6 text-white sm:min-h-[420px]"
          >
            <div className="absolute inset-x-0 top-0 h-1.5 bg-[#FFB300]" />
            <div className="flex h-full flex-col justify-between gap-10">
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-white/15">
                <UserRound className="h-10 w-10" />
              </div>

              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/70">
                  Founder and home chef
                </p>
                <p className="mt-2 text-3xl font-bold">Bhagi</p>
                <p className="mt-3 max-w-sm text-sm leading-6 text-white/80">
                  Building a local kitchen around freshly cooked food, familiar
                  recipes, and the kind of care you expect from a meal made at
                  home.
                </p>
              </div>
            </div>
          </motion.div>

          <div className="flex flex-col justify-center">
            <motion.h3
              custom={0}
              variants={fadeUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              className="font-serif text-2xl font-semibold leading-tight text-[#1C1C1C] sm:text-3xl"
            >
              Food that leaves the kitchen hot and reaches your table{" "}
              <span className="italic text-[#E23744]">
                with its character intact.
              </span>
            </motion.h3>

            <motion.div
              custom={1}
              variants={fadeUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              className="mt-5 space-y-4 text-sm leading-7 text-[#696969] sm:text-base"
            >
              <p>
                Bhagi&apos;s ready-to-eat kitchen began with one simple promise:
                cook each order with the same attention given to a family meal.
                That means real preparation, balanced spice, generous flavour,
                and no shortcuts.
              </p>
              <p>
                Every pulav, curry, fry and combo is made for today&apos;s order
                and packed for local delivery. The menu is built around dishes
                people genuinely want to return to, not products designed for a
                shelf.
              </p>
            </motion.div>

            <motion.div
              custom={2}
              variants={fadeUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              className="mt-6 grid gap-x-8 gap-y-5 border-t border-[#E9E9EB] pt-6 sm:grid-cols-2"
            >
              {highlights.map(({ icon: Icon, label, description }) => (
                <div key={label} className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FFF1F2] text-[#E23744]">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-[#1C1C1C]">{label}</p>
                    <p className="mt-1 text-xs leading-5 text-[#696969]">
                      {description}
                    </p>
                  </div>
                </div>
              ))}
            </motion.div>

            <motion.p
              custom={3}
              variants={fadeUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              className="mt-6 text-sm font-bold text-[#E23744]"
            >
              From Bhagi&apos;s kitchen to your table.
            </motion.p>
          </div>
        </div>
      </div>
    </section>
  );
}
