type ErrorStateProps = {
  title: string;
  description: string;
  onRetry: () => void;
  onLogin?: () => void;
  showLogin?: boolean;
  retryLabel: string;
  loginLabel: string;
};

export default function ErrorState({
  title,
  description,
  onRetry,
  onLogin,
  showLogin = false,
  retryLabel,
  loginLabel,
}: ErrorStateProps) {
  return (
    <div className="rounded-3xl border border-ink-700/60 bg-ink-800/70 p-6 shadow-soft">
      <p className="font-display text-xl">{title}</p>
      <p className="mt-2 text-sm text-ink-100/80">{description}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {showLogin && onLogin ? (
          <button
            onClick={onLogin}
            className="rounded-xl bg-mint-600 px-4 py-2 text-xs font-semibold text-ink-900 shadow-soft hover:bg-mint-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mint-500/60"
          >
            {loginLabel}
          </button>
        ) : null}
        <button
          onClick={onRetry}
          className="rounded-xl border border-ink-700/70 px-4 py-2 text-xs text-ink-100/80 hover:text-ink-100"
        >
          {retryLabel}
        </button>
      </div>
    </div>
  );
}
