export function StreamingDots() {
  return (
    <span className="inline-flex items-center gap-1">
      <span className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-accent" />
      <span className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-accent [animation-delay:150ms]" />
      <span className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-accent [animation-delay:300ms]" />
    </span>
  );
}
