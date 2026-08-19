"use client";

import { useEffect, useState } from "react";
import { Loader2, Search, Users, ShoppingBag, IndianRupee, Mail, Phone } from "lucide-react";

type Customer = {
  id: number; email: string; firstName: string | null; lastName: string | null;
  phone: string | null; emailVerified: boolean; isBlocked: boolean;
  createdAt: number; lastLoginAt: number | null;
  orderCount: number; totalSpend: number;
};

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetch("/api/admin/customers", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => setCustomers(d.customers ?? []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = search.trim()
    ? customers.filter((c) =>
        `${c.firstName ?? ""} ${c.lastName ?? ""} ${c.email} ${c.phone ?? ""}`
          .toLowerCase()
          .includes(search.toLowerCase())
      )
    : customers;

  const totalSpendAll = customers.reduce((sum, c) => sum + c.totalSpend, 0);
  const totalOrdersAll = customers.reduce((sum, c) => sum + c.orderCount, 0);

  return (
    <div>
      <div className="mb-6">
        <h1 className="font-serif text-2xl font-semibold text-white">Customers</h1>
        <p className="mt-1 text-sm text-white/40">{customers.length} registered accounts</p>
      </div>

      {/* Summary cards */}
      <div className="mb-6 grid grid-cols-3 gap-4">
        {[
          { label: "Total Customers", value: customers.length, icon: <Users className="h-4 w-4" />, color: "text-cyan-400" },
          { label: "Total Orders",    value: totalOrdersAll,   icon: <ShoppingBag className="h-4 w-4" />, color: "text-purple-400" },
          { label: "Total Revenue",   value: `₹${totalSpendAll.toLocaleString("en-IN")}`, icon: <IndianRupee className="h-4 w-4" />, color: "text-green-400" },
        ].map(({ label, value, icon, color }) => (
          <div key={label} className="rounded-2xl border border-white/10 bg-[#161B22] p-4">
            <p className={`flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest ${color}`}>
              {icon} {label}
            </p>
            <p className="mt-2 text-2xl font-extrabold text-white">{value}</p>
          </div>
        ))}
      </div>

      {/* Search */}
      <div className="mb-4 flex items-center gap-2 rounded-xl border border-white/10 bg-[#161B22] px-4 py-2.5">
        <Search className="h-4 w-4 shrink-0 text-white/30" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name, email, phone…"
          className="flex-1 border-none bg-transparent text-sm text-white outline-none placeholder:text-white/25"
        />
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-[#40916C]" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#161B22] py-16 text-center">
          <p className="text-4xl">👤</p>
          <p className="mt-3 text-sm font-semibold text-white/60">No customers found</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-white/10">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/10 bg-white/5 text-[10px] font-bold uppercase tracking-widest text-white/30">
                <th className="px-5 py-3 text-left">Customer</th>
                <th className="hidden px-4 py-3 text-left sm:table-cell">Contact</th>
                <th className="px-4 py-3 text-right">Orders</th>
                <th className="px-4 py-3 text-right">Spend</th>
                <th className="hidden px-4 py-3 text-left md:table-cell">Joined</th>
                <th className="px-4 py-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 bg-[#161B22]">
              {filtered.map((c) => {
                const name = `${c.firstName ?? ""} ${c.lastName ?? ""}`.trim() || "—";
                const joined = new Date(c.createdAt * 1000).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
                return (
                  <tr key={c.id} className="transition hover:bg-white/5">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1B4332] text-xs font-bold text-[#74C69D]">
                          {(c.firstName?.[0] ?? c.email[0]).toUpperCase()}
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-white">{name}</p>
                          <p className="text-[10px] text-white/40">#{c.id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="hidden px-4 py-3.5 sm:table-cell">
                      <p className="flex items-center gap-1.5 text-xs text-white/60">
                        <Mail className="h-3 w-3" /> {c.email}
                      </p>
                      {c.phone && (
                        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-white/40">
                          <Phone className="h-3 w-3" /> {c.phone}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <span className="text-sm font-bold text-white">{c.orderCount}</span>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <span className="text-sm font-bold text-[#52B788]">
                        ₹{c.totalSpend.toLocaleString("en-IN")}
                      </span>
                    </td>
                    <td className="hidden px-4 py-3.5 text-xs text-white/40 md:table-cell">{joined}</td>
                    <td className="px-4 py-3.5 text-center">
                      {c.isBlocked ? (
                        <span className="rounded-full bg-red-500/20 px-2 py-0.5 text-[10px] font-semibold text-red-400">Blocked</span>
                      ) : c.emailVerified ? (
                        <span className="rounded-full bg-green-500/20 px-2 py-0.5 text-[10px] font-semibold text-green-400">Verified</span>
                      ) : (
                        <span className="rounded-full bg-yellow-500/20 px-2 py-0.5 text-[10px] font-semibold text-yellow-400">Unverified</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
