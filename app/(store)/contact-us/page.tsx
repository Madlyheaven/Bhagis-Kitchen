export default function ContactUsPage() {
  return (
    <main className="bg-[#FFFDF7] py-12 sm:py-16">
      <div className="site-container max-w-4xl">
        <section className="rounded-[2rem] border border-[#D7E5D9] bg-white px-6 py-8 shadow-[0_24px_80px_rgba(15,23,42,0.06)] sm:px-10 sm:py-10">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#2D6A4F]">
            Bhagi&apos;s Kitchen
          </p>
          <h1 className="mt-3 font-serif text-3xl font-bold text-[#132A13] sm:text-4xl">
            We&apos;d Love to Hear From You
          </h1>
          <div className="mt-6 space-y-4 text-sm leading-7 text-[#2F3E34]">
            <p>
              At Bhagi&apos;s Kitchen, our relationship with our customers goes
              beyond just delivering food. It&apos;s about sharing warmth,
              tradition, and trust. We are deeply committed to crafting
              exceptional homemade products and providing thoughtful, reliable
              customer support at every step.
            </p>
            <p>
              Whether you have a question about our traditional pickles, sweets,
              snacks, chocolates, cookies, or spices, need assistance with an
              existing order, or would like guidance before placing one,
              we&apos;re always happy to help. Your feedback, suggestions, and
              experiences matter greatly to us, as they inspire us to
              continuously improve and serve you better.
            </p>
            <p>
              Every product at Bhagi&apos;s Kitchen is prepared with care,
              honesty, and love, and we want your entire experience with us to
              reflect the same values. Please feel free to reach out. We&apos;re
              just a message away and always eager to connect with you.
            </p>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            <a
              href="https://wa.me/918978298392?text=Hello%20Bhagi's%20Kitchen!%20I%20have%20a%20question%20about..."
              target="_blank"
              rel="noreferrer"
              className="rounded-[1.5rem] border border-[#D7E5D9] bg-[#F7FBF8] px-5 py-5 transition hover:border-[#74C69D]"
            >
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#52796F]">
                Call or WhatsApp
              </p>
              <p className="mt-2 text-lg font-semibold text-[#132A13]">
                8978298392
              </p>
              <p className="mt-2 text-sm text-[#52796F]">
                Send us a message anytime and we&apos;ll get back to you as soon
                as possible.
              </p>
            </a>

            <a
              href="mailto:bhagiskitchen.helpdesk@gmail.com"
              className="rounded-[1.5rem] border border-[#D7E5D9] bg-[#F7FBF8] px-5 py-5 transition hover:border-[#74C69D]"
            >
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#52796F]">
                Email Support
              </p>
              <p className="mt-2 break-all text-lg font-semibold text-[#132A13]">
                bhagiskitchen.helpdesk@gmail.com
              </p>
              <p className="mt-2 text-sm text-[#52796F]">
                Reach us by mail for order help, support requests, or product
                guidance.
              </p>
            </a>
          </div>
        </section>
      </div>
    </main>
  );
}
