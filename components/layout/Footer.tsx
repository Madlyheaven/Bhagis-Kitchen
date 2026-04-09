import Link from "next/link";

const whatsappNumber =
  process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "91XXXXXXXXXX";
const whatsappHref = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent("Hi! I need help with my order")}`;

export function Footer() {
  return (
    <footer className="bg-[#0D2117] text-[13px] text-white/80">
      <div className="bg-[#1B4332]">
        <div className="site-container flex flex-col items-start justify-between gap-4 py-8 md:flex-row md:items-center">
          <div>
            <h3 className="font-serif text-2xl font-semibold">
              Join Our Wellness Community
            </h3>
            <p className="mt-1 text-xs text-white/70">
              Get exclusive deals, homestyle food tips, and early access to new
              dishes.
            </p>
          </div>
          <form action="/contact-us" className="flex w-full max-w-md gap-2">
            <input
              type="email"
              name="email"
              placeholder="Enter your email address..."
              className="h-10 flex-1 rounded-full border border-white/30 bg-white/10 px-4 text-xs text-white placeholder:text-white/60 outline-none"
            />
            <button
              type="submit"
              className="h-10 rounded-full bg-[#E07B00] px-5 text-xs font-bold text-white"
            >
              Subscribe
            </button>
          </form>
        </div>
      </div>

      <div className="site-container footer-grid py-10">
        <div>
          <div className="mb-3 flex items-center gap-2 text-xl font-semibold">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-sm font-bold text-[#74C69D]">
              BK
            </span>
            <span>
              Bhagi&apos;s{" "}
              <span className="italic text-[#74C69D]">Kitchen</span>
            </span>
          </div>
          <p className="mb-5 max-w-xs text-xs text-white/60">
            At Bhagi&apos;s Kitchen, we believe in the power of natural
            ingredients, family recipes and slow cooking to transform everyday
            health.
          </p>
          <div className="mb-4 flex gap-2">
            <FooterPill href="/products">Shop All</FooterPill>
            <FooterPill href="/contact-us">Contact</FooterPill>
            <FooterPill href="/#faq">FAQ</FooterPill>
            <FooterPill href={whatsappHref} external>
              WhatsApp
            </FooterPill>
          </div>
        </div>

        <div>
          <h4 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#74C69D]">
            Shop
          </h4>
          <FooterLink href="/products">All Products</FooterLink>
          <FooterLink href="/products?q=kids">Kids Special</FooterLink>
          <FooterLink href="/products?q=hair">Hair Care</FooterLink>
          <FooterLink href="/products?q=skin">Skin Care</FooterLink>
          <FooterLink href="/products?q=slim">Weight Management</FooterLink>
        </div>

        <div>
          <h4 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#74C69D]">
            Information
          </h4>
          <FooterLink href="/privacy-policy">Privacy Policy</FooterLink>
          <FooterLink href="/refund-policy">
            Cancellation and Refund Policy
          </FooterLink>
          <FooterLink href="/shipping-policy">Shipping Policy</FooterLink>
          <FooterLink href="/terms-of-service">Terms of Service</FooterLink>
          <FooterLink href="/contact-us">Contact Us</FooterLink>
        </div>

        <div>
          <h4 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#74C69D]">
            Need Help?
          </h4>
          <FooterLink href="https://www.delhivery.com/tracking" external>
            Track Your Order
          </FooterLink>
          <FooterLink href="/#faq">FAQ</FooterLink>
          <FooterLink href={whatsappHref} external>
            WhatsApp Us
          </FooterLink>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="site-container flex flex-col items-center gap-3 py-4 text-[11px] text-white/50 md:flex-row md:justify-between">
          <p>All Rights Reserved © 2026, Bhagi&apos;s Kitchen</p>
          <div className="flex gap-2">
            {["UPI", "VISA", "MC", "NET", "COD"].map((label) => (
              <span
                key={label}
                className="rounded-md border border-white/15 bg-white/5 px-2 py-1 text-[10px] font-semibold"
              >
                {label}
              </span>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}

function FooterLink({
  href,
  children,
  external = false,
}: {
  href: string;
  children: React.ReactNode;
  external?: boolean;
}) {
  if (external) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        className="mb-1.5 block text-xs text-white/60 transition hover:text-white"
      >
        {children}
      </a>
    );
  }

  return (
    <Link
      href={href}
      className="mb-1.5 block text-xs text-white/60 transition hover:text-white"
    >
      {children}
    </Link>
  );
}

function FooterPill({
  href,
  children,
  external = false,
}: {
  href: string;
  children: React.ReactNode;
  external?: boolean;
}) {
  const className =
    "inline-flex h-9 items-center justify-center rounded-full border border-white/15 bg-white/5 px-3 text-xs font-semibold text-white/80 transition hover:bg-white/10 hover:text-white";

  if (external) {
    return (
      <a href={href} target="_blank" rel="noreferrer" className={className}>
        {children}
      </a>
    );
  }

  return (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}
