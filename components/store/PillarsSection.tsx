export function PillarsSection() {
  const pillars = [
    {
      icon: "🌾",
      title: "Native Sourcing",
      body: "Highest quality raw material from native regions all over India.",
    },
    {
      icon: "🏺",
      title: "Traditional Processing",
      body: "Minimally processed, made better — for maximum nutrition in every batch.",
    },
    {
      icon: "✅",
      title: "Quality Checks",
      body: "Every lot goes through careful checks so you get only what is best.",
    },
    {
      icon: "🌱",
      title: "Better Rural Lives",
      body: "Every Bhagi's Kitchen order supports local families and small producers.",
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

        <div className="grid gap-6 sm:grid-cols-2 sm:gap-8 md:grid-cols-4">
          {pillars.map((pillar) => (
            <div key={pillar.title} className="text-center text-sm text-white/80">
              <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full border-2 border-[#74C69D]/60 bg-white/5 text-3xl">
                {pillar.icon}
              </div>
              <h3 className="font-serif text-lg font-semibold text-white">
                {pillar.title}
              </h3>
              <p className="mt-2 text-xs text-white/70">{pillar.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
