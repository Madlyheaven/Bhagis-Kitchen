"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { User, ShoppingBag, LogOut, ChevronRight, Package, Clock, CheckCircle2, XCircle, Loader2 } from "lucide-react";

type Order = {
  id: number;
  status: string;
  total: number;
  createdAt: number;
  items: { productName: string; quantity: number; unitPrice: number }[];
};

const STATUS_CONFIG: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  pending:    { label: "Pending",    color: "bg-yellow-100 text-yellow-700",  icon: <Clock className="h-3.5 w-3.5" /> },
  confirmed:  { label: "Confirmed",  color: "bg-blue-100 text-blue-700",     icon: <Package className="h-3.5 w-3.5" /> },
  processing: { label: "Processing", color: "bg-purple-100 text-purple-700", icon: <Package className="h-3.5 w-3.5" /> },
  shipped:    { label: "Shipped",    color: "bg-indigo-100 text-indigo-700", icon: <Package className="h-3.5 w-3.5" /> },
  delivered:  { label: "Delivered",  color: "bg-green-100 text-green-700",   icon: <CheckCircle2 className="h-3.5 w-3.5" /> },
  cancelled:  { label: "Cancelled",  color: "bg-red-100 text-red-700",       icon: <XCircle className="h-3.5 w-3.5" /> },
};

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status] ?? { label: status, color: "bg-gray-100 text-gray-700", icon: null };
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${cfg.color}`}>
      {cfg.icon}
      {cfg.label}
    </span>
  );
}

export default function AccountPage() {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);

  // Redirect if not logged in
  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    }
  }, [loading, user, router]);

  // Fetch order history
  useEffect(() => {
    if (!user) return;
    fetch("/api/account/orders", { credentials: "include" })
      .then((r) => r.json())
      .then((data) => setOrders(data.orders ?? []))
      .catch(() => {})
      .finally(() => setOrdersLoading(false));
  }, [user]);

  if (loading) {
    return (
      <div className="flex min-h-[calc(100vh-64px)] items-center justify-center bg-[#FFFDF7]">
        <Loader2 className="h-8 w-8 animate-spin text-[#1B4332]" />
      </div>
    );
  }

  if (!user) return null;

  const initials = (user.firstName?.[0] ?? user.email[0]).toUpperCase();
  const displayName = user.firstName ?? user.email.split("@")[0];

  return (
    <main className="min-h-[calc(100vh-64px)] bg-[#FFFDF7] py-10">
      <div className="site-container max-w-3xl">

        {/* Header */}
        <div className="mb-8 overflow-hidden rounded-[28px] bg-gradient-to-br from-[#1B4332] via-[#2D6A4F] to-[#40916C] px-6 py-8 text-white sm:px-8">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-white/20 text-2xl font-bold">
              {initials}
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#D8F3DC]">My Account</p>
              <h1 className="mt-0.5 font-serif text-2xl font-semibold">Hello, {displayName}! 👋</h1>
              <p className="mt-0.5 text-sm text-white/70">{user.email}</p>
            </div>
            <button
              onClick={logout}
              className="ml-auto flex items-center gap-1.5 rounded-full border border-white/20 px-4 py-2 text-xs font-semibold text-white/80 transition hover:bg-white/10"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </div>

          {/* Quick stats */}
          <div className="mt-6 grid grid-cols-3 gap-3">
            {[
              { label: "Total Orders", value: orders.length },
              { label: "Delivered", value: orders.filter((o) => o.status === "delivered").length },
              { label: "Pending", value: orders.filter((o) => ["pending", "confirmed", "processing", "shipped"].includes(o.status)).length },
            ].map(({ label, value }) => (
              <div key={label} className="rounded-2xl bg-white/10 px-4 py-3 text-center">
                <p className="text-xl font-extrabold">{value}</p>
                <p className="mt-0.5 text-[10px] text-white/60">{label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Quick actions */}
        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {[
            { icon: <ShoppingBag className="h-5 w-5" />, label: "Browse Products", href: "/products" },
            { icon: <User className="h-5 w-5" />, label: "Edit Profile", href: "#profile" },
            ...(user.role === "admin"
              ? [{ icon: <Package className="h-5 w-5" />, label: "Admin Panel", href: "/dashboard" }]
              : []),
          ].map(({ icon, label, href }) => (
            <Link
              key={label}
              href={href}
              className="flex items-center gap-3 rounded-2xl border border-[#D4E8DA] bg-white px-4 py-3.5 text-sm font-semibold text-[#1A2614] shadow-sm transition hover:border-[#74C69D] hover:shadow-md"
            >
              <span className="text-[#2D6A4F]">{icon}</span>
              {label}
              <ChevronRight className="ml-auto h-4 w-4 text-[#7A9580]" />
            </Link>
          ))}
        </div>

        {/* Order History */}
        <div className="rounded-[24px] border border-[#D4E8DA] bg-white shadow-sm">
          <div className="border-b border-[#EEF4EF] px-6 py-4">
            <h2 className="font-serif text-lg font-semibold text-[#1A2614]">Order History</h2>
          </div>

          {ordersLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-[#40916C]" />
            </div>
          ) : orders.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <ShoppingBag className="mx-auto mb-3 h-10 w-10 text-[#D4E8DA]" />
              <p className="font-semibold text-[#1A2614]">No orders yet</p>
              <p className="mt-1 text-sm text-[#7A9580]">Your orders will appear here once you place one.</p>
              <Link href="/products" className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#1B4332] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#2D6A4F]">
                Start Shopping →
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-[#EEF4EF]">
              {orders.map((order) => (
                <li key={order.id} className="px-6 py-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-[#1A2614]">Order #{order.id}</span>
                        <StatusBadge status={order.status} />
                      </div>
                      <p className="mt-1 text-xs text-[#7A9580]">
                        {new Date(order.createdAt * 1000).toLocaleDateString("en-IN", {
                          day: "numeric", month: "short", year: "numeric",
                        })}
                        {" · "}
                        {order.items.length} item{order.items.length !== 1 ? "s" : ""}
                      </p>
                      <p className="mt-1 text-xs text-[#5A7059] line-clamp-1">
                        {order.items.map((i) => `${i.productName} ×${i.quantity}`).join(", ")}
                      </p>
                    </div>
                    <p className="shrink-0 text-sm font-extrabold text-[#1A2614]">₹{order.total}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </main>
  );
}
