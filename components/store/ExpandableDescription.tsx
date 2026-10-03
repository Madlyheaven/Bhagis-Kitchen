"use client";

import { useState } from "react";

type ExpandableDescriptionProps = {
  text: string;
  className?: string;
};

export function ExpandableDescription({ text, className = "" }: ExpandableDescriptionProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className={className}>
      <p className={`text-xs leading-5 text-[#4F664E] ${expanded ? "" : "line-clamp-2"}`}>
        {text}
      </p>
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="mt-0.5 text-[11px] font-semibold text-[#40916C] hover:underline focus-visible:outline-none"
      >
        {expanded ? "less" : "...more"}
      </button>
    </div>
  );
}
