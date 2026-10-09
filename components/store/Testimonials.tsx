"use client";

import {
  HorizontalScroller,
  TestimonialCard,
} from "@/components/ui/community-testimonial";
import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect } from "react";
import { Send, Heart, Star, X } from "lucide-react";

const MIN_STORY_LENGTH = 10;

type CustomerStoryRecord = {
  id: number | string;
  text: string;
  name: string;
  location: string;
};

type CustomerStoriesResponse = {
  ok?: boolean;
  stories?: CustomerStoryRecord[];
};

const initialTestimonials = [
  {
    text: "I am lucky to find Bhagi's Kitchen at its beginning, Ordered Gongura Pickle, and it was amazing.",
    name: "Abhisheak Yathirajula",
    location: "Nadergul-Hyderabad",
  },
  {
    text: "As a parting gift to my friends and colleagues, I gifted Bhagi's Kitchen DRY FRUIT LADDUS and they loved it.",
    name: "Gowtham Veerapalli",
    location: "Adibatla-Hyderabad",
  },
  {
    text: "Be it any event in our office, we always order from here and never have we ever dissappointed once. Always top-notch food packed with love.",
    name: "TCS LBG Team",
    location: "Adibatla-Hyderabad",
  },
  {
    text: "Ma babu kosam ani KUNAFA Chocolate order chesanu. He loved it so much. Will order again for sure.",
    name: "Roja",
    location: "Vizag",
  },
  {
    text: "Bhagi is our colleague and she is very nice person. Her food is also very nice. We ordered Chicken Pickle & Kunafa bites. They are really tasty.",
    name: "Deva Mandalla",
    location: "Kakinada",
  },
  {
    text: "I love Bhagi's Kunafa chocolate. She gifted me once from then I am addicted to it. I have ordered it like 10 times now.",
    name: "Vanitha Kumari",
    location: "Madhapur-Hyderabad",
  },
  {
    text: "DRY FRUIT LADDU is a must try here. Naa favourite item from here. Most affordable prices, bayata market lo konali ante chala expensive untayi.",
    name: "Balaji Bheemavarapu",
    location: "Adibatla-Hyderabad",
  },
  {
    text: "I was skeptical about herbal mixes, but the Slim N D-Tox is surprisingly delicious and very soothing after a long day. Na weight ni balance cheyyadaniki chala help avthundi.",
    name: "Haritha",
    location: "Gachibowli-Hyderabad",
  },
  {
    text: "My daughter loved all the chocolates. Surprisingly, Bhagi's Kitchen customization choosi shock ayyamu because ma papa ekkuva spice ni handle cheyyaledhu ani chepthe chinna pillalu kooda handle chese style of pickle chesi icharu. Really love her dedication.",
    name: "Aditya Kuna",
    location: "Gachibowli-Hyderabad",
  },
  {
    text: "We saw her reels. Chicken Gongura pickle order chesamu, my wife finished it in 2 days. Tooooo goooood. Choclates adhiripoyay Bhaagi...",
    name: "Ganeswara Reddy",
    location: "Chennai",
  },
  {
    text: "Asalu Cauliflower pickle untadi ani kooda theliyadhu naaku. But when I tried it, I was shocked. It was so good. Maa order tho paatu complimentaries kooda vachaai...we love her hospitality.",
    name: "Anusha Veeramreddy",
    location: "Vanasthalipuram-Hyderabad",
  },
  {
    text: "Fake give aways emo anukuni participate chesanu. But she visited our house and handed over our product. Chala manchi ammai. Chicken pickle chala bagundi.",
    name: "Sravani",
    location: "Hyderabad",
  },
  {
    text: "Hair oils vaadi vaadi nammakam poindi. But this Onion Hair oil is magical. Hair fall is reduced to 80% !",
    name: "Manjunath Gowda",
    location: "Banglore",
  },
  {
    text: "Bayata dorike Prawns Pickle la full oil and gravy kakunda, Bhagi's kitchen lo prawn pickle lo prawns chala unnai and they are big size. Must try.",
    name: "Rajasekhar Reddy",
    location: "Nellore",
  },
  {
    text: "Memu order chesina 3-4 days lo ne parcel recieve ayipothundi and fresh items untayi. Really liked the fast delivery.",
    name: "Venkata Ramana",
    location: "Nellore",
  },
  {
    text: "I love Bhagi's Kitchen Sunnundaluuuuuuuuuuu!. Full ghee...fresh smell. Chaala bagunnai. I have ordered 3 Kgs till now.",
    name: "Satya",
    location: "Guntur",
  },
  {
    text: "Very professional and high quality. They delivered 10kgs of Dry Fruit laddu for my engagement party in my office in just 1 day notice. Everyone loved it.",
    name: "Keertahana",
    location: "Hyderabad",
  },
  {
    text: "Price-quantity ratio is very good. I ordered Mixtures for my kids and they loved it. Will order again.",
    name: "Priya",
    location: "Banglore",
  },
];

export function Testimonials() {
  const [allTestimonials, setAllTestimonials] = useState(initialTestimonials);
  const [newStory, setNewStory] = useState({
    text: "",
    name: "",
    location: "",
    rating: 0,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const remainingStoryCharacters = Math.max(
    0,
    MIN_STORY_LENGTH - newStory.text.trim().length,
  );
  const canSubmit =
    newStory.rating > 0 &&
    newStory.text.trim().length >= MIN_STORY_LENGTH &&
    newStory.name.trim().length > 0 &&
    newStory.location.trim().length > 0;

  // Fetch live approved stories from D1
  useEffect(() => {
    fetch("/api/customer-stories?zone=shelf")
      .then((r) => r.json())
      .then((data: CustomerStoriesResponse) => {
        if (data.ok && Array.isArray(data.stories) && data.stories.length > 0) {
          setAllTestimonials(
            data.stories.map((story) => ({
              text: story.text,
              name: story.name,
              location: story.location,
            })),
          );
        }
      })
      .catch(() => {
        /* silently keep hardcoded fallback */
      });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit || isSubmitting) return;
    setIsSubmitting(true);
    setSubmitError("");
    try {
      const res = await fetch("/api/customer-stories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newStory.name.trim(),
          location: newStory.location.trim(),
          text: newStory.text.trim(),
          rating: newStory.rating,
          zone: "shelf",
        }),
      });
      if (!res.ok) throw new Error("Failed");
      setNewStory({ text: "", name: "", location: "", rating: 0 });
      setSubmitted(true);
      setTimeout(() => setSubmitted(false), 6000);
    } catch {
      setSubmitError("Something went wrong. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const rowBreak = Math.max(1, Math.ceil(allTestimonials.length / 2));
  const firstRow = allTestimonials.slice(0, rowBreak);
  const remainingStories = allTestimonials.slice(rowBreak);
  const testimonialRows = [
    { id: "shelf-row-1", stories: firstRow, direction: "left" as const },
    {
      id: "shelf-row-2",
      stories: remainingStories.length > 0 ? remainingStories : firstRow,
      direction: "right" as const,
    },
  ];

  return (
    <section className="relative overflow-hidden bg-[#F9F5ED] pt-5 pb-0">
      <div className="site-container relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
          viewport={{ once: true }}
          className="mx-auto flex max-w-[640px] flex-col items-center justify-center text-center"
        >
          <div className="flex justify-center">
            <div className="rounded-full border border-[#D4E8DA] bg-[#F0FAF3] px-4 py-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[#1B4332]">
              Customer Stories
            </div>
          </div>

          <h2 className="mt-6 font-serif text-3xl font-bold tracking-tight text-[#1B4332] sm:text-4xl lg:text-5xl">
            Loved by our{" "}
            <span className="italic text-[#40916C]">Community</span>
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-[#7A9580]">
            Join hundreds of happy families who have made Bhagi&apos;s
            wholesome, hand-crafted food a heartful part of their daily life.
          </p>
        </motion.div>

        {/* Compact, independently interactive testimonial rows */}
        <div className="mt-8 flex flex-col gap-5">
          {testimonialRows.map((row, rowIndex) => (
            <HorizontalScroller
              key={row.id}
              speed={rowIndex === 0 ? "38s" : "38s"}
              mobileSpeed={rowIndex === 0 ? "58s" : "58s"}
              direction={row.direction}
            >
              {row.stories.map((story, storyIndex) => {
                const initials = story.name
                  .split(/\s+/)
                  .filter(Boolean)
                  .slice(0, 2)
                  .map((part) => part[0]?.toUpperCase() ?? "")
                  .join("");

                return (
                  <TestimonialCard
                    key={`${row.id}-${storyIndex}-${story.name}`}
                    quote={story.text}
                    authorName={story.name}
                    authorTitle={story.location}
                    avatarUrl={`https://placehold.co/100x100/1B4332/F0FAF3?text=${encodeURIComponent(initials)}`}
                    theme="shelf"
                  />
                );
              })}
            </HorizontalScroller>
          ))}
        </div>
        {/* Share your story form */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          viewport={{ once: true }}
          className="mx-auto mt-8 max-w-3xl overflow-hidden rounded-[2rem] border border-[#D4E8DA] bg-white p-4 shadow-[0_20px_60px_rgba(27,67,50,0.08)] sm:p-6"
        >
          <div className="mb-4 flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F0FAF3] text-[#1B4332]">
              <Heart className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-[#1A2614]">
                Share your feedback
              </h3>
              <p className="text-xs text-[#7A9580]">
                Your feedback keeps us cooking with love!
              </p>
            </div>
          </div>

          <form
            onSubmit={handleSubmit}
            className="grid grid-cols-1 gap-4 md:grid-cols-4"
          >
            <div className="space-y-3 md:col-span-2">
              <div>
                <label className="mb-1.5 block text-[10px] font-bold uppercase tracking-[0.16em] text-[#40916C]">
                  Your Rating
                </label>
                <div className="flex flex-wrap items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setNewStory({ ...newStory, rating: star })}
                      aria-label={`${star} star${star === 1 ? "" : "s"}`}
                      aria-pressed={newStory.rating === star}
                      className="transition-transform hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB300]"
                    >
                      <Star
                        className={`h-6 w-6 ${newStory.rating >= star ? "fill-yellow-400 text-yellow-400" : "text-[#C8D8C8]"}`}
                      />
                    </button>
                  ))}
                  {newStory.rating === 0 && (
                    <span className="ml-2 self-center text-[11px] text-[#A6B8A9]">
                      Tap a star
                    </span>
                  )}
                  {newStory.rating > 0 ? (
                    <button
                      type="button"
                      onClick={() =>
                        setNewStory((current) => ({ ...current, rating: 0 }))
                      }
                      aria-label="Clear rating"
                      className="ml-2 inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-[#5A7059] transition hover:bg-[#EEF7F0] hover:text-[#D32F2F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB300]"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                      Clear
                    </button>
                  ) : null}
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-[10px] font-bold uppercase tracking-[0.16em] text-[#40916C]">
                  Your Experience
                </label>
                <div className="relative">
                  <textarea
                    required
                    minLength={MIN_STORY_LENGTH}
                    maxLength={2000}
                    aria-describedby="shelf-story-text-count"
                    value={newStory.text}
                    onChange={(e) =>
                      setNewStory({ ...newStory, text: e.target.value })
                    }
                    placeholder="What did you love about Bhagi's Kitchen?"
                    className="h-24 w-full resize-none rounded-xl border border-[#EEF4EF] bg-[#F9F5ED] p-3 pb-7 text-xs text-[#1A2614] outline-none transition-all placeholder:text-[#A6B8A9] focus:border-[#74C69D] focus:ring-4 focus:ring-[#74C69D]/10"
                  />
                  <span
                    id="shelf-story-text-count"
                    className={`pointer-events-none absolute bottom-2 right-3 text-[9px] font-semibold ${
                      remainingStoryCharacters === 0
                        ? "text-[#2D6A4F]"
                        : "text-[#7A9580]"
                    }`}
                  >
                    {remainingStoryCharacters > 0
                      ? `Enter at least ${remainingStoryCharacters} more character${remainingStoryCharacters === 1 ? "" : "s"} to post`
                      : "Ready to post"}
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-4 md:col-span-1">
              <div>
                <label className="mb-1.5 block text-[10px] font-bold uppercase tracking-[0.16em] text-[#40916C]">
                  Name
                </label>
                <input
                  required
                  type="text"
                  value={newStory.name}
                  onChange={(e) =>
                    setNewStory({ ...newStory, name: e.target.value })
                  }
                  placeholder="Your Name"
                  className="w-full rounded-full border border-[#EEF4EF] bg-[#F9F5ED] px-3.5 py-2.5 text-xs text-[#1A2614] outline-none transition-all placeholder:text-[#A6B8A9] focus:border-[#74C69D] focus:ring-4 focus:ring-[#74C69D]/10"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[10px] font-bold uppercase tracking-[0.16em] text-[#40916C]">
                  Area / Location
                </label>
                <input
                  required
                  type="text"
                  value={newStory.location}
                  onChange={(e) =>
                    setNewStory({ ...newStory, location: e.target.value })
                  }
                  placeholder="e.g. Madhapur, Hyderabad"
                  className="w-full rounded-full border border-[#EEF4EF] bg-[#F9F5ED] px-3.5 py-2.5 text-xs text-[#1A2614] outline-none transition-all placeholder:text-[#A6B8A9] focus:border-[#74C69D] focus:ring-4 focus:ring-[#74C69D]/10"
                />
              </div>
            </div>

            <div className="flex flex-col justify-end md:col-span-1">
              <button
                type="submit"
                disabled={isSubmitting || !canSubmit}
                className="group relative flex min-h-10 w-full items-center justify-center gap-2 overflow-hidden rounded-full bg-[#1B4332] px-3 py-2.5 text-xs font-bold text-white transition-all hover:bg-[#2D6A4F] disabled:opacity-50"
              >
                <span
                  className={
                    isSubmitting || submitted ? "opacity-0" : "opacity-100"
                  }
                >
                  Submit Story
                </span>
                <Send
                  className={`h-4 w-4 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1 ${isSubmitting || submitted ? "hidden" : "block"}`}
                />

                {isSubmitting && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  </div>
                )}

                {submitted && (
                  <div className="absolute inset-0 flex items-center justify-center bg-[#40916C] animate-in fade-in zoom-in duration-300">
                    <Heart className="h-5 w-5 animate-pulse" />
                  </div>
                )}
              </button>

              <AnimatePresence>
                {submitted && (
                  <motion.p
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="mt-3 text-center text-[10px] font-bold uppercase tracking-widest text-[#40916C]"
                  >
                    Submitted! Appears after review 🙏
                  </motion.p>
                )}
                {submitError && (
                  <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="mt-3 text-center text-[10px] font-bold uppercase tracking-widest text-red-500"
                  >
                    {submitError}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>
          </form>
        </motion.div>
      </div>

      {/* Decorative background circle */}
      <div className="absolute -bottom-24 left-1/2 h-[500px] w-[500px] -translate-x-1/2 rounded-full bg-gradient-to-t from-[#D8F3DC]/30 to-transparent blur-3xl" />
    </section>
  );
}
