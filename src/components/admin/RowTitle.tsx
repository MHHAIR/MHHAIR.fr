"use client";

import { useRowLabel } from "@payloadcms/ui";

/** Shows the module or lesson title on a collapsed row, instead of "Module 01". */
export function RowTitle() {
  const { data, rowNumber } = useRowLabel<{ title?: string }>();
  // rowNumber is the zero-based position of the row.
  const number =String((rowNumber ?? 0) + 1).padStart(2, "0");
  return <span>{data?.title ? `${number} · ${data.title}` : `${number} · Sans titre`}</span>;
}
