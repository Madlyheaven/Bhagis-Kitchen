type Props = { type: "veg" | "non-veg" };

export function DietDot({ type }: Props) {
  const color = type === "veg" ? "green-600" : "red-600";
  return (
    <span
      className={`inline-flex h-4 w-4 items-center justify-center rounded-sm border-2 border-${color}`}
    >
      <span className={`h-2 w-2 rounded-full bg-${color}`} />
    </span>
  );
}
