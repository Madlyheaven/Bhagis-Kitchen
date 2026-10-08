import Link from "next/link";

const tools = [
  {
    href: "/admin/food-orders",
    title: "Food Orders",
    description: "Manage Pulavs & Curries orders and fulfilment status.",
  },
  {
    href: "/admin/orders",
    title: "Shelf Orders",
    description: "Manage Shelf Collection orders, dispatch, and completion.",
  },
  {
    href: "/admin/stories",
    title: "Customer Stories",
    description: "Review, approve, or reject submitted customer stories.",
  },
];

export default function AdminDashboardPage() {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-10 sm:px-8">
      <p className="text-[10px] font-black uppercase tracking-[0.22em] text-emerald-400">
        Administration
      </p>
      <h1 className="mt-2 text-3xl font-bold text-white">Control centre</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">
        One secure session gives you access to every administrative tool for
        Bhagi&apos;s Kitchen.
      </p>

      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {tools.map((tool) => (
          <Link
            key={tool.href}
            href={tool.href}
            className="rounded-2xl border border-slate-700 bg-slate-900 p-5 transition hover:-translate-y-0.5 hover:border-emerald-400 hover:shadow-xl"
          >
            <h2 className="text-lg font-bold text-white">{tool.title}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-400">
              {tool.description}
            </p>
            <span className="mt-5 inline-flex text-xs font-bold text-emerald-400">
              Open tool →
            </span>
          </Link>
        ))}
      </div>
    </main>
  );
}
