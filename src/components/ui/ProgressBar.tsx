export function ProgressBar({ value, className = '' }: { value: number; className?: string }) {
  return (
    <span className={`block h-1 w-full overflow-hidden rounded-full bg-foreground/15 ${className}`}>
      <span
        className="block h-full rounded-full bg-accent"
        style={{ width: `${Math.min(Math.max(value, 0), 1) * 100}%` }}
      />
    </span>
  );
}
