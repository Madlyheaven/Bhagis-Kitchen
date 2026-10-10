"use client";

import { useEffect, useState, useCallback } from "react";
import { adminFetch } from "@/lib/admin-client";
import { adminStoriesStyles as styles } from "@/features/admin-stories/styles";
import workspace from "@/components/admin/admin-workspace.module.css";
import { foodMenu } from "@/data/food-menu";
import {
  getAllProductContent,
  slugifyProductName,
} from "@/lib/product-content";

// ─── Types ─────────────────────────────────────────────────────────────────────
type Zone = "shelf" | "food";
type FilterZone = "all" | Zone;
type ContentFilter = "all" | "testimonials" | "product-reviews";

interface Story {
  id: number;
  name: string;
  location: string;
  text: string;
  rating: number;
  isApproved: boolean;
  createdAt: number; // Unix seconds
  zone: Zone | null;
  productId: string | null;
}

// ─── Constants ─────────────────────────────────────────────────────────────────
const PAGE_SIZE = 5;
const PRODUCT_NAMES = new Map<string, string>([
  ...foodMenu.map((dish) => [dish.id, dish.name] as const),
  ...getAllProductContent().map(
    (product) => [slugifyProductName(product.name), product.name] as const,
  ),
]);

// ─── Helpers ───────────────────────────────────────────────────────────────────
function formatDate(createdAt: number): string {
  if (!createdAt) return "—";
  const date = new Date(createdAt * 1000);
  if (isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function StarRating({ rating }: { rating: number }) {
  return (
    <div style={{ display: "flex", gap: "2px" }}>
      {[1, 2, 3, 4, 5].map((s) => (
        <span key={s} style={{ color: s <= rating ? "#F59E0B" : "#334155", fontSize: "14px" }}>
          ★
        </span>
      ))}
    </div>
  );
}

function ZoneBadge({ zone }: { zone: Zone | null }) {
  if (!zone) return null;
  const isShelf = zone === "shelf";
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "4px",
        padding: "2px 10px",
        borderRadius: "9999px",
        fontSize: "11px",
        fontWeight: 600,
        letterSpacing: "0.04em",
        textTransform: "uppercase",
        background: isShelf ? "rgba(16,185,129,0.15)" : "rgba(244,63,94,0.15)",
        color: isShelf ? "#34D399" : "#FB7185",
        border: `1px solid ${isShelf ? "rgba(52,211,153,0.3)" : "rgba(251,113,133,0.3)"}`,
      }}
    >
      <span style={{ fontSize: "8px" }}>●</span>
      {isShelf ? "Shelf Collection" : "Pulavs & Curries"}
    </span>
  );
}

// ─── Main Component ─────────────────────────────────────────────────────────────
export default function AdminStoriesPage() {
  const [allStories, setAllStories] = useState<Story[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [activeTab, setActiveTab] = useState<"pending" | "approved">("pending");
  const [zoneFilter, setZoneFilter] = useState<FilterZone>("all");
  const [contentFilter, setContentFilter] = useState<ContentFilter>("all");
  const [page, setPage] = useState(1);

  const [actionLoading, setActionLoading] = useState<number | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);

  // ── Fetch stories ──
  const fetchStories = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await adminFetch("/api/customer-stories?admin=1");
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error ?? "Failed to fetch.");
      setAllStories(data.stories ?? []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load stories.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStories();
  }, [fetchStories]);

  // ── Toast ──
  function showToast(msg: string, type: "success" | "error") {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  }

  // ── Approve / Reject ──
  async function handleAction(id: number, action: "approve" | "reject") {
    setActionLoading(id);
    try {
      const res = await adminFetch(`/api/customer-stories?id=${id}&action=${action}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error ?? "Action failed.");
      setAllStories((prev) =>
        action === "reject"
          ? prev.filter((s) => s.id !== id)
          : prev.map((s) => (s.id === id ? { ...s, isApproved: true } : s))
      );
      showToast(
        action === "approve" ? "Story approved ✓" : "Story rejected and deleted.",
        "success"
      );
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Something went wrong.", "error");
    } finally {
      setActionLoading(null);
    }
  }

  // ── Derived data ──
  const pending = allStories.filter((s) => !s.isApproved);
  const approved = allStories.filter((s) => s.isApproved);
  const displayList = activeTab === "pending" ? pending : approved;
  const zoneFiltered =
    zoneFilter === "all"
      ? displayList
      : displayList.filter((s) => s.zone === zoneFilter);
  const filtered = zoneFiltered.filter((story) => {
    if (contentFilter === "product-reviews") return Boolean(story.productId);
    if (contentFilter === "testimonials") return !story.productId;
    return true;
  });
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  // Reset page on tab/zone change
  useEffect(() => setPage(1), [activeTab, contentFilter, zoneFilter]);

  // ──────────────────────────────────────────────────────────────────────────────
  // DASHBOARD
  // ──────────────────────────────────────────────────────────────────────────────
  return (
    <div className={workspace.workspace} style={styles.dashRoot}>
      {/* Toast */}
      {toast && (
        <div
          style={{
            ...styles.toast,
            background: toast.type === "success" ? "#064e3b" : "#4c0519",
            borderColor: toast.type === "success" ? "#34D399" : "#FB7185",
            color: toast.type === "success" ? "#34D399" : "#FB7185",
          }}
        >
          {toast.msg}
        </div>
      )}

      {/* ── Sidebar ── */}
      <aside className={workspace.sidebar} style={styles.sidebar}>
        <div className={workspace.sidebarBrand} style={styles.sidebarBrand}>
          <span style={{ fontSize: "26px" }}>🍱</span>
          <div>
            <div style={styles.brandName}>Bhagi&apos;s Kitchen</div>
            <div style={styles.brandSub}>Admin Console</div>
          </div>
        </div>

        <nav className={workspace.sidebarNav} style={styles.sidebarNav}>
          <button
            className={workspace.navButton}
            style={{ ...styles.navItem, ...(activeTab === "pending" ? styles.navItemActive : {}) }}
            onClick={() => setActiveTab("pending")}
          >
            <span style={styles.navIcon}>⏳</span>
            <span style={{ flex: 1 }}>Pending</span>
            {pending.length > 0 && (
              <span style={styles.navBadge}>{pending.length}</span>
            )}
          </button>
          <button
            className={workspace.navButton}
            style={{ ...styles.navItem, ...(activeTab === "approved" ? styles.navItemActive : {}) }}
            onClick={() => setActiveTab("approved")}
          >
            <span style={styles.navIcon}>✅</span>
            <span style={{ flex: 1 }}>Approved</span>
            <span
              style={{
                ...styles.navBadge,
                background: "rgba(52,211,153,0.15)",
                color: "#34D399",
              }}
            >
              {approved.length}
            </span>
          </button>
        </nav>

        <div className={workspace.sidebarFooter} style={styles.sidebarFooter}>
          <div style={styles.totalPill}>
            <span style={{ color: "#94A3B8", fontSize: "12px" }}>Total Feedback</span>
            <span style={{ color: "#F1F5F9", fontWeight: 700, fontSize: "20px" }}>
              {allStories.length}
            </span>
          </div>
        </div>
      </aside>

      {/* ── Main ── */}
      <main className={workspace.main} style={styles.main}>
        {/* Header */}
        <div className={workspace.pageHeader} style={styles.pageHeader}>
          <div>
            <p style={styles.pageEyebrow}>Customer voice</p>
            <h1 style={styles.pageTitle}>
              {activeTab === "pending"
                ? contentFilter === "product-reviews"
                  ? "Pending Product Reviews"
                  : "Pending Reviews"
                : contentFilter === "product-reviews"
                  ? "Approved Product Reviews"
                  : "Approved Feedback"}
            </h1>
            <p style={styles.pageDesc}>
              {activeTab === "pending"
                ? "Approve or reject customer testimonials and product reviews"
                : "Manage all customer feedback currently visible in the stores"}
            </p>
          </div>
          <button
            className={workspace.refreshButton}
            style={styles.refreshBtn}
            onClick={() => fetchStories()}
            title="Refresh"
          >
            ↺ Refresh
          </button>
        </div>

        {/* Zone Filter Tabs */}
        <div style={styles.zoneTabs}>
          {(["all", "shelf", "food"] as FilterZone[]).map((z) => (
            <button
              key={z}
              className={workspace.filterButton}
              style={{ ...styles.zoneTab, ...(zoneFilter === z ? styles.zoneTabActive : {}) }}
              onClick={() => setZoneFilter(z)}
            >
              {z === "all" && "All"}
              {z === "shelf" && "🏪 Shelf Collection"}
              {z === "food" && "🍜 Pulavs & Curries"}
              <span style={styles.zoneCount}>
                {z === "all"
                  ? displayList.length
                  : displayList.filter((s) => s.zone === z).length}
              </span>
            </button>
          ))}
        </div>

        <div style={{ ...styles.zoneTabs, marginTop: "10px" }}>
          {(
            [
              ["all", "All feedback"],
              ["product-reviews", "Product reviews"],
              ["testimonials", "Testimonials"],
            ] as const
          ).map(([value, label]) => {
            const count = zoneFiltered.filter((story) =>
              value === "all"
                ? true
                : value === "product-reviews"
                  ? Boolean(story.productId)
                  : !story.productId,
            ).length;
            return (
              <button
                key={value}
                className={workspace.filterButton}
                style={{
                  ...styles.zoneTab,
                  ...(contentFilter === value ? styles.zoneTabActive : {}),
                }}
                onClick={() => setContentFilter(value)}
              >
                {label}
                <span style={styles.zoneCount}>{count}</span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        {loading ? (
          <div style={styles.stateBox}>
            <div style={styles.spinner} />
            <p style={{ color: "#94A3B8", marginTop: "12px" }}>Loading stories…</p>
          </div>
        ) : error ? (
          <div style={styles.stateBox}>
            <p style={{ color: "#FB7185" }}>⚠ {error}</p>
            <button style={styles.retryBtn} onClick={() => fetchStories()}>
              Retry
            </button>
          </div>
        ) : paginated.length === 0 ? (
          <div style={styles.stateBox}>
            <span style={{ fontSize: "48px" }}>🎉</span>
            <p style={{ color: "#94A3B8", marginTop: "12px" }}>
              {activeTab === "pending" ? "No pending feedback." : "No approved feedback yet."}
            </p>
          </div>
        ) : (
          <>
            <div style={styles.cardList}>
              {paginated.map((story) => (
                <StoryCard
                  key={story.id}
                  story={story}
                  isPending={activeTab === "pending"}
                  actionLoading={actionLoading}
                  onAction={handleAction}
                />
              ))}
            </div>

            {totalPages > 1 && (
              <div style={styles.pagination}>
                <button
                  style={{ ...styles.pageBtn, opacity: safePage <= 1 ? 0.4 : 1 }}
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  ← Prev
                </button>
                <span style={styles.pageInfo}>
                  Page {safePage} of {totalPages}
                </span>
                <button
                  style={{ ...styles.pageBtn, opacity: safePage >= totalPages ? 0.4 : 1 }}
                  disabled={safePage >= totalPages}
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

// ─── Story Card Component ───────────────────────────────────────────────────────
function StoryCard({
  story,
  isPending,
  actionLoading,
  onAction,
}: {
  story: Story;
  isPending: boolean;
  actionLoading: number | null;
  onAction: (id: number, action: "approve" | "reject") => void;
}) {
  const busy = actionLoading === story.id;
  return (
    <div className={workspace.panelCard} style={styles.card}>
      <div className={workspace.cardHeader} style={styles.cardHeader}>
        <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
            <span style={styles.cardName}>{story.name}</span>
            <ZoneBadge zone={story.zone} />
            <span
              style={{
                display: "inline-flex",
                padding: "2px 10px",
                borderRadius: "9999px",
                fontSize: "10px",
                fontWeight: 700,
                letterSpacing: "0.05em",
                textTransform: "uppercase",
                background: story.productId
                  ? "rgba(245,158,11,0.15)"
                  : "rgba(148,163,184,0.12)",
                color: story.productId ? "#FBBF24" : "#94A3B8",
                border: `1px solid ${
                  story.productId
                    ? "rgba(251,191,36,0.3)"
                    : "rgba(148,163,184,0.22)"
                }`,
              }}
            >
              {story.productId ? "Product review" : "Testimonial"}
            </span>
          </div>
          <span style={styles.cardLocation}>📍 {story.location}</span>
          {story.productId ? (
            <span style={{ color: "#CBD5E1", fontSize: "12px", fontWeight: 600 }}>
              Product: {PRODUCT_NAMES.get(story.productId) ?? story.productId}
            </span>
          ) : null}
        </div>
        <div style={{ textAlign: "right", flexShrink: 0 }}>
          <StarRating rating={story.rating} />
          <span style={styles.cardDate}>{formatDate(story.createdAt)}</span>
        </div>
      </div>

      <p style={styles.cardText}>&quot;{story.text}&quot;</p>

      {isPending && (
        <div style={styles.cardActions}>
          <button
            className={workspace.actionButton}
            style={{ ...styles.approveBtn, opacity: busy ? 0.6 : 1 }}
            disabled={busy}
            onClick={() => onAction(story.id, "approve")}
          >
            {busy ? "…" : "✓ Approve"}
          </button>
          <button
            className={workspace.actionButton}
            style={{ ...styles.rejectBtn, opacity: busy ? 0.6 : 1 }}
            disabled={busy}
            onClick={() => onAction(story.id, "reject")}
          >
            {busy ? "…" : "✕ Reject"}
          </button>
        </div>
      )}
    </div>
  );
}

// ─── Styles ─────────────────────────────────────────────────────────────────────
