import Link from "next/link";
import Image from "next/image";

export const metadata = {
  title: "Admin · Bhagi's Kitchen",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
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
      <style>{`
        .admin-nav-link {
          padding: 6px 12px;
          border-radius: 7px;
          color: #94A3B8;
          font-size: 12px;
          font-weight: 500;
          text-decoration: none;
          transition: background 0.15s, color 0.15s;
        }
        .admin-nav-link:hover {
          background: #1E293B;
          color: #F1F5F9;
        }
      `}</style>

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
          <Link href="/admin/food-orders" className="admin-nav-link">🍜 Food Orders</Link>
          <Link href="/admin/orders"      className="admin-nav-link">📦 Shelf Orders</Link>
          <Link href="/admin/stories"     className="admin-nav-link">📝 Stories</Link>
        </nav>
      </header>

      {/* ── Page Content ── */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
        {children}
      </div>
    </div>
  );
}
