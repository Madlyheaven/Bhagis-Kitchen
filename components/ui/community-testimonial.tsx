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
    <div className="flex w-80 flex-shrink-0 flex-col items-start gap-4 rounded-lg border border-[#E9E9EB] bg-white p-6 shadow-sm">
      <p className="text-[11px] leading-relaxed text-[#696969]">&ldquo;{quote}&rdquo;</p>
      <div className="flex items-center gap-3 mt-2">
        <img
          src={avatarUrl}
          alt={authorName}
          className="h-10 w-10 rounded-full border-2 border-[#E9E9EB] object-cover"
        />
        <div>
          <h4 className="text-sm font-bold text-[#1C1C1C]">{authorName}</h4>
          <p className="text-[11px] text-[#696969]">{authorTitle}</p>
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
  titleAccent?: string;
  subtitle: string;
  rows: TestimonialsRow[];
}

interface TestimonialsSectionProps {
  data: TestimonialsSectionData;
}

export default function TestimonialsSection({ data }: TestimonialsSectionProps) {
  return (
    <section className="relative flex w-full flex-col items-center gap-4 overflow-hidden bg-[#F8F8F8] py-4 sm:py-5">
      <div className="flex flex-col items-center gap-3 text-center z-10 max-w-2xl px-4">
        <div className="rounded-full border border-[#E7D8CE] bg-[#F7ECE5] px-4 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#D32F2F]">
          Customer Stories
        </div>
        <h2
          className="font-serif text-3xl font-semibold text-[#1C1C1C] sm:text-4xl"
          style={{ opacity: 0, animation: "fadeInUp 0.7s ease-out 0.2s forwards" }}
        >
          {data.title}{data.titleAccent ? " " : null}
          {data.titleAccent ? (
            <span className="italic text-[#E23744]">{data.titleAccent}</span>
          ) : null}
        </h2>
        <p
          className="text-[11px] leading-relaxed text-[#696969]"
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

    </section>
  );
}
