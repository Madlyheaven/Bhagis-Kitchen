import Link from "next/link";
import {
  ArrowUpRight,
  MessageSquareQuote,
  PackageOpen,
  ShieldCheck,
  Sparkles,
  Ticket,
  UtensilsCrossed,
} from "lucide-react";

const tools = [
  {
    href: "/admin/food-orders",
    title: "Food Orders",
    eyebrow: "Pulavs & Curries",
    description: "Run today's kitchen queue, delivery slots and fulfilment from one calm workspace.",
    icon: UtensilsCrossed,
    accent: "from-rose-500/25 via-orange-400/10 to-transparent",
    iconStyle: "border-rose-300/25 bg-rose-400/10 text-rose-300",
    action: "Open kitchen desk",
  },
  {
    href: "/admin/orders",
    title: "Shelf Orders",
    eyebrow: "Shelf Collection",
    description: "Move packed products from payment to dispatch and delivery with clear status control.",
    icon: PackageOpen,
    accent: "from-emerald-500/25 via-teal-400/10 to-transparent",
    iconStyle: "border-emerald-300/25 bg-emerald-400/10 text-emerald-300",
    action: "Open fulfilment desk",
  },
  {
    href: "/admin/stories",
    title: "Reviews & Stories",
    eyebrow: "Customer voice",
    description: "Moderate product reviews and testimonials before they reach either storefront.",
    icon: MessageSquareQuote,
    accent: "from-violet-500/25 via-fuchsia-400/10 to-transparent",
    iconStyle: "border-violet-300/25 bg-violet-400/10 text-violet-300",
    action: "Moderate feedback",
  },
];

export default function AdminDashboardPage() {
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-5 py-8 sm:px-8 sm:py-12">
      <section className="relative overflow-hidden rounded-[2rem] border border-white/[0.08] bg-[linear-gradient(120deg,rgba(30,41,59,.9),rgba(15,23,42,.74))] px-6 py-8 shadow-[0_30px_80px_rgba(0,0,0,.28)] sm:px-10 sm:py-11">
        <div className="absolute -right-16 -top-24 h-72 w-72 rounded-full bg-amber-400/10 blur-3xl" />
        <div className="absolute bottom-0 right-1/4 h-40 w-40 rounded-full bg-emerald-400/10 blur-3xl" />
        <div className="relative max-w-3xl">
          <p className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.24em] text-amber-300">
            <Sparkles size={13} /> Administration workspace
          </p>
          <h1 className="mt-4 text-3xl font-black tracking-[-0.04em] text-white sm:text-5xl">
            Everything moving.
            <span className="block bg-gradient-to-r from-amber-200 via-amber-400 to-rose-300 bg-clip-text text-transparent">
              Nothing getting missed.
            </span>
          </h1>
          <p className="mt-5 max-w-2xl text-sm leading-7 text-slate-400 sm:text-base">
            Your live operating desk for both stores—from fresh food preparation to shelf dispatch and customer feedback.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-300/20 bg-emerald-400/[0.08] px-3.5 py-2 text-[11px] font-bold text-emerald-300">
              <ShieldCheck size={14} /> Protected admin session active
            </div>
            <Link
              href="/admin/coupons"
              className="inline-flex items-center gap-2 rounded-xl bg-amber-300 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-200"
            >
              <Ticket size={16} aria-hidden="true" /> Manage coupons
            </Link>
          </div>
        </div>
      </section>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {tools.map((tool, index) => {
          const Icon = tool.icon;
          return (
          <Link
            key={tool.href}
            href={tool.href}
            className="group relative min-h-64 overflow-hidden rounded-[1.65rem] border border-white/[0.08] bg-slate-900/75 p-6 shadow-[0_20px_50px_rgba(0,0,0,.18)] transition duration-300 hover:-translate-y-1 hover:border-white/20 hover:shadow-[0_28px_65px_rgba(0,0,0,.32)]"
          >
            <div className={`absolute inset-0 bg-gradient-to-br ${tool.accent} opacity-70 transition group-hover:opacity-100`} />
            <div className="relative flex h-full flex-col">
              <div className="flex items-start justify-between">
                <span className={`grid h-12 w-12 place-items-center rounded-2xl border ${tool.iconStyle}`}>
                  <Icon size={22} />
                </span>
                <span className="font-mono text-xs text-white/25">0{index + 1}</span>
              </div>
              <p className="mt-7 text-[9px] font-black uppercase tracking-[0.22em] text-slate-500">{tool.eyebrow}</p>
              <h2 className="mt-2 text-xl font-black tracking-tight text-white">{tool.title}</h2>
              <p className="mt-3 flex-1 text-sm leading-6 text-slate-400">
              {tool.description}
              </p>
              <span className="mt-6 inline-flex items-center gap-2 text-xs font-black text-white transition group-hover:gap-3">
                {tool.action} <ArrowUpRight size={14} />
              </span>
            </div>
          </Link>
          );
        })}
      </div>
    </main>
  );
}
