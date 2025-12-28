type LoadingStateProps = {
  title: string;
  description?: string;
  variant?: "dashboard" | "list" | "table";
};

const Block = ({ className }: { className: string }) => (
  <div className={`animate-pulse rounded-2xl bg-ink-700/60 ${className}`} />
);

export default function LoadingState({
  title,
  description,
  variant = "list",
}: LoadingStateProps) {
  return (
    <div className="rounded-3xl border border-ink-700/60 bg-ink-800/70 p-6 shadow-soft">
      <p className="font-display text-xl">{title}</p>
      {description ? <p className="mt-2 text-sm text-ink-100/80">{description}</p> : null}
      {variant === "dashboard" ? (
        <div className="mt-6 space-y-6">
          <div className="grid gap-4 lg:grid-cols-3">
            <Block className="h-20" />
            <Block className="h-20" />
            <Block className="h-20" />
          </div>
          <div className="grid gap-4 lg:grid-cols-3">
            <Block className="h-24" />
            <Block className="h-24" />
            <Block className="h-24" />
          </div>
          <div className="grid gap-6 lg:grid-cols-[2fr,3fr]">
            <Block className="h-72" />
            <Block className="h-72" />
          </div>
        </div>
      ) : variant === "table" ? (
        <div className="mt-6 space-y-3">
          <Block className="h-10" />
          <Block className="h-40" />
        </div>
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-[1.3fr,1fr]">
          <div className="space-y-3">
            <Block className="h-10" />
            <Block className="h-64" />
          </div>
          <Block className="h-64" />
        </div>
      )}
    </div>
  );
}
