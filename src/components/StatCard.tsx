import { ReactNode } from "react";

type StatCardProps = {
  label: string;
  value: string;
  trend?: string;
  icon?: ReactNode;
  variant?: "indigo" | "amber" | "sky";
};

const variantStyles = {
  indigo: {
    border: "border-indigo-600/30 dark:border-indigo-600/20",
    iconBg: "bg-indigo-600/15 dark:bg-indigo-600/10",
    iconGlow: "shadow-glow-indigo",
    gradient: "bg-gradient-to-br from-indigo-600/8 to-transparent dark:from-indigo-600/5",
    trendColor: "text-indigo-600 dark:text-indigo-200",
  },
  amber: {
    border: "border-amber-500/30 dark:border-amber-500/20",
    iconBg: "bg-amber-500/15 dark:bg-amber-500/10",
    iconGlow: "shadow-glow-amber",
    gradient: "bg-gradient-to-br from-amber-500/8 to-transparent dark:from-amber-500/5",
    trendColor: "text-amber-600 dark:text-amber-200",
  },
  sky: {
    border: "border-sky-500/30 dark:border-sky-500/20",
    iconBg: "bg-sky-500/15 dark:bg-sky-500/10",
    iconGlow: "shadow-glow-sky",
    gradient: "bg-gradient-to-br from-sky-500/8 to-transparent dark:from-sky-500/5",
    trendColor: "text-sky-600 dark:text-sky-200",
  },
};

export default function StatCard({ label, value, trend, icon, variant = "indigo" }: StatCardProps) {
  const styles = variantStyles[variant];

  return (
    <div
      className={`group relative overflow-hidden rounded-3xl border ${styles.border} bg-ink-800/70 p-6 shadow-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-xl animate-fade-in`}
    >
      <div className={`absolute inset-0 ${styles.gradient} opacity-0 transition-opacity duration-300 group-hover:opacity-100`} />
      <div className="relative">
        <div className="flex items-center justify-between">
          <p className="text-xs uppercase tracking-[0.3em] text-ink-100/80">{label}</p>
          {icon && (
            <div className={`rounded-xl ${styles.iconBg} p-2.5 transition-all duration-300 group-hover:${styles.iconGlow}`}>
              {icon}
            </div>
          )}
        </div>
        <div className="mt-5">
          <p className="font-display text-3xl tabular-nums tracking-tight">{value}</p>
          {trend && <p className={`mt-1.5 text-xs font-medium ${styles.trendColor}`}>{trend}</p>}
        </div>
      </div>
    </div>
  );
}
