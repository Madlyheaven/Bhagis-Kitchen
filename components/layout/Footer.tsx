import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-10 bg-[#0D2117] text-[13px] text-white/80">
      <div className="bg-[#1B4332]">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-8 md:flex-row md:items-center">
          <div>
            <h3 className="font-serif text-2xl font-semibold">
              Join Our Wellness Community
            </h3>
            <p className="mt-1 text-xs text-white/70">
              Get exclusive deals, homestyle food tips, and early access to new dishes.
            </p>
          </div>
          <form className="flex w-full max-w-md gap-2">
            <input
              type="email"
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

      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-[2fr,1fr,1fr,1fr]">
        <div>
          <div className="mb-3 flex items-center gap-2 text-xl font-semibold">
            <span>🌿</span>
            <span>
              Bhagi&apos;s <span className="italic text-[#74C69D]">Kitchen</span>
            </span>
          </div>
          <p className="mb-5 max-w-xs text-xs text-white/60">
            At Bhagi&apos;s Kitchen, we believe in the power of natural ingredients,
            family recipes and slow cooking to transform everyday health.
          </p>
          <div className="mb-4 flex gap-2">
            {["📘", "📸", "📧", "▶️"].map((icon) => (
              <button
                key={icon}
                type="button"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-sm"
              >
                {icon}
              </button>
            ))}
          </div>
        </div>

        <div>
          <h4 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#74C69D]">
            Shop
          </h4>
          <FooterLink href="/(store)/products">All Products</FooterLink>
          <FooterLink href="#">Kids Special</FooterLink>
          <FooterLink href="#">Hair Care</FooterLink>
          <FooterLink href="#">Skin Care</FooterLink>
          <FooterLink href="#">Tea Blends</FooterLink>
          <FooterLink href="#">Weight Management</FooterLink>
        </div>

        <div>
          <h4 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#74C69D]">
            Information
          </h4>
          <FooterLink href="#">Privacy Policy</FooterLink>
          <FooterLink href="#">Refund Policy</FooterLink>
          <FooterLink href="#">Shipping Policy</FooterLink>
          <FooterLink href="#">Terms of Service</FooterLink>
          <FooterLink href="#">Blogs</FooterLink>
        </div>

        <div>
          <h4 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#74C69D]">
            Need Help?
          </h4>
          <FooterLink href="mailto:hello@bhagiskitchen.in">📧 Contact Us</FooterLink>
          <FooterLink href="#">🛒 Track Your Order</FooterLink>
          <FooterLink href="#">❓ FAQ</FooterLink>
          <FooterLink href="#">💬 WhatsApp Us</FooterLink>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 text-[11px] text-white/50">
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

function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="mb-1.5 block text-xs text-white/60 transition hover:text-white"
    >
      {children}
    </Link>
  );
}

