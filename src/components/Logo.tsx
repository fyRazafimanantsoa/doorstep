export function DoorIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M3 21h18M5.5 21V5.5A1.5 1.5 0 0 1 7 4h10a1.5 1.5 0 0 1 1.5 1.5V21" />
      <circle cx="14.6" cy="12.6" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

// Doorstep brand mark: a door block with the name beside it.
export function BrandMark({
  tone = "ink",
  className = "",
}: {
  tone?: "ink" | "cream";
  className?: string;
}) {
  return (
    <span className={`brand-mark${tone === "cream" ? " is-cream" : ""}${className ? ` ${className}` : ""}`}>
      <span className="brand-mark-door" aria-hidden="true">
        <DoorIcon className="h-4 w-4" />
      </span>
      <span
        className={`font-display text-lg font-semibold tracking-tight ${
          tone === "cream" ? "text-cream" : "text-ink"
        }`}
      >
        Doorstep
      </span>
    </span>
  );
}

export function Wordmark() {
  return <BrandMark />;
}
