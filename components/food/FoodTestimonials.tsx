"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Send, Heart, Star } from "lucide-react";
import TestimonialsSection from "@/components/ui/community-testimonial";

const testimonialsData = {
  title: "Loved by our Community",
  subtitle:
    "Join hundreds of happy families who order fresh, home-cooked food from Bhagi's Kitchen every week.",
  rows: [
    {
      id: "row1",
      speed: "30s",
      mobileSpeed: "15s",
      direction: "left" as const,
      testimonials: [
        {
          id: "t1",
          quote: "The Ghee Roast Chicken Fry is absolutely divine! Ordered for lunch and it arrived piping hot. The portions are incredibly generous.",
          authorName: "Priya S.",
          authorTitle: "Adibatla, Hyderabad",
          avatarUrl: "https://placehold.co/100x100/3D0000/FF9999?text=PS",
        },
        {
          id: "t2",
          quote: "Special Chicken Pulav is my family's weekly staple. The rice is always perfectly cooked and the flavours remind me of home.",
          authorName: "Ravi K.",
          authorTitle: "Nagole, Hyderabad",
          avatarUrl: "https://placehold.co/100x100/3D0000/FF9999?text=RK",
        },
        {
          id: "t3",
          quote: "Karivepaku Chicken Fry is the best thing I've tasted in Hyderabad. Ordered it 6 times already and never disappointed.",
          authorName: "Arjun M.",
          authorTitle: "Balapur, Hyderabad",
          avatarUrl: "https://placehold.co/100x100/3D0000/FF9999?text=AM",
        },
        {
          id: "t4",
          quote: "Ordered the Mutton Combo for a family dinner. Everyone loved it! Delivery was on time and food was piping hot.",
          authorName: "Sunita R.",
          authorTitle: "Dilsukhnagar, Hyderabad",
          avatarUrl: "https://placehold.co/100x100/3D0000/FF9999?text=SR",
        },
      ],
    },
    {
      id: "row2",
      speed: "30s",
      mobileSpeed: "15s",
      direction: "right" as const,
      testimonials: [
        {
          id: "t5",
          quote: "Gongura Chicken Curry is out of this world. The tanginess of gongura with the spice level is just perfect. 10/10!",
          authorName: "Deepika V.",
          authorTitle: "Badangpet, Hyderabad",
          avatarUrl: "https://placehold.co/100x100/3D0000/FF9999?text=DV",
        },
        {
          id: "t6",
          quote: "I ordered the Kaju Prawns Fry for a get-together and it was the star of the evening. Everyone kept asking where I ordered from!",
          authorName: "Kiran B.",
          authorTitle: "Champapet, Hyderabad",
          avatarUrl: "https://placehold.co/100x100/3D0000/FF9999?text=KB",
        },
        {
          id: "t7",
          quote: "The Bagara Rice + Chicken Curry combo is the best value meal I've found. Huge portions, great taste, prompt delivery.",
          authorName: "Naveen T.",
          authorTitle: "Adibatla, Hyderabad",
          avatarUrl: "https://placehold.co/100x100/3D0000/FF9999?text=NT",
        },
        {
          id: "t8",
          quote: "Fresh, hot, and tastes just like home cooking. The packaging is great too — everything arrived perfectly.",
          authorName: "Lakshmi P.",
          authorTitle: "Koti, Hyderabad",
          avatarUrl: "https://placehold.co/100x100/3D0000/FF9999?text=LP",
        },
      ],
    },
  ],
};

export function FoodTestimonials() {
  const [liveData, setLiveData] = useState(testimonialsData);
  const [newStory, setNewStory] = useState({ text: "", name: "", location: "", rating: 0 });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState("");

  // Fetch live approved stories and reshape into the scrolling rows format
  useEffect(() => {
    fetch("/api/customer-stories?zone=food")
      .then((r) => r.json())
      .then((data) => {
        if (data.ok && Array.isArray(data.stories) && data.stories.length >= 4) {
          const stories = data.stories;
          const half = Math.ceil(stories.length / 2);
          setLiveData({
            ...testimonialsData,
            rows: [
              {
                ...testimonialsData.rows[0],
                testimonials: stories.slice(0, half).map((s: any, i: number) => ({
                  id: `live-${s.id}`,
                  quote: s.text,
                  authorName: s.name,
                  authorTitle: s.location,
                  avatarUrl: `https://placehold.co/100x100/3D0000/FF9999?text=${encodeURIComponent(s.name.slice(0, 2).toUpperCase())}`,
                })),
              },
              {
                ...testimonialsData.rows[1],
                testimonials: stories.slice(half).map((s: any, i: number) => ({
                  id: `live2-${s.id}`,
                  quote: s.text,
                  authorName: s.name,
                  authorTitle: s.location,
                  avatarUrl: `https://placehold.co/100x100/3D0000/FF9999?text=${encodeURIComponent(s.name.slice(0, 2).toUpperCase())}`,
                })),
              },
            ],
          });
        }
      })
      .catch(() => { /* silently keep hardcoded fallback */ });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStory.text || !newStory.name || !newStory.location || newStory.rating === 0) return;
    setIsSubmitting(true);
    setSubmitError("");
    try {
      const res = await fetch("/api/customer-stories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newStory.name, location: newStory.location, text: newStory.text, rating: newStory.rating, zone: "food" }),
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

  return (
    <section className="relative overflow-hidden bg-[#080000]">
      {/* Community testimonials scroller */}
      <TestimonialsSection data={liveData} />

      {/* Share your story form */}
      <div className="site-container pb-14">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          viewport={{ once: true }}
          className="mx-auto max-w-4xl overflow-hidden rounded-[2.5rem] border border-white/10 bg-[#1A0000] p-6 shadow-[0_20px_60px_rgba(226,55,68,0.08)] sm:p-10"
        >
          <div className="mb-8 flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#E23744]/10 text-[#E23744]">
              <Heart className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-white">Share your food story</h3>
              <p className="text-sm text-white/50">Your feedback keeps us cooking with love!</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6 md:grid-cols-4">
            <div className="md:col-span-2 space-y-4">
              <div>
                <label className="mb-2 block text-xs font-bold uppercase tracking-widest text-[#E23744]">Your Rating</label>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button key={star} type="button" onClick={() => setNewStory({ ...newStory, rating: star })}
                      className="transition-transform hover:scale-110 focus:outline-none">
                      <Star className={`h-7 w-7 ${newStory.rating >= star ? "fill-yellow-400 text-yellow-400" : "text-white/20"}`} />
                    </button>
                  ))}
                  {newStory.rating === 0 && <span className="ml-2 self-center text-xs text-white/30">Tap a star</span>}
                </div>
              </div>
              <div>
                <label className="mb-2 block text-xs font-bold uppercase tracking-widest text-[#E23744]">Your Experience</label>
                <textarea
                  required
                  value={newStory.text}
                  onChange={(e) => setNewStory({ ...newStory, text: e.target.value })}
                  placeholder="What did you love about Bhagi's Ready to Eat food?"
                  className="h-28 w-full rounded-2xl border border-white/10 bg-black/20 p-4 text-sm text-white outline-none transition-all placeholder:text-white/30 focus:border-[#E23744]/50 focus:ring-4 focus:ring-[#E23744]/10 resize-none"
                />
              </div>
            </div>

            <div className="space-y-6 md:col-span-1">
              <div>
                <label className="mb-2 block text-xs font-bold uppercase tracking-widest text-[#E23744]">Name</label>
                <input required type="text" value={newStory.name}
                  onChange={(e) => setNewStory({ ...newStory, name: e.target.value })}
                  placeholder="Your Name"
                  className="w-full rounded-full border border-white/10 bg-black/20 px-4 py-3 text-sm text-white outline-none transition-all placeholder:text-white/30 focus:border-[#E23744]/50 focus:ring-4 focus:ring-[#E23744]/10"
                />
              </div>
              <div>
                <label className="mb-2 block text-xs font-bold uppercase tracking-widest text-[#E23744]">Area / Location</label>
                <input required type="text" value={newStory.location}
                  onChange={(e) => setNewStory({ ...newStory, location: e.target.value })}
                  placeholder="e.g. Madhapur, Hyderabad"
                  className="w-full rounded-full border border-white/10 bg-black/20 px-4 py-3 text-sm text-white outline-none transition-all placeholder:text-white/30 focus:border-[#E23744]/50 focus:ring-4 focus:ring-[#E23744]/10"
                />
              </div>
            </div>

            <div className="flex flex-col justify-end md:col-span-1">
              <button type="submit" disabled={isSubmitting}
                className="group relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-full bg-[#E23744] py-4 text-sm font-bold text-white transition-all hover:bg-[#C41E2E] disabled:opacity-50">
                <span className={isSubmitting || submitted ? "opacity-0" : "opacity-100"}>Submit Story</span>
                <Send className={`h-4 w-4 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1 ${isSubmitting || submitted ? "hidden" : "block"}`} />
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
                  <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                    className="mt-3 text-center text-[10px] font-bold uppercase tracking-widest text-[#E23744]">
                    Submitted! Appears after review 🙏
                  </motion.p>
                )}
                {submitError && (
                  <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                    className="mt-3 text-center text-[10px] font-bold uppercase tracking-widest text-red-400">
                    {submitError}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>
          </form>
        </motion.div>
      </div>
    </section>
  );
}
