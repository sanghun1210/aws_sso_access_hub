import { ReactNode } from "react";

type DetailPanelProps = {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
};

export default function DetailPanel({ title, subtitle, actions, children }: DetailPanelProps) {
  return (
    <section className="rounded-3xl border border-ink-700/60 bg-ink-800/60 p-6 shadow-soft">
      <div className="flex items-start justify-between">
        <div>
          <p className="font-display text-xl">{title}</p>
          {subtitle && <p className="text-sm text-ink-100/80">{subtitle}</p>}
        </div>
        {actions}
      </div>
      <div className="mt-5 space-y-4">{children}</div>
    </section>
  );
}
