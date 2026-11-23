"use client";

import { useEffect, useState } from "react";
import { adminFetch } from "@/lib/admin-client";
import type { ProductCouponProduct } from "@/lib/product-coupon-catalog";

type CouponRow = {
  code: string;
  expiresAt: number;
  status: string;
  products: string[];
  publicOrderId: string | number | null;
};

const api = "/api/admin/coupons";
const formatExpiry = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Kolkata",
});

const formatPrice = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
});

export default function ProductCouponPicker({
  catalog,
}: {
  catalog: ProductCouponProduct[];
}) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [coupons, setCoupons] = useState<CouponRow[] | null>(null);
  const [working, setWorking] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const search = query.trim().toLowerCase();
  const products = catalog.filter((product) =>
    [product.name, product.category, ...product.options.map((option) => option.label)]
      .some((value) => value.toLowerCase().includes(search)),
  );
  const categories = [...new Set(products.map((product) => product.category))];

  useEffect(() => {
    const controller = new AbortController();
    adminFetch(api, { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load coupon codes.");
        const data: { coupons: CouponRow[] } = await response.json();
        setCoupons(data.coupons);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError("Could not load coupon codes.");
      });
    return () => controller.abort();
  }, []);

  function toggleOption(id: string) {
    setSelected((current) =>
      current.includes(id) ? current.filter((option) => option !== id) : [...current, id],
    );
  }

  async function updateCoupon(code?: string) {
    if (working) return;
    setWorking(true);
    setError("");
    setStatus("");
    try {
      const response = await adminFetch(api, {
        method: code ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(code ? { code } : { optionIds: selected }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not save coupon.");
      if (code) {
        setCoupons((rows) => rows?.map((row) =>
          row.code === code ? { ...row, status: "Disabled" } : row,
        ) ?? null);
        setStatus("Coupon disabled.");
      } else {
        const selectedIds = new Set(selected);
        const products = catalog.flatMap((product) => product.options
          .filter((option) => selectedIds.has(option.id))
          .map((option) => `${product.name} · ${option.label}`));
        setCoupons((rows) => [
          { ...data.coupon, status: "Available", products, publicOrderId: null },
          ...(rows ?? []),
        ].slice(0, 50));
        setSelected([]);
        setStatus("Coupon created. Copy the code below to share it privately.");
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save coupon.");
    } finally {
      setWorking(false);
    }
  }

  async function copyCode(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setStatus("Coupon code copied.");
    } catch {
      setError("Could not copy the code. You can select and copy it from the list.");
    }
  }

  return (
    <>
    <section className="mt-6 rounded-2xl border border-white/10 bg-slate-900/70 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-xl font-bold text-white">Shelf Collection</h2>
        <div className="flex flex-wrap items-center gap-3">
          <p aria-live="polite" className="text-sm text-slate-300">
            {selected.length} selected
          </p>
          <button
            type="button"
            disabled={working || coupons === null || !selected.length}
            onClick={() => void updateCoupon()}
            className="rounded-lg bg-amber-300 px-4 py-2 text-sm font-bold text-slate-950 disabled:opacity-50"
          >
            Create one-use code
          </button>
        </div>
      </div>
      {error && <p role="alert" className="mt-3 text-sm text-rose-300">{error}</p>}
      {status && <p role="status" className="mt-3 text-sm text-emerald-300">{status}</p>}

      <label className="mt-5 block max-w-md text-sm font-medium text-slate-200">
        Search products
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Product, category or size"
          className="mt-1 block w-full rounded-lg border border-white/15 bg-slate-950 px-3 py-2 text-white placeholder:text-slate-500"
        />
      </label>

      {categories.length === 0 && (
        <p className="mt-6 text-sm text-slate-400">No matching products in this store.</p>
      )}
      <div className="mt-4 max-h-[60vh] overflow-y-auto pr-2">
      {categories.map((category) => (
        <section key={category} className="mb-6">
          <h3 className="text-lg font-bold text-white">{category}</h3>
          <div className="mt-3 grid gap-3 lg:grid-cols-2">
            {products.filter((product) => product.category === category).map((product) => (
              <fieldset
                key={product.id}
                className="min-w-0 rounded-xl border border-white/10 px-3 pb-3"
              >
                <legend className="px-1 text-sm font-semibold text-slate-200">{product.name}</legend>
                <div className="mt-1 space-y-1">
                  {product.options.map((option) => (
                    <label
                      key={option.id}
                      className="flex cursor-pointer items-start gap-2 rounded-md px-2 py-1.5 text-sm text-slate-300 hover:bg-white/5"
                    >
                      <input
                        type="checkbox"
                        checked={selected.includes(option.id)}
                        disabled={working}
                        onChange={() => toggleOption(option.id)}
                        className="mt-0.5 h-4 w-4 shrink-0 accent-amber-300"
                      />
                      <span className="flex-1">{option.label}</span>
                      <span>{formatPrice.format(option.price)}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}
          </div>
        </section>
      ))}
      </div>
    </section>
    <section className="mt-6 rounded-2xl border border-white/10 bg-slate-900/70 p-4 sm:p-6">
      <h2 className="text-xl font-bold text-white">Recent codes</h2>
      {coupons === null && !error && <p className="mt-3 text-sm text-slate-300">Loading codes…</p>}
      {coupons?.length === 0 && <p className="mt-3 text-sm text-slate-300">No codes created yet.</p>}
      <ul className="mt-3 divide-y divide-white/10">
        {coupons?.map((coupon) => (
          <li key={coupon.code} className="flex flex-wrap items-start justify-between gap-3 py-4">
            <div>
              <p className="break-all font-mono text-sm font-semibold text-amber-200">{coupon.code}</p>
              <p className="mt-1 text-sm text-slate-300">
                {coupon.status} · Expires {formatExpiry.format(coupon.expiresAt * 1000)} IST
                {coupon.publicOrderId ? ` · Order #${coupon.publicOrderId}` : ""}
              </p>
              <p className="mt-1 text-xs text-slate-400">{coupon.products.join(", ")}</p>
            </div>
            {coupon.status === "Available" && (
              <div className="flex gap-2">
                <button type="button" onClick={() => void copyCode(coupon.code)} className="rounded-lg border border-white/15 px-3 py-1 text-sm text-white">
                  Copy code
                </button>
                <button type="button" disabled={working} onClick={() => void updateCoupon(coupon.code)} className="rounded-lg border border-rose-300/20 px-3 py-1 text-sm text-rose-300">
                  Disable
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
    </>
  );
}
