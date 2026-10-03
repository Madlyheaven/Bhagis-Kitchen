import Link from "next/link";
import Image from "next/image";

export const metadata = {
  title: "Admin · Bhagi's Kitchen",
  robots: { index: false, follow: false },
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#0F172A",
        display: "flex",
        flexDirection: "column",
        fontFamily: "Inter, system-ui, sans-serif",
      }}
    >
      {/* ── Minimal Admin Header ── */}
      <header
        style={{
          height: "56px",
          background: "#0B1120",
          borderBottom: "1px solid #1E293B",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 24px",
          flexShrink: 0,
        }}
      >
        <Link
          href="/"
          style={{
            display: "flex",
            alignItems: "center",
            gap: "10px",
            textDecoration: "none",
          }}
          title="Back to Bhagi's Kitchen"
        >
          <Image
            src="/icon.png"
            alt="Bhagi's Kitchen"
            width={28}
            height={28}
            style={{ borderRadius: "7px" }}
          />
          <span
            style={{
              color: "#F1F5F9",
              fontWeight: 700,
              fontSize: "15px",
              letterSpacing: "-0.2px",
            }}
          >
            Bhagi&apos;s Kitchen
          </span>
        </Link>

        {/* Quick nav links in header */}
        <nav style={{ display: "flex", gap: "4px" }}>
          {[
            { href: "/admin/food-orders", label: "🍜 Food Orders" },
            { href: "/admin/orders", label: "📦 Shelf Orders" },
            { href: "/admin/stories", label: "📝 Stories" },
          ].map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              style={{
                padding: "6px 12px",
                borderRadius: "7px",
                color: "#94A3B8",
                fontSize: "12px",
                fontWeight: 500,
                textDecoration: "none",
                background: "transparent",
                transition: "background 0.15s, color 0.15s",
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLElement).style.background = "#1E293B";
                (e.currentTarget as HTMLElement).style.color = "#F1F5F9";
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLElement).style.background =
                  "transparent";
                (e.currentTarget as HTMLElement).style.color = "#94A3B8";
              }}
            >
              {label}
            </Link>
          ))}
        </nav>
      </header>

      {/* ── Page Content ── */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
        {children}
      </div>
    </div>
  );
}
