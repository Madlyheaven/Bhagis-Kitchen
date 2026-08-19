"use client";

import { useEffect, useState, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Clock, Package, CheckCircle2, XCircle, Loader2, ChevronDown, Search } from "lucide-react";

type OrderItem = { productName: string; quantity: number; unitPrice: number; totalPrice: number };
type Order = {
  id: number; status: string; total: number; createdAt: number;
  customerFirstName: string; customerLastName: string; customerPhone: string; customerEmail: string | null;
  shippingLine1: string; shippingCity: string; shippingState: string; shippingPincode: string;
  paymentStatus: string; paymentMethod: string | null; notes: string | null;
  items: OrderItem[];
};

const STATUS_OPTIONS = ["all", "pending", "confirmed", "processing", "shipped", "delivered", "cancelled", "refunded"];

const STATUS_CFG: Record<string, { label: string; dot: string; badge: string }> = {
  pending:    { label: "Pending",    dot: "bg-yellow-400", badge: "bg-yellow-500/20 text-yellow-300 border-yellow-500/30" },
  confirmed:  { label: "Confirmed",  dot: "bg-blue-400",   badge: "bg-blue-500/20 text-blue-300 border-blue-500/30" },
  processing: { label: "Processing", dot: "bg-purple-400", badge: "bg-purple-500/20 text-purple-300 border-purple-500/30" },
  shipped:    { label: "Shipped",    dot: "bg-indigo-400", badge: "bg-indigo-500/20 text-indigo-300 border-indigo-500/30" },
  delivered:  { label: "Delivered",  dot: "bg-green-400",  badge: "bg-green-500/20 text-green-300 border-green-500/30" },
  cancelled:  { label: "Cancelled",  dot: "bg-red-400",    badge: "bg-red-500/20 text-red-300 border-red-500/30" },
  refunded:   { label: "Refunded",   dot: "bg-gray-400",   badge: "bg-gray-500/20 text-gray-300 border-gray-500/30" },
};

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CFG[status] ?? { label: status, dot: "bg-gray-400", badge: "bg-gray-500/20 text-gray-300 border-gray-500/30" };
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${cfg.badge}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}

function OrderRow({ order, onStatusChange }: { order: Order; onStatusChange: (id: number, status: string) => void }) {
  const [expanded, setExpanded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notes, setNotes] = useState(order.notes ?? "");

  const updateStatus = async (newStatus: string) => {
    setSaving(true);
    await fetch("/api/admin/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: order.id, status: newStatus }),
      credentials: "include",
    });
    onStatusChange(order.id, newStatus);
    setSaving(false);
  };

  const saveNotes = async () => {
    setSaving(true);
    await fetch("/api/admin/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: order.id, notes }),
      credentials: "include",
    });
    setSaving(false);
  };

  const name = `${order.customerFirstName} ${order.customerLastName}`.trim() || "Guest";
  const date = new Date(order.createdAt * 1000).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

  return (
    <div className="rounded-2xl border border-white/10 bg-[#161B22] overflow-hidden">
      {/* Row header */}
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="flex w-full items-center gap-3 px-5 py-4 text-left transition hover:bg-white/5"
      >
        <div className="min-w-0 flex-1 grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-4">
          <div>
            <p className="text-xs font-bold text-white">#{order.id}</p>
            <p className="text-[10px] text-white/40">{date}</p>
          </div>
          <div>
            <p className="text-xs font-semibold text-white/80 truncate">{name}</p>
            <p className="text-[10px] text-white/40 truncate">{order.customerPhone}</p>
          </div>
          <div className="hidden sm:block">
            <p className="text-xs text-white/60">{order.items.length} item{order.items.length !== 1 ? "s" : ""}</p>
            <p className="text-[10px] text-white/40">{order.paymentMethod ?? "—"}</p>
          </div>
          <div>
            <p className="text-sm font-extrabold text-white">₹{order.total.toLocaleString("en-IN")}</p>
            <StatusBadge status={order.status} />
          </div>
        </div>
        <ChevronDown className={`h-4 w-4 shrink-0 text-white/30 transition-transform ${expanded ? "rotate-180" : ""}`} />
      </button>

      {/* Expanded detail */}
      {expanded && (
        <div className="border-t border-white/10 px-5 py-5 space-y-5">
          {/* Items */}
          <div>
            <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-white/40">Items</p>
            <div className="space-y-1.5">
              {order.items.map((item, i) => (
                <div key={i} className="flex items-center justify-between text-sm">
                  <span className="text-white/70">{item.productName} <span className="text-white/30">×{item.quantity}</span></span>
                  <span className="font-semibold text-white">₹{item.totalPrice.toLocaleString("en-IN")}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Shipping */}
          <div>
            <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-white/40">Shipping Address</p>
            <p className="text-sm text-white/70">
              {order.shippingLine1}, {order.shippingCity}, {order.shippingState} – {order.shippingPincode}
            </p>
          </div>

          {/* Update status */}
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-[10px] font-bold uppercase tracking-widest text-white/40">Update Status:</p>
            {STATUS_OPTIONS.filter((s) => s !== "all" && s !== order.status).map((s) => (
              <button
                key={s}
                onClick={() => updateStatus(s)}
                disabled={saving}
                className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-semibold text-white/60 transition hover:bg-white/10 hover:text-white disabled:opacity-40"
              >
                → {STATUS_CFG[s]?.label ?? s}
              </button>
            ))}
            {saving && <Loader2 className="h-4 w-4 animate-spin text-white/40" />}
          </div>

          {/* Notes */}
          <div>
            <p className="mb-1.5 text-[10px] font-bold uppercase tracking-widest text-white/40">Internal Notes</p>
            <div className="flex gap-2">
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
                placeholder="Add a note about this order…"
                className="flex-1 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white/80 placeholder:text-white/20 outline-none focus:border-[#40916C]"
              />
              <button
                onClick={saveNotes}
                disabled={saving}
                className="rounded-xl bg-[#1B4332] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#2D6A4F] disabled:opacity-40"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminOrdersPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const filterStatus = searchParams.get("status") ?? "all";

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const qs = filterStatus !== "all" ? `?status=${filterStatus}` : "";
      const res = await fetch(`/api/admin/orders${qs}`, { credentials: "include" });
      const data = await res.json();
      setOrders(data.orders ?? []);
    } catch {}
    finally { setLoading(false); }
  }, [filterStatus]);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);

  const handleStatusChange = (id: number, status: string) => {
    setOrders((prev) => prev.map((o) => o.id === id ? { ...o, status } : o));
  };

  const filtered = search.trim()
    ? orders.filter((o) =>
        `${o.customerFirstName} ${o.customerLastName} ${o.customerPhone} ${o.customerEmail ?? ""} ${o.id}`
          .toLowerCase()
          .includes(search.toLowerCase())
      )
    : orders;

  return (
    <div>
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <h1 className="font-serif text-2xl font-semibold text-white">Orders</h1>
        <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white/60">
          {filtered.length} {filterStatus !== "all" ? filterStatus : "total"}
        </span>
        <button onClick={fetchOrders} className="ml-auto text-xs text-white/40 transition hover:text-white">
          ↻ Refresh
        </button>
      </div>

      {/* Filters */}
      <div className="mb-5 flex flex-wrap gap-2">
        {STATUS_OPTIONS.map((s) => (
          <button
            key={s}
            onClick={() => router.push(s === "all" ? "/dashboard/orders" : `/dashboard/orders?status=${s}`)}
            className={`rounded-full border px-3 py-1 text-xs font-semibold capitalize transition ${
              filterStatus === s
                ? "border-[#40916C] bg-[#1B4332] text-white"
                : "border-white/10 bg-white/5 text-white/50 hover:text-white"
            }`}
          >
            {s === "all" ? "All" : (STATUS_CFG[s]?.label ?? s)}
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="mb-5 flex items-center gap-2 rounded-xl border border-white/10 bg-[#161B22] px-4 py-2.5">
        <Search className="h-4 w-4 shrink-0 text-white/30" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name, phone, order ID…"
          className="flex-1 border-none bg-transparent text-sm text-white outline-none placeholder:text-white/25"
        />
      </div>

      {/* List */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-[#40916C]" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#161B22] py-16 text-center">
          <p className="text-4xl">📦</p>
          <p className="mt-3 text-sm font-semibold text-white/60">No orders found</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((o) => (
            <OrderRow key={o.id} order={o} onStatusChange={handleStatusChange} />
          ))}
        </div>
      )}
    </div>
  );
}
