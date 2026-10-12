import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

export function PolicyHomeLink() {
  return (
    <Link
      href="/"
      className="mb-6 inline-flex min-h-11 items-center gap-2 rounded-full border border-[#BFD2C2] bg-[#F7FBF8] px-4 py-2 text-sm font-semibold text-[#1B4332] transition-colors hover:border-[#40916C] hover:bg-[#EAF4EC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#40916C] focus-visible:ring-offset-2"
    >
      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
      Back to Home
    </Link>
  );
}

export function PolicyDocument({
  title,
  updated,
  intro,
  notice,
  children,
}: {
  title: string;
  updated: string;
  intro: ReactNode;
  notice?: ReactNode;
  children: ReactNode;
}) {
  return (
    <main className="bg-[#FFFDF7] py-12 sm:py-16">
      <div className="site-container max-w-4xl">
        <article className="rounded-[2rem] border border-[#D7E5D9] bg-white px-6 py-8 shadow-[0_24px_80px_rgba(15,23,42,0.06)] sm:px-10 sm:py-10">
          <PolicyHomeLink />
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#2D6A4F]">
            Bhagi&apos;s Kitchen
          </p>
          <h1 className="mt-3 font-serif text-3xl font-bold text-[#132A13] sm:text-4xl">
            {title}
          </h1>
          <p className="mt-3 text-sm text-[#52796F]">Last updated: {updated}</p>
          <div className="mt-6 text-sm leading-7 text-[#2F3E34]">{intro}</div>
          {notice ? (
            <div className="mt-6 rounded-lg border border-[#F0D8A8] bg-[#FFF8E8] px-5 py-4 text-sm leading-6 text-[#65470E]">
              {notice}
            </div>
          ) : null}
          <div className="mt-9 space-y-9 text-sm leading-7 text-[#2F3E34]">
            {children}
          </div>
        </article>
      </div>
    </main>
  );
}

export function PolicySection({
  number,
  title,
  children,
}: {
  number: number;
  title: string;
  children: ReactNode;
}) {
  return (
    <section>
      <h2 className="font-serif text-2xl font-semibold text-[#132A13]">
        {number}. {title}
      </h2>
      {children}
    </section>
  );
}

export function PolicyList({ children }: { children: ReactNode }) {
  return <ul className="mt-3 list-disc space-y-2 pl-5">{children}</ul>;
}

export const policyLinkClass =
  "font-semibold text-[#1B4332] underline underline-offset-4";
