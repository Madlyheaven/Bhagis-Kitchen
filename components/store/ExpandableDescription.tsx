"use client";

import { useState } from "react";

type ExpandableDescriptionProps = {
  text: string;
  className?: string;
  textClassName?: string;
  actionClassName?: string;
  collapsedMaxHeight?: string;
};

export function ExpandableDescription({
  text,
  className = "",
  textClassName = "text-xs leading-5 text-[#4F664E]",
  actionClassName = "text-[#40916C]",
  collapsedMaxHeight = "2.5rem",
}: ExpandableDescriptionProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className={`relative ${className}`}>
      {/* Keep the preview at the configured two-line height until expanded. */}
      <p
        className={textClassName}
        style={
          expanded
            ? undefined
            : { maxHeight: collapsedMaxHeight, overflow: "hidden" }
        }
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
            aria-expanded={expanded}
            className={`text-[11px] font-semibold hover:underline focus-visible:outline-none ${actionClassName}`}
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
          aria-expanded={expanded}
          className={`mt-0.5 text-[11px] font-semibold hover:underline focus-visible:outline-none ${actionClassName}`}
        >
          less
        </button>
      )}
    </div>
  );
}
