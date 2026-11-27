/** Thin progress line shared by the student dashboard and the lesson page. */
export function ProgressBar({ done, total, className = "" }: { done: number; total: number; className?: string }) {
  const percent = total ? Math.round((done / total) * 100) : 0;
  return (
    <div
      className={`h-1.5 overflow-hidden rounded-full bg-line ${className}`}
      role="progressbar"
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={`Progression : ${percent} %`}
    >
      <div className="h-full origin-left bg-accent" style={{ transform: `scaleX(${percent / 100})` }} />
    </div>
  );
}

export function progressLabel(done: number, total: number) {
  if (!total) return "Programme en préparation";
  if (done >= total) return `Formation terminée · ${total} leçon${total > 1 ? "s" : ""}`;
  return `${done} leçon${done > 1 ? "s" : ""} terminée${done > 1 ? "s" : ""} sur ${total}`;
}
