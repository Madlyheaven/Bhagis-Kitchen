"use client";

import type { FoodOrder } from "../model";
import {
  formatFoodOrderDate as formatDate,
  formatFoodOrderSlot as formatSlot,
  getFoodOrderSlotCategory as getSlotCategory,
  getFoodOrderStatusColor as statusColor,
} from "../model";
import { adminFoodOrderStyles as s } from "./styles";
import workspace from "@/components/admin/admin-workspace.module.css";

// ─── Order Card ───────────────────────────────────────────────────────────────
export function FoodOrderCard({
  order,
  busy,
  onStatusChange,
}: {
  order: FoodOrder;
  busy: boolean;
  onStatusChange: (id: number, status: string) => void;
}) {
  const slotCat = getSlotCategory(order);
  const borderColor =
    slotCat === "today"
      ? "#F59E0B"
      : order.fulfillmentStatus === "done"
        ? "#34D399"
        : order.fulfillmentStatus === "cancelled"
          ? "#FB7185"
          : "#334155";

  const mapsUrl =
    order.deliveryMode === "rapido" && order.deliveryLat && order.deliveryLon
      ? `https://www.google.com/maps?q=${order.deliveryLat},${order.deliveryLon}`
      : null;

  return (
    <div className={workspace.panelCard} style={{ ...s.card, borderColor }}>
      {/* Card header */}
      <div className={workspace.cardHeader} style={s.cardHeader}>
        <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              flexWrap: "wrap",
            }}
          >
            <code style={s.orderId}>#BKF-{order.publicOrderId}</code>
            {slotCat === "today" && (
              <span
                style={{
                  ...s.badge,
                  background: "rgba(245,158,11,0.2)",
                  color: "#FCD34D",
                  borderColor: "rgba(245,158,11,0.4)",
                }}
              >
                ☀️ TODAY
              </span>
            )}
            <span
              style={{
                ...s.badge,
                background: `${statusColor(order.fulfillmentStatus)}22`,
                color: statusColor(order.fulfillmentStatus),
                borderColor: `${statusColor(order.fulfillmentStatus)}44`,
              }}
            >
              {order.fulfillmentStatus.toUpperCase()}
            </span>
          </div>
          <div style={{ color: "#F1F5F9", fontWeight: 600, fontSize: "15px" }}>
            {order.customerName}
          </div>
          <div style={{ color: "#64748B", fontSize: "12px" }}>
            📱 +91 {order.customerPhone}
          </div>
        </div>
        <div style={{ textAlign: "right", flexShrink: 0 }}>
          <div style={s.slotLabel}>
            {formatSlot(order.slotDate, order.slotMeal)}
          </div>
          <div style={s.cardDate}>{formatDate(order.createdAt)}</div>
        </div>
      </div>

      {/* Delivery */}
      {order.overCapacity && <p style={{ margin: "0 0 12px", padding: "10px 12px", borderRadius: "8px", background: "rgba(251,113,133,0.12)", color: "#FDA4AF", fontSize: "12px", fontWeight: 600 }}>
        Extra paid order — accepted after meal capacity filled. Include this order in preparation.
      </p>}
      <div style={s.deliveryRow}>
        {order.deliveryMode === "pickup" ? (
          <span style={s.deliveryBadge}>🏠 Self Pickup</span>
        ) : (
          <span
            style={{
              ...s.deliveryBadge,
              background: "rgba(147,197,253,0.1)",
              color: "#93C5FD",
              borderColor: "rgba(147,197,253,0.3)",
            }}
          >
            🛵 Rapido Delivery
            {mapsUrl && (
              <a
                href={mapsUrl}
                target="_blank"
                rel="noreferrer"
                style={{
                  marginLeft: "8px",
                  color: "#60A5FA",
                  fontSize: "11px",
                }}
              >
                📍 Map
              </a>
            )}
          </span>
        )}
        {order.paymentOption === "food_only" && (
          <span
            style={{
              ...s.deliveryBadge,
              background: "rgba(251,113,133,0.1)",
              color: "#FB7185",
              borderColor: "rgba(251,113,133,0.3)",
            }}
          >
            ⚠️ Delivery fee due on arrival: Rs.{Math.round(order.deliveryFee)}
          </span>
        )}
      </div>

      {/* Items */}
      <div style={s.itemsSection}>
        {order.items.map((item, i) => (
          <div key={i} style={s.itemRow}>
            <span style={{ color: "#94A3B8", marginRight: "6px" }}>•</span>
            <span style={{ color: "#CBD5E1", flex: 1 }}>
              {item.name}
              {item.variantLabel ? ` (${item.variantLabel})` : ""} ×
              {item.quantity}
            </span>
            <span style={{ color: "#94A3B8", fontSize: "12px" }}>
              Rs.{Math.round(item.price * item.quantity)}
            </span>
          </div>
        ))}
      </div>

      {/* Financials */}
      <div className={workspace.financials} style={s.financials}>
        <span style={{ color: "#64748B", fontSize: "12px" }}>
          Subtotal: Rs.{Math.round(order.subtotal)}
          {order.deliveryFee > 0
            ? ` + Rs.${Math.round(order.deliveryFee)} delivery`
            : ""}
          {order.discount > 0
            ? ` - Rs.${Math.round(order.discount)} (${order.couponCode ?? "coupon"})`
            : ""}
        </span>
        <span style={{ color: "#F59E0B", fontWeight: 700, fontSize: "14px" }}>
          Total Paid: Rs.{Math.round(order.total)}
        </span>
      </div>
      {order.earnedCouponCode ? (
        <div style={{ marginTop: "8px", color: "#FBBF24", fontSize: "11px", fontWeight: 700 }}>
          {order.fulfillmentStatus === "done"
            ? "Activated reward"
            : order.fulfillmentStatus === "cancelled"
              ? "Revoked reward"
              : "Pending next-order reward"}: {order.earnedCouponCode}
        </div>
      ) : null}

      {/* Status changer */}
      <div style={s.statusRow}>
        <span style={{ color: "#64748B", fontSize: "12px" }}>
          Update status:
        </span>
        <select
          value={order.fulfillmentStatus}
          disabled={busy}
          onChange={(e) => onStatusChange(order.id, e.target.value)}
          style={{
            ...s.statusSelect,
            borderColor: statusColor(order.fulfillmentStatus),
            opacity: busy ? 0.5 : 1,
          }}
        >
          <option value="upcoming">🕐 Upcoming</option>
          <option value="done">✅ Done</option>
          <option value="cancelled">✕ Cancelled</option>
        </select>
        {busy && (
          <span style={{ color: "#94A3B8", fontSize: "12px" }}>Saving…</span>
        )}
      </div>
    </div>
  );
}

