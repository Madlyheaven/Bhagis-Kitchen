"use client";

import React from "react";

interface TestimonialCardProps {
  quote: string;
  authorName: string;
  authorTitle: string;
  avatarUrl: string;
}

export const TestimonialCard = ({ quote, authorName, authorTitle, avatarUrl }: TestimonialCardProps) => {
  return (
    <div className="flex flex-col items-start gap-4 p-6 bg-[#1A0000]/90 border border-white/10 rounded-2xl shadow-lg w-80 flex-shrink-0 backdrop-blur-sm">
      <p className="text-white/80 text-sm leading-relaxed">"{quote}"</p>
      <div className="flex items-center gap-3 mt-2">
        <img
          src={avatarUrl}
          alt={authorName}
          className="w-10 h-10 rounded-full object-cover border-2 border-[#E23744]/50"
        />
        <div>
          <h4 className="text-sm font-bold text-white">{authorName}</h4>
          <p className="text-[11px] text-[#FF9999]">{authorTitle}</p>
        </div>
      </div>
    </div>
  );
};

interface HorizontalScrollerProps {
  children: React.ReactNode;
  speed?: string;
  mobileSpeed?: string;
  direction?: "left" | "right";
}

export const HorizontalScroller = ({ children, speed = "30s", mobileSpeed, direction = "left" }: HorizontalScrollerProps) => {
  const [isMobile, setIsMobile] = React.useState(false);

  React.useEffect(() => {
    const mq = window.matchMedia("(max-width: 639px)");
    setIsMobile(mq.matches);
    const handler = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  const activeDuration = isMobile && mobileSpeed ? mobileSpeed : speed;
  const animationClass =
    direction === "right" ? "animate-scroll-horizontal-reverse" : "animate-scroll-horizontal";

  return (
    <div className="w-full overflow-hidden group relative mask-fade">
      <div
        className={`flex ${animationClass}`}
        style={{ animationDuration: activeDuration }}
      >
        <div className="flex items-stretch justify-center gap-6 px-4">{children}</div>
        <div className="flex items-stretch justify-center gap-6 px-4" aria-hidden="true">
          {children}
        </div>
      </div>
    </div>
  );
};

interface TestimonialData {
  id: string;
  quote: string;
  authorName: string;
  authorTitle: string;
  avatarUrl: string;
}

interface TestimonialsRow {
  id: string;
  speed: string;
  mobileSpeed?: string;
  direction: "left" | "right";
  testimonials: TestimonialData[];
}

interface TestimonialsSectionData {
  title: string;
  subtitle: string;
  rows: TestimonialsRow[];
}

interface TestimonialsSectionProps {
  data: TestimonialsSectionData;
}

export default function TestimonialsSection({ data }: TestimonialsSectionProps) {
  return (
    <section className="relative flex flex-col items-center gap-10 py-14 w-full overflow-hidden bg-[#120000]">
      <div className="flex flex-col items-center gap-4 text-center z-10 max-w-2xl px-4">
        <div className="rounded-full border border-[#E23744]/30 bg-[#E23744]/10 px-4 py-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[#FF9999]">
          Customer Stories
        </div>
        <h2
          className="font-serif text-3xl font-bold tracking-tight text-white sm:text-4xl"
          style={{ opacity: 0, animation: "fadeInUp 0.7s ease-out 0.2s forwards" }}
        >
          {data.title}
        </h2>
        <p
          className="text-sm text-white/60 leading-relaxed"
          style={{ opacity: 0, animation: "fadeInUp 0.7s ease-out 0.4s forwards" }}
        >
          {data.subtitle}
        </p>
      </div>

      <div className="site-container flex flex-col gap-6 z-10 w-full">
        {data.rows.map((row) => (
          <HorizontalScroller key={row.id} speed={row.speed} mobileSpeed={row.mobileSpeed} direction={row.direction}>
            {row.testimonials.map((t) => (
              <TestimonialCard
                key={t.id}
                quote={t.quote}
                authorName={t.authorName}
                authorTitle={t.authorTitle}
                avatarUrl={t.avatarUrl}
              />
            ))}
          </HorizontalScroller>
        ))}
      </div>

      <div
        className="absolute inset-0 pointer-events-none"
        aria-hidden="true"
        style={{
          background: "radial-gradient(ellipse 80% 60% at 50% 100%, rgba(226,55,68,0.12) 0%, transparent 60%)",
          zIndex: 0,
        }}
      />
    </section>
  );
}
