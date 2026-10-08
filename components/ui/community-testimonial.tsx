"use client";

import React from "react";

interface TestimonialCardProps {
  quote: string;
  authorName: string;
  authorTitle: string;
  avatarUrl: string;
  theme?: "food" | "shelf";
}

export const TestimonialCard = ({
  quote,
  authorName,
  authorTitle,
  avatarUrl,
  theme = "food",
}: TestimonialCardProps) => {
  const isShelf = theme === "shelf";

  return (
    <article
      className={`flex w-[17rem] flex-shrink-0 flex-col items-start gap-4 rounded-2xl border bg-white p-5 shadow-sm sm:w-80 sm:p-6 ${
        isShelf ? "border-[#D4E8DA]" : "border-[#E9E9EB]"
      }`}
    >
      <p
        className={`text-xs font-bold italic leading-relaxed ${
          isShelf ? "text-[#35533B]" : "text-[#4F4F4F]"
        }`}
      >
        &ldquo;{quote}&rdquo;
      </p>
      <div className="mt-auto flex items-center gap-3 pt-2">
        <img
          src={avatarUrl}
          alt={authorName}
          draggable={false}
          className={`h-10 w-10 rounded-full border-2 object-cover ${
            isShelf ? "border-[#D4E8DA]" : "border-[#E9E9EB]"
          }`}
        />
        <div>
          <h4
            className={`text-sm font-bold ${
              isShelf ? "text-[#1B4332]" : "text-[#1C1C1C]"
            }`}
          >
            {authorName}
          </h4>
          <p
            className={`text-[11px] ${
              isShelf ? "text-[#7A9580]" : "text-[#696969]"
            }`}
          >
            {authorTitle}
          </p>
        </div>
      </div>
    </article>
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
  const itemCount = React.Children.count(children);
  const viewportRef = React.useRef<HTMLDivElement>(null);
  const groupRef = React.useRef<HTMLDivElement>(null);
  const isPausedRef = React.useRef(false);
  const resumeTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );

  React.useEffect(() => {
    const mq = window.matchMedia("(max-width: 639px)");
    setIsMobile(mq.matches);
    const handler = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  const activeDuration = isMobile && mobileSpeed ? mobileSpeed : speed;

  const clearResumeTimer = React.useCallback(() => {
    if (resumeTimerRef.current) {
      clearTimeout(resumeTimerRef.current);
      resumeTimerRef.current = null;
    }
  }, []);

  const pause = React.useCallback(() => {
    clearResumeTimer();
    isPausedRef.current = true;
  }, [clearResumeTimer]);

  const resume = React.useCallback(
    (delay = 0) => {
      clearResumeTimer();
      if (delay === 0) {
        isPausedRef.current = false;
        return;
      }

      resumeTimerRef.current = setTimeout(() => {
        isPausedRef.current = false;
        resumeTimerRef.current = null;
      }, delay);
    },
    [clearResumeTimer],
  );

  const normalizeScrollPosition = React.useCallback(() => {
    const viewport = viewportRef.current;
    const groupWidth = groupRef.current?.offsetWidth ?? 0;
    if (!viewport || groupWidth === 0) return;

    if (viewport.scrollLeft >= groupWidth * 2) {
      viewport.scrollLeft -= groupWidth;
    } else if (viewport.scrollLeft <= 0) {
      viewport.scrollLeft += groupWidth;
    }
  }, []);

  React.useEffect(() => {
    const viewport = viewportRef.current;
    const groupWidth = groupRef.current?.offsetWidth ?? 0;
    if (!viewport || groupWidth === 0) return;

    viewport.scrollLeft = groupWidth;

    const durationSeconds = Math.max(Number.parseFloat(activeDuration), 1);
    const pixelsPerSecond = groupWidth / durationSeconds;
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let previousTime = performance.now();
    let frameId = 0;

    const move = (time: number) => {
      const elapsed = Math.min(time - previousTime, 64);
      previousTime = time;

      if (!isPausedRef.current && !motionQuery.matches) {
        const distance = (pixelsPerSecond * elapsed) / 1000;
        viewport.scrollLeft += direction === "right" ? -distance : distance;
        normalizeScrollPosition();
      }

      frameId = window.requestAnimationFrame(move);
    };

    frameId = window.requestAnimationFrame(move);
    return () => window.cancelAnimationFrame(frameId);
  }, [activeDuration, direction, itemCount, normalizeScrollPosition]);

  React.useEffect(() => clearResumeTimer, [clearResumeTimer]);

  return (
    <div className="group relative w-full overflow-hidden mask-fade">
      <div
        ref={viewportRef}
        role="region"
        aria-label="Customer reviews. Swipe or scroll horizontally to browse."
        tabIndex={0}
        onScroll={normalizeScrollPosition}
        onPointerDown={pause}
        onPointerUp={(event) => {
          if (event.pointerType !== "mouse") resume(3000);
        }}
        onPointerCancel={() => resume(3000)}
        onPointerEnter={(event) => {
          if (event.pointerType === "mouse") pause();
        }}
        onPointerLeave={(event) => {
          if (event.pointerType === "mouse") resume();
        }}
        onWheel={() => {
          pause();
          resume(3000);
        }}
        onFocus={pause}
        onBlur={() => resume()}
        className="cursor-grab select-none overflow-x-auto overscroll-x-contain pb-1 active:cursor-grabbing [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <div className="flex w-max items-stretch">
          {[0, 1, 2].map((copy) => (
            <div
              ref={copy === 0 ? groupRef : undefined}
              key={copy}
              className="flex items-stretch gap-4 px-2 sm:gap-6 sm:px-3"
              aria-hidden={copy === 1 ? undefined : "true"}
            >
              {children}
            </div>
          ))}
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
