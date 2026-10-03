"use client";

import { useState } from "react";

type ExpandableDescriptionProps = {
  text: string;
  className?: string;
};

export function ExpandableDescription({ text, className = "" }: ExpandableDescriptionProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className={`relative ${className}`}>
      {/* Text is clamped to exactly 2 lines (text-xs leading-5 = 2 × 1.25rem = 2.5rem) */}
      <p
        className="text-xs leading-5 text-[#4F664E]"
        style={expanded ? undefined : { maxHeight: "2.5rem", overflow: "hidden" }}
      >
        {text}
      </p>

      {/* "...more" overlay — absolutely pinned to bottom-right of the 2-line box */}
      {!expanded && (
        <div
          className="absolute bottom-0 right-0 flex items-end"
          style={{
            background: "linear-gradient(to right, transparent, #fff 40%)",
            paddingLeft: "2rem",
          }}
        >
          <button
            type="button"
            onClick={() => setExpanded(true)}
            className="text-[11px] font-semibold text-[#40916C] hover:underline focus-visible:outline-none"
          >
            ...more
          </button>
        </div>
      )}

      {/* "less" button shown inline below expanded text */}
      {expanded && (
        <button
          type="button"
          onClick={() => setExpanded(false)}
          className="mt-0.5 text-[11px] font-semibold text-[#40916C] hover:underline focus-visible:outline-none"
        >
          less
        </button>
      )}
    </div>
  );
}
