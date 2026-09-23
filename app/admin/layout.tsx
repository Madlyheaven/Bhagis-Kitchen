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
      {/* ── Minimal Admin Header ── */}
      <header
        style={{
          height: "56px",
          background: "#0B1120",
          borderBottom: "1px solid #1E293B",
          display: "flex",
          alignItems: "center",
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
            opacity: 1,
            transition: "opacity 0.15s",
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
      </header>

      {/* ── Page Content ── */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
        {children}
      </div>
    </div>
  );
}
