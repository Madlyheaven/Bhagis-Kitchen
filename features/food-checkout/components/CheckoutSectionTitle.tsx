export function CheckoutSectionTitle({
  number,
  title,
  description,
}: {
  number: string;
  title: string;
  description: string;
}) {
  return (
    <div className="mb-5 flex gap-3">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#E23744] text-xs font-bold text-white">
        {number}
      </span>
      <div>
        <h2 className="text-lg font-bold text-[#1C1C1C]">{title}</h2>
        <p className="mt-1 text-sm leading-5 text-[#696969]">{description}</p>
      </div>
    </div>
  );
}
