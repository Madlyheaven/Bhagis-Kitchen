// Standalone layout for /admin/* — completely isolated from the public site shell
export const metadata = {
  title: "Admin · Bhagi's Kitchen",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
