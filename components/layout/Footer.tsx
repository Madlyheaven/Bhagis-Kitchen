"use client";

import Link from "next/link";
import { useAppMode } from "@/lib/app-mode";
import { categoryToSlug } from "@/data/food-menu";

const whatsappNumber =
  process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "918978298392";
const whatsappHref = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent("Hi! I need help with my order")}`;
const foodWhatsappHref = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent("Hi! I'd like to place a Pulavs & Curries order 🍛")}`;

export function Footer() {
  const { isRedZone } = useAppMode();

  if (isRedZone) {
    return <FoodFooter />;
  }

  return <StoreFooter />;
}

// ----------------------------------------------------------------------------------------------------
function FoodFooter() {
  return (
    <footer className="bg-[#F8F8F8] text-[13px] text-[#1C1C1C]">
      {/* Top CTA strip */}
      <div className="border-t border-[#F06570] bg-[#E23744]">
        <div className="site-container flex flex-col items-start justify-between gap-4 py-8 md:flex-row md:items-center">
          <div>
            <h3 className="font-serif text-2xl font-semibold text-white">
              Order via WhatsApp
            </h3>
            <p className="mt-1 text-xs text-white/60">
              Same-day delivery · Fresh made to order · Just send us a message
              and we&apos;ll handle the rest.
            </p>
          </div>
          <a
            href={foodWhatsappHref}
            target="_blank"
            rel="noreferrer"
            className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#25D366] px-6 py-3 text-sm font-bold text-white shadow-lg shadow-[#25D366]/30 transition hover:bg-[#1eb558] active:scale-95"
          >
            <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z" />
              <path d="M12 0C5.373 0 0 5.373 0 12c0 2.117.554 4.104 1.523 5.83L.057 23.886a.5.5 0 0 0 .606.61l6.198-1.42A11.945 11.945 0 0 0 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.818a9.807 9.807 0 0 1-5.026-1.38l-.36-.214-3.732.855.883-3.62-.235-.373A9.818 9.818 0 0 1 2.182 12C2.182 6.57 6.57 2.182 12 2.182S21.818 6.57 21.818 12 17.43 21.818 12 21.818z" />
            </svg>
            Order on WhatsApp
          </a>
        </div>
      </div>

      {/* Main grid */}
      <div className="site-container footer-grid py-10">
        <div>
          <div className="mb-3 flex items-center gap-2 text-xl font-semibold">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#FFF1F2] text-xl">
              🥘
            </span>
            <span>
              Bhagi&apos;s <span className="text-[#E23744]">Kitchen</span>
            </span>
          </div>
          <p className="mb-5 max-w-xs text-xs text-[#696969]">
            Fresh, hot meals made daily — Pulavs, Curries, Starters & Combos.
            Same-day delivery within our service area. Order before 12 PM for
            lunch delivery, before 5 PM for dinner.
          </p>
          <div className="mb-4 flex flex-wrap gap-2">
            <FoodPill href={foodWhatsappHref} external>
              WhatsApp Order
            </FoodPill>
            <FoodPill href="/contact-us">Contact</FoodPill>
            <FoodPill href="/downloads/Final-Menu.pdf" external>
              Download Menu
            </FoodPill>
          </div>
        </div>

        <div>
          <h4 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#E23744]">
            Our Menu
          </h4>
          <FoodLink href="#" cat="Starters &amp; Fry Items">
            Starters &amp; Fry Items
          </FoodLink>
          <FoodLink href="#" cat="Pulavs">
            Pulavs
          </FoodLink>
          <FoodLink href="#" cat="Curries &amp; Gravies">
            Curries &amp; Gravies
          </FoodLink>
          <FoodLink href="#" cat="Combos">
            Combo Cravings
          </FoodLink>
        </div>

        <div>
          <h4 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#E23744]">
            Ordering Info
          </h4>
          <p className="mb-1.5 text-xs text-[#696969]">
            🕛 Order by 11 AM → Lunch delivery
          </p>
          <p className="mb-1.5 text-xs text-[#696969]">
            🕔 Order by 5 PM → Dinner delivery
          </p>
          <p className="mb-1.5 text-xs text-[#696969]">
            📅 Same-day delivery only
          </p>
          <p className="mb-1.5 text-xs text-[#696969]">
            🔥 Made fresh, never frozen
          </p>
          <p className="mb-1.5 text-xs text-[#696969]">
            🛵 Hot &amp; packed for delivery
          </p>
        </div>

        <div>
          <h4 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#E23744]">
            Need Help?
          </h4>
          <FoodLink href={foodWhatsappHref} external>
            WhatsApp Us
          </FoodLink>
          <FoodLink href="/contact-us">Contact Us</FoodLink>
          <FoodLink href="/refund-policy">Cancellation Policy</FoodLink>
          <FoodLink href="/shipping-policy">Shipping Policy</FoodLink>
          <FoodLink href="/terms-of-service">Terms of Service</FoodLink>
          <FoodLink href="/privacy-policy">Privacy Policy</FoodLink>
        </div>

        <div>
          <h4 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#E23744]">
            Certified
          </h4>
          <div className="flex flex-col items-start gap-1.5">
            <div className="rounded-md bg-white p-1.5 shadow-sm">
              <img
                src="/fssai-seeklogo.png"
                alt="FSSAI"
                className="h-8 w-auto object-contain"
              />
            </div>
            <span className="text-[11px] italic text-[#696969]">
              23625028005990
            </span>
          </div>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-[#E9E9EB] bg-[#F5F5F6]">
        <div className="site-container flex flex-col items-center gap-3 py-4 text-[11px] text-[#696969] md:flex-row md:justify-between">
          <p>
            All Rights Reserved &copy; 2026, Bhagi&apos;s Kitchen &middot; Pulavs &amp; Curries
          </p>
          <div className="flex items-center gap-2">
            <span className="rounded-md border border-[#E9E9EB] bg-white px-2 py-1 text-[10px] font-semibold">
              🔴 SAME DAY
            </span>
            <span className="rounded-md border border-[#E9E9EB] bg-white px-2 py-1 text-[10px] font-semibold">
              UPI
            </span>
            <span className="rounded-md border border-[#E9E9EB] bg-white px-2 py-1 text-[10px] font-semibold">
              CASH
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}

// â”€â”€â”€ Store Footer â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function StoreFooter() {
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
          <FooterLink href="/products?q=Sugar%20Free">Sugar Free</FooterLink>
          <FooterLink href="/products?q=Non%20Veg%20Pickles">
            Non Veg Pickles
          </FooterLink>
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

        <div>
          <h4 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#74C69D]">
            Certified
          </h4>
          <div className="flex flex-col items-start gap-1.5">
            <div className="rounded-md bg-white p-1.5 shadow-sm">
              <img
                src="/fssai-seeklogo.png"
                alt="FSSAI"
                className="h-8 w-auto object-contain"
              />
            </div>
            <span className="text-[11px] italic text-white/70">
              23625028005990
            </span>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="site-container flex flex-col items-center gap-3 py-4 text-[11px] text-white/50 md:flex-row md:justify-between">
          <p>All Rights Reserved &copy; 2026, Bhagi&apos;s Kitchen</p>
          <div className="flex gap-2">
            {["UPI", "VISA", "MC", "NET"].map((label) => (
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
  const cls =
    "inline-flex h-9 items-center justify-center rounded-full border border-white/15 bg-white/5 px-3 text-xs font-semibold text-white/80 transition hover:bg-white/10 hover:text-white";
  if (external) {
    return (
      <a href={href} target="_blank" rel="noreferrer" className={cls}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={cls}>
      {children}
    </Link>
  );
}

function FoodLink({
  href,
  children,
  cat,
  external = false,
}: {
  href: string;
  children: React.ReactNode;
  cat?: string;
  external?: boolean;
}) {
  if (external) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        className="mb-1.5 block text-xs text-[#696969] transition hover:text-[#E23744]"
      >
        {children}
      </a>
    );
  }
  const targetHref = cat ? `/food/category/${categoryToSlug(cat)}` : href;

  return (
    <Link
      href={targetHref}
      className="mb-1.5 block text-xs text-[#696969] transition hover:text-[#E23744]"
    >
      {children}
    </Link>
  );
}

function FoodPill({
  href,
  children,
  external = false,
}: {
  href: string;
  children: React.ReactNode;
  external?: boolean;
}) {
  const cls =
    "inline-flex h-9 items-center justify-center rounded-full border border-[#F0B4B9] bg-white px-3 text-xs font-semibold text-[#E23744] transition hover:border-[#E23744] hover:bg-[#FFF1F2]";
  if (external) {
    return (
      <a href={href} target="_blank" rel="noreferrer" className={cls}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={cls}>
      {children}
    </Link>
  );
}
