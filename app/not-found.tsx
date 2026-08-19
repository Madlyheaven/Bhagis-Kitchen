
import Link from "next/link";
import { NotFoundIllustration } from "@/components/layout/NotFoundIllustration";

export default function NotFound() {
  return (
    <main className="flex min-h-[70vh] flex-col items-center justify-center bg-[#FFFDF7] px-6 py-12 text-center">
      <div className="site-container">
        <div className="mx-auto max-w-2xl">
          <NotFoundIllustration />

          <h1 className="mt-8 font-serif text-4xl font-bold tracking-tight text-[#1B4332] sm:text-5xl">
            Uh - Oh! Bhagi could not find the item you are looking for..
          </h1>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/"
              className="rounded-full bg-[#1B4332] px-8 py-3 text-sm font-bold text-white shadow-lg transition-all hover:bg-[#2D6A4F] hover:shadow-xl active:scale-95"
            >
              Back to Home
            </Link>
            <Link
              href="/products"
              className="rounded-full border-2 border-[#D4E8DA] bg-white px-8 py-3 text-sm font-bold text-[#1B4332] transition-all hover:bg-[#F0FAF3] active:scale-95"
            >
              Shop All Products
            </Link>
          </div>

          <p className="mt-12 text-xs text-[#7A9580] uppercase tracking-widest font-semibold">
            Error Code: 404
          </p>
        </div>
      </div>
    </main>
  );
}
