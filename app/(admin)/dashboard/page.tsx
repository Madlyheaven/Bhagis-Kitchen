"use client";

import { useEffect, useState } from "react";
import {
  ShoppingBag, Clock, CheckCircle2, XCircle, Users,
  TrendingUp, IndianRupee, Package, RefreshCw
} from "lucide-react";

type Stats = {
  orders: { total: number; pending: number; confirmed: number; delivered: number; cancelled: number };
  customers: { total: number };
  revenue: { today: number; week: number; month: number; all: number };
};

function StatCard({
  label, value, sub, icon, color, border,
}: {
  label: string; value: string | number; sub?: string;
  icon: React.ReactNode; color: string; border: string;
}) {
  return (
    <div className={`rounded-2xl border ${border} bg-[#161B22] p-5`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-white/40">{label}</p>
          <p className={`mt-2 text-3xl font-extrabold ${color}`}>{value}</p>
          {sub && <p className="mt-1 text-xs text-white/40">{sub}</p>}
        </div>
        <div className={`rounded-xl p-2.5 ${color.replace("text-", "bg-").replace(/\d+/, (n) => String(Number(n) - 700))} bg-opacity-20`}>
          {icon}
        </div>
      </div>
    </div>
  );
}

function RevenueCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3">
      <p className="text-[10px] font-semibold uppercase tracking-widest text-white/40">{label}</p>
      <p className="mt-1 text-xl font-extrabold text-white">
        ₹{value.toLocaleString("en-IN")}
      </p>
    </div>
  );
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastRefreshed, setLastRefreshed] = useState(new Date());

  const fetchStats = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/stats", { credentials: "include" });
      const data = await res.json();
      if (data.orders) setStats(data);
    } catch {}
    finally {
      setLoading(false);
      setLastRefreshed(new Date());
    }
  };

  useEffect(() => { fetchStats(); }, []);

  const orderCards = stats
    ? [
        { label: "Total Orders",    value: stats.orders.total,     icon: <ShoppingBag className="h-5 w-5" />, color: "text-blue-400",   border: "border-blue-900/50" },
        { label: "Pending",          value: stats.orders.pending,   icon: <Clock className="h-5 w-5" />,       color: "text-yellow-400", border: "border-yellow-900/50" },
        { label: "Confirmed",        value: stats.orders.confirmed, icon: <Package className="h-5 w-5" />,     color: "text-purple-400", border: "border-purple-900/50" },
        { label: "Delivered",        value: stats.orders.delivered, icon: <CheckCircle2 className="h-5 w-5" />,color: "text-green-400",  border: "border-green-900/50" },
        { label: "Cancelled",        value: stats.orders.cancelled, icon: <XCircle className="h-5 w-5" />,     color: "text-red-400",    border: "border-red-900/50" },
        { label: "Total Customers",  value: stats.customers.total,  icon: <Users className="h-5 w-5" />,       color: "text-cyan-400",   border: "border-cyan-900/50" },
      ]
    : [];

  return (
    <div>
      {/* Header */}
      <div className="mb-7 flex items-center justify-between">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-white sm:text-3xl">Dashboard</h1>
          <p className="mt-1 text-sm text-white/40">
            Last updated {lastRefreshed.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
          </p>
        </div>
        <button
          onClick={fetchStats}
          disabled={loading}
          className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs font-semibold text-white/70 transition hover:bg-white/10 disabled:opacity-40"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {loading && !stats ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-white/5" />
          ))}
        </div>
      ) : stats ? (
        <>
          {/* Order + customer stat cards */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {orderCards.map((c) => (
              <StatCard key={c.label} {...c} />
            ))}
          </div>

          {/* Revenue section */}
          <div className="mt-6 rounded-2xl border border-white/10 bg-[#161B22] p-6">
            <div className="mb-4 flex items-center gap-2">
              <IndianRupee className="h-5 w-5 text-[#52B788]" />
              <h2 className="text-sm font-bold text-white">Revenue</h2>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <RevenueCard label="Today"     value={stats.revenue.today} />
              <RevenueCard label="This Week" value={stats.revenue.week} />
              <RevenueCard label="This Month"value={stats.revenue.month} />
              <RevenueCard label="All Time"  value={stats.revenue.all} />
            </div>
          </div>

          {/* Quick health bar */}
          <div className="mt-6 rounded-2xl border border-white/10 bg-[#161B22] p-6">
            <div className="mb-3 flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-[#52B788]" />
              <h2 className="text-sm font-bold text-white">Order Status Breakdown</h2>
            </div>
            {stats.orders.total > 0 ? (
              <>
                <div className="flex h-3 w-full overflow-hidden rounded-full bg-white/5">
                  {[
                    { pct: (stats.orders.delivered / stats.orders.total) * 100, color: "bg-green-500" },
                    { pct: (stats.orders.confirmed / stats.orders.total) * 100, color: "bg-purple-500" },
                    { pct: (stats.orders.pending   / stats.orders.total) * 100, color: "bg-yellow-500" },
                    { pct: (stats.orders.cancelled / stats.orders.total) * 100, color: "bg-red-500" },
                  ].map(({ pct, color }, i) => (
                    <div key={i} style={{ width: `${pct}%` }} className={`${color} transition-all`} />
                  ))}
                </div>
                <div className="mt-3 flex flex-wrap gap-3 text-xs text-white/50">
                  {[
                    { label: "Delivered", color: "bg-green-500" },
                    { label: "Confirmed", color: "bg-purple-500" },
                    { label: "Pending",   color: "bg-yellow-500" },
                    { label: "Cancelled", color: "bg-red-500" },
                  ].map(({ label, color }) => (
                    <span key={label} className="flex items-center gap-1.5">
                      <span className={`h-2 w-2 rounded-full ${color}`} />
                      {label}
                    </span>
                  ))}
                </div>
              </>
            ) : (
              <p className="text-sm text-white/30">No orders yet.</p>
            )}
          </div>

          {/* Quick links */}
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: "View all orders",    href: "/dashboard/orders" },
              { label: "Pending orders",     href: "/dashboard/orders?status=pending" },
              { label: "Customer list",      href: "/dashboard/customers" },
              { label: "Manage coupons",     href: "/dashboard/coupons" },
            ].map(({ label, href }) => (
              <a
                key={href}
                href={href}
                className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-center text-xs font-semibold text-white/60 transition hover:bg-white/10 hover:text-white"
              >
                {label} →
              </a>
            ))}
          </div>
        </>
      ) : (
        <div className="rounded-2xl border border-white/10 bg-[#161B22] p-12 text-center">
          <p className="text-white/40">Could not load stats. Make sure the database is connected.</p>
        </div>
      )}
    </div>
  );
}
