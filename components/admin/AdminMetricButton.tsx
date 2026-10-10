import type { ReactNode } from "react";

const tones = {
  amber: {
    border: "rgba(251, 191, 36, 0.34)",
    glow: "rgba(245, 158, 11, 0.16)",
    icon: "#fbbf24",
  },
  sky: {
    border: "rgba(96, 165, 250, 0.32)",
    glow: "rgba(59, 130, 246, 0.14)",
    icon: "#93c5fd",
  },
  emerald: {
    border: "rgba(52, 211, 153, 0.32)",
    glow: "rgba(16, 185, 129, 0.14)",
    icon: "#6ee7b7",
  },
  violet: {
    border: "rgba(167, 139, 250, 0.32)",
    glow: "rgba(139, 92, 246, 0.14)",
    icon: "#c4b5fd",
  },
} as const;

export function AdminMetricButton({
  icon,
  value,
  label,
  hint,
  tone,
  active,
  onClick,
}: {
  icon: ReactNode;
  value: number;
  label: string;
  hint: string;
  tone: keyof typeof tones;
  active: boolean;
  onClick: () => void;
}) {
  const colors = tones[tone];

  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className="group relative min-w-[148px] flex-1 overflow-hidden rounded-2xl border px-4 py-4 text-left transition duration-200 hover:-translate-y-0.5 hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/70"
      style={{
        borderColor: active ? colors.icon : colors.border,
        background: `linear-gradient(145deg, ${colors.glow}, rgba(15, 23, 42, 0.88) 58%)`,
        boxShadow: active
          ? `0 16px 36px ${colors.glow}, inset 0 1px rgba(255,255,255,.08)`
          : "inset 0 1px rgba(255,255,255,.05)",
      }}
    >
      <span
        className="absolute -right-5 -top-7 h-20 w-20 rounded-full blur-2xl transition group-hover:scale-125"
        style={{ background: colors.glow }}
      />
      <span className="relative flex items-start justify-between gap-3">
        <span>
          <span className="block text-2xl font-black tracking-tight text-white">
            {value}
          </span>
          <span className="mt-0.5 block text-xs font-bold text-slate-200">
            {label}
          </span>
          <span className="mt-1 block text-[10px] font-medium text-slate-500">
            {hint}
          </span>
        </span>
        <span
          className="grid h-9 w-9 place-items-center rounded-xl border text-lg shadow-lg"
          style={{
            color: colors.icon,
            borderColor: colors.border,
            background: colors.glow,
          }}
        >
          {icon}
        </span>
      </span>
      <span
        className="absolute inset-x-4 bottom-0 h-px opacity-0 transition group-hover:opacity-100"
        style={{ background: colors.icon }}
      />
    </button>
  );
}
