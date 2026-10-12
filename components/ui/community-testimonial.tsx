"use client";

/* eslint-disable @next/next/no-img-element -- Customer avatar URLs are runtime-managed; native lazy loading avoids coupling the testimonial feed to a fixed image-host allowlist. */

import React from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import BeamBorder from "@/components/ui/border-beam";

const HOLD_TO_READ_MS = 600;
const HOLD_MOVE_TOLERANCE = 10;
const AUTO_RESUME_DELAY_MS = 1000;

const SpotlightContext = React.createContext({
  pause: () => {},
  resume: () => {},
});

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
  const cardRef = React.useRef<HTMLDivElement>(null);
  const holdTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const holdStartRef = React.useRef({ x: 0, y: 0 });
  const spotlightActiveRef = React.useRef(false);
  const [isSpotlighted, setIsSpotlighted] = React.useState(false);
  const [sourceRect, setSourceRect] = React.useState<DOMRect | null>(null);
  const spotlight = React.useContext(SpotlightContext);
  const showReadMore = quote.length > 96;

  const clearHoldTimer = React.useCallback(() => {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  }, []);

  const liftCard = React.useCallback(() => {
    const card = cardRef.current;
    if (!card) return;

    holdTimerRef.current = null;
    spotlightActiveRef.current = true;
    setSourceRect(card.getBoundingClientRect());
    setIsSpotlighted(true);
    spotlight.pause();
  }, [spotlight]);

  const beginHold = React.useCallback(
    (x: number, y: number) => {
      clearHoldTimer();
      holdStartRef.current = { x, y };
      holdTimerRef.current = setTimeout(liftCard, HOLD_TO_READ_MS);
    },
    [clearHoldTimer, liftCard],
  );

  const releaseCard = React.useCallback(() => {
    clearHoldTimer();
    if (!spotlightActiveRef.current) return;

    spotlightActiveRef.current = false;
    setIsSpotlighted(false);
  }, [clearHoldTimer]);

  React.useEffect(() => {
    if (!isSpotlighted) return;

    window.addEventListener("pointerup", releaseCard);
    window.addEventListener("pointercancel", releaseCard);
    window.addEventListener("blur", releaseCard);
    return () => {
      window.removeEventListener("pointerup", releaseCard);
      window.removeEventListener("pointercancel", releaseCard);
      window.removeEventListener("blur", releaseCard);
    };
  }, [isSpotlighted, releaseCard]);

  React.useEffect(
    () => () => {
      clearHoldTimer();
      if (spotlightActiveRef.current) spotlight.resume();
    },
    [clearHoldTimer, spotlight],
  );

  const sourceToCenter = sourceRect
    ? {
        x:
          sourceRect.left +
          sourceRect.width / 2 -
          (typeof window === "undefined" ? 0 : window.innerWidth / 2),
        y:
          sourceRect.top +
          sourceRect.height / 2 -
          (typeof window === "undefined" ? 0 : window.innerHeight / 2),
        scale: Math.min(
          1,
          sourceRect.width /
            Math.min(
              420,
              typeof window === "undefined" ? 420 : window.innerWidth - 32,
            ),
        ),
      }
    : { x: 0, y: 18, scale: 0.88 };

  const promotedCard =
    sourceRect && typeof document !== "undefined"
      ? createPortal(
          <AnimatePresence
            onExitComplete={() => {
              setSourceRect(null);
              spotlight.resume();
            }}
          >
            {isSpotlighted ? (
              <motion.div
                key="testimonial-spotlight"
                className="pointer-events-none fixed inset-0 z-[140] flex items-center justify-center p-4"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                <motion.div
                  aria-hidden="true"
                  className="absolute inset-0 bg-[#102218]/38 backdrop-blur-[2px]"
                />
                <motion.div
                  initial={{
                    opacity: 0.72,
                    x: sourceToCenter.x,
                    y: sourceToCenter.y,
                    scale: sourceToCenter.scale,
                  }}
                  animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
                  exit={{
                    opacity: 0.72,
                    x: sourceToCenter.x,
                    y: sourceToCenter.y,
                    scale: sourceToCenter.scale,
                  }}
                  transition={{
                    type: "spring",
                    stiffness: 330,
                    damping: 28,
                    mass: 0.72,
                  }}
                  className="relative w-full max-w-[420px]"
                >
                  <BeamBorder
                    size="pulse-outside"
                    colorVariant="colorful"
                    theme="light"
                    strength={1.75}
                    duration={3.3}
                    beamWidth={2}
                    borderRadius={24}
                    className="w-full"
                  >
                    <div
                      role="dialog"
                      aria-label={`Full review from ${authorName}`}
                      className={`max-h-[72vh] overflow-y-auto rounded-[22px] bg-white p-6 shadow-[0_24px_70px_rgba(7,30,20,0.3)] sm:p-7 ${
                        isShelf ? "text-[#35533B]" : "text-[#4F4F4F]"
                      }`}
                    >
                      <p className="text-sm font-bold italic leading-7 sm:text-base">
                        &ldquo;{quote}&rdquo;
                      </p>
                      <div className="mt-6 flex items-center gap-3 border-t border-current/10 pt-4">
                        <img
                          src={avatarUrl}
                          alt=""
                          width={44}
                          height={44}
                          loading="lazy"
                          decoding="async"
                          draggable={false}
                          className={`h-11 w-11 rounded-full border-2 object-cover ${
                            isShelf ? "border-[#D4E8DA]" : "border-[#F2C8CC]"
                          }`}
                        />
                        <div>
                          <p
                            className={`text-sm font-bold ${
                              isShelf ? "text-[#1B4332]" : "text-[#1C1C1C]"
                            }`}
                          >
                            {authorName}
                          </p>
                          <p
                            className={`text-[11px] ${
                              isShelf ? "text-[#7A9580]" : "text-[#696969]"
                            }`}
                          >
                            {authorTitle}
                          </p>
                        </div>
                      </div>
                      <p
                        className={`mt-4 text-center text-[10px] font-bold uppercase tracking-[0.14em] ${
                          isShelf ? "text-[#40916C]" : "text-[#D32F2F]"
                        }`}
                      >
                        Release to continue
                      </p>
                    </div>
                  </BeamBorder>
                </motion.div>
              </motion.div>
            ) : null}
          </AnimatePresence>,
          document.body,
        )
      : null;

  return (
    <>
      <div
        ref={cardRef}
        role="button"
        tabIndex={0}
        aria-label={`Review from ${authorName}. Press and hold briefly to read the full review.`}
        onPointerDown={(event) => {
          if (!event.isPrimary || event.button !== 0) return;
          beginHold(event.clientX, event.clientY);
        }}
        onPointerMove={(event) => {
          if (!holdTimerRef.current) return;
          const moved = Math.hypot(
            event.clientX - holdStartRef.current.x,
            event.clientY - holdStartRef.current.y,
          );
          if (moved > HOLD_MOVE_TOLERANCE) clearHoldTimer();
        }}
        onPointerUp={releaseCard}
        onPointerCancel={releaseCard}
        onContextMenu={(event) => event.preventDefault()}
        onKeyDown={(event) => {
          if (!event.repeat && (event.key === "Enter" || event.key === " ")) {
            event.preventDefault();
            beginHold(0, 0);
          }
        }}
        onKeyUp={(event) => {
          if (event.key === "Enter" || event.key === " ") releaseCard();
        }}
        onBlur={releaseCard}
        className={`flex h-[11.5rem] w-[17rem] flex-shrink-0 flex-col items-start gap-4 rounded-2xl border bg-white p-5 shadow-sm outline-none transition-opacity focus-visible:ring-2 sm:h-48 sm:w-80 sm:p-6 ${
          sourceRect ? "opacity-0" : "opacity-100"
        } ${
          isShelf
            ? "border-[#D4E8DA] focus-visible:ring-[#40916C]"
            : "border-[#E9E9EB] focus-visible:ring-[#C62835]"
        }`}
      >
        <div className="relative h-[3.9rem] w-full overflow-hidden">
          <p
            className={`line-clamp-3 text-xs font-bold italic leading-[1.3rem] ${
              isShelf ? "text-[#35533B]" : "text-[#4F4F4F]"
            }`}
          >
            &ldquo;{quote}&rdquo;
          </p>
          {showReadMore ? (
            <span
              aria-hidden="true"
              className={`absolute bottom-0 right-0 bg-gradient-to-l from-white from-75% via-white via-85% to-transparent pl-5 text-[11px] font-extrabold italic leading-[1.3rem] ${
                isShelf ? "text-[#40916C]" : "text-[#D32F2F]"
              }`}
            >
              …read more
            </span>
          ) : null}
        </div>
        <div className="mt-auto flex items-center gap-3 pt-2">
          <img
            src={avatarUrl}
            alt={authorName}
            width={40}
            height={40}
            loading="lazy"
            decoding="async"
            draggable={false}
            className={`h-10 w-10 rounded-full border-2 object-cover ${
              isShelf ? "border-[#D4E8DA]" : "border-[#E9E9EB]"
            }`}
          />
          <div>
            <p
              className={`text-sm font-bold ${
                isShelf ? "text-[#1B4332]" : "text-[#1C1C1C]"
              }`}
            >
              {authorName}
            </p>
            <p
              className={`text-[11px] ${
                isShelf ? "text-[#7A9580]" : "text-[#696969]"
              }`}
            >
              {authorTitle}
            </p>
          </div>
        </div>
      </div>
      {promotedCard}
    </>
  );
};

interface HorizontalScrollerProps {
  children: React.ReactNode;
  pixelsPerSecond?: number;
  mobilePixelsPerSecond?: number;
  direction?: "left" | "right";
}

export const HorizontalScroller = ({
  children,
  pixelsPerSecond = 92,
  mobilePixelsPerSecond = 46,
  direction = "left",
}: HorizontalScrollerProps) => {
  const [isMobile, setIsMobile] = React.useState(false);
  const [copyCount, setCopyCount] = React.useState(3);
  const itemCount = React.Children.count(children);
  const viewportRef = React.useRef<HTMLDivElement>(null);
  const groupRef = React.useRef<HTMLDivElement>(null);
  const groupWidthRef = React.useRef(0);
  const isPausedRef = React.useRef(false);
  const isSpotlightLockedRef = React.useRef(false);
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

  const activePixelsPerSecond = isMobile
    ? mobilePixelsPerSecond
    : pixelsPerSecond;

  React.useEffect(() => {
    const viewport = viewportRef.current;
    const group = groupRef.current;
    if (!viewport || !group) return;

    const updateCopyCount = () => {
      const groupWidth = group.offsetWidth;
      if (groupWidth === 0) return;
      groupWidthRef.current = groupWidth;

      // Keep enough repeated groups beyond the loop boundary to cover even a
      // wide viewport when a row contains only one or two live stories.
      const requiredCopies = Math.max(
        3,
        Math.ceil(viewport.clientWidth / groupWidth) + 2,
      );
      setCopyCount((current) =>
        current === requiredCopies ? current : requiredCopies,
      );
    };

    updateCopyCount();
    const resizeObserver = new ResizeObserver(updateCopyCount);
    resizeObserver.observe(viewport);
    resizeObserver.observe(group);
    return () => resizeObserver.disconnect();
  }, [itemCount]);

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
      if (isSpotlightLockedRef.current) return;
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

  const spotlightControls = React.useMemo(
    () => ({
      pause: () => {
        isSpotlightLockedRef.current = true;
        pause();
      },
      resume: () => {
        isSpotlightLockedRef.current = false;
        resume(AUTO_RESUME_DELAY_MS);
      },
    }),
    [pause, resume],
  );

  const normalizeScrollPosition = React.useCallback(() => {
    const viewport = viewportRef.current;
    const groupWidth = groupWidthRef.current;
    if (!viewport || groupWidth === 0) return;

    if (viewport.scrollLeft >= groupWidth * 2) {
      viewport.scrollLeft -= groupWidth;
    } else if (viewport.scrollLeft <= 0) {
      viewport.scrollLeft += groupWidth;
    }
  }, []);

  React.useEffect(() => {
    const viewport = viewportRef.current;
    const groupWidth = groupWidthRef.current;
    if (!viewport || groupWidth === 0) return;

    viewport.scrollLeft = groupWidth;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let previousTime = performance.now();
    let frameId = 0;

    const move = (time: number) => {
      const elapsed = Math.min(time - previousTime, 64);
      previousTime = time;

      if (!isPausedRef.current && !motionQuery.matches) {
        const distance = (activePixelsPerSecond * elapsed) / 1000;
        viewport.scrollLeft += direction === "right" ? -distance : distance;
      }

      frameId = window.requestAnimationFrame(move);
    };

    frameId = window.requestAnimationFrame(move);
    return () => window.cancelAnimationFrame(frameId);
  }, [
    activePixelsPerSecond,
    copyCount,
    direction,
    itemCount,
  ]);

  React.useEffect(() => clearResumeTimer, [clearResumeTimer]);

  return (
    <SpotlightContext.Provider value={spotlightControls}>
      <div className="group relative w-full overflow-hidden mask-fade">
        <div
          ref={viewportRef}
          role="region"
          aria-label="Customer reviews. Swipe or scroll horizontally to browse. Press and hold a review briefly to read it in full."
          tabIndex={0}
          onScroll={normalizeScrollPosition}
          onPointerDown={pause}
          onPointerUp={() => resume(AUTO_RESUME_DELAY_MS)}
          onPointerCancel={() => resume(AUTO_RESUME_DELAY_MS)}
          onWheel={() => {
            pause();
            resume(AUTO_RESUME_DELAY_MS);
          }}
          onFocus={pause}
          onBlur={() => resume()}
          className="cursor-grab select-none overflow-x-auto overscroll-x-contain pb-1 active:cursor-grabbing [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          <div className="flex w-max items-stretch">
            {Array.from({ length: copyCount }, (_, copy) => (
              <div
                ref={copy === 0 ? groupRef : undefined}
                key={copy}
                className="flex items-stretch gap-4 px-2 sm:gap-6 sm:px-3"
                aria-hidden={copy === 1 ? undefined : "true"}
                inert={copy === 1 ? undefined : true}
              >
                {children}
              </div>
            ))}
          </div>
        </div>
      </div>
    </SpotlightContext.Provider>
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

export default function TestimonialsSection({
  data,
}: TestimonialsSectionProps) {
  return (
    <section className="relative flex w-full flex-col items-center gap-4 overflow-hidden bg-[#F8F8F8] py-4 sm:py-5">
      <div className="flex flex-col items-center gap-3 text-center z-10 max-w-2xl px-4">
        <div className="rounded-full border border-[#E7D8CE] bg-[#F7ECE5] px-4 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#C62835]">
          Customer Stories
        </div>
        <h2
          className="font-serif text-3xl font-semibold text-[#1C1C1C] sm:text-4xl"
          style={{
            opacity: 0,
            animation: "fadeInUp 0.7s ease-out 0.2s forwards",
          }}
        >
          {data.title}
          {data.titleAccent ? " " : null}
          {data.titleAccent ? (
            <span className="italic text-[#C62835]">{data.titleAccent}</span>
          ) : null}
        </h2>
        <p
          className="text-[11px] leading-relaxed text-[#696969]"
          style={{
            opacity: 0,
            animation: "fadeInUp 0.7s ease-out 0.4s forwards",
          }}
        >
          {data.subtitle}
        </p>
      </div>

      <div className="site-container flex flex-col gap-6 z-10 w-full">
        {data.rows.map((row) => (
          <HorizontalScroller
            key={row.id}
            direction={row.direction}
          >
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
      <p className="mt-1 text-center text-[10px] text-[#696969]">
        👆 Press &amp; hold a card to read the full review
      </p>
    </section>
  );
}
