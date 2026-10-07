"use client";

import { Download, Printer } from "lucide-react";
import Image from "next/image";

export interface InvoiceItem {
  name: string;
  details?: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

interface PrintableInvoiceProps {
  theme: "shelf" | "food";
  orderNumber: string;
  issuedAt: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  address?: string | null;
  items: InvoiceItem[];
  subtotal: number;
  deliveryLabel: string;
  deliveryFee: number;
  originalDeliveryFee?: number;
  couponCode?: string | null;
  savings: number;
  orderTotal: number;
  amountPaid: number;
  amountDue: number;
  paymentId?: string | null;
  fulfilmentTitle: string;
  fulfilmentDetails: string;
  instructions?: string[];
  promotionDetails?: string[];
  rewardDetails?: string[];
}

const formatMoney = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value);

export function PrintableInvoice({
  theme,
  orderNumber,
  issuedAt,
  customerName,
  customerPhone,
  customerEmail,
  address,
  items,
  subtotal,
  deliveryLabel,
  deliveryFee,
  originalDeliveryFee,
  couponCode,
  savings,
  orderTotal,
  amountPaid,
  amountDue,
  paymentId,
  fulfilmentTitle,
  fulfilmentDetails,
  instructions = [],
  promotionDetails = [],
  rewardDetails = [],
}: PrintableInvoiceProps) {
  const isFood = theme === "food";
  const palette = isFood
    ? {
        accent: "#C62835",
        accentSoft: "#FFF0F1",
        ink: "#241719",
        muted: "#735F62",
        line: "#EBCFD2",
        paper: "#FFFDFC",
      }
    : {
        accent: "#1B4332",
        accentSoft: "#EEF7F0",
        ink: "#17231D",
        muted: "#5E7167",
        line: "#CDDED3",
        paper: "#FFFDF7",
      };

  return (
    <>
      <div className="invoice-screen-actions mt-5 rounded-2xl border border-black/10 bg-white p-5 shadow-sm">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-bold text-[#1C1C1C]">Your invoice is ready</p>
            <p className="mt-1 text-xs leading-5 text-[#696969]">
              Print a paper copy or choose “Save as PDF” in the print window.
            </p>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className={`inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold text-white shadow-lg transition active:scale-[0.98] sm:w-auto ${
              isFood
                ? "bg-[#C62835] shadow-[#C62835]/20 hover:bg-[#A91F2C]"
                : "bg-[#1B4332] shadow-[#1B4332]/20 hover:bg-[#2D6A4F]"
            }`}
          >
            <Printer className="h-4 w-4" />
            Print / Save Invoice
            <Download className="h-4 w-4" />
          </button>
        </div>
      </div>

      <article
        className="invoice-print-root"
        style={{
          color: palette.ink,
          backgroundColor: palette.paper,
          backgroundImage: `radial-gradient(circle at 92% 4%, ${palette.accentSoft} 0, ${palette.accentSoft} 110px, transparent 111px), radial-gradient(circle at 4% 96%, ${palette.accentSoft} 0, ${palette.accentSoft} 150px, transparent 151px)`,
        }}
      >
        <div style={{ height: 8, background: palette.accent }} />
        <div className="invoice-print-content">
          <header className="flex items-start justify-between gap-8 border-b pb-7" style={{ borderColor: palette.line }}>
            <div className="flex items-start gap-4">
              <Image
                src="/images/brand/logo.png"
                alt="Bhagi's Kitchen"
                width={80}
                height={80}
                className="h-20 w-20 object-contain"
              />
              <div>
                <p className="text-2xl font-bold tracking-tight">Bhagi&apos;s Kitchen</p>
                <p className="mt-1 text-sm font-semibold" style={{ color: palette.accent }}>
                  {isFood ? "Pulavs & Curries" : "Shelf Collection"}
                </p>
                <p className="mt-2 max-w-xs text-xs leading-5" style={{ color: palette.muted }}>
                  Homestyle goodness, prepared with care.
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-3xl font-light uppercase tracking-[0.18em]" style={{ color: palette.accent }}>
                Invoice
              </p>
              <p className="mt-3 font-mono text-base font-bold">{orderNumber}</p>
              <p className="mt-1 text-xs" style={{ color: palette.muted }}>Issued {issuedAt}</p>
              <span
                className="mt-3 inline-block rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.12em]"
                style={{ background: palette.accentSoft, color: palette.accent }}
              >
                Payment confirmed
              </span>
            </div>
          </header>

          <section className="grid grid-cols-2 gap-8 py-7">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em]" style={{ color: palette.accent }}>
                Billed to
              </p>
              <p className="mt-2 text-base font-bold">{customerName}</p>
              <p className="mt-1 text-xs leading-5" style={{ color: palette.muted }}>+91 {customerPhone}</p>
              {customerEmail ? <p className="text-xs leading-5" style={{ color: palette.muted }}>{customerEmail}</p> : null}
              {address ? <p className="mt-2 max-w-sm text-xs leading-5" style={{ color: palette.muted }}>{address}</p> : null}
            </div>
            <div className="rounded-xl border p-4" style={{ borderColor: palette.line, background: palette.accentSoft }}>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em]" style={{ color: palette.accent }}>
                {fulfilmentTitle}
              </p>
              <p className="mt-2 text-sm font-semibold leading-6">{fulfilmentDetails}</p>
            </div>
          </section>

          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr style={{ background: palette.accent, color: "#FFFFFF" }}>
                <th className="px-4 py-3 font-semibold">Item</th>
                <th className="px-3 py-3 text-center font-semibold">Qty</th>
                <th className="px-3 py-3 text-right font-semibold">Rate</th>
                <th className="px-4 py-3 text-right font-semibold">Amount</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, index) => (
                <tr key={`${item.name}-${index}`} className="border-b" style={{ borderColor: palette.line }}>
                  <td className="px-4 py-3.5">
                    <p className="font-semibold">{item.name}</p>
                    {item.details ? <p className="mt-1 text-[10px] leading-4" style={{ color: palette.muted }}>{item.details}</p> : null}
                  </td>
                  <td className="px-3 py-3.5 text-center">{item.quantity}</td>
                  <td className="px-3 py-3.5 text-right">{formatMoney(item.unitPrice)}</td>
                  <td className="px-4 py-3.5 text-right font-semibold">{formatMoney(item.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <section className="ml-auto mt-6 w-[48%] min-w-[300px] text-xs">
            <div className="flex justify-between py-2"><span style={{ color: palette.muted }}>Subtotal</span><span className="font-semibold">{formatMoney(subtotal)}</span></div>
            <div className="flex justify-between py-2">
              <span style={{ color: palette.muted }}>{deliveryLabel}</span>
              <span className="font-semibold">
                {deliveryFee === 0 && originalDeliveryFee && originalDeliveryFee > 0 ? (
                  <span className="inline-flex items-center gap-2">
                    <span className="line-through" style={{ color: palette.muted }}>
                      {formatMoney(originalDeliveryFee)}
                    </span>
                    <span style={{ color: palette.accent }}>FREE</span>
                  </span>
                ) : deliveryFee === 0 ? "FREE" : formatMoney(deliveryFee)}
              </span>
            </div>
            {couponCode ? <div className="flex justify-between py-2"><span style={{ color: palette.muted }}>Coupon code</span><span className="font-mono font-bold" style={{ color: palette.accent }}>{couponCode}</span></div> : null}
            <div className="flex justify-between py-2"><span style={{ color: palette.muted }}>Total savings</span><span className="font-bold" style={{ color: palette.accent }}>− {formatMoney(savings)}</span></div>
            <div className="mt-1 flex justify-between border-y py-3 text-sm font-bold" style={{ borderColor: palette.line }}><span>Order total</span><span>{formatMoney(orderTotal)}</span></div>
            <div className="flex justify-between py-2.5"><span>Paid online</span><span className="font-bold">{formatMoney(amountPaid)}</span></div>
            <div className="flex justify-between rounded-lg px-3 py-3 text-sm font-bold" style={{ background: amountDue > 0 ? "#FFF4E5" : palette.accentSoft, color: amountDue > 0 ? "#8A4B00" : palette.accent }}>
              <span>Amount payable</span><span>{formatMoney(amountDue)}</span>
            </div>
          </section>

          {promotionDetails.length || rewardDetails.length ? (
            <section className="mt-8 grid grid-cols-2 gap-5">
              {promotionDetails.length ? (
                <div className="rounded-xl border p-4" style={{ borderColor: palette.line, background: palette.accentSoft }}>
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em]" style={{ color: palette.accent }}>
                    Promotions applied
                  </p>
                  <ul className="mt-2 space-y-1.5 text-[10px] leading-4" style={{ color: palette.muted }}>
                    {promotionDetails.map((detail) => <li key={detail}>• {detail}</li>)}
                  </ul>
                </div>
              ) : <div />}
              {rewardDetails.length ? (
                <div className="rounded-xl border p-4" style={{ borderColor: palette.line }}>
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em]" style={{ color: palette.accent }}>
                    Rewards earned
                  </p>
                  <ul className="mt-2 space-y-1.5 text-[10px] leading-4" style={{ color: palette.muted }}>
                    {rewardDetails.map((detail) => <li key={detail}>• {detail}</li>)}
                  </ul>
                </div>
              ) : null}
            </section>
          ) : null}

          <section className="mt-8 grid grid-cols-2 gap-8 border-t pt-6" style={{ borderColor: palette.line }}>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em]" style={{ color: palette.accent }}>Important</p>
              <ul className="mt-2 space-y-1.5 text-[10px] leading-4" style={{ color: palette.muted }}>
                {instructions.map((instruction) => <li key={instruction}>• {instruction}</li>)}
                <li>• Keep this invoice and your payment reference for order support.</li>
              </ul>
            </div>
            <div className="text-right text-[10px] leading-5" style={{ color: palette.muted }}>
              {paymentId ? <p><span className="font-semibold">Payment ID:</span> {paymentId}</p> : null}
              <p className="mt-2">Need help? Contact Bhagi&apos;s Kitchen and quote</p>
              <p className="font-mono text-xs font-bold" style={{ color: palette.ink }}>{orderNumber}</p>
            </div>
          </section>

          <footer className="mt-10 text-center text-[10px] uppercase tracking-[0.18em]" style={{ color: palette.muted }}>
            Thank you for choosing Bhagi&apos;s Kitchen
          </footer>
        </div>
      </article>
    </>
  );
}
