import { ReactNode } from "react";

type StatCardProps = {
  label: string;
  value: string;
  trend?: string;
  icon?: ReactNode;
};

export default function StatCard({ label, value, trend, icon }: StatCardProps) {
  return (
    <div className="rounded-3xl border border-ink-700/60 bg-ink-800/70 p-5 shadow-soft">
      <div className="flex items-center justify-between">
        <p className="text-xs uppercase tracking-[0.3em] text-ink-100/80">{label}</p>
        {icon}
      </div>
      <div className="mt-4">
        <p className="font-display text-2xl">{value}</p>
        {trend && <p className="text-xs text-mint-200">{trend}</p>}
      </div>
    </div>
  );
}
