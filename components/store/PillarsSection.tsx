import {
  Ban,
  Boxes,
  FlaskConical,
  Leaf,
  Paintbrush,
  TestTubes,
} from "lucide-react";

type PillarsSectionProps = {
  store?: "shelf" | "food";
  mobileOnly?: boolean;
};

const pillars = [
  {
    icon: "leaf",
    title: "100% Natural Ingredients",
    body: "Made purely from nature's best ingredients without any synthetic additions.",
  },
  {
    icon: "preservatives",
    title: "No Preservatives Added",
    body: "Freshly made and packed without any chemical preservatives.",
  },
  {
    icon: "sweetener",
    title: "No Artificial Sweetener",
    body: "Sweetened naturally, completely free from artificial sugars.",
  },
  {
    icon: "colours",
    title: "No Artificial Colours",
    body: "Authentic hues derived purely from the ingredients themselves.",
  },
  {
    icon: "flavours",
    title: "No Artificial Flavours",
    body: "Genuine taste from real spices and natural extracts, never synthetic.",
  },
] as const;

function PillarIcon({
  icon,
  compact = false,
}: {
  icon: (typeof pillars)[number]["icon"];
  compact?: boolean;
}) {
  const symbolSize = compact ? "h-5 w-5" : "h-7 w-7";
  const banSize = compact ? "h-8 w-8" : "h-10 w-10";

  if (icon === "leaf") {
    return (
      <Leaf
        className={`${compact ? "h-6 w-6" : "h-8 w-8"} text-[#A3E635]`}
      />
    );
  }

  const Symbol =
    icon === "preservatives"
      ? FlaskConical
      : icon === "sweetener"
        ? Boxes
        : icon === "colours"
          ? Paintbrush
          : TestTubes;
  const symbolColor =
    icon === "preservatives"
      ? "text-[#F87171]"
      : icon === "sweetener"
        ? "text-[#FBBF24]"
        : icon === "colours"
          ? "text-[#E879F9]"
          : "text-[#38BDF8]";

  return (
    <div className="relative flex h-full w-full items-center justify-center">
      <Symbol className={`${symbolSize} ${symbolColor}`} />
      <Ban className={`absolute ${banSize} text-red-500/90`} strokeWidth={2} />
    </div>
  );
}

export function PillarsSection({
  store = "shelf",
  mobileOnly = false,
}: PillarsSectionProps) {
  const isFood = store === "food";
  const mobileBackground = isFood ? "bg-[#7D1D2A]" : "bg-[#1B4332]";
  const mobileAccent = isFood ? "text-[#FFB300]" : "text-[#74C69D]";
  const mobileBorder = isFood
    ? "border-[#FFB300]/35 bg-white/[0.07]"
    : "border-[#74C69D]/35 bg-white/[0.06]";

  return (
    <>
      <section className={`${mobileBackground} py-7 md:hidden`}>
        <div className="site-container">
          <header className="mb-5 text-center">
            <p
              className={`text-[9px] font-bold uppercase tracking-[0.24em] ${mobileAccent}`}
            >
              Why Choose Us
            </p>
            <h2 className="mt-1.5 font-serif text-[26px] font-semibold leading-none text-white">
              Our <span className={`italic ${mobileAccent}`}>Promise</span> to You
            </h2>
          </header>

          <div className="grid grid-cols-2 gap-3">
            {pillars.map((pillar, index) => (
              <div
                key={pillar.title}
                className={`flex min-h-[104px] flex-col items-center justify-center rounded-2xl border px-2.5 py-3 text-center shadow-[0_8px_20px_rgba(0,0,0,0.10)] ${mobileBorder} ${
                  index === 0
                    ? "col-span-2 mx-auto w-[calc(50%_-_6px)] min-w-[148px]"
                    : ""
                }`}
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/10">
                  <PillarIcon icon={pillar.icon} compact />
                </div>
                <h3 className="mt-2 max-w-[145px] font-serif text-[13px] font-semibold leading-[1.15] text-white">
                  {pillar.title}
                </h3>
              </div>
            ))}
          </div>
        </div>
      </section>

      {!mobileOnly && (
        <section className="hidden bg-[#1B4332] py-12 md:block">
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
                <div
                  key={pillar.title}
                  className="text-center text-sm text-white/80"
                >
                  <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full border-2 border-[#74C69D]/60 bg-white/5">
                    <PillarIcon icon={pillar.icon} />
                  </div>
                  <h3 className="font-serif text-lg font-semibold leading-tight text-white">
                    {pillar.title}
                  </h3>
                  <p className="mt-3 text-[11px] leading-relaxed text-white/70">
                    {pillar.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
