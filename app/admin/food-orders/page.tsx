"use client";

import { useEffect, useState, useCallback } from "react";
import { adminFetch } from "@/lib/admin-client";
import { FoodOrderCard } from "@/features/admin-food-orders/components/FoodOrderCard";
import { adminFoodOrderStyles as s } from "@/features/admin-food-orders/components/styles";
import {
  FOOD_ORDERS_PAGE_SIZE as PAGE_SIZE,
  FOOD_ORDER_TABS as TAB_META,
  isFoodOrderToday as isToday,
  isFutureFoodOrder as isFuture,
  type FoodOrder,
  type FoodOrderTab as TabKey,
} from "@/features/admin-food-orders/model";

// ─── Main Component ────────────────────────────────────────────────────────────
export default function AdminFoodOrdersPage() {
  const [orders, setOrders] = useState<FoodOrder[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [activeTab, setActiveTab] = useState<TabKey>("all");
  const [page, setPage] = useState(1);
  const [actionLoading, setActionLoading] = useState<number | null>(null);
  const [toast, setToast] = useState<{
    msg: string;
    type: "success" | "error";
  } | null>(null);

  // ── Fetch orders ──
  const fetchOrders = useCallback(
    async (tab: TabKey, pg: number) => {
      setLoading(true);
      setError("");
      try {
        const params = new URLSearchParams({ page: String(pg) });
        if (tab !== "all") params.set("status", tab);
        const res = await adminFetch(`/api/admin/food-orders?${params}`);
        const data = await res.json();
        if (!res.ok || !data.ok)
          throw new Error(data.error ?? "Failed to fetch.");
        setOrders(data.orders ?? []);
        setTotal(data.total ?? 0);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Failed to load orders.");
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    fetchOrders(activeTab, page);
  }, [activeTab, page, fetchOrders]);

  useEffect(() => {
    setPage(1);
  }, [activeTab]);

  // ── Toast ──
  function showToast(msg: string, type: "success" | "error") {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  }

  // ── Update status ──
  async function handleStatusChange(id: number, fulfillmentStatus: string) {
    setActionLoading(id);
    try {
      const res = await adminFetch(`/api/admin/food-orders?id=${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ fulfillmentStatus }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error ?? "Update failed.");
      const publicOrderId = orders.find((order) => order.id === id)?.publicOrderId ?? id;
      setOrders((prev) =>
        prev.map((o) => (o.id === id ? { ...o, fulfillmentStatus } : o)),
      );
      showToast(`Order #BKF-${publicOrderId} marked as ${fulfillmentStatus}`, "success");
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Something went wrong.", "error");
    } finally {
      setActionLoading(null);
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  // ─── DASHBOARD ───────────────────────────────────────────────────────────────
  // Compute tab counts from current loaded data (client-side split for "all" tab)
  const todayOrders = orders.filter(
    (o) => isToday(o.slotDate) && o.fulfillmentStatus === "upcoming",
  );
  const upcomingOrders = orders.filter(
    (o) => isFuture(o.slotDate) && o.fulfillmentStatus === "upcoming",
  );

  return (
    <div style={s.dashRoot}>
      {/* Toast */}
      {toast && (
        <div
          style={{
            ...s.toast,
            background: toast.type === "success" ? "#064e3b" : "#4c0519",
            borderColor: toast.type === "success" ? "#34D399" : "#FB7185",
            color: toast.type === "success" ? "#34D399" : "#FB7185",
          }}
        >
          {toast.msg}
        </div>
      )}

      {/* ── Sidebar ── */}
      <aside style={s.sidebar}>
        <div style={s.sidebarBrand}>
          <span style={{ fontSize: "26px" }}>🍜</span>
          <div>
            <div style={s.brandName}>Pulavs &amp; Curries</div>
            <div style={s.brandSub}>Order Management</div>
          </div>
        </div>

        <nav style={s.sidebarNav}>
          {TAB_META.map(({ key, label, icon }) => (
            <button
              key={key}
              style={{
                ...s.navItem,
                ...(activeTab === key ? s.navItemActive : {}),
              }}
              onClick={() => setActiveTab(key)}
            >
              <span style={s.navIcon}>{icon}</span>
              <span style={{ flex: 1 }}>{label}</span>
            </button>
          ))}

          {/* Today highlight */}
          {activeTab === "all" && todayOrders.length > 0 && (
            <div style={s.todayBanner}>
              <span style={{ fontSize: "18px" }}>☀️</span>
              <div>
                <div
                  style={{
                    color: "#FCD34D",
                    fontWeight: 700,
                    fontSize: "13px",
                  }}
                >
                  {todayOrders.length} order
                  {todayOrders.length !== 1 ? "s" : ""} TODAY
                </div>
                <div style={{ color: "#92400E", fontSize: "11px" }}>
                  Need preparation
                </div>
              </div>
            </div>
          )}
        </nav>

        <div style={s.sidebarFooter}>
          <div style={s.totalPill}>
            <span style={{ color: "#94A3B8", fontSize: "12px" }}>
              Total (this view)
            </span>
            <span
              style={{ color: "#F1F5F9", fontWeight: 700, fontSize: "20px" }}
            >
              {total}
            </span>
          </div>
        </div>
      </aside>

      {/* ── Main ── */}
      <main style={s.main}>
        {/* Page header */}
        <div style={s.pageHeader}>
          <div>
            <h1 style={s.pageTitle}>🍜 Pulavs &amp; Curries — Orders</h1>
            <p style={s.pageDesc}>
              Track and manage food slot orders. Mark today&apos;s orders done
              after delivery.
            </p>
          </div>
          <button
            style={s.refreshBtn}
            onClick={() => fetchOrders(activeTab, page)}
          >
            ↺ Refresh
          </button>
        </div>

        {/* Stats strip */}
        {activeTab === "all" && !loading && orders.length > 0 && (
          <div style={s.statsStrip}>
            <div style={s.statBox}>
              <span style={{ fontSize: "20px" }}>☀️</span>
              <div>
                <div style={{ color: "#FCD34D", fontWeight: 700 }}>
                  {todayOrders.length}
                </div>
                <div style={{ color: "#92400E", fontSize: "11px" }}>Today</div>
              </div>
            </div>
            <div style={s.statBox}>
              <span style={{ fontSize: "20px" }}>🕐</span>
              <div>
                <div style={{ color: "#93C5FD", fontWeight: 700 }}>
                  {upcomingOrders.length}
                </div>
                <div style={{ color: "#1E3A5F", fontSize: "11px" }}>
                  Upcoming
                </div>
              </div>
            </div>
            <div style={s.statBox}>
              <span style={{ fontSize: "20px" }}>✅</span>
              <div>
                <div style={{ color: "#34D399", fontWeight: 700 }}>
                  {orders.filter((o) => o.fulfillmentStatus === "done").length}
                </div>
                <div style={{ color: "#064e3b", fontSize: "11px" }}>Done</div>
              </div>
            </div>
          </div>
        )}

        {/* Body */}
        {loading ? (
          <div style={s.stateBox}>
            <div style={s.spinner} />
            <p style={{ color: "#94A3B8", marginTop: "12px" }}>
              Loading orders…
            </p>
          </div>
        ) : error ? (
          <div style={s.stateBox}>
            <p style={{ color: "#FB7185" }}>⚠ {error}</p>
            <button
              style={s.retryBtn}
              onClick={() => fetchOrders(activeTab, page)}
            >
              Retry
            </button>
          </div>
        ) : orders.length === 0 ? (
          <div style={s.stateBox}>
            <span style={{ fontSize: "48px" }}>🎉</span>
            <p style={{ color: "#94A3B8", marginTop: "12px" }}>
              No {activeTab !== "all" ? activeTab : ""} orders found.
            </p>
          </div>
        ) : (
          <>
            <div style={s.cardList}>
              {orders.map((order) => (
                <FoodOrderCard
                  key={order.id}
                  order={order}
                  busy={actionLoading === order.id}
                  onStatusChange={handleStatusChange}
                />
              ))}
            </div>

            {totalPages > 1 && (
              <div style={s.pagination}>
                <button
                  style={{ ...s.pageBtn, opacity: page <= 1 ? 0.4 : 1 }}
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  ← Prev
                </button>
                <span style={s.pageInfo}>
                  Page {page} of {totalPages}
                </span>
                <button
                  style={{
                    ...s.pageBtn,
                    opacity: page >= totalPages ? 0.4 : 1,
                  }}
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next →
                </button>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
