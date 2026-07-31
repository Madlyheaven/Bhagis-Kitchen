import { Leaf, FlaskConical, Boxes, Paintbrush, TestTubes, Ban } from "lucide-react";

export function PillarsSection() {
  const pillars = [
    {
      icon: <Leaf className="h-8 w-8 text-[#A3E635]" />, // Vibrant lime green
      title: "100% Natural Ingredients",
      body: "Made purely from nature's best ingredients without any synthetic additions.",
    },
    {
      icon: (
        <div className="relative flex h-full w-full items-center justify-center">
          <FlaskConical className="h-7 w-7 text-[#F87171]" />
          <Ban className="absolute h-10 w-10 text-red-500/90" strokeWidth={2} />
        </div>
      ),
      title: "No Preservatives Added",
      body: "Freshly made and packed without any chemical preservatives.",
    },
    {
      icon: (
        <div className="relative flex h-full w-full items-center justify-center">
          <Boxes className="h-7 w-7 text-[#FBBF24]" />
          <Ban className="absolute h-10 w-10 text-red-500/90" strokeWidth={2} />
        </div>
      ),
      title: "No Artificial Sweetener",
      body: "Sweetened naturally, completely free from artificial sugars.",
    },
    {
      icon: (
        <div className="relative flex h-full w-full items-center justify-center">
          <Paintbrush className="h-7 w-7 text-[#D946EF]" />
          <Ban className="absolute h-10 w-10 text-red-500/90" strokeWidth={2} />
        </div>
      ),
      title: "No Artificial Colours",
      body: "Authentic hues derived purely from the ingredients themselves.",
    },
    {
      icon: (
        <div className="relative flex h-full w-full items-center justify-center">
          <TestTubes className="h-7 w-7 text-[#38BDF8]" />
          <Ban className="absolute h-10 w-10 text-red-500/90" strokeWidth={2} />
        </div>
      ),
      title: "No Artificial Flavours",
      body: "Genuine taste from real spices and natural extracts, never synthetic.",
    },
  ];

  return (
    <section className="bg-[#1B4332] py-12">
      <div className="site-container">
        <header className="mb-8 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-[#74C69D]">
            Why Choose Us
          </p>
          <h2 className="mt-2 font-serif text-3xl font-semibold text-white sm:text-4xl">
            Our <span className="italic text-[#74C69D]">Promise</span> to You
          </h2>
        </header>

        <div className="grid gap-6 sm:grid-cols-2 md:grid-cols-5 md:gap-4 lg:gap-6">
          {pillars.map((pillar) => (
            <div key={pillar.title} className="text-center text-sm text-white/80">
              <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full border-2 border-[#74C69D]/60 bg-white/5">
                {pillar.icon}
              </div>
              <h3 className="font-serif text-lg font-semibold text-white leading-tight">
                {pillar.title}
              </h3>
              <p className="mt-3 text-[11px] leading-relaxed text-white/70">{pillar.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
