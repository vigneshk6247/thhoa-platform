"use client";

import { useState } from "react";

export function EventDescription({
  description,
}: {
  description: string;
}) {
  const [expanded, setExpanded] = useState(false);

  const words = description.trim().split(/\s+/);
  const isLong = words.length > 20;

  return (
    <p className="mt-2.5 text-sm leading-relaxed text-[#687586]">
      {expanded || !isLong
        ? description
        : `${words.slice(0, 20).join(" ")}...`}

      {isLong && (
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="ml-1 font-semibold text-[#171717] hover:underline"
        >
          {expanded ? "View Less" : "View More"}
        </button>
      )}
    </p>
  );
}