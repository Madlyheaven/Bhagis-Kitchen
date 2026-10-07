import { Check, HeartHandshake } from "lucide-react";
import type { ComboItem } from "@/data/food-menu";

type ComboContentsProps = {
  items: ComboItem[];
  serves?: string;
  variant?: "card" | "detail" | "menu";
};

export function ComboContents({
  items,
  serves,
  variant = "card",
}: ComboContentsProps) {
  if (variant === "detail") {
    return (
      <section className="mt-6 overflow-hidden rounded-2xl border border-[#F1C9CD] bg-[linear-gradient(135deg,#FFF7F7,#FFFDF8)]">
        <div className="flex items-center justify-between gap-3 border-b border-[#F2DADD] px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E23744] text-white shadow-sm">
              <HeartHandshake className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-black text-[#1C1C1C]">
                Everything in your combo
              </h2>
              <p className="text-[10px] font-semibold text-[#8B5A60]">
                Every item below is included—no guessing.
              </p>
            </div>
          </div>
          {serves ? (
            <span className="max-w-32 rounded-full bg-white px-2.5 py-1 text-right text-[9px] font-bold leading-3 text-[#C62835] ring-1 ring-[#F0D0D3]">
              {serves}
            </span>
          ) : null}
        </div>
        <div className="grid gap-2 p-3 sm:grid-cols-2 sm:p-4">
          {items.map((item) => (
            <div
              key={`${item.name}-${item.detail}`}
              className="flex items-start gap-3 rounded-xl border border-white bg-white/85 p-3 shadow-[0_4px_14px_rgba(83,25,32,0.06)]"
            >
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#EAF7ED] text-[#27803F]">
                <Check className="h-3 w-3" strokeWidth={3} />
              </span>
              <div>
                <p className="text-xs font-black leading-4 text-[#2A2021]">
                  {item.name}
                </p>
                <p className="mt-0.5 text-[10px] font-medium text-[#8A7376]">
                  {item.detail}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (variant === "menu") {
    return (
      <div className="mt-3 rounded-xl border border-[#F0D5D7] bg-[#FFF7F7] px-3 py-2.5">
        <p className="text-[8px] font-black uppercase tracking-[0.16em] text-[#C62835]">
          All included
        </p>
        <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
          {items.map((item) => (
            <div
              key={`${item.name}-${item.detail}`}
              className="flex min-w-0 items-start gap-1.5 text-[10px] leading-4 text-[#5F4A4D]"
            >
              <Check className="mt-0.5 h-3 w-3 shrink-0 text-[#2E8B49]" strokeWidth={3} />
              <span>
                <strong className="font-bold text-[#2A2021]">{item.name}</strong>
                <span className="text-[#907A7D]"> · {item.detail}</span>
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-[#F0D5D7] bg-[#FFF7F7] px-2.5 py-2">
      <p className="text-[8px] font-black uppercase tracking-[0.14em] text-[#C62835]">
        You get all {items.length}
      </p>
      <div className="mt-1.5 space-y-1">
        {items.map((item) => (
          <div
            key={`${item.name}-${item.detail}`}
            className="flex items-start gap-1.5 text-[9px] leading-3.5 text-[#594548]"
          >
            <Check className="mt-px h-2.5 w-2.5 shrink-0 text-[#2E8B49]" strokeWidth={3} />
            <span className="line-clamp-2">
              <strong className="font-bold text-[#2A2021]">{item.name}</strong>
              <span className="text-[#8A7376]"> · {item.detail}</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
