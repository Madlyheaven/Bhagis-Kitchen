"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { FOOD_ADD_ONS, getAddOnCartItem, useFoodCart } from "@/lib/food/cart";
import { SlotPicker, type SlotSelection } from "@/components/food/SlotPicker";
import { DeliveryPicker, type DeliverySelection } from "@/components/food/DeliveryPicker";
import { bookSlot } from "@/lib/food/slots";

const WHATSAPP_NUMBER =
  typeof window !== "undefined"
    ? (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "91XXXXXXXXXX")
    : "91XXXXXXXXXX";

export function CartSheet({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const { items, totalCount, totalPrice, addItem, removeOne, removeItem, incrementQuantity } =
    useFoodCart();

  const [selectedSlot, setSelectedSlot] = useState<SlotSelection | null>(null);
  const [deliverySelection, setDeliverySelection] = useState<DeliverySelection>({
    mode: "pickup",
    fee: 0,
    distanceKm: null,
    coordinates: null,
  });

  const foodItems = items.filter((item) => !item.id.startsWith("addon--"));
  const addOnItems = items.filter((item) => item.id.startsWith("addon--"));
  const addOnsSubtotal = addOnItems.reduce((sum, item) => sum + item.itemPrice * item.quantity, 0);
  const getAddOnQuantity = (addOnId: string) =>
    addOnItems.find((item) => item.id === `addon--${addOnId}`)?.quantity ?? 0;

  const finalTotal = totalPrice + deliverySelection.fee;

  const slotLabel = selectedSlot
    ? `${selectedSlot.meal === "lunch" ? "Lunch" : "Dinner"} · ${selectedSlot.dateLabel}`
    : "Choose slot";

  const deliveryLabel =
    deliverySelection.mode === "pickup"
      ? "Self pickup"
      : `Home delivery${deliverySelection.distanceKm ? ` · ${deliverySelection.distanceKm} km` : ""}`;

  const buildWhatsAppMessage = () => {
    const lines = items.map(({ dish, variantLabel, addOns, customization, quantity, itemPrice }) => {
      let name = dish.name;
      if (variantLabel) name += ` (${variantLabel})`;
      let detail = "";
      if (addOns && addOns.length > 0) detail += `\n  + ${addOns.map((a) => a.name).join(", ")}`;
      if (customization) detail += `\n  Note: ${customization}`;
      return `• ${name} × ${quantity} = ₹${itemPrice * quantity}${detail}`;
    });

    const slotLine = selectedSlot
      ? `*Delivery Slot:* ${selectedSlot.meal === "lunch" ? "🌞 Lunch" : "🌙 Dinner"} — ${selectedSlot.dateLabel}`
      : "*Delivery Slot:* Not selected — please confirm via chat";

    let deliveryText = "*Delivery Mode:* Self Pickup";
    if (deliverySelection.mode === "delivery") {
      deliveryText = `*Delivery Mode:* Home Delivery (${deliverySelection.distanceKm} km)\n*Delivery Fee:* ₹${deliverySelection.fee}`;
      if (deliverySelection.coordinates) {
        deliveryText += `\n*Map Location:* https://maps.google.com/?q=${deliverySelection.coordinates.lat},${deliverySelection.coordinates.lon}`;
      }
    }

    const msg = [
      "Hi! I'd like to place a Ready to Eat order 🍛",
      "",
      slotLine,
      "",
      deliveryText,
      "",
      "*My Order:*",
      ...lines,
      "",
      `*Total to Pay: ₹${finalTotal}*`,
      "",
      "Please confirm availability and delivery time. Thank you!",
    ].join("\n");

    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
  };

  const handleOrderViaWhatsApp = () => {
    if (selectedSlot) bookSlot(selectedSlot.dateStr, selectedSlot.meal);
    window.open(buildWhatsAppMessage(), "_blank", "noreferrer");
  };

  return (
    <>
      <div
        onClick={onClose}
        className={`fixed inset-0 z-40 bg-black/40 transition-opacity duration-300 ${isOpen ? "opacity-100" : "pointer-events-none opacity-0"}`}
      />

      <aside
        className={`fixed right-0 top-0 z-50 flex h-full w-80 flex-col bg-[#FFFDF8] shadow-2xl transition-transform duration-300 ease-in-out will-change-transform md:w-96 ${isOpen ? "translate-x-0" : "translate-x-full"}`}
      >
        {/* Header */}
        <div className="border-b border-[#E8DED1] bg-white px-5 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-[#1A2614]">Today&apos;s Order</h2>
              <p className="mt-0.5 text-xs font-medium text-[#7A5B46]">
                {foodItems.length} dish type{foodItems.length !== 1 ? "s" : ""} · {totalCount}{" "}
                item{totalCount !== 1 ? "s" : ""}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-full text-[#7A9580] transition hover:bg-[#F9F5ED] hover:text-[#1A2614]"
              aria-label="Close cart"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-xl border border-[#E8DED1] bg-[#FFF8F0] px-3 py-2">
              <p className="font-semibold uppercase tracking-[0.14em] text-[#A65F18]">Slot</p>
              <p className="mt-1 truncate font-bold text-[#282C3F]">{slotLabel}</p>
            </div>
            <div className="rounded-xl border border-[#E8DED1] bg-[#FFF8F0] px-3 py-2">
              <p className="font-semibold uppercase tracking-[0.14em] text-[#A65F18]">Mode</p>
              <p className="mt-1 truncate font-bold text-[#282C3F]">{deliveryLabel}</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 border-b border-[#F2E7DA] bg-[#FFF7ED] px-5 py-2.5 text-xs text-[#7A3500]">
          <span className="text-base">⚡</span>
          <span>
            <strong>Same-day delivery</strong> — Order by <strong>11 AM for lunch</strong> ·{" "}
            <strong>6 PM for dinner</strong>
          </span>
        </div>

        <div className="flex-1 overflow-y-auto">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-4 px-6 text-center">
              <div className="text-6xl">🍽️</div>
              <div>
                <p className="text-base font-bold text-[#282C3F]">Your plate is empty 😢</p>
                <p className="mt-1 text-sm text-[#93959F]">Add dishes from the menu to get started</p>
              </div>
              <button
                onClick={onClose}
                className="mt-2 rounded-full bg-[#E23744] px-6 py-2.5 text-sm font-bold text-white shadow transition hover:bg-[#c41e2e] active:scale-95"
              >
                Browse Menu
              </button>
            </div>
          ) : (
            <div>
              {/* Food items */}
              <div className="space-y-3 px-5 py-4">
                {foodItems.map(({ id, dish, variantLabel, addOns, customization, quantity, itemPrice }) => (
                  <div key={id} className="flex gap-3 rounded-2xl border border-[#E8DED1] bg-[#F9F5ED] p-4">
                    <div
                      className={`h-12 w-12 shrink-0 rounded-2xl bg-gradient-to-br ${dish.gradient} flex items-center justify-center text-2xl`}
                    >
                      {dish.emoji}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#7A9580]">
                        {dish.category}
                      </p>
                      <p className="text-sm font-semibold text-[#282C3F]">
                        {dish.name}
                        {variantLabel && (
                          <span className="ml-1 text-xs text-[#E23744]">({variantLabel})</span>
                        )}
                      </p>
                      {addOns && addOns.length > 0 && (
                        <p className="mt-0.5 text-[10px] leading-tight text-[#686B78]">
                          <span className="font-semibold text-[#282C3F]">Add-ons:</span>{" "}
                          {addOns.map((a) => a.name).join(", ")}
                        </p>
                      )}
                      {customization && (
                        <p className="mt-0.5 text-[10px] leading-tight text-[#686B78] italic">
                          &quot;{customization}&quot;
                        </p>
                      )}
                      <p className="mt-1 text-xs text-[#93959F]">₹{itemPrice} each</p>
                    </div>
                    <div className="flex flex-col items-end justify-between">
                      <button
                        type="button"
                        onClick={() => removeItem(id)}
                        className="mb-1 text-xs font-semibold text-[#7A9580] transition hover:text-[#1A2614]"
                      >
                        Remove
                      </button>
                      <p className="text-sm font-bold text-[#282C3F]">₹{itemPrice * quantity}</p>
                      <div className="mt-2 inline-flex items-center rounded-full border border-[#D4E8DA] bg-white">
                        <button onClick={() => removeOne(id)} className="px-3 py-1 text-sm font-bold text-[#E23744]">
                          −
                        </button>
                        <span className="min-w-8 text-center text-sm font-semibold text-[#1A2614]">
                          {quantity}
                        </span>
                        <button onClick={() => incrementQuantity(id)} className="px-3 py-1 text-sm font-bold text-[#E23744]">
                          +
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Add-ons */}
              <div className="px-5 pb-4">
                <div className="rounded-2xl border border-[#E8DED1] bg-white p-4">
                  <div className="mb-3 flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-[10px] font-bold uppercase tracking-wider text-[#686B78]">
                        Add-ons
                      </h3>
                      <p className="mt-1 text-[11px] text-[#93959F]">Raita and sides for this order.</p>
                    </div>
                    <p className="text-sm font-bold text-[#1A2614]">Rs. {addOnsSubtotal}</p>
                  </div>
                  <div className="space-y-2">
                    {FOOD_ADD_ONS.map((addOn) => {
                      const qty = getAddOnQuantity(addOn.id);
                      const cartId = `addon--${addOn.id}`;
                      return (
                        <div
                          key={addOn.id}
                          className="flex items-center justify-between gap-3 rounded-xl border border-[#F0F0F0] bg-[#FFFDF8] px-3 py-3"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#282C3F]">{addOn.name}</p>
                            <p className="mt-0.5 text-xs text-[#93959F]">Rs. {addOn.price} each</p>
                          </div>
                          {qty > 0 ? (
                            <div className="flex shrink-0 items-center gap-2">
                              <p className="hidden text-sm font-bold text-[#282C3F] sm:block">
                                Rs. {addOn.price * qty}
                              </p>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => removeOne(cartId)}
                                  className="flex h-6 w-6 items-center justify-center rounded-full border border-[#E23744] text-xs font-bold text-[#E23744] transition hover:bg-[#E23744] hover:text-white"
                                >
                                  -
                                </button>
                                <span className="w-5 text-center text-xs font-bold text-[#282C3F]">
                                  {qty}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => incrementQuantity(cartId)}
                                  className="flex h-6 w-6 items-center justify-center rounded-full bg-[#E23744] text-xs font-bold text-white transition hover:bg-[#c41e2e]"
                                >
                                  +
                                </button>
                              </div>
                              <button
                                type="button"
                                onClick={() => removeItem(cartId)}
                                aria-label={`Remove ${addOn.name}`}
                                className="flex h-6 w-6 items-center justify-center rounded-full bg-[#FFF0F1] text-[#E23744] transition hover:bg-[#E23744] hover:text-white"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => addItem(getAddOnCartItem(addOn))}
                              className="shrink-0 rounded-full border border-[#E23744] px-4 py-1.5 text-xs font-bold text-[#E23744] transition hover:bg-[#E23744] hover:text-white"
                            >
                              Add
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Bill + CTA */}
              <div className="border-t border-[#F0F0F0] bg-white px-5 pb-8 pt-4">
                <div className="mb-4 rounded-2xl bg-[#F8F8F8] p-4">
                  <h3 className="mb-3 text-[10px] font-bold uppercase tracking-wider text-[#686B78]">
                    Bill Summary
                  </h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between text-[#282C3F]">
                      <span>Item Total</span>
                      <span className="font-semibold">₹{totalPrice}</span>
                    </div>
                    <div className="flex justify-between text-[#93959F]">
                      <span>
                        Delivery{" "}
                        {deliverySelection.mode === "delivery" && deliverySelection.distanceKm && (
                          <span className="text-xs">({deliverySelection.distanceKm} km)</span>
                        )}
                      </span>
                      {deliverySelection.mode === "pickup" ? (
                        <span className="font-semibold text-green-600">FREE</span>
                      ) : (
                        <span className="font-semibold">₹{deliverySelection.fee}</span>
                      )}
                    </div>
                    <div className="mt-2 flex justify-between border-t border-dashed border-[#E0E0E0] pt-2 font-bold text-[#282C3F]">
                      <span>To Pay</span>
                      <span>₹{finalTotal}</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-4 mb-4">
                  <SlotPicker whatsappNumber={WHATSAPP_NUMBER} onSelectionChange={setSelectedSlot} />
                  <DeliveryPicker onSelectionChange={setDeliverySelection} isOpen={isOpen} />
                </div>

                <div className="mb-4 rounded-xl border border-[#FFE0B2] bg-[#FFF8F0] px-4 py-3 text-xs text-[#7A3500]">
                  <p className="font-semibold">📋 How to place your order</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#A05000]">
                    Select a delivery slot above, then tap &quot;Order via WhatsApp&quot;. Your full
                    order summary with slot will be pre-filled. Our team confirms within minutes.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleOrderViaWhatsApp}
                  disabled={!selectedSlot}
                  className={`flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-sm font-bold text-white shadow-lg transition active:scale-[0.98] ${
                    selectedSlot
                      ? "bg-[#25D366] shadow-[#25D366]/30 hover:bg-[#1eb558]"
                      : "cursor-not-allowed bg-[#B0B0B0] shadow-none"
                  }`}
                >
                  <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z" />
                    <path d="M12 0C5.373 0 0 5.373 0 12c0 2.117.554 4.104 1.523 5.83L.057 23.886a.5.5 0 0 0 .606.61l6.198-1.42A11.945 11.945 0 0 0 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.818a9.807 9.807 0 0 1-5.026-1.38l-.36-.214-3.732.855.883-3.62-.235-.373A9.818 9.818 0 0 1 2.182 12C2.182 6.57 6.57 2.182 12 2.182S21.818 6.57 21.818 12 17.43 21.818 12 21.818z" />
                  </svg>
                  {selectedSlot
                    ? `Order via WhatsApp · ₹${finalTotal}`
                    : "Select a slot to continue"}
                </button>

                <button
                  onClick={onClose}
                  className="mt-3 w-full rounded-2xl border border-[#E8E8E8] py-3 text-sm font-semibold text-[#686B78] transition hover:border-[#E23744] hover:text-[#E23744]"
                >
                  + Add More Items
                </button>
              </div>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
