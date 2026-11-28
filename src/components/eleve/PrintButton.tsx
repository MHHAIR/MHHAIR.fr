"use client";

/** Opens the browser's print dialog, where the student chooses "Enregistrer au format PDF". */
export function PrintButton({ className, children }: { className: string; children: string }) {
  return (
    <button type="button" className={className} onClick={() => window.print()}>
      {children}
    </button>
  );
}
