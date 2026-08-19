"use client";

import { useEffect, useState } from "react";
import { Loader2, Tag, Plus, Pencil, ToggleLeft, ToggleRight, X } from "lucide-react";

type Coupon = {
  id: number; code: string; description: string | null;
  discountType: string; discountValue: number;
  minOrder: number | null; maxDiscount: number | null;
  maxUses: number | null; usedCount: number;
  isActive: boolean; expiresAt: number | null; createdAt: number;
};

const DISCOUNT_LABEL: Record<string, string> = {
  percentage: "% Off",
  flat: "₹ Off",
  free_shipping: "Free Shipping",
};

function CouponCard({ coupon, onToggle }: { coupon: Coupon; onToggle: (id: number, isActive: boolean) => void }) {
  const [toggling, setToggling] = useState(false);
  const pct = coupon.maxUses ? Math.round((coupon.usedCount / coupon.maxUses) * 100) : null;
  const expired = coupon.expiresAt ? coupon.expiresAt < Date.now() / 1000 : false;

  const handleToggle = async () => {
    setToggling(true);
    await fetch("/api/admin/coupons", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: coupon.id, isActive: !coupon.isActive }),
      credentials: "include",
    });
    onToggle(coupon.id, !coupon.isActive);
    setToggling(false);
  };

  return (
    <div className={`rounded-2xl border bg-[#161B22] p-5 transition ${coupon.isActive && !expired ? "border-white/10" : "border-red-900/30 opacity-60"}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-lg bg-[#1B4332] px-2.5 py-1 font-mono text-sm font-bold text-[#74C69D]">
              {coupon.code}
            </span>
            {expired && <span className="rounded-full bg-red-500/20 px-2 py-0.5 text-[10px] font-semibold text-red-400">Expired</span>}
            {!coupon.isActive && !expired && <span className="rounded-full bg-gray-500/20 px-2 py-0.5 text-[10px] font-semibold text-gray-400">Inactive</span>}
          </div>
          {coupon.description && <p className="mt-1.5 text-xs text-white/50">{coupon.description}</p>}
        </div>
        <button
          onClick={handleToggle}
          disabled={toggling}
          title={coupon.isActive ? "Deactivate" : "Activate"}
          className="shrink-0 text-white/30 transition hover:text-white disabled:opacity-40"
        >
          {coupon.isActive ? <ToggleRight className="h-6 w-6 text-[#52B788]" /> : <ToggleLeft className="h-6 w-6" />}
        </button>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          {
            label: "Discount",
            value: coupon.discountType === "free_shipping"
              ? "Free Shipping"
              : `${coupon.discountType === "percentage" ? coupon.discountValue + "%" : "₹" + coupon.discountValue} off`,
          },
          { label: "Min Order",   value: coupon.minOrder ? `₹${coupon.minOrder}` : "Any" },
          { label: "Max Discount",value: coupon.maxDiscount ? `₹${coupon.maxDiscount}` : "No cap" },
          { label: "Used / Limit",value: coupon.maxUses ? `${coupon.usedCount} / ${coupon.maxUses}` : `${coupon.usedCount} uses` },
        ].map(({ label, value }) => (
          <div key={label} className="rounded-xl bg-white/5 px-3 py-2">
            <p className="text-[9px] font-bold uppercase tracking-widest text-white/30">{label}</p>
            <p className="mt-0.5 text-xs font-semibold text-white">{value}</p>
          </div>
        ))}
      </div>

      {pct !== null && (
        <div className="mt-3">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            <div style={{ width: `${Math.min(pct, 100)}%` }} className="h-full rounded-full bg-[#40916C] transition-all" />
          </div>
          <p className="mt-1 text-right text-[10px] text-white/30">{pct}% used</p>
        </div>
      )}

      {coupon.expiresAt && (
        <p className="mt-2 text-[10px] text-white/30">
          Expires: {new Date(coupon.expiresAt * 1000).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
        </p>
      )}
    </div>
  );
}

function CreateCouponModal({ onClose, onCreated }: { onClose: () => void; onCreated: (c: Coupon) => void }) {
  const [form, setForm] = useState({
    code: "", description: "", discountType: "percentage", discountValue: "10",
    minOrder: "", maxDiscount: "", maxUses: "", expiresInDays: "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/admin/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: form.code.toUpperCase(),
          description: form.description || null,
          discountType: form.discountType,
          discountValue: Number(form.discountValue),
          minOrder: form.minOrder ? Number(form.minOrder) : null,
          maxDiscount: form.maxDiscount ? Number(form.maxDiscount) : null,
          maxUses: form.maxUses ? Number(form.maxUses) : null,
          expiresInDays: form.expiresInDays ? Number(form.expiresInDays) : null,
        }),
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Failed"); }
      else { onCreated(data.coupon); onClose(); }
    } catch { setError("Network error"); }
    finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#161B22] p-6 shadow-2xl">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="font-serif text-lg font-semibold text-white">New Coupon</h2>
          <button onClick={onClose} className="text-white/40 hover:text-white"><X className="h-5 w-5" /></button>
        </div>
        {error && <p className="mb-3 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-400">{error}</p>}
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            {[
              { label: "Code *", key: "code", placeholder: "WELCOME20", type: "text" },
              { label: "Description", key: "description", placeholder: "First order discount", type: "text" },
              { label: "Discount Value *", key: "discountValue", placeholder: "10", type: "number" },
              { label: "Min Order (₹)", key: "minOrder", placeholder: "200", type: "number" },
              { label: "Max Discount (₹)", key: "maxDiscount", placeholder: "100", type: "number" },
              { label: "Max Uses", key: "maxUses", placeholder: "100", type: "number" },
              { label: "Expires in (days)", key: "expiresInDays", placeholder: "30", type: "number" },
            ].map(({ label, key, placeholder, type }) => (
              <div key={key}>
                <label className="mb-1 block text-[10px] font-bold uppercase tracking-widest text-white/40">{label}</label>
                <input
                  type={type}
                  value={form[key as keyof typeof form]}
                  onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
                  placeholder={placeholder}
                  className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white outline-none placeholder:text-white/20 focus:border-[#40916C]"
                />
              </div>
            ))}
            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase tracking-widest text-white/40">Discount Type *</label>
              <select
                value={form.discountType}
                onChange={(e) => setForm((f) => ({ ...f, discountType: e.target.value }))}
                className="w-full rounded-xl border border-white/10 bg-[#0F1117] px-3 py-2 text-sm text-white outline-none focus:border-[#40916C]"
              >
                <option value="percentage">Percentage (%)</option>
                <option value="flat">Flat (₹)</option>
                <option value="free_shipping">Free Shipping</option>
              </select>
            </div>
          </div>
          <button
            type="submit"
            disabled={saving || !form.code || !form.discountValue}
            className="w-full rounded-xl bg-[#1B4332] py-3 text-sm font-bold text-white transition hover:bg-[#2D6A4F] disabled:opacity-40"
          >
            {saving ? "Creating…" : "Create Coupon"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function AdminCouponsPage() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  useEffect(() => {
    fetch("/api/admin/coupons", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => setCoupons(d.coupons ?? []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleToggle = (id: number, isActive: boolean) => {
    setCoupons((prev) => prev.map((c) => c.id === id ? { ...c, isActive } : c));
  };

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-white">Coupons</h1>
          <p className="mt-1 text-sm text-white/40">{coupons.length} total · {coupons.filter((c) => c.isActive).length} active</p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 rounded-xl bg-[#1B4332] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#2D6A4F]"
        >
          <Plus className="h-4 w-4" />
          New Coupon
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-[#40916C]" />
        </div>
      ) : coupons.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/10 py-16 text-center">
          <Tag className="mx-auto mb-3 h-10 w-10 text-white/20" />
          <p className="text-sm font-semibold text-white/50">No coupons yet</p>
          <button onClick={() => setShowCreate(true)} className="mt-4 rounded-xl bg-[#1B4332] px-4 py-2 text-xs font-bold text-white">
            Create your first coupon →
          </button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {coupons.map((c) => (
            <CouponCard key={c.id} coupon={c} onToggle={handleToggle} />
          ))}
        </div>
      )}

      {showCreate && (
        <CreateCouponModal
          onClose={() => setShowCreate(false)}
          onCreated={(c) => { setCoupons((prev) => [c, ...prev]); }}
        />
      )}
    </div>
  );
}
